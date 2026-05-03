import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPatientProfile, saveHTALog, saveGlucoseEntry, getHTALogs, getGlucoseLogs } from './database';
import { HealthEngineRules } from '../constants/HealthEngineRules';

// ─── Interfaces ────────────────────────────────────────────────────────────────

export interface HealthEngineProfile {
    prenom: string;
    age: number;
    sexe: 'Masculin' | 'Féminin';
    conditions: string[];
    tension_initiale: { sys: number; dia: number } | null;
    glycemie_initiale: number | null;
    poids_kg: number;
    taille_cm: number;
    activity_level: 'low' | 'medium' | 'high';
    stress_level: 'low' | 'medium' | 'high';
    sleep_quality: 'bad' | 'average' | 'good';
    diet_quality: 'poor' | 'average' | 'good';
    fatigue: boolean;
}

export interface MSNMBlock {
    id: 'MEASURE' | 'SPORT' | 'NUTRITION' | 'MENTAL';
    icon: string;
    color: string;
    title: string;
    goal: string;
    actions: string[];       // Translated action label (1 per block)
    actionKeys: string[];    // Raw key for ideal_times / instruction lookup
    instruction: string;     // Specific instruction for the chosen action
    instructions: string[];  // General block instructions
    idealTime?: string;      // For walk actions
    examples?: string;       // Concrete food/activity examples (shown in block)
    sgrActive?: boolean;
    moduleRelaxation?: string;
    fatigueRelax?: boolean;  // True when fatigue is active → shows auto-relax CTA
    level?: number;
}

export interface DailyHealthContent {
    day: number;
    level: number;
    phase: string;
    mode: string;
    objective: string;
    blocks: MSNMBlock[];
    motivation: string;
    indicator: string;
    expectedEffect: string;
    adaptationNote?: string;
    emergencyAlert?: string;
}

// ─── Service ───────────────────────────────────────────────────────────────────

export class HealthEngineService {
    static readonly PROGRAM_START_DATE_KEY = '@health_engine_start_date';
    static readonly DEBUG_DAY_OVERRIDE_KEY = '@health_engine_debug_day';
    static readonly FATIGUE_STATE_KEY      = '@health_engine_fatigue';
    static readonly ADHERENCE_KEY          = '@health_engine_adherence';
    static readonly TENSION_TREND_KEY      = '@health_engine_tension_trend';
    static readonly GLYCEMIA_TREND_KEY     = '@health_engine_glycemia_trend';

    // ── Profile ──────────────────────────────────────────────────────────────
    static async getEngineProfile(): Promise<HealthEngineProfile> {
        const rawProfile = await getPatientProfile();
        const htaLogs    = await getHTALogs();
        const glycoLogs  = await getGlucoseLogs();
        const fatigue    = (await AsyncStorage.getItem(this.FATIGUE_STATE_KEY)) === 'true';

        const latestHTA = htaLogs[0];
        const latestGly = glycoLogs[0];

        const stressVal = 7; // default
        const sleepVal  = 6; // default

        return {
            prenom:    rawProfile?.prenom || 'Ami',
            age:       rawProfile?.age    || 35,
            sexe:      rawProfile?.sexe === 'Féminin' ? 'Féminin' : 'Masculin',
            conditions: rawProfile?.conditions ? JSON.parse(rawProfile.conditions) : ['HTA', 'PREDIABETE'],
            tension_initiale: latestHTA
                ? { sys: latestHTA.systolique, dia: latestHTA.diastolique }
                : rawProfile?.tension_initiale
                    ? JSON.parse(rawProfile.tension_initiale)
                    : { sys: 145, dia: 95 },
            glycemie_initiale: latestGly?.value ?? rawProfile?.glycemie_initiale ?? 1.3,
            poids_kg:   rawProfile?.poids  || 75,
            taille_cm:  rawProfile?.taille || 170,
            activity_level: 'low',
            stress_level:   stressVal > 7 ? 'high' : stressVal > 4 ? 'medium' : 'low',
            sleep_quality:  sleepVal  < 4 ? 'bad'  : sleepVal  < 7 ? 'average' : 'good',
            diet_quality:   'average',
            fatigue,
        };
    }

    // ── Save Metrics ──────────────────────────────────────────────────────────
    static async saveDailyMetrics(data: {
        sys: string; dia: string; gly: string; stress: number; fatigue?: boolean;
    }): Promise<void> {
        if (data.sys && data.dia) {
            await saveHTALog({
                systolique:  parseInt(data.sys, 10),
                diastolique: parseInt(data.dia, 10),
                pouls:   70,
                moment:  'bilan_quotidien',
                contexte: JSON.stringify(['auto_suivi']),
            });
            const trend = parseInt(data.sys, 10) <= 140 ? 'improving' : 'stable';
            await AsyncStorage.setItem(this.TENSION_TREND_KEY, trend);
        }
        if (data.gly) {
            await saveGlucoseEntry(parseFloat(data.gly), 'bilan_quotidien');
            const trend = parseFloat(data.gly) < 1.1 ? 'improving' : 'stable';
            await AsyncStorage.setItem(this.GLYCEMIA_TREND_KEY, trend);
        }
        if (data.fatigue !== undefined) {
            await AsyncStorage.setItem(this.FATIGUE_STATE_KEY, String(data.fatigue));
        }
        await AsyncStorage.setItem(this.ADHERENCE_KEY, new Date().toISOString().split('T')[0]);
    }

    // ── Day Tracking ──────────────────────────────────────────────────────────
    static async getCurrentDay(): Promise<number> {
        const debugDay = await AsyncStorage.getItem(this.DEBUG_DAY_OVERRIDE_KEY);
        if (debugDay) return parseInt(debugDay, 10);
        const startStr = await AsyncStorage.getItem(this.PROGRAM_START_DATE_KEY);
        if (!startStr) {
            await AsyncStorage.setItem(this.PROGRAM_START_DATE_KEY, new Date().toISOString());
            return 1;
        }
        const diff = Math.floor((Date.now() - new Date(startStr).getTime()) / (1000 * 60 * 60 * 24));
        return Math.min(90, Math.max(1, diff + 1));
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  ALGORITHME PRINCIPAL MSNM_1.1 — GÉNÉRATION JOUR PAR JOUR
    //  Inputs: day, profile, optional {adherence, tensionTrend, glycemiaTrend}
    //  Output: DailyHealthContent with 4 adaptive blocks
    // ─────────────────────────────────────────────────────────────────────────
    static getDailyContent(
        day: number,
        profile: HealthEngineProfile,
        options?: {
            adherence?:     'good' | 'low';
            tensionTrend?:  'improving' | 'stable' | 'worsening';
            glycemiaTrend?: 'improving' | 'stable' | 'worsening';
            overrideMode?:  'HTA' | 'PREDIABETE' | 'MIXED';
        }
    ): DailyHealthContent {
        const r   = HealthEngineRules as any;
        const eng = r.daily_engine;

        const adherence     = options?.adherence     ?? 'good';
        const tensionTrend  = options?.tensionTrend  ?? 'stable';
        const glycemiaTrend = options?.glycemiaTrend ?? 'stable';

        // ── 1. Safety thresholds ────────────────────────────────────────────
        const sys = profile.tension_initiale?.sys ?? 0;
        const dia = profile.tension_initiale?.dia ?? 0;
        const gly = profile.glycemie_initiale      ?? 0;
        const isEmergency       = sys > 180 || dia > 110;
        const needsConsultation = sys > 160 || gly > 1.3;

        // ── 2. Mode selection — direct clinical thresholds (spec MSNM_1.1) ───
        const isHTA        = sys >= 140 || dia >= 90;
        const isPrediabete = gly >= 1.1;
        let mode: 'HTA' | 'PREDIABETE' | 'MIXED';
        if (options?.overrideMode) {
            mode = options.overrideMode;
        } else if (isHTA && isPrediabete) {
            mode = 'MIXED';
        } else if (isHTA) {
            mode = 'HTA';
        } else if (isPrediabete) {
            mode = 'PREDIABETE';
        } else {
            // Neither threshold met — fallback to declared conditions
            const c = profile.conditions;
            const hasH = c.includes('HTA');
            const hasG = c.some(x => x.includes('DIAB'));
            if (hasH && hasG)      mode = 'MIXED';
            else if (hasH)         mode = 'HTA';
            else if (hasG)         mode = 'PREDIABETE';
            else                   mode = 'HTA'; // ultimate fallback
        }

        // ── 3. Level (1→3 based on day) ─────────────────────────────────────
        let level = day <= 30 ? 1 : day <= 60 ? 2 : 3;

        // ── 4. Decision engine ──────────────────────────────────────────────
        let simplifyToTwo  = false;
        let boostMental    = false;
        let adaptNote: string | undefined;

        // Low adherence → simplify to level 1, only 2 blocks
        if (adherence === 'low') {
            simplifyToTwo = true;
            level         = 1;
            adaptNote     = eng.messages.simplify_notice;
        }
        // Fatigue → reduce level, lightest sport
        if (profile.fatigue) {
            level     = Math.max(1, level - 1);
            adaptNote = adaptNote ?? eng.messages.fatigue_notice;
        }
        // High stress → promote mental block
        if (profile.stress_level === 'high') boostMental = true;

        // Worsening trends
        if (tensionTrend === 'worsening' || glycemiaTrend === 'worsening') {
            adaptNote = adaptNote ?? eng.messages.worsening_alert;
        }

        // ── 5. Daily variation — anti repetition via day%pool rotation ──────
        const sportPool     = (eng.sport_matrix[mode][String(level)] as string[]);
        const nutritionPool = (eng.nutrition_matrix[mode]            as string[]);
        const mentalPool    = (eng.mental_matrix                     as string[]);

        const sportKey     = sportPool[    day % sportPool.length];
        const nutritionKey = nutritionPool[day % nutritionPool.length];
        const mentalOffset = boostMental ? Math.ceil(mentalPool.length / 2) : 0;
        const mentalKey    = mentalPool[(day + mentalOffset) % mentalPool.length];

        // ── 6. Helpers ───────────────────────────────────────────────────────
        const t   = (k: string) => (eng.translations[k]        as string) || k;
        const ins = (k: string) => (eng.action_instructions[k] as string) || '';
        const idt = (k: string) => (eng.ideal_times[k]         as string) || '';

        // ── 7. Build all 4 blocks ────────────────────────────────────────────

        // MEASURE — alternates for MIXED mode day by day
        const measureKeys = eng.blocks.MEASURE.actions[mode] as string[];
        const measureKey  = measureKeys[day % measureKeys.length];

        const measureBlock: MSNMBlock = {
            id: 'MEASURE', icon: 'pulse', color: '#3B82F6',
            title: 'Mesure', goal: eng.blocks.MEASURE.goal,
            actions: [t(measureKey)], actionKeys: [measureKey],
            instruction: ins(measureKey),
            instructions: eng.blocks.MEASURE.instructions,
            level,
        };

        // SPORT — level-adapted, variation daily
        // Rule: if light_stretching → always pair with walk_10_min (walk first)
        //       if fatigue → stretching ONLY (no walk)
        let sportActionKeys: string[];
        let sportActions: string[];
        if (profile.fatigue) {
            // Fatigue active: use light stretching as the primary sport action
            sportActionKeys = ['light_stretching'];
            sportActions    = [t('light_stretching')];
        } else if (sportKey === 'light_stretching') {
            sportActionKeys = ['walk_10_min', 'light_stretching'];
            sportActions    = [t('walk_10_min'), t('light_stretching')];
        } else {
            sportActionKeys = [sportKey];
            sportActions    = [t(sportKey)];
        }

        const sportBlock: MSNMBlock = {
            id: 'SPORT', icon: 'walk', color: '#10B981',
            title: 'Sport', goal: eng.blocks.SPORT.goal,
            actions:    sportActions,
            actionKeys: sportActionKeys,
            instruction: ins(sportActionKeys[0]),
            instructions: eng.blocks.SPORT.instructions,
            idealTime: idt(sportActionKeys[0]),
            level,
        };

        const nutritionEx = (eng.action_examples[nutritionKey] as string) || '';
        const nutritionBlock: MSNMBlock = {
            id: 'NUTRITION', icon: 'restaurant', color: '#F59E0B',
            title: 'Nutrition', goal: eng.blocks.NUTRITION.goal,
            actions: [t(nutritionKey)], actionKeys: [nutritionKey],
            instruction: ins(nutritionKey),
            instructions: eng.blocks.NUTRITION.instructions,
            examples: nutritionEx,
            sgrActive: mode === 'PREDIABETE' || mode === 'MIXED',
            level,
        };

        const mentalBlock: MSNMBlock = {
            id: 'MENTAL', icon: 'leaf', color: '#8B5CF6',
            title: 'Mental', goal: eng.blocks.MENTAL.goal,
            actions: [t(mentalKey)], actionKeys: [mentalKey],
            instruction: ins(mentalKey),
            instructions: eng.blocks.MENTAL.instructions,
            moduleRelaxation: 'Reset Mental',
            fatigueRelax: profile.fatigue,
            level,
        };

        // ── 8. Block ordering — driven by trends ─────────────────────────────
        let ordered: MSNMBlock[];
        if (tensionTrend === 'worsening') {
            // Tension crítica → MENTAL first (stress reduction lowers BP)
            ordered = [measureBlock, mentalBlock, sportBlock, nutritionBlock];
        } else if (glycemiaTrend === 'worsening') {
            // Glycémie critique → SPORT + NUTRITION prioritized
            ordered = [measureBlock, sportBlock, nutritionBlock, mentalBlock];
        } else {
            // Default MSNM order
            ordered = [measureBlock, sportBlock, nutritionBlock, mentalBlock];
        }

        // Simplified mode (low adherence) → only 2 blocks to not overwhelm
        if (simplifyToTwo) ordered = [measureBlock, sportBlock];

        // ── 9. Motivation (rotates daily, never repeats for 10 days) ─────────
        const msgs    = eng.messages.day_start as string[];
        const isLevel = day === 31 || day === 61;
        const motivation = isLevel ? eng.messages.level_promotion : msgs[day % msgs.length];

        // ── 10. Expected effect ───────────────────────────────────────────────
        const expectedEffect = r.daily_engine.expected_effects[mode] as string;

        return {
            day,
            level,
            phase:          `Programme MSNM 1.1 — Niveau ${level}`,
            mode,
            objective:      mode === 'HTA'
                ? 'Stabilisation de la tension artérielle'
                : mode === 'PREDIABETE'
                ? 'Régulation de la glycémie'
                : 'Équilibre global tension & glycémie',
            blocks:         ordered,
            motivation,
            indicator:      needsConsultation ? r.safety_rules.consultation : 'Évolution progressive des marqueurs',
            expectedEffect,
            adaptationNote: adaptNote,
            emergencyAlert: isEmergency ? r.safety_rules.emergency : undefined,
        };
    }

    // ── Scoring ───────────────────────────────────────────────────────────────
    private static calcTensionScore(p: HealthEngineProfile): number {
        let s = 0;
        if ((p.tension_initiale?.sys ?? 0) >= 140) s += 2;
        if (p.stress_level === 'high')  s += 2;
        if (p.sleep_quality === 'bad')  s += 1;
        if (p.diet_quality  === 'poor') s += 1;
        return s;
    }

    private static calcGlycemiaScore(p: HealthEngineProfile): number {
        let s = 0;
        if ((p.glycemie_initiale ?? 0) >= 1.1) s += 2;
        if (p.activity_level === 'low') s += 1;
        if (p.poids_kg > 80)            s += 1;
        if (p.diet_quality === 'poor')  s += 1;
        return s;
    }

    // ── SGR Calculator ────────────────────────────────────────────────────────
    static calculateSGR(data: {
        glucides: 'attieke' | 'riz' | 'foutou' | 'alloco' | 'autre';
        isDoubleGlucide: boolean; isFriture: boolean; isBoissonSucree: boolean;
        isSauceGrasse: boolean; portion: 'petite' | 'moyenne' | 'grande';
        timing: 'matin' | 'midi' | 'soir'; hasFibres: boolean; hasProteines: boolean;
    }) {
        let score = 0;
        if (data.glucides === 'attieke') score += 20;
        else if (data.glucides === 'riz')    score += 25;
        else if (data.glucides === 'foutou') score += 30;
        else if (data.glucides === 'alloco') score += 25;
        if (data.isDoubleGlucide) score += 15;

        let fs = 0;
        if (data.isFriture)      fs += 20;
        if (data.isBoissonSucree) fs += 25;
        if (data.isSauceGrasse)  fs += 10;
        if (data.isFriture && data.isBoissonSucree) fs = Math.round(fs * 1.2);
        score += fs;

        if (data.portion === 'petite') score += 5;
        else if (data.portion === 'moyenne') score += 10;
        else if (data.portion === 'grande')  score += 15;

        if (data.timing === 'midi') score += 5;
        else if (data.timing === 'soir') score += 10;

        if (data.hasFibres)    score -= 15;
        if (data.hasProteines) score -= 15;

        const s = Math.max(0, score);
        return {
            score: s,
            color:   s <= 30 ? '🟢' : s <= 60 ? '🟡' : '🔴',
            message: s <= 30 ? 'Excellent pour ton sucre sanguin'
                   : s <= 60 ? 'OK — marche 15 min après si possible'
                   : 'Évite de répéter ça le soir',
        };
    }
}
