// Couche 2: MOTEUR MATHÉMATIQUE COMPLET - Croissance & Biométrie

/**
 * 2.1 Calcul IMC
 * @param poids (kg)
 * @param taille (cm)
 * @returns IMC
 */
export const calculateIMC = (poids: number, taille: number): number => {
    if (!poids || !taille || taille <= 0) return 0;
    const tailleM = taille / 100;
    return Number((poids / (tailleM * tailleM)).toFixed(2));
};

/**
 * 2.2 Conversion en Z-score (OMS)
 * Z = ((X/M)^L - 1) / (L * S) ou ln(X/M) / S
 */
export const calculateZScore = (
    val: number,
    ageMonths: number,
    sex: 'Garçon' | 'Fille',
    metric: 'taille' | 'poids' | 'imc' | 'pc',
    termeSA?: number // Optionnel: Terme de naissance pour correction prématurité
): number => {
    if (!val || val <= 0) return 0;

    let effectiveAgeMonths = ageMonths;

    // Correction prématurité si < 2 ans
    if (termeSA && termeSA < 37 && ageMonths < 24) {
        const weeksEarly = 40 - termeSA;
        const monthsEarly = weeksEarly / 4.345;
        effectiveAgeMonths = Math.max(0, ageMonths - monthsEarly);
    }

    // Valeurs L, M, S mockées / approximées pour démonstration
    let L = 1, M = val, S = 0.1;

    if (metric === 'poids') {
        if (effectiveAgeMonths <= 0) { M = sex === 'Garçon' ? 3.3 : 3.2; S = 0.15; }
        else if (effectiveAgeMonths <= 12) { M = sex === 'Garçon' ? 9.6 : 8.9; S = 0.11; }
        else if (effectiveAgeMonths <= 60) { M = sex === 'Garçon' ? 18.3 : 18.2; S = 0.12; }
        else { M = val; }
    } else if (metric === 'taille') {
        if (effectiveAgeMonths <= 0) { M = sex === 'Garçon' ? 49.9 : 49.1; S = 0.04; L = 1; }
        else if (effectiveAgeMonths <= 12) { M = sex === 'Garçon' ? 75.7 : 74.0; S = 0.035; L = 1; }
        else if (effectiveAgeMonths <= 60) { M = sex === 'Garçon' ? 110.0 : 109.4; S = 0.04; L = 1; }
        else { M = val; S = 0.04; }
    }

    if (L === 0) {
        return Number((Math.log(val / M) / S).toFixed(2));
    } else {
        const z = (Math.pow(val / M, L) - 1) / (L * S);
        return Number(Math.max(-5, Math.min(5, z)).toFixed(2));
    }
};

/**
 * 2.3 Vitesse de croissance (cm/an)
 */
export const calculateGrowthVelocity = (
    tCurrent: number, tPrev: number,
    ageCurrentMonths: number, agePrevMonths: number
): number => {
    const diffMonths = ageCurrentMonths - agePrevMonths;
    if (diffMonths <= 0) return 0;
    return Number(((tCurrent - tPrev) / diffMonths * 12).toFixed(1));
};

export const checkVelocityNorm = (v: number, ageY: number, sex: 'Garçon' | 'Fille'): { normal: boolean; severe: boolean } => {
    // 0–1 an : 25 cm/an
    if (ageY <= 1) {
        if (v < 20) return { normal: false, severe: true };
        if (v < 25) return { normal: false, severe: false };
        return { normal: true, severe: false };
    }
    // 1–2 ans : 10–12 cm/an
    if (ageY <= 2) {
        if (v < 8) return { normal: false, severe: true };
        if (v < 10) return { normal: false, severe: false };
        return { normal: true, severe: false };
    }
    // 2–4 ans : 7–9 cm/an
    if (ageY <= 4) {
        if (v < 5) return { normal: false, severe: true };
        if (v < 7) return { normal: false, severe: false };
        return { normal: true, severe: false };
    }

    // Après 4 ans : < 4 cm/an = anormal (Seuil d'alerte clinique)
    if (ageY > 4 && v < 4) {
        return { normal: false, severe: true };
    }

    // 4 ans -> puberté : 5–6 cm/an
    // On assume puberté à partir de 9 ans pour F et 11 ans pour G (Simplifié)
    const isPuberty = (sex === 'Fille' && ageY >= 9 && ageY <= 14) || (sex === 'Garçon' && ageY >= 11 && ageY <= 16);

    if (isPuberty) {
        const minV = sex === 'Fille' ? 8 : 9;
        if (v < minV - 2) return { normal: false, severe: true };
        if (v < minV) return { normal: false, severe: false };
        return { normal: true, severe: false };
    }

    // Zone de stabilité 4 ans -> puberté : 5–6 cm/an
    if (v < 4) return { normal: false, severe: true };
    if (v < 5) return { normal: false, severe: false };

    return { normal: true, severe: false };
};

/**
 * 2.4 Détection de cassure
 */
export const detectCassure = (zCurrent: number, zPrev: number): { type: string; deltaZ: number } => {
    const deltaZ = zCurrent - zPrev;

    let type = "normale";
    if (zCurrent < -2) type = "severe"; // Retard pathologique
    else if (deltaZ <= -1.0) type = "significative"; // Perte >= 2 couloirs
    else if (deltaZ <= -0.67) type = "simple"; // Perte de 1 couloir majeur

    return { type, deltaZ };
};

export const detectCassureDynamique = (zCurrent: number, zOlder: number, ageCurrentY: number, ageOlderY: number): boolean => {
    const timeDiffY = ageCurrentY - ageOlderY;
    if (timeDiffY < 0.5) return false; // On évalue sur au moins 6 mois

    const slope = (zCurrent - zOlder) / timeDiffY;
    return slope < 0; // pente négative continue sur ≥ 6 mois
};

/**
 * 2.5 Taille cible génétique
 */
export const calculateTargetHeight = (taillePere: number, tailleMere: number, sexe: 'Garçon' | 'Fille'): { min: number; max: number } | null => {
    if (!taillePere || !tailleMere) return null;
    const modifier = sexe === 'Garçon' ? 13 : -13;
    const mid = (taillePere + tailleMere + modifier) / 2;
    return {
        min: Number((mid - 8.5).toFixed(1)),
        max: Number((mid + 8.5).toFixed(1))
    };
};

/**
 * 2.6 Projection taille adulte (méthode Z)
 */
export const calculateAdultProjection = (zTaille: number, sexe: 'Garçon' | 'Fille'): number => {
    const m18 = sexe === 'Garçon' ? 176 : 163;
    const sd18 = sexe === 'Garçon' ? 7 : 6;
    return Number((m18 + (zTaille * sd18)).toFixed(1));
};

/**
 * 2.7 Score d'obésité pédiatrique
 */
export const getObesityCategory = (imcZ: number): string => {
    if (imcZ > 3) return "Obésité sévère";
    if (imcZ > 2) return "Obésité";
    if (imcZ > 1) return "Surpoids";
    if (imcZ < -2) return "Dénutrition";
    return "Normal";
};

// 3️⃣ COUCHE 3 – INTERPRÉTATION AUTOMATISÉE ET LOGIQUE COMBINÉE
export const interpretGrowth = (
    zCurrent: number,
    zPrev: number | null,
    zOlder: number | null, // 3ème visite pour la pente
    vitesse: number,
    ageY: number,
    isGirl: boolean,
    isChronic: boolean = false
) => {
    let interpretation = "Croissance stable";
    let alertMode = false;
    let detailMessage = "La croissance suit les couloirs normaux.";

    const deltaZ = zPrev !== null ? (zCurrent - zPrev) : 0;
    const velCheck = checkVelocityNorm(vitesse, ageY, isGirl ? 'Fille' : 'Garçon');

    // Calcul de la pente sur 3 visites
    let slope = 0;
    if (zOlder !== null) {
        slope = Number((zCurrent - zOlder).toFixed(2));
    }

    // Filtre Age < 2 ans : Tolérance plus large (ΔZ ≤ -1.0 au lieu de -0.67 ?)
    // Selon demande: "Si enfant < 2 ans -> tolérance plus large"
    const cassureSimpleThreshold = ageY < 2 ? -1.0 : -0.67;
    const cassureSignificativeThreshold = ageY < 2 ? -1.5 : -1.0;

    // Logique combinée
    if (zCurrent < -2) {
        interpretation = "Retard statural sévère";
        detailMessage = "Le Z-score est inférieur à -2 SD. Une évaluation pédiatrique est nécessaire.";
        alertMode = true;
    } else if (deltaZ <= cassureSignificativeThreshold) {
        interpretation = "Cassure significative";
        detailMessage = `Perte brutale de croissance (ΔZ = ${deltaZ.toFixed(2)}). Alerte clinique forte.`;
        alertMode = true;
    } else if (deltaZ <= cassureSimpleThreshold) {
        interpretation = "Cassure simple";
        detailMessage = "Perte d'un couloir percentile majeur. À surveiller de près.";
        alertMode = true;
    } else if (!velCheck.normal && zPrev !== null && !isChronic) {
        interpretation = velCheck.severe ? "Alerte vitesse forte" : "Vitesse insuffisante";
        detailMessage = `La vitesse de ${vitesse} cm/an est hors normes pour cet âge.`;
        alertMode = true;
    } else if (slope < 0 && ageY > 0.5) {
        // Pente négative continue
        interpretation = "Pente évolutive négative";
        detailMessage = "La tendance sur les 3 dernières visites montre un fléchissement.";
        alertMode = true;
    }

    // Pondération Maladie Chronique
    if (isChronic && alertMode) {
        detailMessage += " (Pondéré par l'état de santé chronique)";
    }

    return { interpretation, alertMode, deltaZ, slope, vitesse, detailMessage };
};

// 4️⃣ COUCHE 4 – VITESSE NORMATIVE PAR ÂGE
export const getVelocityNorm = (ageY: number, sex: 'Garçon' | 'Fille'): number => {
    if (ageY <= 1) return 25;
    if (ageY <= 2) return 11;
    if (ageY <= 4) return 8;
    const isPuberty = (sex === 'Fille' && ageY >= 9 && ageY <= 14) || (sex === 'Garçon' && ageY >= 11 && ageY <= 16);
    if (isPuberty) return sex === 'Fille' ? 8 : 9;
    return 5.5; // stable pre-puberté
};

// 5️⃣ COUCHE 5 – SCORE DE CROISSANCE VITALIA (0-100)
export const calculateGrowthScore = (params: {
    deltaZ: number;       // ΔZ taille (current - prev)
    zTaille: number;      // Z-score taille actuel
    vitesse: number;      // cm/an observée
    ageY: number;         // âge en années
    sex: 'Garçon' | 'Fille';
    projAdult: number;    // projection taille adulte (cm)
    targetH: { min: number; max: number } | null; // taille cible génétique
    zImc: number;         // Z-score IMC
}): { score: number; label: string; components: { A: number; B: number; C: number; D: number } } => {
    const { deltaZ, zTaille, vitesse, ageY, sex, projAdult, targetH, zImc } = params;

    // A – Cassure staturale
    let A = Math.min(20, Math.abs(deltaZ) * 15);
    if (zTaille < -3) A = Math.min(20, A + 10);
    else if (zTaille < -2) A = Math.min(20, A + 5);

    // B – Vitesse insuffisante
    const vNorme = getVelocityNorm(ageY, sex);
    let B = 0;
    if (vitesse < vNorme && vNorme > 0) {
        const deficit = (vNorme - vitesse) / vNorme;
        B = Math.min(20, deficit * 25);
    }

    // C – Écart cible génétique
    let C = 0;
    if (zTaille <= -1 && targetH) {
        const cible = (targetH.min + targetH.max) / 2;
        const ratio = Math.abs(projAdult - cible) / 8.5;
        C = Math.min(20, ratio * 20);
    }

    // D – IMC anormal
    let D = 0;
    if (Math.abs(zImc) > 1) {
        D = Math.min(20, Math.abs(zImc) * 6);
    }

    const finalScore = Math.max(0, Math.min(100, Math.round(100 - (A + B + C + D))));

    let label = 'Croissance optimale';
    if (finalScore < 60) label = 'Alerte clinique';
    else if (finalScore < 70) label = 'Risque modéré';
    else if (finalScore < 80) label = 'Surveillance rapprochée';
    else if (finalScore < 90) label = 'Surveillance simple';

    return {
        score: finalScore,
        label,
        components: { A: Math.round(A), B: Math.round(B), C: Math.round(C), D: Math.round(D) }
    };
};

// Kept for backward compatibility
export const calculateGlobalGrowthScore = (deltaZ: number): { score: number; label: string } => {
    return calculateGrowthScore({
        deltaZ, zTaille: 0, vitesse: 5, ageY: 5, sex: 'Garçon',
        projAdult: 176, targetH: null, zImc: 0
    });
};
