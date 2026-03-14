export interface BreastCancerRiskParams {
    age: number; // Années
    imc: number; // kg/m²
    menarchePrecoce: boolean; // 1 si <= 12 ans
    grossesseTardive: boolean; // 1 si >= 30 ans ou nullipare
    nombreParent1deg: number; // 0, 1 ou 2
    biopsie: boolean; // 1 si antécédent
    allaitementCourt: boolean; // 1 si < 6 mois
    contraceptionLongue: boolean; // 1 si > 5 ans
}

export interface BreastCancerRiskResult {
    scoreZ: number;
    probabilityRaw: number; // 0.0 to 1.0
    probabilityPercent: string; // e.g. "9.2"
    riskLevel: 'faible' | 'modere' | 'eleve';
    recommendations: string[];
}

export class CancerRiskService {
    // Coefficients initiaux (VITALIA BREAST RISK SCORE – Version 1.0)
    private static readonly B0 = -7.80;
    private static readonly B_AGE = 0.065;
    private static readonly B_IMC = 0.035;
    private static readonly B_MENARCHE_PRECOCE = 0.40;
    private static readonly B_GROSSESSE_TARDIVE = 0.55;
    private static readonly B_ATCD_1DEG = 0.90;
    private static readonly B_BIOPSIE = 0.75;
    private static readonly B_ALLAITEMENT_COURT = 0.30;
    private static readonly B_CONTRACEPTION = 0.25;

    public static calculateRisk(params: BreastCancerRiskParams): BreastCancerRiskResult {
        // Calculation
        let z = this.B0;
        z += this.B_AGE * params.age;
        z += this.B_IMC * params.imc;
        z += this.B_MENARCHE_PRECOCE * (params.menarchePrecoce ? 1 : 0);
        z += this.B_GROSSESSE_TARDIVE * (params.grossesseTardive ? 1 : 0);
        z += this.B_ATCD_1DEG * params.nombreParent1deg;
        z += this.B_BIOPSIE * (params.biopsie ? 1 : 0);
        z += this.B_ALLAITEMENT_COURT * (params.allaitementCourt ? 1 : 0);
        z += this.B_CONTRACEPTION * (params.contraceptionLongue ? 1 : 0);

        // Probability p = 1 / (1 + e^(-Z))
        const p = 1 / (1 + Math.exp(-z));

        // Evaluate Risk Level
        let riskLevel: 'faible' | 'modere' | 'eleve';
        let recommendations: string[] = [];

        if (p < 0.01) {
            riskLevel = 'faible';
            recommendations = [
                "Dépistage standard selon âge.",
                "Poursuivre l'auto-examen régulier."
            ];
        } else if (p >= 0.01 && p < 0.03) {
            riskLevel = 'modere';
            recommendations = [
                "Mammographie anticipée recommandée.",
                "Suivi clinique rapproché par un professionnel."
            ];
        } else {
            riskLevel = 'eleve';
            recommendations = [
                "Orientation vers clinique spécialisée.",
                "Imagerie diagnostique complémentaire requise.",
                "Avis génétique potentiel."
            ];
        }

        return {
            scoreZ: Math.round(z * 100) / 100, // arrondie à 2 décimales pour l'affichage si besoin
            probabilityRaw: p,
            probabilityPercent: (p * 100).toFixed(1),
            riskLevel,
            recommendations
        };
    }
}
