// src/services/MissionService.ts
// Système de missions quotidiennes VITALIA — Version 1.0 · 18 avril 2026

import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ───────────────────────────────────────────────────────────────────

export type Pillar = 'alimentation' | 'activite' | 'stress_sommeil' | 'surveillance';
export type MissionStatus = 'pending' | 'completed' | 'skipped';

export interface Mission {
  id: string;
  pillar: Pillar;
  label: string;
  condition_tags: string[];
  difficulty: 1 | 2 | 3;
  xp_points: number;
  emoji: string;
  color: string;
}

export interface DailyMission {
  mission: Mission;
  slot_position: 1 | 2 | 3;
  status: MissionStatus;
  xp_earned: number;
  assigned_date: string;
}

export interface UserMissionRules {
  has_hta: boolean;
  has_diabetes: boolean;
  has_cardio_risk: boolean;    // score < 60 ou antécédent
  imc_category: 'normal' | 'surpoids' | 'obesite';  // normal <25, surpoids 25-30, obesite >30
  imc_value: number;
  health_score: number;
  is_new_profile: boolean;    // semaine 1 → difficulté 1 uniquement
}

// ─── Banque de missions complète ─────────────────────────────────────────────

export const MISSION_BANK: Mission[] = [
  // 2.1 Pilier Alimentation
  { id: 'ALI-01', pillar: 'alimentation', label: "Remplace le riz blanc par de l'attiéké au déjeuner", condition_tags: ['diabete', 'IMC_eleve'], difficulty: 1, xp_points: 3, emoji: '🍚', color: '#10B981' },
  { id: 'ALI-02', pillar: 'alimentation', label: 'Évite les boissons sucrées aujourd\'hui (sodas, jus industriels)', condition_tags: ['diabete', 'IMC_eleve'], difficulty: 1, xp_points: 2, emoji: '🥤', color: '#10B981' },
  { id: 'ALI-03', pillar: 'alimentation', label: 'Mange un avocat au déjeuner ou au dîner', condition_tags: ['cardio_faible', 'cholesterol'], difficulty: 1, xp_points: 3, emoji: '🥑', color: '#10B981' },
  { id: 'ALI-04', pillar: 'alimentation', label: 'Limite le sel dans ton repas ce soir', condition_tags: ['HTA', 'cardio_faible'], difficulty: 2, xp_points: 4, emoji: '🧂', color: '#10B981' },
  { id: 'ALI-05', pillar: 'alimentation', label: 'Mange du poisson grillé au lieu de viande rouge ce soir', condition_tags: ['cardio_faible', 'cholesterol'], difficulty: 2, xp_points: 4, emoji: '🐟', color: '#10B981' },
  { id: 'ALI-06', pillar: 'alimentation', label: 'Prépare ton repas à la maison (évite les maquis ce soir)', condition_tags: ['IMC_eleve', 'diabete'], difficulty: 2, xp_points: 3, emoji: '🍳', color: '#10B981' },
  { id: 'ALI-07', pillar: 'alimentation', label: 'Commence ton repas par des légumes avant les féculents', condition_tags: ['glycemie', 'diabete'], difficulty: 1, xp_points: 3, emoji: '🥦', color: '#10B981' },
  { id: 'ALI-08', pillar: 'alimentation', label: 'Bois 2 verres d\'eau avant chaque repas aujourd\'hui', condition_tags: ['IMC_eleve'], difficulty: 1, xp_points: 2, emoji: '💧', color: '#10B981' },
  { id: 'ALI-09', pillar: 'alimentation', label: 'Évite les fritures aujourd\'hui (alloco, banane frite)', condition_tags: ['cardio_faible', 'IMC_eleve'], difficulty: 2, xp_points: 4, emoji: '🍌', color: '#10B981' },
  { id: 'ALI-10', pillar: 'alimentation', label: 'Mange du foutou avec soupe légère, sans excès d\'huile de palme', condition_tags: ['cardio_faible', 'HTA'], difficulty: 2, xp_points: 3, emoji: '🍲', color: '#10B981' },

  // 2.2 Pilier Activité physique
  { id: 'ACT-01', pillar: 'activite', label: '10 min de marche rapide après le déjeuner', condition_tags: ['IMC_eleve', 'cardio_faible'], difficulty: 1, xp_points: 4, emoji: '🚶', color: '#3B82F6' },
  { id: 'ACT-02', pillar: 'activite', label: 'Monte les escaliers au lieu de l\'ascenseur aujourd\'hui', condition_tags: ['cardio_faible', 'sedentarite'], difficulty: 1, xp_points: 2, emoji: '🪜', color: '#3B82F6' },
  { id: 'ACT-03', pillar: 'activite', label: '15 min de marche ou vélo en soirée', condition_tags: ['IMC_eleve', 'cardio_faible'], difficulty: 1, xp_points: 4, emoji: '🚴', color: '#3B82F6' },
  { id: 'ACT-04', pillar: 'activite', label: '30 min d\'activité modérée (marche rapide, natation, vélo)', condition_tags: ['IMC_eleve', 'cardio_faible'], difficulty: 2, xp_points: 6, emoji: '🏊', color: '#3B82F6' },
  { id: 'ACT-05', pillar: 'activite', label: 'Fais 3 séries de 10 squats ou pompes à la maison', condition_tags: ['IMC_eleve'], difficulty: 2, xp_points: 5, emoji: '💪', color: '#3B82F6' },
  { id: 'ACT-06', pillar: 'activite', label: 'Étire-toi 10 min matin ou soir', condition_tags: ['stress', 'recuperation'], difficulty: 1, xp_points: 3, emoji: '🧘', color: '#3B82F6' },
  { id: 'ACT-07', pillar: 'activite', label: 'Évite de rester assis plus de 2h d\'affilée aujourd\'hui', condition_tags: ['sedentarite', 'cardio_faible'], difficulty: 1, xp_points: 3, emoji: '⏱️', color: '#3B82F6' },
  { id: 'ACT-08', pillar: 'activite', label: 'Marche 5000 pas minimum aujourd\'hui', condition_tags: ['IMC_eleve', 'cardio_faible', 'diabete'], difficulty: 2, xp_points: 5, emoji: '👟', color: '#3B82F6' },

  // 2.3 Pilier Stress & Sommeil
  { id: 'STR-01', pillar: 'stress_sommeil', label: 'Fais 3 min de respiration guidée dans l\'app', condition_tags: ['stress', 'cardio_faible'], difficulty: 1, xp_points: 3, emoji: '🫁', color: '#8B5CF6' },
  { id: 'STR-02', pillar: 'stress_sommeil', label: 'Couche-toi avant 22h30 ce soir', condition_tags: ['sommeil', 'recuperation'], difficulty: 2, xp_points: 4, emoji: '🌙', color: '#8B5CF6' },
  { id: 'STR-03', pillar: 'stress_sommeil', label: 'Pose ton téléphone 30 min avant de dormir', condition_tags: ['sommeil', 'stress'], difficulty: 2, xp_points: 3, emoji: '📵', color: '#8B5CF6' },
  { id: 'STR-04', pillar: 'stress_sommeil', label: 'Prends 5 min de pause silencieuse dans la journée', condition_tags: ['stress'], difficulty: 1, xp_points: 2, emoji: '🤫', color: '#8B5CF6' },
  { id: 'STR-05', pillar: 'stress_sommeil', label: 'Écris 3 choses positives qui se sont passées aujourd\'hui', condition_tags: ['anxiete', 'stress'], difficulty: 1, xp_points: 2, emoji: '📝', color: '#8B5CF6' },
  { id: 'STR-06', pillar: 'stress_sommeil', label: 'Évite la caféine après 15h aujourd\'hui', condition_tags: ['sommeil', 'HTA'], difficulty: 2, xp_points: 3, emoji: '☕', color: '#8B5CF6' },
  { id: 'STR-07', pillar: 'stress_sommeil', label: 'Fais une session de 5 min de méditation guidée', condition_tags: ['stress', 'cardio_faible'], difficulty: 1, xp_points: 3, emoji: '🧠', color: '#8B5CF6' },

  // 2.4 Pilier Surveillance active
  { id: 'SUR-01', pillar: 'surveillance', label: 'Prends et enregistre ta tension artérielle ce soir', condition_tags: ['HTA'], difficulty: 1, xp_points: 3, emoji: '📋', color: '#F97316' },
  { id: 'SUR-02', pillar: 'surveillance', label: 'Note ta glycémie après le repas principal', condition_tags: ['diabete', 'IMC_eleve'], difficulty: 1, xp_points: 3, emoji: '📊', color: '#F97316' },
  { id: 'SUR-03', pillar: 'surveillance', label: 'Pèse-toi le matin à jeun et enregistre', condition_tags: ['IMC_eleve'], difficulty: 1, xp_points: 2, emoji: '⚖️', color: '#F97316' },
  { id: 'SUR-04', pillar: 'surveillance', label: 'Mesure ton tour de taille et enregistre', condition_tags: ['cardio_faible', 'IMC_eleve'], difficulty: 1, xp_points: 2, emoji: '📏', color: '#F97316' },
  { id: 'SUR-05', pillar: 'surveillance', label: "Note ton niveau d'énergie de 1 à 10 dans l'app", condition_tags: ['tous'], difficulty: 1, xp_points: 1, emoji: '⚡', color: '#F97316' },
  { id: 'SUR-06', pillar: 'surveillance', label: 'Réponds au questionnaire de stress du jour', condition_tags: ['stress', 'anxiete'], difficulty: 1, xp_points: 2, emoji: '📋', color: '#F97316' },
];

// ─── Utilitaires ──────────────────────────────────────────────────────────────

const STORAGE_KEY = 'vitalia_daily_missions';
const HISTORY_KEY = 'vitalia_mission_history';

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getMissionsForPillar(pillar: Pillar, excludeIds: string[], difficultyCap: number): Mission[] {
  return MISSION_BANK.filter(m =>
    m.pillar === pillar &&
    !excludeIds.includes(m.id) &&
    m.difficulty <= difficultyCap
  );
}

// ─── Algorithme de génération ─────────────────────────────────────────────────

export function generateDailyMissions(rules: UserMissionRules, recentMissionIds: string[] = []): DailyMission[] {
  const today = getToday();
  const selectedMissions: Mission[] = [];
  const usedPillars: Pillar[] = [];
  const difficultyCap = rules.is_new_profile ? 1 : 2;
  const excludeIds = recentMissionIds;

  const addMission = (mission: Mission) => {
    selectedMissions.push(mission);
    usedPillars.push(mission.pillar);
  };

  const pickFrom = (pillar: Pillar): Mission | null => {
    const pool = getMissionsForPillar(pillar, [...excludeIds, ...selectedMissions.map(m => m.id)], difficultyCap);
    return pool.length > 0 ? pickRandom(pool) : null;
  };

  // ── Priorité 1 : HTA actif → SUR-01 en slot 1
  if (rules.has_hta) {
    const sur01 = MISSION_BANK.find(m => m.id === 'SUR-01');
    if (sur01 && !excludeIds.includes('SUR-01')) addMission(sur01);

    // Slot 2 : ACT cardio
    const act = pickFrom('activite');
    if (act) addMission(act);

    // Slot 3 : ALI faible sel/gras (ALI-04, ALI-05, ALI-10 en priorité)
    const aliHta = MISSION_BANK.find(m =>
      ['ALI-04', 'ALI-05', 'ALI-10'].includes(m.id) &&
      !excludeIds.includes(m.id) &&
      !selectedMissions.find(s => s.id === m.id) &&
      m.difficulty <= difficultyCap
    );
    if (aliHta) addMission(aliHta);
    else {
      const ali = pickFrom('alimentation');
      if (ali) addMission(ali);
    }
  }
  // ── Priorité 2 : Diabète / glycémie → SUR-02 + ALI ciblée + ACT
  else if (rules.has_diabetes) {
    const sur02 = MISSION_BANK.find(m => m.id === 'SUR-02');
    if (sur02 && !excludeIds.includes('SUR-02')) addMission(sur02);

    const aliDiabete = MISSION_BANK.find(m =>
      ['ALI-01', 'ALI-02', 'ALI-07'].includes(m.id) &&
      !excludeIds.includes(m.id) &&
      !selectedMissions.find(s => s.id === m.id) &&
      m.difficulty <= difficultyCap
    ) ?? pickFrom('alimentation');
    if (aliDiabete) addMission(aliDiabete);

    const act = pickFrom('activite');
    if (act) addMission(act);
  }
  // ── Priorité 3 : IMC > 27 → ALI + ACT
  else if (rules.imc_category === 'surpoids' || rules.imc_category === 'obesite') {
    const ali = pickFrom('alimentation');
    if (ali) addMission(ali);

    const act = pickFrom('activite');
    if (act) addMission(act);

    // Slot 3 : STR équilibré
    const str = pickFrom('stress_sommeil');
    if (str) addMission(str);
  }
  // ── Priorité 4 : Score cardio < 60
  else if (rules.has_cardio_risk || rules.health_score < 60) {
    const actCardio = MISSION_BANK.find(m =>
      ['ACT-01', 'ACT-03', 'ACT-04', 'ACT-08'].includes(m.id) &&
      !excludeIds.includes(m.id) &&
      m.difficulty <= difficultyCap
    ) ?? pickFrom('activite');
    if (actCardio) addMission(actCardio);

    const str = pickFrom('stress_sommeil');
    if (str) addMission(str);

    const ali = pickFrom('alimentation');
    if (ali) addMission(ali);
  }
  // ── Priorité 5 : Profil standard → Mix ALI + ACT + STR
  else {
    const ali = pickFrom('alimentation');
    if (ali) addMission(ali);

    const act = pickFrom('activite');
    if (act) addMission(act);

    const str = pickFrom('stress_sommeil');
    if (str) addMission(str);
  }

  // ── Compléter si < 3 missions (fallback)
  const pillarsOrder: Pillar[] = ['alimentation', 'activite', 'stress_sommeil', 'surveillance'];
  while (selectedMissions.length < 3) {
    const nextPillar = pillarsOrder.find(p => !usedPillars.includes(p));
    if (!nextPillar) break;
    const mission = pickFrom(nextPillar);
    if (mission) addMission(mission);
    else usedPillars.push(nextPillar); // évite la boucle infinie
  }

  return selectedMissions.slice(0, 3).map((mission, index) => ({
    mission,
    slot_position: (index + 1) as 1 | 2 | 3,
    status: 'pending',
    xp_earned: 0,
    assigned_date: today,
  }));
}

// ─── Calcul des règles utilisateur depuis son profil ─────────────────────────

export function buildUserMissionRules(
  userInfo: any,
  healthScore: number,
  cardioRisk: string | null
): UserMissionRules {
  const poids = parseFloat(userInfo?.poids) || 0;
  const taille = parseFloat(userInfo?.taille) || 0;
  const imc = poids && taille ? poids / ((taille / 100) ** 2) : 0;

  let imc_category: 'normal' | 'surpoids' | 'obesite' = 'normal';
  if (imc >= 30) imc_category = 'obesite';
  else if (imc >= 25) imc_category = 'surpoids';

  const has_hta = cardioRisk === 'high' || (userInfo?.antecedents || '').toLowerCase().includes('hta');
  const has_diabetes = (userInfo?.glycemie && parseFloat(userInfo.glycemie) > 1.26) ||
    (userInfo?.antecedents || '').toLowerCase().includes('diabet');
  const has_cardio_risk = cardioRisk === 'high' || cardioRisk === 'moderate' || healthScore < 60;

  return {
    has_hta,
    has_diabetes,
    has_cardio_risk,
    imc_category,
    imc_value: imc,
    health_score: healthScore,
    is_new_profile: false,
  };
}

// ─── Persistance AsyncStorage ─────────────────────────────────────────────────

export async function loadOrGenerateDailyMissions(
  userInfo: any,
  healthScore: number,
  cardioRisk: string | null
): Promise<DailyMission[]> {
  const today = getToday();

  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed: { date: string; missions: DailyMission[] } = JSON.parse(stored);
      if (parsed.date === today) {
        return parsed.missions; // missions déjà générées pour aujourd'hui
      }
    }
  } catch (_) {}

  // Charger l'historique pour anti-répétition
  let recentIds: string[] = [];
  try {
    const historyRaw = await AsyncStorage.getItem(HISTORY_KEY);
    if (historyRaw) recentIds = JSON.parse(historyRaw);
  } catch (_) {}

  const rules = buildUserMissionRules(userInfo, healthScore, cardioRisk);
  const missions = generateDailyMissions(rules, recentIds);

  // Sauvegarder
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ date: today, missions }));
    const newHistory = [...recentIds, ...missions.map(m => m.mission.id)].slice(-6); // 2 derniers jours
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  } catch (_) {}

  return missions;
}

export async function completeMission(missionId: string, healthScore: number): Promise<DailyMission[]> {
  const today = getToday();
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed: { date: string; missions: DailyMission[] } = JSON.parse(stored);
    const multiplier = healthScore > 75 ? 1.0 : healthScore >= 55 ? 1.5 : 2.0;

    const updated = parsed.missions.map(dm => {
      if (dm.mission.id === missionId && dm.status === 'pending') {
        return {
          ...dm,
          status: 'completed' as MissionStatus,
          xp_earned: Math.round(dm.mission.xp_points * multiplier),
        };
      }
      return dm;
    });

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ date: today, missions: updated }));
    return updated;
  } catch (_) {
    return [];
  }
}
