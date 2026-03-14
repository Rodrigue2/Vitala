// Système de Score de Développement et Santé Mentale – Vitalia
// Formule: SGDV = (0.4 × Physique) + (0.3 × Cognitif) + (0.3 × Mental)

export interface DomainScores {
    physique: number;    // 0-100
    cognitif: number;    // 0-100
    mental: number;      // 0-100
}

export interface SGDVResult {
    physique: number;
    cognitif: number;
    mental: number;
    sgdv: number;             // Score Global Développement Vitalia (0-100)
    sgdvPondere: number;      // Pondéré par coefficient d'âge
    interpretation: string;
    action: string;
    alertDomaine: boolean;
    alertTSA: boolean;
    alertRegression: boolean;
    ageCoeff: number;
}

/** 
 * Convertit la réponse d'un item en score (0, 1 ou 2)
 * Faible/Non observé = 0, Moyen/Partiel = 1, Fort/Normal/Présent = 2
 */
export const itemResponseToScore = (value: string | string[] | undefined): number => {
    if (!value) return 0;
    const v = Array.isArray(value) ? value[0]?.toLowerCase() : value.toLowerCase();
    if (!v) return 0;
    if (v.includes('faible') || v.includes('non observ') || v.includes('non') || v.includes('absent')) return 0;
    if (v.includes('moyen') || v.includes('partiel') || v.includes('suivi') || v.includes('retard') || v.includes('anormal') || v.includes('carie')) return 1;
    return 2; // Fort / Normal / Présent / Ok
};

/**
 * Coefficient d'âge (pondération neurologique)
 */
export const getAgeCoefficient = (ageMonths: number): number => {
    if (ageMonths < 36) return 1.3;    // 0-3 ans
    if (ageMonths < 84) return 1.2;    // 3-7 ans
    if (ageMonths < 144) return 1.0;   // 7-12 ans
    return 0.9;                         // 12-15 ans
};

/**
 * Calcule les scores par domaine à partir des réponses de l'examen
 * @param responses Objet { fieldId: value } 
 * @param config Configuration de l'examen (sections Physique / Cognitif / Mental)
 */
export const calculateDomainScores = (
    responses: Record<string, string | string[]>,
    ageMonths: number
): DomainScores => {
    // Map sections to domains by index: 0=Physique, 1=Cognitif, 2=Mental
    // Based on structure: each config has 3 sections in that order

    // We identify domain by field IDs known to belong to each domain
    const physDomainIds = ['tonus', 'reflexes', 'assise', 'mobilite', 'coordination', 'coord', 'marche', 'motricite_fine', 'motricite', 'sport', 'musculation', 'posture', 'equilibre'];
    const cogDomainIds = ['contact', 'stimuli', 'visages', 'prenom', 'consignes', 'exploration', 'langage', 'problemes', 'lecture', 'curiosite', 'attention', 'memoire', 'raisonnement', 'organisation'];
    const mentalDomainIds = ['attachement', 'interaction', 'gestuelle', 'frustration', 'autonomie', 'jeux', 'emotions', 'pairs', 'empathie', 'roles', 'confiance', 'anxiete', 'stress', 'socialisation', 'amis', 'estime', 'identite'];

    let physPts = 0, physMax = 0;
    let cogPts = 0, cogMax = 0;
    let mentalPts = 0, mentalMax = 0;
    let unclassified = 0, unclassMax = 0;

    for (const [fieldId, value] of Object.entries(responses)) {
        const score = itemResponseToScore(value);
        const id = fieldId.toLowerCase();

        const isPhys = physDomainIds.some(d => id.includes(d));
        const isCog = cogDomainIds.some(d => id.includes(d));
        const isMental = mentalDomainIds.some(d => id.includes(d));

        if (isPhys) { physPts += score; physMax += 2; }
        else if (isCog) { cogPts += score; cogMax += 2; }
        else if (isMental) { mentalPts += score; mentalMax += 2; }
        else { unclassified += score; unclassMax += 2; }
    }

    // Distribute unclassified evenly
    if (unclassMax > 0) {
        physPts += unclassified / 3; physMax += unclassMax / 3;
        cogPts += unclassified / 3; cogMax += unclassMax / 3;
        mentalPts += unclassified / 3; mentalMax += unclassMax / 3;
    }

    return {
        physique: physMax > 0 ? Math.round((physPts / physMax) * 100) : 100,
        cognitif: cogMax > 0 ? Math.round((cogPts / cogMax) * 100) : 100,
        mental: mentalMax > 0 ? Math.round((mentalPts / mentalMax) * 100) : 100,
    };
};

/**
 * Calcule le SGDV complet
 */
export const calculateSGDV = (
    responses: Record<string, string | string[]>,
    ageMonths: number,
    prevSGDV?: number
): SGDVResult => {
    const domains = calculateDomainScores(responses, ageMonths);
    const { physique, cognitif, mental } = domains;

    // SGDV = 0.4 × Physique + 0.3 × Cognitif + 0.3 × Mental
    const sgdv = Math.round(0.4 * physique + 0.3 * cognitif + 0.3 * mental);

    const coeff = getAgeCoefficient(ageMonths);
    const sgdvPondere = Math.min(100, Math.round(sgdv * coeff));

    // Interprétation
    let interpretation = 'Développement optimal';
    let action = 'Suivi normal';
    if (sgdv < 40) { interpretation = 'Retard significatif'; action = 'Orientation spécialisée'; }
    else if (sgdv < 60) { interpretation = 'Retard modéré'; action = 'Évaluation approfondie'; }
    else if (sgdv < 80) { interpretation = 'Surveillance'; action = 'Revoir dans 3–6 mois'; }

    // Alerte domaine: si 2+ items = 0 dans un domaine  
    // Approximation: si un domaine < 50%, il est très probable que 2+ items = 0
    const alertDomaine = physique < 50 || cognitif < 50 || mental < 50;

    // Alerte TSA: score mental < 40 ET cognitif < 60 (proxy pour items consécutifs à 0)
    const alertTSA = mental < 40 && cognitif < 60 && ageMonths < 60;

    // Alerte régression
    const alertRegression = prevSGDV !== undefined ? (sgdv - prevSGDV) < -10 : false;

    return {
        physique,
        cognitif,
        mental,
        sgdv,
        sgdvPondere,
        interpretation,
        action,
        alertDomaine,
        alertTSA,
        alertRegression,
        ageCoeff: coeff,
    };
};

export const interpreteSGDV = (score: number): { color: string; emoji: string } => {
    if (score >= 80) return { color: '#10B981', emoji: '🟢' };
    if (score >= 60) return { color: '#F59E0B', emoji: '🟡' };
    if (score >= 40) return { color: '#F97316', emoji: '🟠' };
    return { color: '#EF4444', emoji: '🔴' };
};
