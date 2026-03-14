
export type RepasType = 'petit-déjeuner sucré' | 'petit-déjeuner protéiné' | 'petit-déjeuner mixte' | 'petit-déjeuner non pris' |
    'déjeuner/dîner riche en glucides simples' | 'repas équilibré' | 'repas riche en fibres' | 'repas frit/gras' | 'repas non pris';

export type PortionSize = 'normale' | 'grande' | 'très grande';

export type BoissonType = 'eau' | 'thé/café sans sucre' | 'jus naturel' | 'soda 33cl' | 'soda 50cl';

export type BoissonTaille = 'petite' | 'moyenne' | 'grande'; // Deprecated in favor of direct boisson types but kept for compat

export type ActiviteApresRepas = 'marche 15-20 min' | 'activité modérée 30 min' | 'repos';

export type HeureRepasPD = '<8h' | '8-10h' | '>10h';
export type HeureRepasDEJ = '<13h' | '13-15h' | '>15h';
export type HeureRepasDIN = '<19h' | '19-21h' | '>21h';
export type HeureRepasType = HeureRepasPD | HeureRepasDEJ | HeureRepasDIN;

export interface MealProgram {
    title: string;
    desc: string;
    cg: number;
    points: number;
    impact: string;
    f: number; // Fibres (g)
    p: number; // Protéines (g)
    g: number; // Graisses saines (g)
    l: 0 | 1;  // Légumes
    t: 0 | 1 | 2; // Transformation (0: naturel, 1: modérée, 2: frit/transformé)
    s: 0 | 1;  // Sucre ajouté / ultra-transformé
}

export const MEAL_PROGRAMS: Record<string, MealProgram> = {
    // Petit-déjeuner
    'Bouillie de mil + œuf bouilli + papaye': { title: 'Bouillie de mil + œuf bouilli + papaye', desc: 'énergie stable, amélioration sensibilité à l’insuline', cg: 12, points: 0, impact: 'faible', f: 4, p: 12, g: 6, l: 0, t: 1, s: 0 },
    'Pain complet + avocat + sardine': { title: 'Pain complet + avocat + sardine', desc: 'très faible pic, protège le cœur', cg: 10, points: 0, impact: 'faible', f: 6, p: 18, g: 12, l: 0, t: 0, s: 0 },
    'Yaourt nature + avoine + arachides': { title: 'Yaourt nature + avoine + arachides', desc: 'glycémie stable, meilleure digestion', cg: 12, points: 0, impact: 'faible', f: 5, p: 14, g: 10, l: 0, t: 0, s: 0 },
    'Bouillie de maïs peu sucrée + œuf': { title: 'Bouillie de maïs peu sucrée + œuf', desc: 'énergie durable', cg: 20, points: 1, impact: 'modérée', f: 3, p: 10, g: 5, l: 0, t: 1, s: 1 },
    'Attiéké petit bol + poisson grillé': { title: 'Attiéké petit bol + poisson grillé', desc: 'élévation progressive, bon apport protéique', cg: 20, points: 1, impact: 'modérée', f: 2, p: 25, g: 8, l: 1, t: 0, s: 0 },
    'Pain complet + omelette + tomate': { title: 'Pain complet + omelette + tomate', desc: 'stable, contrôle de l’appétit', cg: 12, points: 0, impact: 'faible', f: 5, p: 15, g: 9, l: 1, t: 1, s: 0 },
    'Fromage + fruit peu sucré + arachides': { title: 'Fromage + fruit peu sucré + arachides', desc: 'très stable, réduit les fringales', cg: 10, points: 0, impact: 'faible', f: 4, p: 12, g: 15, l: 0, t: 0, s: 0 },
    'Bouillie de sorgho + yaourt': { title: 'Bouillie de sorgho + yaourt', desc: 'progressif, améliore microbiote', cg: 16, points: 1, impact: 'faible à modérée', f: 5, p: 10, g: 4, l: 0, t: 1, s: 0 },
    'Omelette + avocat': { title: 'Omelette + avocat', desc: 'quasi nul, favorise perte de poids', cg: 5, points: -1, impact: 'très faible', f: 6, p: 15, g: 20, l: 0, t: 0, s: 0 },
    'Pain complet + thon + concombre': { title: 'Pain complet + thon + concombre', desc: 'stable, réduit le risque cardiovasculaire', cg: 12, points: 0, impact: 'faible', f: 5, p: 18, g: 4, l: 1, t: 0, s: 0 },

    // Déjeuner
    'Foutou igname + sauce aubergine + poisson': { title: 'Foutou igname + sauce aubergine + poisson', desc: 'fibres ralentissent absorption du sucre', cg: 20, points: 1, impact: 'modérée', f: 8, p: 25, g: 10, l: 1, t: 1, s: 0 },
    'Riz gras + poulet grillé + légumes': { title: 'Riz gras + poulet grillé + légumes', desc: 'protéines limitent pic glycémique', cg: 25, points: 2, impact: 'modérée à élevée', f: 4, p: 28, g: 15, l: 1, t: 2, s: 0 },
    'Attiéké + poisson braisé + salade': { title: 'Attiéké + poisson braisé + salade', desc: 'riche en oméga-3', cg: 20, points: 1, impact: 'modérée', f: 5, p: 30, g: 12, l: 1, t: 0, s: 0 },
    'Riz + sauce arachide + viande maigre': { title: 'Riz + sauce arachide + viande maigre', desc: 'énergie durable', cg: 20, points: 1, impact: 'modérée', f: 4, p: 26, g: 18, l: 0, t: 1, s: 0 },
    'Garba (portion modérée)': { title: 'Garba (portion modérée)', desc: 'protéines stabilisent glycémie', cg: 22, points: 1, impact: 'modérée', f: 2, p: 22, g: 15, l: 0, t: 2, s: 1 },
    'Riz + sauce graine + poisson': { title: 'Riz + sauce graine + poisson', desc: 'ralentit absorption du glucose', cg: 20, points: 1, impact: 'modérée', f: 3, p: 25, g: 22, l: 0, t: 1, s: 0 },
    'Thieboudienne (riz poisson légumes)': { title: 'Thieboudienne (riz poisson légumes)', desc: 'repas équilibré', cg: 20, points: 1, impact: 'modérée', f: 6, p: 25, g: 15, l: 1, t: 1, s: 0 },
    'Foutou banane + sauce légume + poisson': { title: 'Foutou banane + sauce légume + poisson', desc: 'fibres favorisent contrôle glycémique', cg: 20, points: 1, impact: 'modérée', f: 9, p: 25, g: 8, l: 1, t: 1, s: 0 },
    'Attiéké + poulet braisé + crudités': { title: 'Attiéké + poulet braisé + crudités', desc: 'digestion lente', cg: 18, points: 1, impact: 'modérée', f: 5, p: 28, g: 10, l: 1, t: 0, s: 0 },
    'Riz + sauce tomate + poisson': { title: 'Riz + sauce tomate + poisson', desc: 'bon équilibre nutritionnel', cg: 20, points: 1, impact: 'modérée', f: 3, p: 25, g: 8, l: 0, t: 1, s: 0 },
    'Riz + sauce gombo + viande': { title: 'Riz + sauce gombo + viande', desc: 'fibres du gombo stabilisent glycémie', cg: 20, points: 1, impact: 'modérée', f: 10, p: 25, g: 12, l: 1, t: 1, s: 0 },
    'Foutou + sauce arachide + poisson': { title: 'Foutou + sauce arachide + poisson', desc: 'énergie prolongée', cg: 26, points: 2, impact: 'modérée à élevée', f: 5, p: 25, g: 20, l: 0, t: 1, s: 0 },
    'Riz + poisson grillé + légumes': { title: 'Riz + poisson grillé + légumes', desc: 'protège le cœur', cg: 18, points: 1, impact: 'modérée', f: 5, p: 25, g: 7, l: 1, t: 0, s: 0 },
    'Attiéké + œufs + salade': { title: 'Attiéké + œufs + salade', desc: 'bon contrôle glycémique', cg: 18, points: 1, impact: 'modérée', f: 5, p: 18, g: 12, l: 1, t: 0, s: 0 },
    'Riz gras + poisson + salade': { title: 'Riz gras + poisson + salade', desc: 'limiter les portions', cg: 25, points: 2, impact: 'modérée à élevée', f: 4, p: 25, g: 18, l: 1, t: 2, s: 0 },

    // Dîner
    'Salade + poisson grillé': { title: 'Salade + poisson grillé', desc: 'évite hyperglycémie nocturne', cg: 8, points: -1, impact: 'faible', f: 8, p: 28, g: 10, l: 1, t: 0, s: 0 },
    'Omelette légumes + salade': { title: 'Omelette légumes + salade', desc: 'favorise perte de poids', cg: 5, points: -1, impact: 'très faible', f: 7, p: 15, g: 12, l: 1, t: 0, s: 0 },
    'Salade avocat + poulet grillé': { title: 'Salade avocat + poulet grillé', desc: 'protège système cardiovasculaire', cg: 6, points: -1, impact: 'très faible', f: 10, p: 25, g: 15, l: 1, t: 0, s: 0 },
    'Poisson grillé + légumes sautés': { title: 'Poisson grillé + légumes sautés', desc: 'bon contrôle glycémique', cg: 5, points: -1, impact: 'très faible', f: 9, p: 25, g: 8, l: 1, t: 0, s: 0 },
    'Petite portion foutou + sauce légumes': { title: 'Petite portion foutou + sauce légumes', desc: 'repas équilibré', cg: 15, points: 0, impact: 'modérée', f: 7, p: 10, g: 5, l: 1, t: 1, s: 0 },
    'Salade tomate concombre + thon': { title: 'Salade tomate concombre + thon', desc: 'améliore digestion', cg: 5, points: -1, impact: 'très faible', f: 6, p: 22, g: 4, l: 1, t: 0, s: 0 },
    'Poulet grillé + légumes vapeur': { title: 'Poulet grillé + légumes vapeur', desc: 'contrôle glycémique optimal', cg: 4, points: -1, impact: 'très faible', f: 8, p: 28, g: 6, l: 1, t: 0, s: 0 },
    'Poisson braisé + salade verte': { title: 'Poisson braisé + salade verte', desc: 'réduit risque cardiovasculaire', cg: 5, points: -1, impact: 'très faible', f: 6, p: 28, g: 10, l: 1, t: 0, s: 0 },
    'Omelette + légumes': { title: 'Omelette + légumes', desc: 'stabilise glycémie nocturne', cg: 4, points: -1, impact: 'très faible', f: 6, p: 15, g: 10, l: 1, t: 0, s: 0 },
    'Salade composée + fromage': { title: 'Salade composée + fromage', desc: 'rassasiant', cg: 10, points: 0, impact: 'faible', f: 7, p: 12, g: 15, l: 1, t: 0, s: 0 },

    // Collations
    'Yaourt nature + arachides': { title: 'Yaourt nature + arachides', desc: 'Collations saines', cg: 8, points: 0, impact: 'faible', f: 2, p: 12, g: 15, l: 0, t: 0, s: 0 },
    'Pomme + arachides': { title: 'Pomme + arachides', desc: 'Collations saines', cg: 9, points: 0, impact: 'faible', f: 5, p: 8, g: 12, l: 0, t: 0, s: 0 },
    'Papaye + yaourt': { title: 'Papaye + yaourt', desc: 'Collations saines', cg: 10, points: 0, impact: 'faible', f: 3, p: 10, g: 5, l: 0, t: 0, s: 0 },
    'Avocat + citron': { title: 'Avocat + citron', desc: 'Collations saines', cg: 3, points: -1, impact: 'très faible', f: 7, p: 3, g: 20, l: 0, t: 0, s: 0 },
    'Fromage + concombre': { title: 'Fromage + concombre', desc: 'Collations saines', cg: 4, points: -1, impact: 'très faible', f: 2, p: 10, g: 12, l: 1, t: 0, s: 0 },
    'Noix + fruit': { title: 'Noix + fruit', desc: 'Collations saines', cg: 8, points: 0, impact: 'faible', f: 4, p: 6, g: 18, l: 0, t: 0, s: 0 },
    'Yaourt + graines': { title: 'Yaourt + graines', desc: 'Collations saines', cg: 7, points: 0, impact: 'faible', f: 5, p: 12, g: 8, l: 0, t: 0, s: 0 },
    'Arachides grillées': { title: 'Arachides grillées', desc: 'Collations saines', cg: 5, points: -1, impact: 'très faible', f: 3, p: 10, g: 18, l: 0, t: 1, s: 0 },
    'Lait + noix': { title: 'Lait + noix', desc: 'Collations saines', cg: 8, points: 0, impact: 'faible', f: 2, p: 10, g: 15, l: 0, t: 0, s: 0 },
    'Fruit + fromage': { title: 'Fruit + fromage', desc: 'Collations saines', cg: 10, points: 0, impact: 'faible', f: 3, p: 10, g: 12, l: 0, t: 0, s: 0 },
    'Banane petite + arachides': { title: 'Banane petite + arachides', desc: 'Collations saines', cg: 18, points: 1, impact: 'modérée', f: 3, p: 8, g: 12, l: 0, t: 0, s: 0 },
    'Papaye + graines': { title: 'Papaye + graines', desc: 'Collations saines', cg: 10, points: 0, impact: 'faible', f: 4, p: 5, g: 10, l: 0, t: 0, s: 0 },
    'Yaourt + flocons d’avoine': { title: 'Yaourt + flocons d’avoine', desc: 'Collations saines', cg: 11, points: 0, impact: 'faible', f: 4, p: 12, g: 6, l: 0, t: 0, s: 0 },
    'Concombre + thon': { title: 'Concombre + thon', desc: 'Collations saines', cg: 4, points: -1, impact: 'très faible', f: 2, p: 18, g: 4, l: 1, t: 0, s: 0 },
    'Salade de fruits peu sucrés': { title: 'Salade de fruits peu sucrés', desc: 'Collations saines', cg: 16, points: 1, impact: 'modérée', f: 6, p: 2, g: 1, l: 0, t: 0, s: 0 }
};

export interface HabitImpactInput {
    mealContext: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation';
    repas_type: string;
    portion: PortionSize;
    boisson: BoissonType;
    boisson_taille?: BoissonTaille;
    activite_apres_repas: ActiviteApresRepas;
    heure_repas: string;
    imc: number;
    score_findrisc: number;
    prediabete: boolean;
    lastGlucose?: number; // G0 (g/L)
}

export interface OptimizationModule {
    id: string;
    priority: number; // 1: Low, 2: Medium, 3: High/Very High
    message: string;
    gain: string;
    icon: string;
}

export interface HabitImpactResult {
    cg_totale: number;
    points_totaux: number;
    score_stabilite: number; // Legacy score
    score_sante: number;    // New 0-100 score
    prediction_pic: number; // Predicted glucose peak (g/L)
    pic_status: 'excellent' | 'acceptable' | 'pic' | 'hyper';
    pic_label: string;
    statut: string;
    statutColor: string;
    impact_hba1c: string;
    message: string;
    gain_potentiel?: string;
    recommendations: OptimizationModule[];
}

export const calculateHabitImpact = (input: HabitImpactInput): HabitImpactResult => {
    let CG_repas = 0;
    let points_repas = 0;
    let f = 0, p = 0, g = 0, l = 0, t = 1, s = 0;

    // Check if it's a specific program
    const program = MEAL_PROGRAMS[input.repas_type];
    if (program) {
        CG_repas = program.cg;
        points_repas = program.points;
        f = program.f;
        p = program.p;
        g = program.g;
        l = program.l;
        t = program.t;
        s = program.s;
    } else {
        // Fallback with estimated defaults
        switch (input.repas_type) {
            case 'petit-déjeuner sucré': CG_repas = 26; points_repas = 3; f = 1; p = 5; g = 5; l = 0; t = 2; s = 1; break;
            case 'petit-déjeuner protéiné': CG_repas = 6; points_repas = 0; f = 2; p = 20; g = 12; l = 1; t = 0; s = 0; break;
            case 'petit-déjeuner mixte': CG_repas = 16; points_repas = 1; f = 4; p = 12; g = 8; l = 0; t = 1; s = 0; break;
            case 'déjeuner/dîner riche en glucides simples': CG_repas = 28; points_repas = 3; f = 2; p = 15; g = 10; l = 0; t = 2; s = 1; break;
            case 'repas équilibré': CG_repas = 20; points_repas = 1; f = 6; p = 25; g = 10; l = 1; t = 1; s = 0; break;
            case 'repas riche en fibres': CG_repas = 14; points_repas = -1; f = 12; p = 20; g = 8; l = 1; t = 0; s = 0; break;
            case 'repas frit/gras': CG_repas = 26; points_repas = 2; f = 2; p = 20; g = 25; l = 0; t = 2; s = 0; break;
            default: CG_repas = 20; points_repas = 1; f = 4; p = 20; g = 10; l = 1; t = 1; s = 0; break;
        }
    }

    // Portion modifier
    let coeff_portion = 1;
    if (input.portion === 'grande') coeff_portion = 1.3;
    else if (input.portion === 'très grande') coeff_portion = 1.6;

    CG_repas *= coeff_portion;
    f *= coeff_portion;
    p *= coeff_portion;
    g *= coeff_portion;

    // --- 1. Realistic Nutritional Health Score Algorithm ---
    // a) Score glucidique (0–40 points)
    let score_glyc = 0;
    if (CG_repas <= 10) score_glyc = 40;
    else if (CG_repas <= 20) score_glyc = 30;
    else if (CG_repas <= 30) score_glyc = 20;
    else if (CG_repas <= 40) score_glyc = 10;

    // b) Score fibres (0–15 pts)
    let score_fibres = 3;
    if (f >= 8) score_fibres = 15;
    else if (f >= 5) score_fibres = 10;
    else if (f >= 3) score_fibres = 7;

    // c) Score protéines (0–15 pts)
    let score_prot = 5;
    if (p >= 20) score_prot = 15;
    else if (p >= 15) score_prot = 12;
    else if (p >= 10) score_prot = 8;

    // d) Score graisses saines (0–10 pts)
    let score_graisses = 0;
    if (g >= 10) score_graisses = 10;
    else if (g >= 5) score_graisses = 7;
    else if (g >= 1) score_graisses = 4;

    // e) Score légumes (0–10 pts)
    const score_legumes = l === 1 ? 10 : 0;

    // f) Pénalités (0 à −25 pts)
    let penalty_trans = 0;
    if (t === 1) penalty_trans = 5;
    else if (t === 2) penalty_trans = 15;
    const penalty_sugar = s === 1 ? 10 : 0;

    let score_sante = score_glyc + score_fibres + score_prot + score_graisses + score_legumes - penalty_trans - penalty_sugar;
    score_sante = Math.max(0, Math.min(100, Math.round(score_sante)));

    // --- 2. Glucose Peak Prediction Algorithm ---
    // G0 should be in g/L. If missing, assume a healthy baseline based on profile
    const g0 = input.lastGlucose || (input.prediabete ? 1.15 : 0.95);
    let a_factor = input.activite_apres_repas !== 'repos' ? 1 : 0;

    // New formula: max(0.9, G0 + (CG * 0.03) - (F * 0.01) - (P * 0.005) - (0.15 * A))
    const prediction_pic = Math.max(0.9, Math.round((g0 + (CG_repas * 0.03) - (f * 0.01) - (p * 0.005) - (0.15 * a_factor)) * 100) / 100);

    let pic_status: 'excellent' | 'acceptable' | 'pic' | 'hyper' = 'excellent';
    let pic_label = "très stable";
    if (prediction_pic > 2.2) { pic_status = 'hyper'; pic_label = "hyperglycémie probable"; }
    else if (prediction_pic >= 1.8) { pic_status = 'pic'; pic_label = "risque modéré"; }
    else if (prediction_pic >= 1.4) { pic_status = 'acceptable'; pic_label = "acceptable"; }

    // --- Status Mapping (Realistic Ranges) ---
    let statut = "Mauvais – glycémie probablement élevée, éviter";
    let statutColor = "#EF4444";
    if (score_sante >= 85) { statut = "Excellent – glycémie stable, idéal pour diabétiques"; statutColor = "#10B981"; }
    else if (score_sante >= 70) { statut = "Bon – glycémie sous contrôle, repas recommandé"; statutColor = "#10B981"; }
    else if (score_sante >= 50) { statut = "Acceptable – portion à surveiller, activité recommandée"; statutColor = "#F59E0B"; }
    else if (score_sante >= 30) { statut = "Risque – glycémie risque d’augmenter, limiter consommation"; statutColor = "#F97316"; }

    // Optimization tips
    const modules: OptimizationModule[] = [];
    if (t === 2) {
        modules.push({ id: 't1', priority: 3, message: "Éviter les fritures réduit l'inflammation et le pic.", gain: "+15% score santé", icon: 'flame' });
    }
    if (l === 0) {
        modules.push({ id: 'l1', priority: 3, message: "Ajouter des légumes (salade, haricots) stabiliserait ton repas.", gain: "+10 pts santé", icon: 'leaf' });
    }
    if (input.activite_apres_repas === 'repos') {
        modules.push({ id: 'a1', priority: 3, message: "15 min de marche après ce repas abaisserait ton pic de 0.15 g/L.", gain: "-0.15 g/L pic prediction", icon: 'walk' });
    }
    if (input.boisson.includes('soda') || input.boisson === 'jus naturel') {
        modules.push({ id: 'b1', priority: 2, message: "Remplacer cette boisson par de l'eau limiterait fortement le pic.", gain: "-0.2 g/L pic", icon: 'water' });
    }

    // Sort by priority and take top 3
    const recommendations = modules
        .sort((a, b) => b.priority - a.priority)
        .slice(0, 3);

    return {
        cg_totale: Math.round(CG_repas * 10) / 10,
        points_totaux: 0, // unused
        score_stabilite: score_sante, // legacy mapping
        score_sante,
        prediction_pic,
        pic_status,
        pic_label,
        statut,
        statutColor,
        impact_hba1c: CG_repas > 40 ? "+0,4% sur 3 mois" : CG_repas > 25 ? "+0,2% sur 3 mois" : "Impact faible",
        message: recommendations[0]?.message || statut,
        gain_potentiel: recommendations[0]?.gain,
        recommendations
    };
};
