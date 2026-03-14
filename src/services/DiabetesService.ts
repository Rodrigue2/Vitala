import { getDBConnection } from './database';

export interface InsulinLog {
    id: number;
    type_insuline: 'basale' | 'bolus';
    nom_insuline: string;
    unites: number;
    site_injection: string;
    date_heure: string;
    contexte?: string;
    glycemie_avant?: number;
    glucides_estimes?: number;
    impact_glycemique?: number;
    efficacite?: string;
    heure_injection?: string;
}

export const INJECTION_ZONES = [
    'Bras gauche', 'Bras droit',
    'Ventre gauche', 'Ventre droit',
    'Cuisse gauche', 'Cuisse droite'
];

export const DiabetesService = {
    /**
     * Calculates the efficacy of a bolus based on pre and post glucose levels.
     * Ideally, 'post' should be measured 2h after injection.
     */
    calculateBolusEfficacy: (bolus: InsulinLog, avant: number, apres: number): { message: string, color: string } => {
        const diff = avant - apres;
        if (apres >= 0.7 && apres <= 1.3) {
            return { message: "Bolus efficace : glycémie stabilisée dans la cible.", color: "#10B981" };
        }
        if (diff > 0.4) {
            return { message: `Bolus efficace : glycémie passée de ${avant.toFixed(2)} à ${apres.toFixed(2)} g/L.`, color: "#10B981" };
        }
        if (apres > avant) {
            return { message: "Bolus insuffisant : la glycémie a continué de monter.", color: "#EF4444" };
        }
        return { message: "Bolus insuffisant : glycémie restée élevée.", color: "#F59E0B" };
    },

    /**
     * Suggests the next injection site based on recent history to avoid lipodystrophy.
     */
    getRecommendedInjectionSite: async (codeDossier: string): Promise<string> => {
        const db = await getDBConnection();
        try {
            const logs = await db.getAllAsync<any>(
                'SELECT site_injection FROM diabetes_insulin_logs WHERE code_dossier = ? ORDER BY date_heure DESC LIMIT 14',
                [codeDossier]
            );

            if (logs.length === 0) return INJECTION_ZONES[2]; // Ventre par défaut

            const counts: Record<string, number> = {};
            INJECTION_ZONES.forEach(z => counts[z] = 0);
            logs.forEach(l => {
                if (counts[l.site_injection] !== undefined) counts[l.site_injection]++;
            });

            // Find least used zone
            let recommended = INJECTION_ZONES[0];
            let minCount = Infinity;

            INJECTION_ZONES.forEach(z => {
                if (counts[z] < minCount) {
                    minCount = counts[z];
                    recommended = z;
                }
            });

            return recommended;
        } catch (error) {
            console.error('Error recommending site:', error);
            return INJECTION_ZONES[2];
        }
    },

    /**
     * Returns color mapping for all injection zones based on recent usage intensity.
     */
    getSiteHeatmap: async (codeDossier: string): Promise<Record<string, string>> => {
        const db = await getDBConnection();
        const heatmap: Record<string, string> = {};
        INJECTION_ZONES.forEach(z => heatmap[z] = '#10B981'); // Green default (reposée)

        try {
            const logs = await db.getAllAsync<any>(
                'SELECT site_injection FROM diabetes_insulin_logs WHERE code_dossier = ? AND date_heure > datetime("now", "-7 days")',
                [codeDossier]
            );

            const counts: Record<string, number> = {};
            logs.forEach(l => {
                counts[l.site_injection] = (counts[l.site_injection] || 0) + 1;
            });

            Object.keys(counts).forEach(site => {
                if (counts[site] >= 4) heatmap[site] = '#EF4444'; // Red (trop sollicitée)
                else if (counts[site] >= 2) heatmap[site] = '#F59E0B'; // Orange (utilisée récemment)
            });

            return heatmap;
        } catch (error) {
            return heatmap;
        }
    },

    /**
     * Calculates a daily management score (0-100)
     */
    calculateDailyScore: async (codeDossier: string): Promise<number> => {
        const db = await getDBConnection();
        const today = new Date().toISOString().split('T')[0];
        let score = 0;

        try {
            // 1. Logging consistency (At least 3 logs/day = 30 pts)
            const glucose = await db.getAllAsync<any>(
                'SELECT valeur, date_heure FROM suivi_glycemie WHERE code_dossier = ? AND date_heure LIKE ?',
                [codeDossier, `${today}%`]
            );
            if (glucose.length >= 3) score += 30;
            else if (glucose.length > 0) score += 15;

            // 2. Glucose Stability (No severe hyper > 2.5 or hypo < 0.6 = 30 pts)
            const severeIssues = glucose.filter(g => g.valeur > 2.5 || g.valeur < 0.6);
            if (glucose.length > 0 && severeIssues.length === 0) score += 30;

            // 3. Treatment Adherence (Insulin & Meds = 40 pts)
            const insulin = await db.getAllAsync<any>(
                'SELECT id FROM diabetes_insulin_logs WHERE code_dossier = ? AND date_heure LIKE ?',
                [codeDossier, `${today}%`]
            );

            const meds = await db.getFirstAsync<any>(
                'SELECT COUNT(*) as count FROM suivi_prises WHERE date_prise LIKE ?',
                [`${today}%`]
            );

            if (insulin.length > 0) score += 20;
            if (meds && meds.count > 0) score += 20;

            return Math.min(100, Math.round(score));
        } catch (error) {
            console.error("Score calc error:", error);
            return 0;
        }
    },

    /**
     * Gets the most recent glucose reading
     */
    getLatestGlucose: async (codeDossier: string): Promise<{ value: number, date: string } | null> => {
        const db = await getDBConnection();
        try {
            const result = await db.getFirstAsync<any>(
                'SELECT valeur, date_heure FROM suivi_glycemie WHERE code_dossier = ? AND valeur IS NOT NULL ORDER BY date_heure DESC LIMIT 1',
                [codeDossier]
            );
            if (!result) return null;
            return { value: result.valeur, date: result.date_heure };
        } catch (error) {
            return null;
        }
    },

    /**
     * Checks for critical medical alerts
     */
    checkMedicalAlerts: async (codeDossier: string): Promise<{ type: string, message: string, severity: 'warning' | 'emergency' }[]> => {
        const db = await getDBConnection();
        const alerts: { type: string, message: string, severity: 'warning' | 'emergency' }[] = [];

        try {
            // 1. Hypoglycemia Risk (Rapid drop or low value)
            const recentGlucose = await db.getAllAsync<any>(
                'SELECT valeur, date_heure FROM suivi_glycemie WHERE code_dossier = ? ORDER BY date_heure DESC LIMIT 2',
                [codeDossier]
            );

            if (recentGlucose.length > 0 && recentGlucose[0].valeur < 0.7) {
                alerts.push({
                    type: 'HYPO',
                    message: "Glycémie basse détectée. Prenez 15g de glucides rapides.",
                    severity: 'emergency'
                });
            }

            // 2. Persistent Hyper (> 2.5 g/L last 2 readings)
            if (recentGlucose.length >= 2 && recentGlucose[0].valeur > 2.5 && recentGlucose[1].valeur > 2.5) {
                alerts.push({
                    type: 'HYPER_PERSISTENT',
                    message: "Hyperglycémie persistante. Vérifiez l'acétone et hydratez-vous.",
                    severity: 'emergency'
                });
            }

            // 3. Missed Basal? (Check if basal logged in last 24h)
            const lastBasal = await db.getFirstAsync<any>(
                'SELECT date_heure FROM diabetes_insulin_logs WHERE code_dossier = ? AND type_insuline = "basale" ORDER BY date_heure DESC LIMIT 1',
                [codeDossier]
            );
            if (!lastBasal || (new Date().getTime() - new Date(lastBasal.date_heure).getTime() > 26 * 60 * 60 * 1000)) {
                alerts.push({
                    type: 'MISSED_BASAL',
                    message: "Oubli possible d'insuline basale (dernière injection il y a > 26h).",
                    severity: 'warning'
                });
            }

            return alerts;
        } catch (error) {
            return [];
        }
    }
};
