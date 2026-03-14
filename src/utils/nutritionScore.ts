// Système de Score de Nutrition et Hygiène de Vie – Vitalia
// Références OMS / pédiatriques

export interface NutritionScoreResult {
    score: number;         // 0-100
    label: string;
    color: string;
    components: { label: string; value: number; weight: number }[];
}

// IMC percentile → points
const imcPercentilePoints = (imcZ: number): number => {
    const absZ = Math.abs(imcZ);
    if (absZ <= 1) return 100;
    if (absZ <= 2) return 70;
    if (absZ <= 3) return 40;
    return 10;
};

// Z-score poids → points
const zPoidsPoints = (zPoids: number): number => {
    const absZ = Math.abs(zPoids);
    if (absZ <= 1) return 100;
    if (absZ <= 2) return 70;
    if (absZ <= 3) return 40;
    return 10;
};

// Hydratation textInput → points
const hydratationPoints = (hydStr: string | undefined, minGlass: number = 4): number => {
    if (!hydStr) return 60;
    const v = parseFloat(hydStr);
    if (isNaN(v)) {
        // From status checkbox
        const vl = (hydStr as string).toLowerCase();
        if (vl.includes('insuffisant') || vl.includes('non')) return 30;
        return 100;
    }
    if (v >= minGlass) return 100;
    if (v >= Math.max(2, minGlass - 2)) return 60;
    return 30;
};

const isGivenChoice = (val: string | string[] | undefined, keyword: string): boolean => {
    if (!val) return false;
    const v = Array.isArray(val) ? val.join(' ') : val;
    return v.toLowerCase().includes(keyword.toLowerCase());
};

// ─────────────────────────────────────────────
// 👶 0–6 mois
// Formula: 0.6 × A + 0.4 × P
// ─────────────────────────────────────────────
const score0to6 = (r: Record<string, any>, imcZ: number, zPoids: number): NutritionScoreResult => {
    // A = mode alimentation
    let A = 70;
    const modeAlim = (r['mode_alim'] || '').toLowerCase();
    if (modeAlim.includes('allaitement') || modeAlim.includes('maternel')) A = 100;
    else if (modeAlim.includes('lait infantile') || modeAlim.includes('infantile')) A = 85;
    else if (modeAlim.includes('mixte')) A = 70;
    else if (r['prise_alim'] && isGivenChoice(r['prise_alim'], 'difficultés')) A = 40;

    const P = zPoidsPoints(zPoids);
    const score = Math.round(0.6 * A + 0.4 * P);

    return buildNutritionResult(score, [
        { label: 'Mode alim.', value: A, weight: 0.6 },
        { label: 'Z-score poids', value: P, weight: 0.4 },
    ]);
};

// ─────────────────────────────────────────────
// 👶 6–12 mois
// Formula: 0.4 × D + 0.2 × S + 0.4 × P
// ─────────────────────────────────────────────
const score6to12 = (r: Record<string, any>, imcZ: number, zPoids: number): NutritionScoreResult => {
    // D = diversification
    let D = 75;
    if (isGivenChoice(r['aliments_solides'], 'fait')) D = 100;
    else if (!r['aliments_solides']) D = 40;

    // repas jour
    const repas = parseFloat(r['repas_jour'] || '0');
    if (repas >= 3) D = Math.min(100, D + 0);
    else if (repas === 0) D = 40;

    // S = sucre/sel évités
    let S = 70;
    const evitement = (r['evitement'] || '').toLowerCase();
    if (evitement.includes('sucre') && evitement.includes('sel')) S = 100;
    else if (evitement.includes('sucre') || evitement.includes('sel')) S = 70;
    else S = 30;

    const P = zPoidsPoints(zPoids);
    const score = Math.round(0.4 * D + 0.2 * S + 0.4 * P);

    return buildNutritionResult(score, [
        { label: 'Diversification', value: D, weight: 0.4 },
        { label: 'Sucre/Sel', value: S, weight: 0.2 },
        { label: 'Z-score poids', value: P, weight: 0.4 },
    ]);
};

// ─────────────────────────────────────────────
// 👶 1–3 ans
// Formula: 0.4 × E + 0.2 × H + 0.4 × IMC
// ─────────────────────────────────────────────
const score1to3 = (r: Record<string, any>, imcZ: number): NutritionScoreResult => {
    // E = équilibre (appétit)
    let E = 70;
    if (isGivenChoice(r['appetit'], 'satisfaisant')) E = 100;
    else if (isGivenChoice(r['appetit'], 'sélectivité') || isGivenChoice(r['appetit'], 'selectivite')) E = 40;

    // H = hydratation
    const H = isGivenChoice(r['hydratation_statut'], '≥') || isGivenChoice(r['hydratation_statut'], 'oui')
        ? 100 : hydratationPoints(r['hydratation'], 4);

    const IMC = imcPercentilePoints(imcZ);
    const score = Math.round(0.4 * E + 0.2 * H + 0.4 * IMC);

    return buildNutritionResult(score, [
        { label: 'Équilibre alim.', value: E, weight: 0.4 },
        { label: 'Hydratation', value: H, weight: 0.2 },
        { label: 'IMC OMS', value: IMC, weight: 0.4 },
    ]);
};

// ─────────────────────────────────────────────
// 👦 3–6 ans
// Formula: 0.35 × A + 0.2 × S + 0.15 × H + 0.3 × IMC
// ─────────────────────────────────────────────
const score3to6 = (r: Record<string, any>, imcZ: number): NutritionScoreResult => {
    // A = assiette (approximated from hydratation status)
    const A = isGivenChoice(r['hydratation_statut'], '≥') ? 85 : 60;

    // S = limitation sucreries (no direct field; default to neutral)
    const S = 70;

    const H = hydratationPoints(r['hydratation'], 5);
    const IMC = imcPercentilePoints(imcZ);
    const score = Math.round(0.35 * A + 0.2 * S + 0.15 * H + 0.3 * IMC);

    return buildNutritionResult(score, [
        { label: 'Assiette équil.', value: A, weight: 0.35 },
        { label: 'Sucreries', value: S, weight: 0.2 },
        { label: 'Hydratation', value: H, weight: 0.15 },
        { label: 'IMC OMS', value: IMC, weight: 0.3 },
    ]);
};

// ─────────────────────────────────────────────
// 👦 6–10 ans
// Formula: 0.25 × PD + 0.3 × E + 0.15 × H + 0.3 × IMC
// ─────────────────────────────────────────────
const score6to10 = (r: Record<string, any>, imcZ: number): NutritionScoreResult => {
    // PD = petit-déjeuner (default OK for school age)
    const PD = 80;

    // E = statut pondéral
    let E = 70;
    const statutPoids = (r['statut_poids'] || '').toLowerCase();
    if (statutPoids.includes('normal')) E = 100;
    else if (statutPoids.includes('surpoids')) E = 50;
    else if (statutPoids.includes('obésité') || statutPoids.includes('obesite')) E = 30;
    else if (statutPoids.includes('maigreur')) E = 30;

    const H = hydratationPoints(r['hydratation'], 6);
    const IMC = imcPercentilePoints(imcZ);
    const score = Math.round(0.25 * PD + 0.3 * E + 0.15 * H + 0.3 * IMC);

    return buildNutritionResult(score, [
        { label: 'Petit-déjeuner', value: PD, weight: 0.25 },
        { label: 'Équilibre alim.', value: E, weight: 0.3 },
        { label: 'Hydratation', value: H, weight: 0.15 },
        { label: 'IMC OMS', value: IMC, weight: 0.3 },
    ]);
};

// ─────────────────────────────────────────────
// 🧑 10–15 ans
// Formula: 0.3 × Q + 0.2 × S + 0.15 × H + 0.35 × IMC
// ─────────────────────────────────────────────
const score10to15 = (r: Record<string, any>, imcZ: number): NutritionScoreResult => {
    // Q = qualité macronutriments
    let Q = 70;
    const harmonie = (r['harmonie'] || '').toLowerCase();
    if (harmonie.includes('harmonieuse') || harmonie.includes('harmonieux')) Q = 100;
    else if (harmonie.includes('déséquilibre') || harmonie.includes('desequilibre')) Q = 40;

    // S = sodas (default moderate)
    const S = 70;

    const H = hydratationPoints(r['hydratation'], 7);
    const IMC = imcPercentilePoints(imcZ);
    const score = Math.round(0.3 * Q + 0.2 * S + 0.15 * H + 0.35 * IMC);

    return buildNutritionResult(score, [
        { label: 'Qualité macronut.', value: Q, weight: 0.3 },
        { label: 'Sodas/Snacks', value: S, weight: 0.2 },
        { label: 'Hydratation', value: H, weight: 0.15 },
        { label: 'IMC OMS', value: IMC, weight: 0.35 },
    ]);
};

// ─────────────────────────────────────────────
// HELPER
// ─────────────────────────────────────────────
const buildNutritionResult = (
    score: number,
    components: { label: string; value: number; weight: number }[]
): NutritionScoreResult => {
    const s = Math.max(0, Math.min(100, score));
    let label = 'Nutrition optimale';
    let color = '#10B981';
    if (s < 50) { label = 'Intervention nécessaire'; color = '#EF4444'; }
    else if (s < 70) { label = 'Risque nutritionnel modéré'; color = '#F97316'; }
    else if (s < 85) { label = 'Bon équilibre'; color = '#F59E0B'; }
    return { score: s, label, color, components };
};

// ─────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────
export const computeNutritionScore = (params: {
    responses: Record<string, any>;
    ageMonths: number;
    imcZ: number;
    zPoids: number;
}): NutritionScoreResult => {
    const { responses: r, ageMonths: m, imcZ, zPoids } = params;
    if (m < 6) return score0to6(r, imcZ, zPoids);
    if (m < 12) return score6to12(r, imcZ, zPoids);
    if (m < 36) return score1to3(r, imcZ);
    if (m < 72) return score3to6(r, imcZ);
    if (m < 120) return score6to10(r, imcZ);
    return score10to15(r, imcZ);
};
