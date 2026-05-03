import { getAlphaLogs, saveAlphaLog } from './database';

export interface AlphaInput {
  energy: number; // 0-100
  sleep: number; // 0-100
  stress: number; // 0-100 (amount of stress, so 0=Zen, 100=Max Stress)
  moral: number; // 0-100
  libido: number; // 0-100 (auto-calculated)
  activity: number; // 0-100
}

export interface AlphaStatus {
  score_vitality: number;
  age_vitality: number;
  v_libido_auto: number;
  v_psychologique: number;
  pilier_critique: string;
  insight_message: string;
  main_action: string;
  micro_action: string;
  challenge: string;
  trend: 'up' | 'down' | 'stable';
  level: string; // Reset, Activation, Control, Peak Performance
  streak: number;
  day: number;
  is_action_completed: boolean;
  actions_recommandees: { id: string, text: string }[];
  flags?: string[];
}

const ACTION_LIBRARY: Record<string, any> = {
  physical_fatigue: {
    phase1: [
      { main: "Sieste flash de 20 min", micro: "Hydratation : 2 verres d'eau", msg: "Tes batteries sont à plat. Priorité à la récupération brute." },
      { main: "Coucher à 22h précisément", micro: "Zéro écran 1h avant lit", msg: "Le sommeil profond répare tes tissus et tes hormones." }
    ],
    phase2: [
      { main: "Marche active 15 min au soleil", micro: "Étirements légers (5 min)", msg: "Réintroduisons du mouvement sans épuiser le système." }
    ]
  },
  mental_block: {
    phase1: [
      { main: "Méditation 10 min (Focus)", micro: "Pause téléphone 30 min", msg: "Ton stress bloque ton énergie. Calme le mental." },
      { main: "Journaling : 3 succès du jour", micro: "Respiration 4-7-8 (2 min)", msg: "Le stress chronique est l'ennemi n°1 de la vitalité masculine." }
    ]
  },
  stimulation_deficit: {
    phase2: [
      { main: "Visualisation positive 5 min", micro: "Complimenter un proche", msg: "Relance la connexion neurale avec ton désir." }
    ],
    phase3: [
      { main: "Défi : Sortie sociale active", micro: "Postures de yoga (Alpha)", msg: "Booste ta testostérone par l'action et la posture." }
    ]
  },
  default: {
    phase1: [{ main: "Repos complet", micro: "Lecture 10 min", msg: "Phase de Reset : On nettoie le système." }],
    phase2: [{ main: "Entraînement HIIT léger", micro: "10 pompes", msg: "Phase d'Activation : On réveille le métabolisme." }],
    phase3: [{ main: "HIIT intense + Bain froid", micro: "Douche froide 1 min", msg: "Phase de Contrôle : On forge la résilience." }],
    phase4: [{ main: "Entraînement Alpha (Max)", micro: "Sprint 30s", msg: "Phase Peak : Tu es au sommet de ta forme." }]
  }
};

export function calculatePsychologicalScore(moral: number, stress: number) {
  // stress in formula is level of stress (0=Zen, 100=Stressé)
  // Calmness = (100 - stress)
  const score = (moral * 0.6) + ((100 - stress) * 0.4);
  return Math.min(100, Math.max(0, score));
}

export function calculateAutoLibido(input: Omit<AlphaInput, 'libido'>, age: number = 25) {
  const v_psy = calculatePsychologicalScore(input.moral, input.stress);
  
  const age_factor = Math.max(0, 100 - (age - 25) * 1.2);
  let libido_raw = (0.30 * input.energy) + (0.25 * input.sleep) + (0.20 * v_psy) + (0.15 * input.activity) + (0.10 * age_factor);
  
  let penalty = 0;
  if (input.sleep < 40) penalty += 15;
  if (input.energy < 40) penalty += 10;
  if (v_psy < 40) penalty += 10;
  if (input.activity < 30) penalty += 5;

  let v_libido = Math.min(100, Math.max(0, libido_raw - penalty));

  // Coherence filter
  if (input.sleep < 30 && v_libido > 70) v_libido = 60;
  if (v_psy < 30 && v_libido > 65) v_libido = 55;

  return v_libido;
}

export function calculateVitalityScore(input: AlphaInput, age: number = 25) {
  const v_psy = calculatePsychologicalScore(input.moral, input.stress);
  const v_libido = calculateAutoLibido(input, age);
  
  let score = (0.25 * input.energy) + (0.20 * input.sleep) + (0.20 * v_psy) + (0.20 * v_libido) + (0.15 * input.activity);

  return Math.min(100, Math.max(0, score));
}

export function calculateAgeOfVitality(realAge: number, score: number) {
  const age_v = realAge + ((100 - score) * 0.2);
  return Math.min(realAge + 15, Math.max(realAge - 7, age_v));
}

export function classifyProfile(input: AlphaInput, history: any[]) {
  const v_psy = calculatePsychologicalScore(input.moral, input.stress);
  
  if (input.sleep < 50 && input.energy < 50) return "physical_fatigue";
  if (v_psy < 50) return "mental_block";
  
  // Trend analysis for libido
  if (history.length >= 3) {
    const last3 = history.slice(0, 3).map(h => h.libido);
    if (last3[0] < last3[1] && last3[1] < last3[2]) return "progressive_shutdown";
  }

  if (input.libido < 60 && input.energy >= 60 && input.sleep >= 60) return "stimulation_deficit";

  return "balanced";
}

export const checkPersistentAlerts = (history: any[]) => {
    if (history.length < 5) return null;
    
    const last5 = history.slice(0, 5);
    
    // Chronic Fatigue
    if (last5.every(h => h.score_vitality < 50)) {
        return { type: 'alert', message: "Fatigue chronique détectée. Repos forcé recommandé." };
    }
    
    // Persistent Sleep Issues
    if (last5.every(h => h.sleep < 50)) {
        return { type: 'alert', message: "Troubles du sommeil persistants depuis 5 jours." };
    }
    
    // Hormonal Imbalance / Libido Alert
    if (last5.every(h => h.libido < 60 || h.score_vitality < 50)) {
        return { type: 'redirect', message: "Déséquilibre hormonal ou fatigue profonde détectée. Consulte Dr Esdras.", route: 'Conversation' };
    }
    
    return null;
};

export const getAlphaStatus = async (realAge: number): Promise<AlphaStatus> => {
  const history = await getAlphaLogs(30);
  const today = new Date().toISOString().split('T')[0];
  const lastLog = history.find(h => h.date_jour === today) || history[0];

  const day = history.length;
  const streak = calculateStreak(history);
  
  let score = 0;
  let age_v = realAge;
  let v_psy = 50;
  let v_libido_auto = 50;
  let input: AlphaInput = { energy: 50, sleep: 50, stress: 50, moral: 50, libido: 50, activity: 50 };

  if (lastLog) {
    input = {
      energy: lastLog.energy,
      sleep: lastLog.sleep,
      stress: lastLog.stress,
      moral: lastLog.moral || 50,
      libido: lastLog.libido,
      activity: lastLog.activity
    };
    v_psy = calculatePsychologicalScore(input.moral, input.stress);
    v_libido_auto = calculateAutoLibido(input, realAge);
    score = lastLog.score_vitality || calculateVitalityScore(input, realAge);
    age_v = lastLog.age_vitality || calculateAgeOfVitality(realAge, score);
  }

  // Pillars Criticality with Priority: Sommeil > Pilier psychologique > Énergie > Libido > Activité
  const pillars = [
    { name: 'Sommeil', val: input.sleep, priority: 1 },
    { name: 'Pilier psychologique', val: v_psy, priority: 2 },
    { name: 'Énergie', val: input.energy, priority: 3 },
    { name: 'Libido', val: v_libido_auto, priority: 4 },
    { name: 'Activité', val: input.activity, priority: 5 }
  ].sort((a, b) => {
    if (a.val !== b.val) return a.val - b.val;
    return a.priority - b.priority;
  });

  const pilier_critique = pillars[0].name;

  // Trend
  let trend: any = 'stable';
  if (history.length >= 2) {
    const prevScore = history[1]?.score_vitality || 0;
    if (score > prevScore + 2) trend = 'up';
    else if (score < prevScore - 2) trend = 'down';
  }

  // Level & Phase
  let level = "Reset";
  let phase = "phase1";
  if (day > 21) { level = "Peak Performance"; phase = "phase4"; }
  else if (day > 14) { level = "Control"; phase = "phase3"; }
  else if (day > 7) { level = "Activation"; phase = "phase2"; }

  // Actions Library expanded to match request
  const actions_recommandees = [
    { id: 'act_1', text: "Action du jour Alpha" },
    { id: 'act_2', text: "Micro-défi Vitalité" }
  ];

  // Specific actions based on critical pillar
  if (pilier_critique === 'Sommeil') actions_recommandees[0].text = "Filtre lumière bleue & coucher régulier";
  else if (pilier_critique === 'Pilier psychologique') actions_recommandees[0].text = "Cohérence cardiaque ou méditation 5 min";
  else if (pilier_critique === 'Énergie') actions_recommandees[0].text = "Sieste courte & hydratation max";
  else if (pilier_critique === 'Libido') actions_recommandees[0].text = "Étirements matin & nutrition hormonale";
  else if (pilier_critique === 'Activité') actions_recommandees[0].text = "Challenge 10 min cardio ou marche active";

  const alert = checkPersistentAlerts(history);

  const flags: string[] = [];
  if (v_libido_auto < 50 && input.energy < 50) flags.push("hormonal_risk");
  if (v_psy < 40) flags.push("mental_stress");
  if (input.activity < 40 && v_libido_auto < 60) flags.push("vascular_risk");

  return {
    score_vitality: Math.round(score),
    age_vitality: Math.round(age_v * 10) / 10,
    v_libido_auto: Math.round(v_libido_auto),
    v_psychologique: Math.round(v_psy),
    pilier_critique,
    insight_message: alert ? alert.message : (flags.includes("mental_stress") ? "Ton stress impacte directement ta vitalité et ta libido." : (v_psy < 60 ? "Ton moral ou ton stress impacte directement ton énergie." : "Continue comme ça, ton équilibre est bon.")),
    main_action: actions_recommandees[0].text,
    micro_action: actions_recommandees[1].text,
    challenge: "Compléter les 2 actions aujourd'hui",
    trend,
    level,
    streak,
    day: day + 1,
    is_action_completed: lastLog?.daily_action_completed === 1,
    actions_recommandees,
    flags
  };
};

const calculateStreak = (history: any[]) => {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < history.length; i++) {
    const logDate = new Date(history[i].date_jour);
    const diff = Math.floor((today.getTime() - logDate.getTime()) / (1000 * 3600 * 24));
    if (diff === i || diff === i + 1) {
      if (history[i].daily_action_completed) streak++;
      else break;
    } else break;
  }
  return streak;
};
