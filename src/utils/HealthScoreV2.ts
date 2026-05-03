// ═══════════════════════════════════════════════════════════════════════════════
// VITALIA HEALTH SCORE V2.0 — QUESTIONNAIRE ONLY
// Algorithme fondé sur références cliniques validées
// ═══════════════════════════════════════════════════════════════════════════════

export interface ProfileV2 {
  age: number;
  poids: number;
  taille: number;
  sexe: string;
  maladie_perso: string[];
  antecedents: string[];
  activite_jours: number;
  activite_type: string;
  temps_assis: string;
  fruits: string;
  sucre: string;
  sel: string;
  tabac: string;
  alcool: string;
  sommeil_duree: string;
  sommeil_qualite: string;
  stress: string;
  symptomes: string[];
  consultation: string;
  examens: string[];
  essoufflement: string;
  morphologie: string;
  recuperation: string;
  suivi_pro?: "oui_regulierement" | "parfois" | "non";
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

function lerp(v: number, vLo: number, vHi: number, sLo: number, sHi: number) {
  return clamp(sLo + ((v - vLo) / (vHi - vLo)) * (sHi - sLo), Math.min(sLo, sHi), Math.max(sLo, sHi));
}

function imc_calc(poids: number, taille_cm: number) {
  return poids / ((taille_cm / 100) ** 2);
}

function min_activite_semaine(jours: number, type: string) {
  const min_par_seance: Record<string, number> = { aucune: 0, marche: 30, sport_modere: 45, sport_intense: 60 };
  return jours * (min_par_seance[type] || 30);
}

function computeA(p: ProfileV2, imc: number, min_act: number) {
  let act = 0;
  if (min_act === 0)         act = 0.00;
  else if (min_act < 75)     act = 0.25;
  else if (min_act < 150)    act = 0.60;
  else                       act = 1.00;
  
  if (p.temps_assis === ">8h")   act = clamp(act - 0.15);
  else if (p.temps_assis === "6-8h") act = clamp(act - 0.07);

  let ali = 0;
  if (p.fruits === "quotidien")        ali += 0.35;
  else if (p.fruits === "3-5x")        ali += 0.25;
  else if (p.fruits === "1-2x")        ali += 0.10;
  
  if (p.sucre === "rarement")          ali += 0.30;
  else if (p.sucre === "occasionnellement") ali += 0.15;
  
  if (p.sel === "faible")              ali += 0.20;
  else if (p.sel === "modere")         ali += 0.10;
  
  if (p.alcool === "jamais")           ali += 0.15;
  else if (p.alcool === "occasionnel") ali += 0.08;
  ali = clamp(ali);

  let imc_s = 0;
  if (imc < 16)              imc_s = 0.10;
  else if (imc < 18.5)       imc_s = lerp(imc, 16, 18.5, 0.10, 0.65);
  else if (imc <= 22)        imc_s = lerp(imc, 18.5, 22, 0.65, 1.00);
  else if (imc <= 24.9)      imc_s = lerp(imc, 22, 24.9, 1.00, 0.88);
  else if (imc <= 27)        imc_s = lerp(imc, 24.9, 27, 0.88, 0.72);
  else if (imc <= 30)        imc_s = lerp(imc, 27, 30, 0.72, 0.48);
  else if (imc <= 35)        imc_s = lerp(imc, 30, 35, 0.48, 0.22);
  else                       imc_s = 0.10;

  let som = 0;
  if (p.sommeil_duree === "<5h")       som = 0.00;
  else if (p.sommeil_duree === "5-6h") som = 0.40;
  else if (p.sommeil_duree === "7-8h") som = 1.00;
  else                                  som = 0.75;
  
  if (p.sommeil_qualite === "mauvaise") som = clamp(som - 0.25);
  else if (p.sommeil_qualite === "moyenne") som = clamp(som - 0.10);

  const score = clamp(0.40*act + 0.30*ali + 0.20*imc_s + 0.10*som);

  return { score, detail: { act, ali, imc_s, som } };
}

function computeB(p: ProfileV2, imc: number, min_act: number) {
  let pts = 0;

  if (p.age >= 60)           pts += 12;
  else if (p.age >= 50)      pts += 8;
  else if (p.age >= 40)      pts += 4;
  else if (p.age >= 30)      pts += 1;

  if (p.sexe === "homme" && p.age < 55) pts += 4;

  if (p.tabac === "regulier")      pts += 20;
  else if (p.tabac === "occasionnel") pts += 10;
  else if (p.tabac === "ancien")   pts += 4;

  // HTA personnelle diagnostiquée — impact modulé par le suivi
  if (p.maladie_perso.includes("hypertension")) {
    pts += 15; // HTA diagnostiquée = risque de base

    // Réf : ESC 2021 — HTA contrôlée sous suivi régulier réduit le risque
    // cardiovasculaire de 20-30% vs HTA non suivie
    if (p.suivi_pro === "oui_regulierement") {
      pts -= 6;  // HTA probablement contrôlée → risque réduit
    } else if (p.suivi_pro === "parfois") {
      pts -= 2;  // Suivi irrégulier → bénéfice partiel
    } else {
      // suivi_pro === "non" ou non renseigné
      pts += 8;  // HTA non suivie = risque aggravé majeur
      // Réf : OMS — HTA non traitée = 1ère cause AVC évitables
    }
  } else {
    // Pas de HTA connue — proxy comportemental inchangé
    if (p.sel === "eleve" && imc >= 27)           pts += 5;
    else if (p.sel === "eleve")                   pts += 3;
    if (p.alcool === "regulier")                  pts += 4;
    if (p.stress === "tres_eleve")                pts += 4;
    else if (p.stress === "eleve")                pts += 2;
  }

  // Pour les autres maladies chroniques (diabète, cardiaque) :
  // le suivi régulier réduit aussi le risque
  if (p.maladie_perso.includes("diabete") || p.maladie_perso.includes("cardiaque")) {
    if (p.suivi_pro === "non") {
      pts += 6;  // Maladie grave non suivie = aggravation significative
    } else if (p.suivi_pro === "parfois") {
      pts += 2;
    }
    // suivi régulier → déjà intégré dans le score de base (maladie contrôlée)
  }

  if (imc >= 30)             pts += 10;
  else if (imc >= 27)        pts += 6;
  else if (imc >= 25)        pts += 3;

  if (min_act >= 150)        pts -= 6;
  else if (min_act >= 75)    pts -= 3;

  if (p.alcool === "regulier") pts += 6;

  if (p.maladie_perso.includes("cardiaque")) pts += 20;

  if (p.essoufflement === "difficile") pts += 5;
  if (p.recuperation === "difficile") pts += 4;

  const autres_fdr = pts > 15;
  if (p.antecedents.includes("cardiaque") && autres_fdr) pts += 3;
  else if (p.antecedents.includes("cardiaque"))          pts += 1;

  pts = Math.max(0, pts);
  const score = clamp(Math.exp(-pts / 43));
  return { score, pts };
}

function computeC(p: ProfileV2, imc: number, min_act: number) {
  let findrisc = 0;

  if (p.age >= 64)       findrisc += 3;
  else if (p.age >= 45)  findrisc += 2;

  if (imc >= 30)         findrisc += 3;
  else if (imc >= 25)    findrisc += 1;

  if (p.morphologie === "pomme") findrisc += 3;

  if (min_act < 150)     findrisc += 2;

  if (p.fruits === "rarement" || p.fruits === "1-2x") findrisc += 1;

  if (p.maladie_perso.includes("hypertension"))  findrisc += 2;
  if (p.maladie_perso.includes("diabete"))       findrisc += 5;

  if (p.antecedents.includes("diabete")) {
    findrisc += 3;
  }

  if (p.alcool === "regulier") findrisc += 1;
  if (p.stress === "tres_eleve") findrisc += 1;

  findrisc = Math.max(0, findrisc);

  let proba = 0;
  if (findrisc <= 6)       proba = 0.01;
  else if (findrisc <= 11) proba = 0.04;
  else if (findrisc <= 14) proba = 0.17;
  else if (findrisc <= 20) proba = 0.33;
  else                     proba = 0.50;

  const score = clamp(1 - proba * 1.8);

  const risque_label =
    findrisc <= 6  ? "Faible (1%)"          :
    findrisc <= 11 ? "Légèrement élevé (4%)" :
    findrisc <= 14 ? "Modéré (17%)"          :
    findrisc <= 20 ? "Élevé (33%)"           :
                     "Très élevé (50%)";

  return { score, findrisc, risque_label };
}

function computeD(p: ProfileV2) {
  let stress_s = 0;
  if (p.stress === "faible")      stress_s = 1.00;
  else if (p.stress === "modere") stress_s = 0.70;
  else if (p.stress === "eleve")  stress_s = 0.35;
  else                            stress_s = 0.10;

  const malus_sym: Record<string, number> = {
    fatigue: 0.10,
    anxiete: 0.12,
    demotivation: 0.08,
  };
  let total_malus = 0;
  for (const sym of (p.symptomes || [])) {
    total_malus += malus_sym[sym] || 0.08;
  }

  let som_mental = 0;
  if (p.sommeil_duree === "<5h")       som_mental = 0.00;
  else if (p.sommeil_duree === "5-6h") som_mental = 0.50;
  else if (p.sommeil_duree === "7-8h") som_mental = 1.00;
  else                                  som_mental = 0.80;
  
  if (p.sommeil_qualite === "mauvaise") som_mental = clamp(som_mental - 0.30);
  else if (p.sommeil_qualite === "moyenne") som_mental = clamp(som_mental - 0.15);

  let alcool_mental = 0;
  if (p.alcool === "regulier") alcool_mental = 0.10;

  const stress_final = clamp(stress_s - total_malus);
  const score = clamp(0.60*stress_final + 0.30*som_mental - alcool_mental);

  return { score, stress_s, total_malus, som_mental };
}

function computeE(p: ProfileV2) {
  let consult = 0;
  if (p.consultation === "<1an")      consult = 1.00;
  else if (p.consultation === "1-3ans") consult = 0.60;
  else if (p.consultation === ">3ans")  consult = 0.25;
  else                                  consult = 0.00;

  const nb = (p.examens || []).length;
  let examens = 0;
  if (nb >= 3)      examens = 1.00;
  else if (nb >= 2) examens = 0.80;
  else if (nb >= 1) examens = 0.50;

  const a_risque = p.maladie_perso.length > 0 || p.antecedents.length >= 2;
  const bonus_consultation = (a_risque && p.consultation === "<1an") ? 0.10 : 0;

  // Intégration suivi professionnel de santé
  // Réf : HAS 2023 — suivi actif par professionnel réduit
  // la mortalité évitable de 30% chez les patients chroniques
  let bonus_suivi_pro = 0;
  let malus_suivi_pro = 0;

  if (p.suivi_pro === "oui_regulierement") {
    if (p.maladie_perso.length > 0) {
      // Patient avec maladie chronique ET suivi régulier = comportement optimal
      bonus_suivi_pro = 0.20;
    } else {
      // Pas de maladie mais suivi préventif régulier = très bonne pratique
      bonus_suivi_pro = 0.10;
    }
  } else if (p.suivi_pro === "parfois") {
    bonus_suivi_pro = 0.05;
  } else if (p.suivi_pro === "non") {
    if (p.maladie_perso.length > 0) {
      // Maladie chronique SANS suivi = situation à risque grave
      malus_suivi_pro = 0.20;
    } else {
      malus_suivi_pro = 0.05;
    }
  }
  // si suivi_pro non renseigné → impact neutre (0)

  const score_E = clamp(
    0.50*consult + 0.40*examens + 0.10
    + bonus_consultation
    + bonus_suivi_pro
    - malus_suivi_pro
  );

  return { score: score_E, consult, examens };
}

function computeMalus(p: ProfileV2) {
  let malus = 0;
  const raisons: Array<{label: string, pts: number}> = [];

  if (p.tabac === "regulier") {
    malus += 12;
    raisons.push({ label: "Tabac régulier (risque majeur toutes causes)", pts: -12 });
  } else if (p.tabac === "occasionnel") {
    malus += 6;
    raisons.push({ label: "Tabac occasionnel", pts: -6 });
  } else if (p.tabac === "ancien") {
    malus += 4;
    raisons.push({ 
      label: "Tabac ancien — risque résiduel cardiovasculaire (OMS : persiste 5–10 ans)", 
      pts: -4 
    });
  }

  if (p.alcool === "regulier") {
    malus += 8;
    raisons.push({ 
      label: "Alcool régulier (OMS : aucun niveau sûr — risque HTA, AVC, cancer)", 
      pts: -8 
    });
  }

  return { malus, raisons };
}

function computeAgeCoeur(p: ProfileV2, imc: number, min_act: number) {
  let delta = 0;

  if (p.tabac === "regulier")       delta += 8;
  else if (p.tabac === "occasionnel") delta += 4;
  else if (p.tabac === "ancien")    delta += 1;

  if (p.maladie_perso.includes("hypertension")) delta += 5;
  else if (p.sel === "eleve" && imc >= 27)       delta += 2;

  if (imc >= 30)          delta += 4;
  else if (imc >= 27)     delta += 2;
  else if (imc >= 25)     delta += 1;

  if (min_act < 75)       delta += 3;
  else if (min_act < 150) delta += 1;

  if (p.alcool === "regulier") delta += 2;

  if (p.stress === "tres_eleve") delta += 2;
  else if (p.stress === "eleve") delta += 1;

  if (p.sommeil_duree === "<5h")    delta += 2;
  else if (p.sommeil_duree === "5-6h") delta += 1;

  if (p.maladie_perso.includes("diabete")) delta += 4;

  if (p.maladie_perso.includes("cardiaque")) delta += 6;

  if (p.essoufflement === "difficile") delta += 2;
  if (p.recuperation === "difficile")  delta += 2;

  if (p.morphologie === "pomme") delta += 2;

  let fam_delta = 0;
  if (p.antecedents.includes("cardiaque"))    fam_delta += 2;
  if (p.antecedents.includes("hypertension")) fam_delta += 1;
  if (p.antecedents.includes("diabete"))      fam_delta += 1;
  delta += Math.min(fam_delta, 2);

  // Suivi médical actif — réduit l'âge cardiaque effectif
  // Réf : Framingham — patients HTA suivis et contrôlés = âge cardiaque
  // inférieur de 3-5 ans vs patients non suivis
  if (p.maladie_perso.includes("hypertension") || p.maladie_perso.includes("cardiaque")) {
    if (p.suivi_pro === "oui_regulierement") {
      delta -= 4;  // Contrôle actif de la maladie = âge cardiaque réduit
    } else if (p.suivi_pro === "parfois") {
      delta -= 1;
    } else if (p.suivi_pro === "non") {
      delta += 3;  // Maladie non contrôlée = vieillissement accéléré
    }
  }

  delta = Math.max(0, Math.min(20, delta));

  return { delta, age_coeur: p.age + delta };
}

function interpret(score: number) {
  if (score >= 80) return {
    statut: "Bon", color: "#16a34a", bg: "#dcfce7",
    message: "Votre mode de vie est favorable à votre santé. Maintenez vos habitudes et restez vigilant sur vos antécédents.",
    action: "Coaching bien-être + prévention active",
  };
  if (score >= 65) return {
    statut: "Correct", color: "#d97706", bg: "#fef3c7",
    message: "Des améliorations sont possibles. Une prévention ciblée peut significativement réduire vos risques.",
    action: "Téléconsultation + plan nutrition/activité",
  };
  if (score >= 45) return {
    statut: "Fragile", color: "#ea580c", bg: "#fed7aa",
    message: "Plusieurs facteurs de risque sont identifiés. Un bilan clinique et un suivi régulier sont recommandés.",
    action: "Bilan clinique Vitalia + suivi trimestriel",
  };
  return {
    statut: "À risque", color: "#dc2626", bg: "#fee2e2",
    message: "Des facteurs de risque importants nécessitent une prise en charge médicale prioritaire.",
    action: "Orientation clinique prioritaire + suivi mensuel",
  };
}

export function computeModules(p: ProfileV2, imc: number, min_act: number, findrisc: number, age_delta: number) {
  const mods: Array<{icon: string, label: string, ref: string, priorite: number}> = [];

  if (min_act < 150)
    mods.push({ icon:"🏃", label:"Activité insuffisante", ref:"OMS 2020 : <150 min/sem", priorite:2 });
  if (p.alcool === "regulier")
    mods.push({ icon:"🍺", label:"Consommation alcool à risque", ref:"OMS : aucun niveau sûr", priorite:1 });
  if (p.tabac !== "jamais")
    mods.push({ icon:"🚬", label:"Usage tabac", ref:"OMS : 1ère cause mort évitable", priorite:1 });
  
  if (p.maladie_perso.length > 0 && p.suivi_pro === "non") {
    mods.push({
      icon: "🏥",
      label: "Maladie chronique sans suivi médical",
      ref: "HAS 2023 : suivi actif obligatoire",
      priorite: 1
    });
  } else if (p.maladie_perso.length > 0 && p.suivi_pro === "parfois") {
    mods.push({
      icon: "🩺",
      label: "Suivi médical à renforcer",
      ref: "ESC 2021 : suivi trimestriel recommandé",
      priorite: 2
    });
  }

  if (imc >= 25)
    mods.push({ icon:"⚖️", label:`IMC ${imc.toFixed(1)} — ${imc>=30?"Obésité":"Surpoids"}`, ref:"OMS : risque métabolique", priorite: imc >= 30 ? 1 : 2 });
  if (findrisc >= 12)
    mods.push({ icon:"🧬", label:`Risque diabète FINDRISC ${findrisc}`, ref:"OMS/IDF FINDRISC", priorite: findrisc >= 15 ? 1 : 2 });
  if (p.stress === "eleve" || p.stress === "tres_eleve")
    mods.push({ icon:"🧠", label:"Stress élevé", ref:"OMS : stress = FDR cardiovasculaire", priorite:2 });
  if (p.sommeil_duree === "<5h" || p.sommeil_duree === "5-6h")
    mods.push({ icon:"😴", label:"Sommeil insuffisant", ref:"OMS : <7h = risque NCD", priorite:3 });
  if (p.consultation === ">3ans" || p.consultation === "jamais")
    mods.push({ icon:"🩺", label:"Suivi médical insuffisant", ref:"HAS 2023 : bilan ≥1/an", priorite:2 });
  if (age_delta >= 8)
    mods.push({ icon:"❤️", label:`Âge cardiaque +${age_delta} ans`, ref:"Framingham Heart Age", priorite: age_delta >= 12 ? 1 : 2 });
  if (p.antecedents.length >= 1)
    mods.push({ icon:"🔬", label:"Antécédents familiaux — surveillance active", ref:"ESC : facteur de vigilance", priorite:3 });

  return mods.sort((a, b) => a.priorite - b.priorite);
}

export function computeScore(p: ProfileV2) {
  const imc   = imc_calc(p.poids, p.taille);
  const min_a = min_activite_semaine(p.activite_jours, p.activite_type);

  const A = computeA(p, imc, min_a);
  const B = computeB(p, imc, min_a);
  const C = computeC(p, imc, min_a);
  const D = computeD(p);
  const E = computeE(p);
  const M = computeMalus(p);
  const AC = computeAgeCoeur(p, imc, min_a);

  const brut = 100 * (
    0.35 * A.score +
    0.25 * B.score +
    0.15 * C.score +
    0.15 * D.score +
    0.10 * E.score
  );

  const final = Math.max(5, Math.min(100, Math.round(brut - M.malus)));
  const interp = interpret(final);
  const modules = computeModules(p, imc, min_a, C.findrisc, AC.delta);

  return {
    score: final,
    score_brut: Math.round(brut),
    malus: M.malus,
    malus_detail: M.raisons,
    statut: interp.statut,
    statut_color: interp.color,
    statut_bg: interp.bg,
    message: interp.message,
    action: interp.action,
    blocs: {
      A: { label:"Mode de vie",         score: A.score, poids:"35%", color:"#16a34a", icon:"🥗", ref:"OMS 2020", detail: A.detail },
      B: { label:"Risque cardio",        score: B.score, poids:"25%", color:"#dc2626", icon:"❤️", ref:"SCORE2 ESC 2021", pts: B.pts },
      C: { label:"Risque diabète",       score: C.score, poids:"15%", color:"#d97706", icon:"🧬", ref:"FINDRISC OMS/IDF", findrisc: C.findrisc, risque_label: C.risque_label },
      D: { label:"Santé mentale",        score: D.score, poids:"15%", color:"#7c3aed", icon:"🧠", ref:"PHQ-4 simplifié" },
      E: { label:"Prévention & suivi",   score: E.score, poids:"10%", color:"#0d9e8a", icon:"🩺", ref:"HAS 2023" },
    },
    age_coeur: AC.age_coeur,
    age_delta: AC.delta,
    imc: parseFloat(imc.toFixed(1)),
    imc_cat: imc < 18.5 ? "Insuffisance pondérale" : imc < 25 ? "Normal" : imc < 30 ? "Surpoids" : "Obésité",
    min_activite: min_a,
    modules,
  };
}
export const BANK: Record<string, Array<{ id: string; label: string; xp: number; diff: number; tags: string[]; emoji: string }>> = {
    stress_sommeil: [
        { id:'STR-01', label:"3 min de respiration guidée dans l'app",      xp:3, diff:1, tags:["stress_eleve","fatigue_chronique"], emoji:'🫁' },
        { id:'STR-02', label:"Couche-toi avant 22h30 ce soir",              xp:4, diff:2, tags:["sommeil_court","mauvais_sommeil"],   emoji:'🌙' },
        { id:'STR-03', label:"Pose ton téléphone 30 min avant de dormir",   xp:3, diff:2, tags:["mauvais_sommeil"],                   emoji:'📵' },
        { id:'STR-04', label:"5 min de pause silencieuse dans la journée",  xp:2, diff:1, tags:["stress_eleve","anxiete"],            emoji:'🤫' },
        { id:'STR-05', label:"Écris 3 choses positives de ta journée",      xp:2, diff:1, tags:["anxiete","fatigue_chronique"],       emoji:'📝' },
        { id:'STR-06', label:"Évite la caféine après 15h aujourd'hui",      xp:3, diff:2, tags:["sommeil_court","stress_eleve"],      emoji:'☕' },
        { id:'STR-07', label:"5 min de méditation guidée avec Dr. Esdras",  xp:3, diff:1, tags:["stress_eleve","fatigue_chronique"],  emoji:'🧠' },
    ],
    metabolique: [
        { id:'ALI-01', label:"Remplace le riz blanc par de l'attiéké",      xp:3, diff:1, tags:["IMC_eleve","diabete_actif"],         emoji:'🍚' },
        { id:'ALI-02', label:"Évite les boissons sucrées aujourd'hui",       xp:2, diff:1, tags:["IMC_eleve","diabete_actif"],         emoji:'🥤' },
        { id:'ALI-03', label:"Mange un avocat au déjeuner ou au dîner",     xp:3, diff:1, tags:["IMC_eleve","diabete_familial"],      emoji:'🥑' },
        { id:'ALI-07', label:"Commence ton repas par les légumes d'abord",  xp:3, diff:1, tags:["fruits_insuffisants","diabete_actif"],emoji:'🥦' },
        { id:'ALI-08', label:"Bois 2 verres d'eau avant chaque repas",      xp:2, diff:1, tags:["IMC_eleve"],                         emoji:'💧' },
        { id:'SUR-02', label:"Note ta glycémie après le repas principal",    xp:3, diff:1, tags:["diabete_actif","diabete_familial"],  emoji:'📊' },
        { id:'SUR-03', label:"Pèse-toi le matin à jeun et enregistre",      xp:2, diff:1, tags:["IMC_eleve"],                         emoji:'⚖️' },
    ],
    activite: [
        { id:'ACT-01', label:"10 min de marche rapide après le déjeuner",   xp:4, diff:1, tags:["activite_insuffisante","sedentarite"],emoji:'🚶' },
        { id:'ACT-02', label:"Monte les escaliers au lieu de l'ascenseur",  xp:2, diff:1, tags:["sedentarite"],                        emoji:'🪜' },
        { id:'ACT-03', label:"15 min de marche ou vélo en soirée",          xp:4, diff:1, tags:["activite_insuffisante"],              emoji:'🚴' },
        { id:'ACT-04', label:"30 min d'activité modérée (marche, vélo)",    xp:6, diff:2, tags:["activite_insuffisante"],              emoji:'🏊' },
        { id:'ACT-05', label:"3 séries de 10 squats ou pompes à la maison", xp:5, diff:2, tags:["activite_insuffisante"],              emoji:'💪' },
        { id:'ACT-06', label:"Étire-toi 10 min matin ou soir",              xp:3, diff:1, tags:["sedentarite"],                        emoji:'🧘' },
        { id:'ACT-07', label:"Évite de rester assis plus de 2h d'affilée", xp:3, diff:1, tags:["sedentarite"],                        emoji:'⏱️' },
        { id:'ACT-08', label:"Atteins 5000 pas minimum aujourd'hui",         xp:5, diff:2, tags:["activite_insuffisante"],              emoji:'👟' },
    ],
    alimentation: [
        { id:'ALI-04', label:"Limite le sel dans ton repas ce soir",         xp:4, diff:2, tags:["sel_eleve","HTA_familiale"],          emoji:'🧂' },
        { id:'ALI-05', label:"Mange du poisson grillé au lieu de viande",    xp:4, diff:2, tags:["IMC_eleve"],                          emoji:'🐟' },
        { id:'ALI-06', label:"Prépare ton repas à la maison ce soir",        xp:3, diff:2, tags:["IMC_eleve","fruits_insuffisants"],     emoji:'🍳' },
        { id:'ALI-09', label:"Évite les fritures aujourd'hui",                xp:4, diff:2, tags:["IMC_eleve","sel_eleve"],               emoji:'🍌' },
        { id:'ALI-10', label:"Foutou avec soupe légère, sans excès d'huile", xp:3, diff:2, tags:["HTA_familiale"],                       emoji:'🍲' },
        { id:'ALI-2b', label:"3 portions de fruits ou légumes dans la journée",xp:3, diff:1, tags:["fruits_insuffisants"],              emoji:'🥗' },
        { id:'ALI-3b', label:"Bois 1.5L d'eau minimum aujourd'hui",           xp:2, diff:1, tags:[],                                    emoji:'💧' },
    ],
    cardio: [
        { id:'SUR-01', label:"Prends et enregistre ta tension artérielle",   xp:3, diff:1, tags:["HTA_familiale","cardio_familial"],    emoji:'📋' },
        { id:'ACT-3b', label:"20 min de marche à rythme soutenu",            xp:5, diff:2, tags:["IMC_eleve","cardio_familial"],        emoji:'🏃' },
        { id:'STR-1b', label:"Séance de cohérence cardiaque (5 min)",        xp:3, diff:1, tags:["tabac","stress_eleve"],               emoji:'❤️' },
        { id:'ALI-4b', label:"Évite sel et graisses saturées ce soir",       xp:4, diff:2, tags:["HTA_familiale","IMC_eleve"],          emoji:'🥗' },
        { id:'SUR-05', label:"Note ton niveau d'énergie de 1 à 10",          xp:1, diff:1, tags:[],                                    emoji:'⚡' },
        { id:'ACT-6b', label:"10 min d'étirements cardio-doux le matin",    xp:3, diff:1, tags:["tabac","sommeil_court"],              emoji:'🤸' },
        { id:'SUR-04', label:"Mesure ton tour de taille et enregistre",      xp:2, diff:1, tags:["IMC_eleve"],                          emoji:'📏' },
    ],
};

export const META: Record<string, { label:string; emoji:string; color:string; bg:string; poids:string }> = {
    stress_sommeil: { label:'Stress & Sommeil', emoji:'🫁', color:'#7c3aed', bg:'#ede9fe', poids:'15% (S3)' },
    metabolique:    { label:'Métabolisme',      emoji:'🧬', color:'#d97706', bg:'#fef3c7', poids:'dérivé S1' },
    activite:       { label:'Activité',         emoji:'🚶', color:'#1d4ed8', bg:'#eff6ff', poids:'S1 40%' },
    alimentation:   { label:'Alimentation',     emoji:'🥗', color:'#16a34a', bg:'#dcfce7', poids:'S1 30%' },
    cardio:         { label:'Cardio',           emoji:'❤️', color:'#dc2626', bg:'#fee2e2', poids:'30% (S2)' },
};

export function generateMissionMatrix(R: any, p: ProfileV2) {
    const pillarScores: Record<string,number> = {
        cardio:         Math.round(R.blocs.B.score * 100),
        metabolique:    Math.round(R.blocs.C.score * 100),
        stress_sommeil: Math.round(R.blocs.D.score * 100),
        activite:       Math.round(R.blocs.A.detail.act * 100),
        alimentation:   Math.round(R.blocs.A.detail.ali * 100),
    };
    
    const signaux: Record<string, string[]> = {
        cardio:         [...(p.tabac!=='jamais'?['tabac']:[]),...(R.imc>=25?['IMC_eleve']:[]),...(p.antecedents.includes('hypertension')?['HTA_familiale']:[]),...(p.antecedents.includes('cardiaque')?['cardio_familial']:[])],
        metabolique:    [...(R.imc>=25?['IMC_eleve']:[]),...(p.fruits==='rarement'||p.fruits==='1-2x'?['fruits_insuffisants']:[]),...(p.maladie_perso.includes('diabete')?['diabete_actif']:[]),...(p.antecedents.includes('diabete')?['diabete_familial']:[])],
        stress_sommeil: [...(p.sommeil_duree==='<5h'||p.sommeil_duree==='5-6h'?['sommeil_court']:[]),...(p.sommeil_qualite==='mauvaise'?['mauvais_sommeil']:[]),...(p.symptomes.includes('fatigue')?['fatigue_chronique']:[]),...(p.symptomes.includes('anxiete')?['anxiete']:[]),...(p.stress==='eleve'||p.stress==='tres_eleve'?['stress_eleve']:[])],
        activite:       [...(p.activite_jours<=2?['activite_insuffisante']:[]),...(p.temps_assis==='>8h'||p.temps_assis==='6-8h'?['sedentarite']:[])],
        alimentation:   [...(p.fruits==='rarement'||p.fruits==='1-2x'?['fruits_insuffisants']:[]),...(p.sel==='eleve'?['sel_eleve']:[]),...(p.sucre==='souvent'?['sucre_eleve']:[])],
    };

    const sorted_pillars = Object.entries(pillarScores).sort((a,b)=>a[1]-b[1]).map(([k])=>k);
    const PATTERNS = [[0,1,2],[1,2,3],[2,3,4],[3,4,0],[4,0,1],[0,2,4],[1,3,0]];
    const cap  = R.score >= 75 ? 3 : R.score >= 55 ? 2 : 1;

    const recentByPilier: Record<string, Set<string>> = {};
    Object.keys(BANK).forEach(k => { recentByPilier[k] = new Set(); });
    
    const pickM = (pilier: string): any => {
        const pool = BANK[pilier] || [];
        const sigs = signaux[pilier] || [];
        let cands = pool.filter(m => m.diff <= cap && !recentByPilier[pilier]?.has(m.id) && (m.tags.length === 0 || m.tags.some(t => sigs.includes(t))));
        if (!cands.length) cands = pool.filter(m => m.diff <= cap && !recentByPilier[pilier]?.has(m.id));
        if (!cands.length) cands = pool.filter(m => m.diff <= cap);
        if (!cands.length) cands = pool;
        return cands[recentByPilier[pilier]?.size % cands.length] || cands[0];
    };

    const week = PATTERNS.map(([i1,i2,i3]) => {
        const p1=sorted_pillars[i1]||sorted_pillars[0], p2=sorted_pillars[i2]||sorted_pillars[1], p3=sorted_pillars[i3]||sorted_pillars[2];
        const m1=pickM(p1), m2=pickM(p2), m3=pickM(p3);
        if (m1) recentByPilier[p1]=new Set([...recentByPilier[p1],m1.id].slice(-2));
        if (m2) recentByPilier[p2]=new Set([...recentByPilier[p2],m2.id].slice(-2));
        if (m3) recentByPilier[p3]=new Set([...recentByPilier[p3],m3.id].slice(-2));
        return { 
            slot1:{pilier:p1,mission:m1,score:pillarScores[p1]}, 
            slot2:{pilier:p2,mission:m2,score:pillarScores[p2]}, 
            slot3:{pilier:p3,mission:m3,score:pillarScores[p3]} 
        };
    });

    return { week, pillarScores, signaux };
}
