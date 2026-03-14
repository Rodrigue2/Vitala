export interface FraminghamParams {
    gender: 'male' | 'female';
    age: number;
    totalCholesterol: number; // in mg/dL
    hdlCholesterol: number; // in mg/dL
    systolicBP: number; // in mmHg
    isTreatedForBP: boolean;
    smoker: boolean;
    diabetic: boolean;
}

export interface FraminghamResult {
    score: number;
    riskPercent: number;
    riskLevel: 'faible' | 'modere' | 'eleve';
    recommendations: string[];
}

export class FraminghamService {
    /**
     * Calculates the 10-year cardiovascular risk using the Framingham Risk Score.
     * Based on the 2008 General Cardiovascular Risk profile.
     */
    static calculate(params: FraminghamParams): FraminghamResult {
        // --- Validation des entrées ---
        if (params.age <= 0 || params.totalCholesterol <= 0 || params.hdlCholesterol <= 0 || params.systolicBP <= 0) {
            return {
                score: 0,
                riskPercent: 0,
                riskLevel: 'faible',
                recommendations: ["Erreur : valeurs numériques invalides"]
            };
        }

        // Sécurité conversion au mg/dL (g/L détectés)
        let chol_total = params.totalCholesterol < 15 ? params.totalCholesterol * 100 : params.totalCholesterol;
        let HDL = params.hdlCholesterol < 15 ? params.hdlCholesterol * 100 : params.hdlCholesterol;

        // --- Logarithmes naturels ---
        const ln_age = Math.log(params.age);
        const ln_chol = Math.log(chol_total);
        const ln_HDL = Math.log(HDL);
        const ln_PAS = Math.log(params.systolicBP);

        const traitement_htA = params.isTreatedForBP;
        const fumeur = params.smoker ? 1 : 0;
        const diabete = params.diabetic ? 1 : 0;

        // --- Coefficients selon le sexe ---
        let coef_age, coef_chol, coef_HDL, coef_PAS, coef_fumeur, coef_diabete, S0, Lmoyenne;
        const sexe = params.gender === 'male' || params.gender.toString().toLowerCase() === 'h' ? 'H' : 'F';

        if (sexe === "H") {
            coef_age = 3.06117;
            coef_chol = 1.12370;
            coef_HDL = 0.93263;  // négatif dans formule L
            coef_PAS = traitement_htA ? 1.99881 : 1.93303; // D'Agostino 2008 (Traité > Non Traité)
            coef_fumeur = 0.65451;
            coef_diabete = 0.57367;
            S0 = 0.88936;
            Lmoyenne = 23.9802;
        } else if (sexe === "F") {
            coef_age = 2.32888;
            coef_chol = 1.20904;
            coef_HDL = 0.70833;  // négatif dans formule L
            coef_PAS = traitement_htA ? 2.82263 : 2.76157;
            coef_fumeur = 0.52873;
            coef_diabete = 0.69154;
            S0 = 0.95012;
            Lmoyenne = 26.1931;
        } else {
            return {
                score: 0,
                riskPercent: 0,
                riskLevel: 'faible',
                recommendations: ["Erreur : sexe invalide"]
            };
        }

        // --- Calcul de L ---
        const L = (coef_age * ln_age)
            + (coef_chol * ln_chol)
            - (coef_HDL * ln_HDL)
            + (coef_PAS * ln_PAS)
            + (coef_fumeur * fumeur)
            + (coef_diabete * diabete);

        // --- Calcul du risque ---
        let risque = 1 - (S0 ** Math.exp(L - Lmoyenne));

        // --- Conversion en pourcentage et bornes ---
        let risque_pct = risque * 100;
        if (risque_pct < 0) {
            risque_pct = 0;
        }
        if (risque_pct > 100) {
            risque_pct = 100;
        }

        let riskLevel: 'faible' | 'modere' | 'eleve' = 'faible';
        if (risque_pct > 20) riskLevel = 'eleve';
        else if (risque_pct >= 10) riskLevel = 'modere';

        const recommendations = this.generateRecommendations(params, riskLevel);

        return {
            score: Math.round(risque_pct * 10) / 10,
            riskPercent: Math.round(risque_pct * 10) / 10,
            riskLevel,
            recommendations
        };
    }

    private static generateRecommendations(params: FraminghamParams, riskLevel: 'faible' | 'modere' | 'eleve'): string[] {
        const recs: string[] = [];

        if (riskLevel === 'faible') {
            recs.push("Continuez vos bonnes habitudes pour maintenir ce risque faible.");
            recs.push("Pratiquez 30 min d'activité physique par jour.");
        } else if (riskLevel === 'modere') {
            recs.push("Votre risque est modéré. Des changements de mode de vie peuvent faire une grande différence.");
            if (params.systolicBP >= 130) recs.push("Réduisez votre consommation de sel (< 5g par jour) pour abaisser votre tension.");
        } else {
            recs.push("Votre risque est élevé. Un suivi médical régulier est essentiel.");
            if (params.smoker) recs.push("L'arrêt du tabac est la priorité absolue pour réduire ce risque massivement.");
            if (params.systolicBP >= 140) recs.push("Prenez impérativement vos traitements antihypertenseurs et consultez votre médecin.");
        }

        if (params.totalCholesterol >= 200 || params.hdlCholesterol < 40) {
            recs.push("Privilégiez les graisses saines (huile d'olive, avocats) pour améliorer votre profil lipidique.");
        }

        return recs;
    }
}
