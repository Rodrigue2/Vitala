// Système de Score de Santé Physique – Vitalia
// Formule par tranche d'âge basée sur:
// 60% Examen clinique | 25% Dépistages | 15% Conseils

export interface PhysicalScoreResult {
    score: number;           // 0-100
    label: string;           // Normal / Surveillance / Risque
    color: string;           // hex
    alertRouge: boolean;     // alerte critique
    details: { field: string; penalty: number; reason: string }[];
}

/** 
 * Map response to Normal/Anomalie/Missing
 */
const isNormal = (val: string | string[] | undefined): boolean => {
    if (!val) return false;
    const v = Array.isArray(val) ? val[0] : val;
    const vl = v?.toLowerCase() || '';
    return (
        vl.includes('normal') || vl.includes('ok') || vl.includes('fait')
        || vl.includes('normale') || vl.includes('bon')
    );
};

const isAnomal = (val: string | string[] | undefined): boolean => {
    if (!val) return false;
    const v = Array.isArray(val) ? val[0] : val;
    const vl = v?.toLowerCase() || '';
    return (
        vl.includes('anormal') || vl.includes('retard') || vl.includes('problème')
        || vl.includes('carie') || vl.includes('suivi') || vl.includes('non')
        || vl.includes('faible')
    );
};

const penalty = (
    details: { field: string; penalty: number; reason: string }[],
    field: string,
    pts: number,
    reason: string
) => {
    details.push({ field, penalty: pts, reason });
    return pts;
};

// ────────────────────────────────────────────────────────
// 👶 0–1 an
// ────────────────────────────────────────────────────────
const score0to1 = (
    r: Record<string, any>,
    advice: string[]
): PhysicalScoreResult => {
    const details: { field: string; penalty: number; reason: string }[] = [];
    let deduction = 0;
    let alertRouge = false;

    if (isAnomal(r['muscles'])) deduction += penalty(details, 'Réflexes & tonus', 20, 'Tonus anormal');
    if (isAnomal(r['vision'])) deduction += penalty(details, 'Vision', 15, 'Vision anormale');
    if (isAnomal(r['audition'])) deduction += penalty(details, 'Audition', 15, 'Audition anormale');
    if (!isNormal(r['drepanocytose'])) deduction += penalty(details, 'Dépistage drépanocytose', 15, 'Dépistage non fait');
    if (!r['autres']) deduction += penalty(details, 'Autres examens', 10, 'Examen critique manquant');

    // Conseils : -5 par conseil manquant (max 3)
    const expectedAdvice = 3;
    const validAdvice = Array.isArray(advice) ? Math.min(expectedAdvice, advice.length) : 0;
    const missingAdvice = Math.max(0, expectedAdvice - validAdvice);
    if (missingAdvice > 0) deduction += penalty(details, 'Conseils', missingAdvice * 5, `${missingAdvice} conseil(s) non validé(s)`);

    if (isAnomal(r['muscles']) && isAnomal(r['vision'])) alertRouge = true;

    const score = Math.max(0, 100 - deduction);
    return buildResult(score, details, alertRouge);
};

// ────────────────────────────────────────────────────────
// 👶 1–2 ans
// ────────────────────────────────────────────────────────
const score1to2 = (
    r: Record<string, any>,
    advice: string[],
    vaccinsAJour: boolean
): PhysicalScoreResult => {
    const details: { field: string; penalty: number; reason: string }[] = [];
    let deduction = 0;
    let alertRouge = false;

    const motoAnormal = isAnomal(r['motricite']);
    const langAnormal = isAnomal(r['langage']);

    if (motoAnormal) deduction += penalty(details, 'Motricité', 25, 'Motricité anormale');
    if (langAnormal) deduction += penalty(details, 'Langage', 20, 'Retard de langage');
    if (isAnomal(r['dentition'])) deduction += penalty(details, 'Dentition', 10, 'Problème dentition');
    if (isAnomal(r['nutrition'])) deduction += penalty(details, 'Nutrition', 20, 'Suivi nutrition nécessaire');
    if (!vaccinsAJour) deduction += penalty(details, 'Vaccins', 10, 'Vaccins non à jour');

    const expectedAdvice = 3;
    const validAdvice = Array.isArray(advice) ? Math.min(expectedAdvice, advice.length) : 0;
    const missingAdvice = Math.max(0, expectedAdvice - validAdvice);
    if (missingAdvice > 0) deduction += penalty(details, 'Conseils', missingAdvice * 5, `${missingAdvice} conseil(s) non validé(s)`);

    if (motoAnormal && langAnormal) alertRouge = true;

    return buildResult(Math.max(0, 100 - deduction), details, alertRouge);
};

// ────────────────────────────────────────────────────────
// 🧒 2–5 ans — with IMC Z-score
// ────────────────────────────────────────────────────────
const score2to5 = (
    r: Record<string, any>,
    advice: string[],
    imcZ: number
): PhysicalScoreResult => {
    const details: { field: string; penalty: number; reason: string }[] = [];
    let deduction = 0;
    let alertRouge = false;

    if (isAnomal(r['posture'])) deduction += penalty(details, 'Posture/Motricité', 20, 'Posture anormale');
    if (isAnomal(r['vue'])) deduction += penalty(details, 'Vue', 15, 'Vue anormale');
    if (isAnomal(r['audition'])) deduction += penalty(details, 'Audition', 15, 'Audition anormale');
    if (isAnomal(r['dentition'])) deduction += penalty(details, 'Dentition', 15, 'Caries / Problème dentaire');

    // IMC OMS Z-score
    if (Math.abs(imcZ) > 2) {
        deduction += penalty(details, 'IMC OMS', 15, `IMC hors normes (Z=${imcZ.toFixed(1)})`);
        if (Math.abs(imcZ) > 3) alertRouge = true;
    } else if (Math.abs(imcZ) > 1) {
        deduction += penalty(details, 'IMC OMS', 5, `IMC limite (Z=${imcZ.toFixed(1)})`);
    }

    const expectedAdvice = 3;
    const validAdvice = Array.isArray(advice) ? Math.min(expectedAdvice, advice.length) : 0;
    const missingAdvice = Math.max(0, expectedAdvice - validAdvice);
    if (missingAdvice > 0) deduction += penalty(details, 'Conseils', missingAdvice * 5, `${missingAdvice} conseil(s) non validé(s)`);

    return buildResult(Math.max(0, 100 - deduction), details, alertRouge);
};

// ────────────────────────────────────────────────────────
// 🧒 6–10 ans — with TA percentile
// ────────────────────────────────────────────────────────
const score6to10 = (
    r: Record<string, any>,
    advice: string[],
    imcZ: number,
    taPercentile: number  // 0-100
): PhysicalScoreResult => {
    const details: { field: string; penalty: number; reason: string }[] = [];
    let deduction = 0;
    let alertRouge = false;

    // TA
    if (taPercentile > 95) {
        deduction += penalty(details, 'Tension artérielle', 15, `TA > 95e percentile (${taPercentile})`);
        alertRouge = true;
    } else if (taPercentile > 90) {
        deduction += penalty(details, 'Tension artérielle', 5, `TA 90-95e percentile (${taPercentile})`);
    }

    if (isAnomal(r['scoliose'])) deduction += penalty(details, 'Scoliose', 15, 'Scoliose anormale');
    if (isAnomal(r['vision'])) deduction += penalty(details, 'Vision', 15, 'Vision anormale');
    if (isAnomal(r['audition'])) deduction += penalty(details, 'Audition', 10, 'Audition anormale');
    if (isAnomal(r['dentition'])) deduction += penalty(details, 'Dentition', 10, 'Caries / Problème dentaire');

    // IMC OMS
    if (Math.abs(imcZ) > 2) {
        deduction += penalty(details, 'IMC OMS', 15, `IMC hors normes (Z=${imcZ.toFixed(1)})`);
    } else if (Math.abs(imcZ) > 1) {
        deduction += penalty(details, 'IMC OMS', 5, `IMC limite (Z=${imcZ.toFixed(1)})`);
    }

    const expectedAdvice = 4;
    const validAdvice = Array.isArray(advice) ? Math.min(expectedAdvice, advice.length) : 0;
    const missingAdvice = Math.max(0, expectedAdvice - validAdvice);
    if (missingAdvice > 0) deduction += penalty(details, 'Conseils', missingAdvice * 2.5, `${missingAdvice} conseil(s) non validé(s)`);

    return buildResult(Math.max(0, 100 - deduction), details, alertRouge);
};

// ────────────────────────────────────────────────────────
// 👦 11–15 ans
// ────────────────────────────────────────────────────────
const score11to15 = (
    r: Record<string, any>,
    advice: string[],
    imcZ: number,
    taPercentile: number,
    expectedTannerMin: number,  // minimum expected tanner stage for age
    tannerStage: number          // observed tanner stage
): PhysicalScoreResult => {
    const details: { field: string; penalty: number; reason: string }[] = [];
    let deduction = 0;
    let alertRouge = false;

    // TA
    if (taPercentile > 95) {
        deduction += penalty(details, 'Tension artérielle', 10, `TA > 95e percentile`);
        alertRouge = true;
    } else if (taPercentile > 90) {
        deduction += penalty(details, 'Tension artérielle', 5, `TA élevée`);
    }

    // Tanner
    if (tannerStage > 0 && expectedTannerMin > 0) {
        if (tannerStage < expectedTannerMin - 1) {
            deduction += penalty(details, 'Puberté (Tanner)', 20, `Retard significatif (stade ${tannerStage} attendu ≥${expectedTannerMin})`);
            alertRouge = true;
        } else if (tannerStage < expectedTannerMin) {
            deduction += penalty(details, 'Puberté (Tanner)', 10, `Léger retard pubertaire`);
        }
    } else if (isAnomal(r['puberte'])) {
        deduction += penalty(details, 'Puberté', 20, 'Retard pubertaire signalé');
    }

    if (isAnomal(r['scoliose'])) deduction += penalty(details, 'Scoliose', 10, 'Scoliose anormale');
    if (isAnomal(r['vision'])) deduction += penalty(details, 'Vision', 10, 'Vision anormale');
    if (isAnomal(r['audition'])) deduction += penalty(details, 'Audition', 10, 'Audition anormale');
    if (isAnomal(r['psy'])) deduction += penalty(details, 'Psychologique', 15, 'Dépistage positif');

    // IMC
    if (Math.abs(imcZ) > 2) {
        deduction += penalty(details, 'IMC OMS', 10, `IMC hors normes (Z=${imcZ.toFixed(1)})`);
    } else if (Math.abs(imcZ) > 1) {
        deduction += penalty(details, 'IMC OMS', 5, `IMC limite`);
    }

    const expectedAdvice = 4;
    const validAdvice = Array.isArray(advice) ? Math.min(expectedAdvice, advice.length) : 0;
    const missingAdvice = Math.max(0, expectedAdvice - validAdvice);
    if (missingAdvice > 0) deduction += penalty(details, 'Conseils', missingAdvice * 1.25, `${missingAdvice} conseil(s) non validé(s)`);

    return buildResult(Math.max(0, 100 - deduction), details, alertRouge);
};

// ────────────────────────────────────────────────────────
// BUILDER HELPER
// ────────────────────────────────────────────────────────
const buildResult = (
    score: number,
    details: { field: string; penalty: number; reason: string }[],
    alertRouge: boolean
): PhysicalScoreResult => {
    let label = 'Normal';
    let color = '#10B981';
    if (score < 70) { label = 'Risque'; color = '#EF4444'; }
    else if (score < 85) { label = 'Surveillance'; color = '#F59E0B'; }

    return { score: Math.round(score), label, color, alertRouge, details };
};

// ────────────────────────────────────────────────────────
// PUBLIC API: computePhysicalScore
// ────────────────────────────────────────────────────────
export const computePhysicalScore = (params: {
    responses: Record<string, any>;
    advice: string[];
    ageMonths: number;
    imcZ?: number;
    taPercentile?: number;    // estimated or raw, 0-100
    tannerStage?: number;
    vaccinsAJour?: boolean;
}): PhysicalScoreResult => {
    const { responses: r, advice, ageMonths, imcZ = 0, taPercentile = 0, tannerStage = 0, vaccinsAJour = true } = params;

    // Tanner minimums by age (approximation)
    const expectedTannerMin = ageMonths >= 132 ? 2 : ageMonths >= 120 ? 1 : 0; // 11ans=2, 10ans=1

    if (ageMonths < 12) return score0to1(r, advice);
    if (ageMonths < 24) return score1to2(r, advice, vaccinsAJour);
    if (ageMonths < 60) return score2to5(r, advice, imcZ);
    if (ageMonths < 120) return score6to10(r, advice, imcZ, taPercentile);
    return score11to15(r, advice, imcZ, taPercentile, expectedTannerMin, tannerStage);
};

/**
 * Parse systolic TA from string "120/80" and estimate percentile (simplified)
 * Under the 90th percentile threshold for pediatrics
 */
export const estimateTAPercentile = (taStr: string, ageMonths: number): number => {
    if (!taStr) return 50;
    const match = taStr.match(/(\d+)/);
    if (!match) return 50;
    const sys = parseInt(match[1]);

    // Approximate thresholds: 90th perc sys BP by age group
    const p90 = ageMonths < 60 ? 104 : ageMonths < 84 ? 109 : ageMonths < 108 ? 113 : ageMonths < 132 ? 117 : 120;
    const p95 = p90 + 5;

    if (sys >= p95) return 97;
    if (sys >= p90) return 92;
    return 50;
};
