import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, ScrollView, Pressable, Animated,
    ActivityIndicator, Alert, Modal, TextInput, AppState, Platform
} from 'react-native';
import { BlurView } from 'expo-blur';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { HealthEngineService, HealthEngineProfile, DailyHealthContent, MSNMBlock } from '../services/HealthEngineService';
import { getHTALogs, HTALogEntry } from '../services/database';

const BLOCK_CFG = {
    MEASURE:   { gradient: ['#1D4ED8', '#3B82F6'] as [string,string], bg: '#EFF6FF', border: '#BFDBFE' },
    SPORT:     { gradient: ['#059669', '#10B981'] as [string,string], bg: '#F0FDF4', border: '#BBF7D0' },
    NUTRITION: { gradient: ['#D97706', '#F59E0B'] as [string,string], bg: '#FFFBEB', border: '#FDE68A' },
    MENTAL:    { gradient: ['#7C3AED', '#8B5CF6'] as [string,string], bg: '#F5F3FF', border: '#DDD6FE' },
};

const WALK_IDEAL_TIME: Record<string, string> = {
    'post_meal_walk_10_min': '⏰ Idéal : 30 min après le repas (midi ou soir)',
    'walk_10_15_min':        '⏰ Idéal : 7h–9h du matin ou après le déjeuner',
    'walk_15_20_min':        '⏰ Idéal : 7h–9h du matin, pas en pleine chaleur',
    'walk_10_min':           '⏰ Idéal : matin 7h–9h ou 30 min après le repas',
};

const PRE_MEASURE_OPTIONS = [
    { id: 'visualisation', icon: 'eye-outline',    label: 'Visualisation apaisante',  desc: '5 min · Ferme les yeux, imagine un endroit calme', screen: 'RelaxationExercise', params: { type: 'visualization', title: 'Visualisation apaisante' } },
    { id: 'meditation',    icon: 'flower-outline', label: 'Méditation guidée',         desc: '10 min · Respiration consciente',                  screen: 'RelaxationExercise', params: { type: 'meditation', title: 'Méditation guidée' } },
    { id: 'calmer',        icon: 'leaf-outline',   label: 'Se calmer maintenant',      desc: '4 min · Technique de déstress rapide',             screen: 'RelaxationExercise', params: { type: 'calm_now', title: 'Se calmer maintenant' } },
];

export default function EquilibreDashboardScreen() {
    const navigation = useNavigation<any>();
    const [loading, setLoading]             = useState(true);
    const [profile, setProfile]             = useState<HealthEngineProfile | null>(null);
    const [content, setContent]             = useState<DailyHealthContent | null>(null);
    const [completed, setCompleted]         = useState<Record<string, boolean>>({});
    const [fatigue, setFatigue]             = useState(false);
    const [sportStateConfirmed, setSportStateConfirmed] = useState(false);
    const [sgrVisible, setSgrVisible]       = useState(false);
    const [sgrResult, setSgrResult]         = useState<any>(null);
    const [bilanVisible, setBilanVisible]   = useState(false);
    const [dailyData, setDailyData]         = useState({ sys: '', dia: '', gly: '', stress: 5, fatigue: false });
    const [quickMeasureOpen, setQuickMeasureOpen] = useState(false);
    const [quickSys, setQuickSys]           = useState('');
    const [quickDia, setQuickDia]           = useState('');
    const [quickGly, setQuickGly]           = useState('');
    const [quickSaved, setQuickSaved]       = useState(false);
    const [indicatorModalVisible, setIndicatorModalVisible] = useState(false);
    const [htaLogs, setHtaLogs]             = useState<HTALogEntry[]>([]);

    const [showOnboarding, setShowOnboarding] = useState(false);
    const [obsStep, setObsStep] = useState<'input' | 'result'>('input');
    const [obsSys, setObsSys] = useState('');
    const [obsDia, setObsDia] = useState('');
    const [obsGly, setObsGly] = useState('');
    const [obsUnknownTA, setObsUnknownTA] = useState(false);
    const [obsUnknownGly, setObsUnknownGly] = useState(false);
    const [obsMode, setObsMode] = useState<'HTA' | 'PREDIABETE' | 'MIXED' | null>(null);
    const [obsResultText, setObsResultText] = useState('');
    const [obsCTA, setObsCTA] = useState('');
    const [tempShowDashboard, setTempShowDashboard] = useState(false);
    const [isDayValidated, setIsDayValidated] = useState(false);

    const fadeAnim  = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const [timerActive, setTimerActive] = useState(false);
    const [timeLeft, setTimeLeft]       = useState(0);
    const [timerName, setTimerName]     = useState('');
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // ── Setup notifications & AppState ──
    useEffect(() => {
        (async () => {
            try {
                if (Platform.OS === 'android') {
                    await Notifications.setNotificationChannelAsync('vitala-timer', {
                        name: 'Minuteurs Vitalia', importance: Notifications.AndroidImportance.HIGH,
                        vibrationPattern: [0, 250, 250, 250], lightColor: '#039790', sound: 'default',
                    });
                }
                const { status } = await Notifications.getPermissionsAsync();
                if (status !== 'granted')
                    await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
            } catch { /* Expo Go silent ignore */ }
        })();

        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true, shouldPlaySound: true,
                shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true,
            }),
        });

        const sub = AppState.addEventListener('change', async (s) => {
            if (s === 'active') {
                const end  = await AsyncStorage.getItem('@active_timer_end');
                const name = await AsyncStorage.getItem('@active_timer_name');
                if (end && name) {
                    const rem = Math.max(0, Math.floor((parseInt(end) - Date.now()) / 1000));
                    if (rem > 0) { setTimerName(name); setTimeLeft(rem); setTimerActive(true); runTimer(parseInt(end), name); }
                    else stopTimer();
                }
            }
        });
        return () => { if (timerRef.current) clearInterval(timerRef.current); sub.remove(); };
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async (forceDashboard = false) => {
        try {
            const hasEnrolled = await AsyncStorage.getItem('@equilibre_program_started');
            const p   = await HealthEngineService.getEngineProfile();
            
            if (!hasEnrolled && !tempShowDashboard && !forceDashboard) {
                // Prefill
                if (p.tension_initiale) {
                    setObsSys(p.tension_initiale.sys.toString());
                    setObsDia(p.tension_initiale.dia.toString());
                }
                if (p.glycemie_initiale) {
                    setObsGly(p.glycemie_initiale.toString());
                }
                setShowOnboarding(true);
                setLoading(false);
                return;
            }
            
            // If we are here, we should hide onboarding
            setShowOnboarding(false);

            const overrideModeRaw = await AsyncStorage.getItem('@health_engine_override_mode');
            const day = await HealthEngineService.getCurrentDay();
            const f   = (await AsyncStorage.getItem(HealthEngineService.FATIGUE_STATE_KEY)) === 'true';

            // Load stored trends (updated each time user saves bilan)
            const tensionTrendRaw  = await AsyncStorage.getItem(HealthEngineService.TENSION_TREND_KEY);
            const glycemiaTrendRaw = await AsyncStorage.getItem(HealthEngineService.GLYCEMIA_TREND_KEY);
            const adherenceDate    = await AsyncStorage.getItem(HealthEngineService.ADHERENCE_KEY);

            // Adherence: "low" if user hasn't logged in > 2 days
            const adherence = adherenceDate
                ? (Date.now() - new Date(adherenceDate).getTime() > 2 * 24 * 60 * 60 * 1000 ? 'low' : 'good')
                : 'good';

            const logs = await getHTALogs();
            setHtaLogs(logs.slice(0, 20).reverse());

            const c = HealthEngineService.getDailyContent(day, p, {
                adherence,
                tensionTrend:  (tensionTrendRaw  as any) ?? 'stable',
                glycemiaTrend: (glycemiaTrendRaw as any) ?? 'stable',
                overrideMode: overrideModeRaw as any,
            });

            const confirmed = (await AsyncStorage.getItem(`@equilibre_sport_confirmed_v2_day_${day}`)) === 'true';
            const completedRaw = await AsyncStorage.getItem(`@equilibre_completed_day_${day}`);
            const completedData = completedRaw ? JSON.parse(completedRaw) : {};
            const dayValidated = (await AsyncStorage.getItem(`@equilibre_day_validated_${day}`)) === 'true';

            setProfile(p); setContent(c); setFatigue(f); setSportStateConfirmed(confirmed); setCompleted(completedData); 
            setIsDayValidated(dayValidated);
            setLoading(false);
            Animated.parallel([
                Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
            ]).start();
        } catch (e) { console.error(e); setLoading(false); }
    };

    const handleOnboardingConfirm = () => {
        if (!obsUnknownTA && (!obsSys || !obsDia)) {
            Alert.alert("Information", "Veuillez renseigner votre tension ou cocher \"Je ne connais pas ma tension\".");
            return;
        }
        if (!obsUnknownGly && !obsGly) {
            Alert.alert("Information", "Veuillez renseigner votre glycémie ou cocher \"Je ne connais pas ma glycémie\".");
            return;
        }

        const finalSys = obsUnknownTA ? 120 : parseInt(obsSys) || 0;
        const finalDia = obsUnknownTA ? 80 : parseInt(obsDia) || 0;
        const finalGly = obsUnknownGly ? 1.0 : parseFloat(obsGly) || 0;

        const isHTA = finalSys >= 140 || finalDia >= 90;
        const isGly = finalGly >= 1.0;

        let mode: 'HTA' | 'PREDIABETE' | 'MIXED' = 'MIXED';
        let msg = '';
        let cta = '';

        if (isHTA && isGly) {
            mode = 'MIXED';
            msg = "Votre tension et votre glycémie sont liées. Ce programme agit sur les deux pour rétablir un équilibre durable.";
            cta = "Rééquilibrer mon corps";
        } else if (isHTA) {
            mode = 'HTA';
            msg = "Votre tension peut être stabilisée. Nous allons vous aider à la réduire progressivement, sans brusquer votre corps.";
            cta = "Commencer mon programme tension";
        } else if (isGly) {
            mode = 'PREDIABETE';
            msg = "Votre taux de sucre peut être rééquilibré. Agissons dès maintenant pour éviter qu’il n’augmente.";
            cta = "Réduire ma glycémie";
        } else {
            // Default or Prevention
            mode = 'MIXED'; // Mixed covers both for prevention purpose or default to mixed
            msg = "Gardez une longueur d’avance. Préservez votre tension et votre glycémie avant qu’elles ne dérivent.";
            cta = "Démarrer en prévention";
        }

        setObsMode(mode);
        setObsResultText(msg);
        setObsCTA(cta);
        setObsStep('result');
    };

    const handleOnboardingSubmit = async () => {
        if (!obsMode) return;
        
        const finalSys = obsUnknownTA ? '120' : obsSys;
        const finalDia = obsUnknownTA ? '80' : obsDia;
        const finalGly = obsUnknownGly ? '1.0' : obsGly;

        await HealthEngineService.saveDailyMetrics({
            sys: finalSys,
            dia: finalDia,
            gly: finalGly,
            stress: 5
        });

        await AsyncStorage.setItem('@health_engine_override_mode', obsMode);
        // Note: We no longer set @equilibre_program_started here.
        // It will be set in handleValidateDay.
        await AsyncStorage.setItem(HealthEngineService.PROGRAM_START_DATE_KEY, new Date().toISOString());

        setTempShowDashboard(true); 
        setShowOnboarding(false);
        setLoading(true);
        loadData(true);
    };

    const handleValidateDay = async () => {
        try {
            // "Automatically" handle values: if user hasn't typed anything in quick measure today,
            // we use the current profile/onboarding values.
            const sys = quickSys || obsSys || (profile?.tension_initiale?.sys.toString()) || '120';
            const dia = quickDia || obsDia || (profile?.tension_initiale?.dia.toString()) || '80';
            const gly = quickGly || obsGly || (profile?.glycemie_initiale?.toString())    || '1.0';

            await HealthEngineService.saveDailyMetrics({
                sys,
                dia,
                gly,
                stress: dailyData.stress,
                fatigue: fatigue
            });

            // Mark program as permanently started
            await AsyncStorage.setItem('@equilibre_program_started', 'true');
            
            const dayNum = await HealthEngineService.getCurrentDay();
            await AsyncStorage.setItem(`@equilibre_day_validated_${dayNum}`, 'true');
            setIsDayValidated(true);

            Alert.alert(
                'Félicitations ! 🌟',
                'Votre journée a été validée avec succès. Vous pouvez maintenant passer au jour suivant.',
                [{ text: 'Super', onPress: () => {
                    setLoading(true);
                    loadData();
                }}]
            );
        } catch (e) {
            Alert.alert('Erreur', 'Impossible de valider la journée.');
            console.error(e);
        }
    };

    const resetOnboarding = async () => {
        await AsyncStorage.removeItem('@equilibre_program_started');
        await AsyncStorage.removeItem('@health_engine_override_mode');
        await AsyncStorage.removeItem(HealthEngineService.DEBUG_DAY_OVERRIDE_KEY); 
        await AsyncStorage.removeItem('@health_engine_start_date');
        setTempShowDashboard(false);
        setLoading(true);
        loadData();
    };

    const toggleFatigue = async () => {
        setLoading(true);
        const next = !fatigue;
        setFatigue(next);
        await AsyncStorage.setItem(HealthEngineService.FATIGUE_STATE_KEY, next.toString());
        const day = await HealthEngineService.getCurrentDay();
        await AsyncStorage.setItem(`@equilibre_sport_confirmed_v2_day_${day}`, 'true');
        setSportStateConfirmed(true);
        loadData();
    };

    const confirmSportState = async (isFatigued: boolean) => {
        setLoading(true);
        setFatigue(isFatigued);
        await AsyncStorage.setItem(HealthEngineService.FATIGUE_STATE_KEY, isFatigued.toString());
        const day = await HealthEngineService.getCurrentDay();
        await AsyncStorage.setItem(`@equilibre_sport_confirmed_v2_day_${day}`, 'true');
        setSportStateConfirmed(true);
        loadData();
    };

    const toggle = async (blockId: string, action: string) => {
        const day = await HealthEngineService.getCurrentDay();
        const k = `${blockId}_${action}`;
        const newCompleted = { ...completed, [k]: !completed[k] };
        setCompleted(newCompleted);
        await AsyncStorage.setItem(`@equilibre_completed_day_${day}`, JSON.stringify(newCompleted));
    };

    const startTimer = async (name: string, minutes: number) => {
        const seconds = minutes * 60;
        setTimerName(name); setTimeLeft(seconds); setTimerActive(true);
        if (timerRef.current) clearInterval(timerRef.current);
        try {
            await Notifications.cancelAllScheduledNotificationsAsync();
            await Notifications.scheduleNotificationAsync({
                content: { title: 'Vitalia Health', body: `⏱️ "${name}" terminé !`, sound: true },
                trigger: { seconds, channelId: 'vitala-timer' },
            });
        } catch { /* silent */ }
        const end = Date.now() + seconds * 1000;
        await AsyncStorage.setItem('@active_timer_end', String(end));
        await AsyncStorage.setItem('@active_timer_name', name);
        runTimer(end, name);
    };

    const runTimer = (end: number, name: string) => {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            const rem = Math.max(0, Math.floor((end - Date.now()) / 1000));
            setTimeLeft(rem);
            if (rem <= 0) { clearInterval(timerRef.current!); setTimerActive(false); Alert.alert('Terminé !', `"${name}" est fini.`); }
        }, 1000);
    };

    const stopTimer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setTimerActive(false);
        try { Notifications.cancelAllScheduledNotificationsAsync(); } catch { }
        AsyncStorage.removeItem('@active_timer_end');
    };

    const changeDay = async (d: number) => {
        setLoading(true);
        const day = await HealthEngineService.getCurrentDay();
        await AsyncStorage.setItem(HealthEngineService.DEBUG_DAY_OVERRIDE_KEY, String(Math.min(90, Math.max(1, day + d))));
        loadData();
    };

    if (loading) return (
        <View style={s.loader}><ActivityIndicator size="large" color="#039790" /></View>
    );

    if (showOnboarding) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF', padding: 24, paddingTop: 40 }}>
                <ScrollView showsVerticalScrollIndicator={false}>
                    <Text style={{ fontSize: 26, fontWeight: '900', color: '#0F172A', marginBottom: 12 }}>
                        Mon Profil Santé
                    </Text>
                    <Text style={{ fontSize: 16, color: '#64748B', marginBottom: 30, lineHeight: 24 }}>
                        Pour démarrer le programme "Retour à l'équilibre", veuillez nous indiquer vos valeurs de départ et le type de programme désiré.
                    </Text>

                    {obsStep === 'input' ? (
                        <>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 16 }}>
                                Vos indicateurs actuels
                            </Text>
                            
                            <Text style={{ fontSize: 14, fontWeight: '700', color: '#64748B', marginBottom: 6 }}>Tension Artérielle</Text>
                            <Pressable 
                                style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }}
                                onPress={() => setObsUnknownTA(!obsUnknownTA)}
                            >
                                <Ionicons name={obsUnknownTA ? "checkbox" : "square-outline"} size={20} color={obsUnknownTA ? "#059669" : "#94A3B8"}/>
                                <Text style={{ fontSize: 14, fontWeight: '700', color: '#475569', marginLeft: 10 }}>Je ne connais pas ma tension</Text>
                            </Pressable>

                            {!obsUnknownTA && (
                                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
                                    <View style={{ flex: 1 }}>
                                        <TextInput style={{ backgroundColor: '#F1F5F9', padding: 14, borderRadius: 12, fontSize: 16, fontWeight: '800' }} placeholder="SYS (Ex: 130)" keyboardType="numeric" value={obsSys} onChangeText={setObsSys} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <TextInput style={{ backgroundColor: '#F1F5F9', padding: 14, borderRadius: 12, fontSize: 16, fontWeight: '800' }} placeholder="DIA (Ex: 85)" keyboardType="numeric" value={obsDia} onChangeText={setObsDia} />
                                    </View>
                                </View>
                            )}

                            <Text style={{ fontSize: 14, fontWeight: '700', color: '#64748B', marginBottom: 6 }}>Glycémie à jeun</Text>
                            <Pressable 
                                style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }}
                                onPress={() => setObsUnknownGly(!obsUnknownGly)}
                            >
                                <Ionicons name={obsUnknownGly ? "checkbox" : "square-outline"} size={20} color={obsUnknownGly ? "#059669" : "#94A3B8"}/>
                                <Text style={{ fontSize: 14, fontWeight: '700', color: '#475569', marginLeft: 10 }}>Je ne connais pas ma glycémie</Text>
                            </Pressable>

                            {!obsUnknownGly && (
                                <View style={{ marginBottom: 30 }}>
                                    <TextInput style={{ backgroundColor: '#F1F5F9', padding: 14, borderRadius: 12, fontSize: 16, fontWeight: '800' }} placeholder="g/L (Ex: 1.10)" keyboardType="numeric" value={obsGly} onChangeText={setObsGly} />
                                </View>
                            )}

                            <Pressable 
                                style={{ backgroundColor: '#0F172A', padding: 18, borderRadius: 16, alignItems: 'center', marginBottom: 40 }}
                                onPress={handleOnboardingConfirm}
                            >
                                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '900' }}>Confirmer</Text>
                            </Pressable>
                        </>
                    ) : (
                        <>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 16 }}>
                                Le programme le plus adapté pour vous :
                            </Text>

                            <View style={{ marginBottom: 24 }}>
                                {[
                                    { id: 'HTA', label: 'Hypertension Artérielle', icon: 'pulse', color: '#2563EB', desc: 'Réduire et stabiliser ma tension' },
                                    { id: 'PREDIABETE', label: 'Prédiabète', icon: 'water', color: '#059669', desc: 'Équilibrer mon sucre sanguin' },
                                    { id: 'MIXED', label: 'Programme Mixte', icon: 'medical', color: '#475569', desc: 'Tension, Sucre et Poids' }
                                ]
                                .filter(m => m.id === obsMode)
                                .map(m => (
                                    <View 
                                        key={m.id}
                                        style={{ flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 16, borderWidth: 2, borderColor: m.color, backgroundColor: m.color + '10' }}
                                    >
                                        <View style={{ backgroundColor: m.color, padding: 12, borderRadius: 12, marginRight: 16 }}>
                                            <Ionicons name={m.icon as any} size={28} color="#FFF"/>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 18, fontWeight: '900', color: m.color }}>{m.label}</Text>
                                            <Text style={{ fontSize: 14, color: '#475569', marginTop: 4, fontWeight: '600' }}>{m.desc}</Text>
                                        </View>
                                        <Ionicons name="checkmark-circle" size={28} color={m.color} />
                                    </View>
                                ))}
                            </View>

                            <View style={{ backgroundColor: '#F8FAFC', padding: 20, borderRadius: 20, marginBottom: 30, borderWidth: 1, borderColor: '#E2E8F0' }}>
                                <Text style={{ fontSize: 16, color: '#334155', fontWeight: '500', lineHeight: 24, textAlign: 'center' }}>
                                    {obsResultText}
                                </Text>
                            </View>

                            <Pressable 
                                style={{ backgroundColor: '#10B981', padding: 18, borderRadius: 16, alignItems: 'center', marginBottom: 16 }}
                                onPress={handleOnboardingSubmit}
                            >
                                <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '900' }}>{obsCTA || "Démarrer le programme"}</Text>
                            </Pressable>

                            <Pressable 
                                style={{ padding: 16, alignItems: 'center', marginBottom: 40 }}
                                onPress={() => setObsStep('input')}
                            >
                                <Text style={{ color: '#64748B', fontSize: 15, fontWeight: '700' }}>Modifier mes valeurs</Text>
                            </Pressable>
                        </>
                    )}
                </ScrollView>
            </SafeAreaView>
        );
    }

    if (!content || !profile) return null;

    const getCompletionStatus = () => {
        let done = 0;
        let total = 0;
        content.blocks.forEach(block => {
            if (block.id === 'MENTAL') return;
            block.actions.forEach(action => {
                total++;
                if (completed[`${block.id}_${action}`]) done++;
            });
        });
        return { done, total, all: total > 0 ? done === total : true };
    };

    const completion = getCompletionStatus();
    const isReadyToValidate = completion.all;

    const headerGrad: Record<string, [string,string]> = {
        HTA:       ['#1E3A8A', '#2563EB'],
        PREDIABETE:['#065F46', '#059669'],
        MIXED:     ['#0F172A', '#334155'],
    };

    // ── BLOCK RENDERERS ──
    const renderMeasureBlock = (block: MSNMBlock, idx: number) => {
        const cfg = BLOCK_CFG.MEASURE;
        return (
            <View key="MEASURE" style={[s.blockCard, { borderColor: cfg.border }]}>
                <LinearGradient colors={cfg.gradient} style={s.blockHeader}>
                    <View style={s.blockLeft}>
                        <View style={s.blockIcon}><Ionicons name={block.icon as any} size={22} color="#FFF" /></View>
                        <View>
                            <Text style={s.blockTitle}>MESURE</Text>
                            <Text style={s.blockGoal}>{block.goal}</Text>
                        </View>
                    </View>
                    <View style={s.blockBadge}><Text style={s.blockBadgeText}>{idx+1}/4</Text></View>
                </LinearGradient>

                <View style={s.blockBody}>
                    {/* Pre-measurement preparation — ONLY for blood pressure, not glycemia */}
                    {block.actionKeys.some(k => k === 'measure_blood_pressure') && (() => {
                        const opt = PRE_MEASURE_OPTIONS[content.day % PRE_MEASURE_OPTIONS.length];
                        return (
                            <View style={[s.preMeasureBox, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                                <Text style={[s.preMeasureTitle, { color: cfg.gradient[0] }]}>
                                    🧘 Prépare-toi avant la mesure
                                </Text>
                                <Text style={s.preMeasureSub}>Activité du jour pour te détendre 2–5 min</Text>
                                <Pressable style={[s.preMeasureOption, { borderColor: cfg.border }]}
                                    onPress={() => navigation.navigate(opt.screen as any, opt.params)}>
                                    <View style={[s.preMeasureOptIcon, { backgroundColor: '#FFF' }]}>
                                        <Ionicons name={opt.icon as any} size={20} color={cfg.gradient[0]} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[s.preMeasureOptLabel, { color: cfg.gradient[0] }]}>{opt.label}</Text>
                                        <Text style={s.preMeasureOptDesc}>{opt.desc}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                                </Pressable>
                            </View>
                        );
                    })()}

                    {/* Action checkbox */}
                    <Text style={[s.sectionSubhead, { color: cfg.gradient[0] }]}>📋 Action du jour</Text>
                    {block.actions.map((action, i) => {
                        const k = `MEASURE_${action}`;
                        const done = !!completed[k];
                        return (
                            <Pressable key={i} style={s.actionRow} onPress={() => toggle('MEASURE', action)}>
                                <View style={[s.checkbox, done && { backgroundColor: cfg.gradient[0], borderColor: cfg.gradient[0] }]}>
                                    {done && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                </View>
                                <Text style={[s.actionText, done && s.actionDone]}>{action}</Text>
                            </Pressable>
                        );
                    })}

                    {/* Inline measurement input */}
                    <Pressable style={[s.quickMeasureBtn, { borderColor: cfg.gradient[0] }]}
                        onPress={() => { setQuickMeasureOpen(v => !v); setQuickSaved(false); }}>
                        <Ionicons name={quickMeasureOpen ? 'chevron-up' : 'add-circle-outline'} size={18} color={cfg.gradient[0]} />
                        <Text style={[s.quickMeasureBtnText, { color: cfg.gradient[0] }]}>
                            {quickSaved ? '✅ Mesure enregistrée' : 'Saisir ma mesure maintenant'}
                        </Text>
                    </Pressable>

                    {quickMeasureOpen && !quickSaved && (
                        <View style={[s.quickMeasureForm, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                            {(block.actionKeys[0] === 'measure_blood_pressure' || block.actionKeys.includes('measure_blood_pressure')) && (
                                <>
                                    <Text style={[s.quickMeasureLabel, { color: cfg.gradient[0] }]}>Tension artérielle</Text>
                                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                                        <TextInput style={[s.quickInput, { flex: 1 }]} placeholder="SYS"
                                            keyboardType="numeric" value={quickSys}
                                            onChangeText={setQuickSys} placeholderTextColor="#94A3B8" />
                                        <Text style={{ fontSize: 20, color: '#CBD5E1', alignSelf: 'center' }}>/</Text>
                                        <TextInput style={[s.quickInput, { flex: 1 }]} placeholder="DIA"
                                            keyboardType="numeric" value={quickDia}
                                            onChangeText={setQuickDia} placeholderTextColor="#94A3B8" />
                                    </View>
                                </>
                            )}
                            {(block.actionKeys[0] === 'measure_blood_glucose' || block.actionKeys.includes('measure_blood_glucose')) && (
                                <>
                                    <Text style={[s.quickMeasureLabel, { color: cfg.gradient[0] }]}>Glycémie (g/L)</Text>
                                    <TextInput style={[s.quickInput, { marginBottom: 12 }]} placeholder="ex: 1.2"
                                        keyboardType="numeric" value={quickGly}
                                        onChangeText={setQuickGly} placeholderTextColor="#94A3B8" />
                                </>
                            )}
                            <Pressable style={[s.quickSaveBtn, { backgroundColor: cfg.gradient[0] }]} onPress={async () => {
                                try {
                                    await HealthEngineService.saveDailyMetrics({
                                        sys: quickSys, dia: quickDia, gly: quickGly, stress: 5,
                                    });
                                    setQuickSaved(true);
                                    setQuickMeasureOpen(false);
                                    toggle('MEASURE', block.actions[0]);
                                    setLoading(true);
                                    loadData();
                                } catch { Alert.alert('Erreur', 'Impossible d\'enregistrer.'); }
                            }}>
                                <Text style={s.quickSaveBtnText}>✓ Enregistrer</Text>
                            </Pressable>
                        </View>
                    )}

                    <InstructionBox instructions={block.instructions} color={cfg.gradient[0]} bg={cfg.bg} />
                </View>
            </View>
        );
    };

    const renderSportBlock = (block: MSNMBlock, idx: number) => {
        const cfg = BLOCK_CFG.SPORT;

        return (
            <View key="SPORT" style={[s.blockCard, { borderColor: cfg.border }]}>
                <LinearGradient colors={cfg.gradient} style={s.blockHeader}>
                    <View style={s.blockLeft}>
                        <View style={s.blockIcon}><Ionicons name={block.icon as any} size={22} color="#FFF" /></View>
                        <View>
                            <Text style={s.blockTitle}>SPORT</Text>
                            <Text style={s.blockGoal}>{sportStateConfirmed ? block.goal : 'Évaluation de forme'}</Text>
                        </View>
                    </View>
                    <View style={s.blockBadge}><Text style={s.blockBadgeText}>{idx+1}/4</Text></View>
                </LinearGradient>

                <View style={s.blockBody}>
                    {!sportStateConfirmed ? (
                        <View style={{ paddingVertical: 15 }}>
                            <View style={{ backgroundColor: '#F1F5F9', padding: 12, borderRadius: 18, marginBottom: 20 }}>
                                <Text style={{ fontSize: 15, color: '#1E293B', textAlign: 'center', fontWeight: '800', lineHeight: 22 }}>
                                    Avant de commencer, quelle est votre forme physique en ce moment ?
                                </Text>
                                <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4 }}>
                                    Cela nous permet d'adapter l'intensité de vos exercices.
                                </Text>
                            </View>
                            
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <Pressable 
                                    style={{ flex: 1, backgroundColor: '#FEF2F2', padding: 18, borderRadius: 20, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: '#FCA5A5', borderWidth: 1, borderColor: '#FEE2E2' }}
                                    onPress={() => confirmSportState(true)}
                                >
                                    <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginBottom: 10 }}>
                                        <Ionicons name="battery-dead" size={24} color="#EF4444" />
                                    </View>
                                    <Text style={{ color: '#B91C1C', fontWeight: '900', fontSize: 14 }}>Épuisé(e)</Text>
                                    <Text style={{ color: '#EF4444', fontSize: 10, marginTop: 4, fontWeight: '700' }}>MODE DOUX</Text>
                                </Pressable>
                                
                                <Pressable 
                                    style={{ flex: 1, backgroundColor: '#F0FDF4', padding: 18, borderRadius: 20, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: '#86EFAC', borderWidth: 1, borderColor: '#DCFCE7' }}
                                    onPress={() => confirmSportState(false)}
                                >
                                    <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#DCFCE7', justifyContent: 'center', alignItems: 'center', marginBottom: 10 }}>
                                        <Ionicons name="battery-charging" size={24} color="#059669" />
                                    </View>
                                    <Text style={{ color: '#065F46', fontWeight: '900', fontSize: 14 }}>En forme</Text>
                                    <Text style={{ color: '#059669', fontSize: 10, marginTop: 4, fontWeight: '700' }}>MODE ACTIF</Text>
                                </Pressable>
                            </View>
                        </View>
                    ) : (
                        <>
                            {/* Fatigue Toggle — allow changing state even after confirmation */}
                            <Pressable style={[s.fatigueToggle, fatigue && s.fatigueToggleActive]} onPress={toggleFatigue}>
                                <Ionicons name={fatigue ? 'battery-dead' : 'battery-charging'} size={18}
                                    color={fatigue ? '#EF4444' : '#059669'} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[s.fatigueLabel, { color: fatigue ? '#EF4444' : '#059669' }]}>
                                        {fatigue ? 'Je me sens fatigué' : 'Je suis en forme'}
                                    </Text>
                                    {fatigue && <Text style={s.fatigueSub}>Programme allégé activé</Text>}
                                </View>
                                <View style={[s.fatigueDot, { backgroundColor: fatigue ? '#EF4444' : '#10B981' }]} />
                            </Pressable>

                            {/* Actions with timer + ideal time */}
                            {block.actions.map((action, i) => {
                                const k     = `SPORT_${action}`;
                                const done  = !!completed[k];
                                const isWalk = /marche|walk/i.test(action);
                                const rawKey = Object.entries({ 'post_meal_walk_10_min':'Marche (10 min) après le repas', 'walk_10_15_min':'Marche active (10 à 15 min)', 'walk_15_20_min':'Marche active (15 à 20 min)', 'walk_10_min':'Marche active (10 min)' }).find(([,v]) => action.includes(v.split(' ')[2]?.replace('(','') || '___'))?.[0];
                                const minMatch = action.match(/\d+/);
                                const minutes  = minMatch ? parseInt(minMatch[0]) : 10;
                                const idealKey = Object.keys(WALK_IDEAL_TIME).find(k =>
                                    action.toLowerCase().includes('repas') ? k.includes('post') :
                                    action.includes('à 15') ? k.includes('10_15') :
                                    action.includes('à 20') ? k.includes('15_20') : k.includes('_10_')
                                );
                                const idealTime = isWalk ? (WALK_IDEAL_TIME[idealKey || 'walk_10_min']) : null;
                                return (
                                    <View key={i} style={{ marginBottom: 14 }}>
                                        <Pressable style={s.actionRow} onPress={() => toggle('SPORT', action)}>
                                            <View style={[s.checkbox, done && { backgroundColor: cfg.gradient[0], borderColor: cfg.gradient[0] }]}>
                                                {done && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                            </View>
                                            <Text style={[s.actionText, done && s.actionDone]}>{action}</Text>
                                        </Pressable>
                                        {isWalk && !done && (
                                            <View style={[s.walkMeta, { borderColor: cfg.border }]}>
                                                {idealTime && <Text style={[s.walkIdeal, { color: cfg.gradient[0] }]}>{idealTime}</Text>}
                                                <Pressable style={[s.timerPill, { borderColor: cfg.gradient[0] }]}
                                                    onPress={() => startTimer(action, minutes)}>
                                                    <Ionicons name="timer-outline" size={16} color={cfg.gradient[0]} />
                                                    <Text style={[s.timerPillText, { color: cfg.gradient[0] }]}>
                                                        Lancer le minuteur ({minutes} min)
                                                    </Text>
                                                </Pressable>
                                            </View>
                                        )}
                                    </View>
                                );
                            })}

                            {/* Fatigue Inline Alternatives */}
                            {fatigue && (
                                <View style={{ marginTop: 8, gap: 10, marginBottom: 12 }}>
                                    <Pressable style={[s.relaxBtn, { marginBottom: 0 }]}
                                        onPress={() => navigation.navigate('RelaxationExercise' as any, { type: 'calm_now', title: 'Se calmer maintenant' })}>
                                        <View style={[s.relaxIcon, { backgroundColor: cfg.bg }]}>
                                            <Ionicons name="sparkles" size={20} color={cfg.gradient[0]} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[s.relaxTitle, { color: cfg.gradient[0] }]}>Se calmer maintenant</Text>
                                            <Text style={s.relaxSub}>Respiration + relâchement (3 min)</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
                                    </Pressable>

                                    <Pressable style={[s.relaxBtn, { marginBottom: 0 }]}
                                        onPress={() => navigation.navigate('RelaxationExercise' as any, { type: 'body_scan', title: 'Détendre mon corps' })}>
                                        <View style={[s.relaxIcon, { backgroundColor: cfg.bg }]}>
                                            <Ionicons name="body" size={20} color={cfg.gradient[0]} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[s.relaxTitle, { color: cfg.gradient[0] }]}>Détendre mon corps</Text>
                                            <Text style={s.relaxSub}>Scan corporel express (5 min)</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
                                    </Pressable>
                                </View>
                            )}

                            <InstructionBox instructions={block.instructions} color={cfg.gradient[0]} bg={cfg.bg} />
                        </>
                    )}
                </View>
            </View>
        );
    };

    const renderNutritionBlock = (block: MSNMBlock, idx: number) => {
        const cfg = BLOCK_CFG.NUTRITION;
        return (
            <View key="NUTRITION" style={[s.blockCard, { borderColor: cfg.border }]}>
                <LinearGradient colors={cfg.gradient} style={s.blockHeader}>
                    <View style={s.blockLeft}>
                        <View style={s.blockIcon}><Ionicons name={block.icon as any} size={22} color="#FFF" /></View>
                        <View>
                            <Text style={s.blockTitle}>NUTRITION</Text>
                            <Text style={s.blockGoal}>{block.goal}</Text>
                        </View>
                    </View>
                    <View style={s.blockBadge}><Text style={s.blockBadgeText}>{idx+1}/4</Text></View>
                </LinearGradient>

                <View style={s.blockBody}>
                    {block.actions.map((action, i) => {
                        const k = `NUTRITION_${action}`; const done = !!completed[k];
                        return (
                            <View key={i} style={{ marginBottom: 12 }}>
                                <Pressable style={s.actionRow} onPress={() => toggle('NUTRITION', action)}>
                                    <View style={[s.checkbox, done && { backgroundColor: cfg.gradient[0], borderColor: cfg.gradient[0] }]}>
                                        {done && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                    </View>
                                    <Text style={[s.actionText, done && s.actionDone]}>{action}</Text>
                                </Pressable>
                                {/* Food examples — shown below the action */}
                                {block.examples ? (
                                    <View style={[s.exampleBox, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                                        <Ionicons name="bulb-outline" size={14} color={cfg.gradient[0]} />
                                        <Text style={[s.exampleText, { color: cfg.gradient[1] }]}>{block.examples}</Text>
                                    </View>
                                ) : null}
                            </View>
                        );
                    })}
                    <InstructionBox instructions={block.instructions} color={cfg.gradient[0]} bg={cfg.bg} />
                    {block.sgrActive && (
                        <Pressable style={s.sgrBtn} onPress={() => navigation.navigate('MealEvaluation')}>
                            <LinearGradient colors={cfg.gradient} style={s.sgrInner}>
                                <Ionicons name="restaurant" size={18} color="#FFF" />
                                <Text style={s.sgrText}>Évaluer mon repas (SGR)</Text>
                            </LinearGradient>
                        </Pressable>
                    )}
                </View>
            </View>
        );
    };

    const renderMentalBlock = (block: MSNMBlock, idx: number) => {
        const cfg = BLOCK_CFG.MENTAL;
        return (
            <View key="MENTAL" style={[s.blockCard, { borderColor: cfg.border }]}>
                <LinearGradient colors={cfg.gradient} style={s.blockHeader}>
                    <View style={s.blockLeft}>
                        <View style={s.blockIcon}><Ionicons name={block.icon as any} size={22} color="#FFF" /></View>
                        <View>
                            <Text style={s.blockTitle}>MENTAL</Text>
                            <Text style={s.blockGoal}>{block.goal}</Text>
                        </View>
                    </View>
                    <View style={s.blockBadge}><Text style={s.blockBadgeText}>{idx+1}/4</Text></View>
                </LinearGradient>

                <View style={s.blockBody}>
                    {/* Visualisation apaisante & Reset Mental — INSTEAD OF CHECKBOXES */}
                    <Pressable style={[s.relaxBtn, { marginBottom: 12 }]}
                        onPress={() => navigation.navigate('RelaxationExercise' as any, { type: 'visualization', title: 'Visualisation apaisante' })}>
                        <View style={[s.relaxIcon, { backgroundColor: cfg.bg }]}>
                            <Ionicons name="image" size={20} color={cfg.gradient[0]} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[s.relaxTitle, { color: cfg.gradient[0] }]}>Visualisation apaisante</Text>
                            <Text style={s.relaxSub}>Voyage mental immersif</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
                    </Pressable>

                    {block.moduleRelaxation && (
                        <Pressable style={[s.relaxBtn, { marginBottom: 12 }]}
                            onPress={() => navigation.navigate('RelaxationExercise' as any, { type: 'mental_reset', title: block.moduleRelaxation })}>
                            <View style={[s.relaxIcon, { backgroundColor: cfg.bg }]}>
                                <Ionicons name="leaf" size={20} color={cfg.gradient[0]} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[s.relaxTitle, { color: cfg.gradient[0] }]}>{block.moduleRelaxation}</Text>
                                <Text style={s.relaxSub}>Recommandé pour réduire le stress</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
                        </Pressable>
                    )}
                    <InstructionBox instructions={block.instructions} color={cfg.gradient[0]} bg={cfg.bg} />
                </View>
            </View>
        );
    };

    const renderBlock = (block: MSNMBlock, idx: number) => {
        switch (block.id) {
            case 'MEASURE':   return renderMeasureBlock(block, idx);
            case 'SPORT':     return renderSportBlock(block, idx);
            case 'NUTRITION': return renderNutritionBlock(block, idx);
            case 'MENTAL':    return renderMentalBlock(block, idx);
        }
    };

    return (
        <SafeAreaView style={s.container}>
            <View style={{ zIndex: 10, backgroundColor: '#F1F5F9' }}>
                {/* ── HEADER ── */}
                <LinearGradient colors={headerGrad[content.mode] || headerGrad.MIXED} style={s.header}>
                    <View style={s.topRow}>
                        <Pressable onPress={() => navigation.goBack()} style={s.backBtn}>
                            <Ionicons name="arrow-back" size={22} color="#FFF" />
                        </Pressable>
                        <View style={s.modeBadge}>
                            <Text style={s.modeBadgeText}>MODE {content.mode}</Text>
                        </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', gap: 16 }}>
                        <View style={s.dayCircle}>
                            <Text style={s.dayNum}>{content.day}</Text>
                            <Text style={s.dayLbl}>JOUR</Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'flex-start' }}>
                            <Text style={s.objective}>{content.objective}</Text>
                            <Text style={s.phase}>{content.phase}</Text>
                        </View>
                    </View>
                    {content.adaptationNote && (
                        <View style={s.adaptNote}>
                            <Ionicons name="information-circle" size={16} color="#FFF" />
                            <Text style={s.adaptNoteText}>{content.adaptationNote}</Text>
                        </View>
                    )}
                    {content.emergencyAlert && (
                        <View style={s.emergency}>
                            <Ionicons name="alert-circle" size={18} color="#FFF" />
                            <Text style={s.emergencyText}>{content.emergencyAlert}</Text>
                        </View>
                    )}

                    {/* ── PROGRESS BAR ── */}
                    <View style={{ width: '100%', marginTop: 16, paddingHorizontal: 4 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                            <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '800' }}>Progression MSNM</Text>
                            <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '900' }}>{Math.round((content.day / 90) * 100)}%</Text>
                        </View>
                        <View style={{ width: '100%', height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, overflow: 'hidden' }}>
                            <View style={{ width: `${(content.day / 90) * 100}%`, height: '100%', backgroundColor: '#FFF', borderRadius: 4 }} />
                        </View>
                    </View>
                </LinearGradient>

                {/* ── INDICATOR BUTTON (FIXED) ── */}
                <View style={[s.sectionRow, { paddingBottom: 16 }]}>
                    <Pressable onPress={() => setIndicatorModalVisible(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', flex: 1, elevation: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '900', color: '#1E293B' }}>📊 Mes indicateurs</Text>
                        <Ionicons name="chevron-down" size={20} color="#64748B" style={{ marginLeft: 'auto' }} />
                    </Pressable>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>

                {/* ── STYLED TIMER MODAL ── */}
                <Modal visible={timerActive} transparent animationType="fade">
                    <BlurView intensity={90} tint="dark" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(15, 23, 42, 0.4)' }}>
                        <View style={{ width: '100%', backgroundColor: '#FFFFFF', borderRadius: 32, padding: 32, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.15, shadowRadius: 40, elevation: 20 }}>
                            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
                                <Ionicons name="timer-outline" size={32} color="#3B82F6" />
                            </View>
                            <Text style={{ fontSize: 16, color: '#64748B', fontWeight: '700', marginBottom: 8, textAlign: 'center' }}>
                                {timerName}
                            </Text>
                            <Text style={{ fontSize: 64, fontWeight: '900', color: '#0F172A', marginBottom: 32, fontVariant: ['tabular-nums'] }}>
                                {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                            </Text>
                            
                            <Pressable 
                                style={({pressed}) => [{ width: '100%', height: 56, borderRadius: 16, backgroundColor: '#EF4444', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8, opacity: pressed ? 0.8 : 1 }]}
                                onPress={stopTimer}
                            >
                                <Ionicons name="stop" size={24} color="#FFFFFF" />
                                <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>Arrêter et fermer</Text>
                            </Pressable>
                        </View>
                    </BlurView>
                </Modal>

                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

                    {/* ── STRESS SHORTCUT ── */}
                    {profile.stress_level === 'high' && (
                        <Pressable style={s.stressBtn} onPress={() => navigation.navigate('Destress')}>
                            <LinearGradient colors={['#7C3AED','#5B21B6']} style={s.stressBtnInner}>
                                <Text style={{ fontSize: 22 }}>✨</Text>
                                <View style={{ flex: 1 }}>
                                    <Text style={s.stressBtnTitle}>Besoin de décompresser ?</Text>
                                    <Text style={s.stressBtnSub}>Se calmer en 3 min</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={22} color="#FFF" />
                            </LinearGradient>
                        </Pressable>
                    )}

                    {/* ── MSNM BLOCKS ── */}
                    <Text style={[s.sectionTitle, { paddingHorizontal: 20, marginTop: 24, marginBottom: 8 }]}>
                        🗂️ Programme du jour — {content.blocks.length} blocs
                    </Text>
                    {content.blocks.map((block, idx) => renderBlock(block, idx))}

                    {/* ── VALIDATION DE LA JOURNÉE / JOUR SUIVANT ── */}
                    <View style={s.validationBox}>
                        <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={s.validationInner}>
                            {isDayValidated ? (
                                <>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                        <View style={[s.checkCircle, { backgroundColor: '#F0FDF4' }]}>
                                            <Ionicons name="checkmark-circle" size={28} color="#059669" />
                                        </View>
                                        <View>
                                            <Text style={[s.validationTitle, { color: '#065F46' }]}>Journée validée !</Text>
                                            <Text style={s.validationSub}>Passer à l'étape suivante de votre programme.</Text>
                                        </View>
                                    </View>
                                    <Pressable 
                                        style={({ pressed }) => [
                                            s.validationBtn,
                                            { backgroundColor: '#059669', opacity: pressed ? 0.8 : 1 }
                                        ]}
                                        onPress={() => changeDay(1)}
                                    >
                                        <Text style={s.validationBtnTxt}>Aller au jour suivant</Text>
                                        <Ionicons name="arrow-forward" size={18} color="#FFF" />
                                    </Pressable>
                                </>
                            ) : (
                                <>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                        <View style={s.checkCircle}>
                                            <Ionicons name="checkmark-done" size={24} color="#10B981" />
                                        </View>
                                        <View>
                                            <Text style={s.validationTitle}>Journée terminée ?</Text>
                                            <Text style={s.validationSub}>Enregistrez votre bilan final pour aujourd'hui.</Text>
                                        </View>
                                    </View>
                                    
                                    <Pressable 
                                        style={({ pressed }) => [
                                            s.validationBtn,
                                            { backgroundColor: isReadyToValidate ? '#0F172A' : '#CBD5E1', opacity: (pressed && isReadyToValidate) ? 0.8 : 1 }
                                        ]}
                                        onPress={() => {
                                            if (isReadyToValidate) handleValidateDay();
                                            else Alert.alert("Actions incomplètes", "Veuillez cocher toutes les actions recommandées (Mesure, Sport, Nutrition) avant de valider votre journée.");
                                        }}
                                    >
                                        <Text style={s.validationBtnTxt}>Valider ma journée</Text>
                                        {isReadyToValidate && <Ionicons name="arrow-forward" size={18} color="#FFF" />}
                                    </Pressable>
                                </>
                            )}
                        </LinearGradient>
                    </View>

                    {/* ── RESET DEBUG (POUR TEST) ── */}
                    <Pressable 
                        onPress={resetOnboarding}
                        style={{ padding: 20, alignItems: 'center', opacity: 0.5 }}
                    >
                        <Text style={{ fontSize: 12, color: '#94A3B8', textDecorationLine: 'underline' }}>
                            [DEBUG] Réinitialiser et revenir à l'onboarding
                        </Text>
                    </Pressable>
                </Animated.View>
            </ScrollView>

            {/* ── INDICATOR MODAL ── */}
            <Modal visible={indicatorModalVisible} animationType="slide" transparent>
                <View style={s.overlay}>
                    <View style={s.modal}>
                        <View style={s.modalHead}>
                            <Text style={s.modalTitle}>Mes Indicateurs</Text>
                            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                                <Pressable style={[s.saisirBtn, { paddingVertical: 6, paddingHorizontal: 12 }]} onPress={() => { setIndicatorModalVisible(false); setTimeout(() => setBilanVisible(true), 300); }}>
                                    <Ionicons name="add-circle" size={16} color="#039790" />
                                    <Text style={[s.saisirTxt, { fontSize: 12 }]}>Saisir</Text>
                                </Pressable>
                                <Pressable onPress={() => setIndicatorModalVisible(false)}>
                                    <Ionicons name="close" size={24} color="#64748B" />
                                </Pressable>
                            </View>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={s.modalSub}>Consultez vos constantes et leur évolution.</Text>
                            
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
                                <StatCard label="Tension"  value={profile?.tension_initiale ? `${profile.tension_initiale.sys}/${profile.tension_initiale.dia}` : '--/--'} unit="mmHg" />
                                <StatCard label="Glycémie" value={profile?.glycemie_initiale ? profile.glycemie_initiale.toFixed(1) : '--'} unit="g/L" />
                                <StatCard label="Poids"    value={String(profile?.poids_kg)} unit="kg" />
                                <View style={[s.statCard, { backgroundColor: fatigue ? '#FEF2F2' : '#F0FDF4' }]}>
                                    <Text style={s.statLabel}>Énergie</Text>
                                    <Text style={{ fontSize: 22, marginVertical: 4 }}>{fatigue ? '😓' : '💪'}</Text>
                                    <Text style={[s.statUnit, { color: fatigue ? '#EF4444' : '#10B981' }]}>{fatigue ? 'Fatigué' : 'En forme'}</Text>
                                </View>
                            </View>

                            <View style={{ marginTop: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                                    <Ionicons name="trending-up" size={24} color="#EF4444" />
                                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A' }}>Repère de tendance</Text>
                                </View>
                                <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#F1F5F9' }}>
                                    <Text style={{ fontSize: 14, color: '#64748B', marginBottom: 16 }}>Vos dernières mesures systoliques.</Text>

                                    <View style={s.chartContainer}>
                                        <View style={[s.thresholdLine, { top: '60%' }]} />
                                        <Text style={[s.thresholdText, { top: '52%' }]}>12.0 (Objectif)</Text>

                                        <View style={s.barsArea}>
                                            {htaLogs.length === 0 ? (
                                                <Text style={s.emptyText}>Aucune mesure de tension enregistrée.</Text>
                                            ) : (
                                                htaLogs.map((log, i) => {
                                                    const sys = log.systolique || 120;
                                                    const heightPct = Math.min(100, Math.max(10, ((sys - 80) / 100) * 100));
                                                    const isOverThresh = sys > 120;
                                                    return (
                                                        <View key={log.id || i} style={s.barWrapper}>
                                                            <View style={[
                                                                s.bar,
                                                                { height: `${heightPct}%`, backgroundColor: isOverThresh ? '#EF4444' : '#3B82F6' }
                                                            ]} />
                                                            <Text style={s.barLabel}>{sys / 10}</Text>
                                                        </View>
                                                    );
                                                })
                                            )}
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* ── SGR MODAL ── */}
            <Modal visible={sgrVisible} animationType="slide" transparent>
                <View style={s.overlay}>
                    <View style={s.modal}>
                        <View style={s.modalHead}>
                            <Text style={s.modalTitle}>Calculateur SGR</Text>
                            <Pressable onPress={() => { setSgrVisible(false); setSgrResult(null); }}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </Pressable>
                        </View>
                        {!sgrResult ? (
                            <>
                                <Text style={s.modalSub}>Évalue l'impact glycémique de ton repas en quelques secondes.</Text>
                                <Pressable style={s.mockOption} onPress={() => setSgrResult(HealthEngineService.calculateSGR({
                                    glucides: 'attieke', isDoubleGlucide: false, isFriture: true,
                                    isBoissonSucree: false, isSauceGrasse: true, portion: 'moyenne',
                                    timing: 'midi', hasFibres: false, hasProteines: true
                                }))}>
                                    <Text style={s.mockOptionText}>SIMULER : Attiéké + Poisson braisé</Text>
                                </Pressable>
                            </>
                        ) : (
                            <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                                <Text style={{ fontSize: 56 }}>{sgrResult.color}</Text>
                                <Text style={{ fontSize: 26, fontWeight: '900', color: '#0F172A', marginTop: 8 }}>Score : {sgrResult.score}</Text>
                                <Text style={{ fontSize: 15, color: '#64748B', textAlign: 'center', marginTop: 8 }}>{sgrResult.message}</Text>
                                <Pressable style={s.closeBtn} onPress={() => { setSgrVisible(false); setSgrResult(null); }}>
                                    <Text style={{ color: '#FFF', fontWeight: '800' }}>Compris</Text>
                                </Pressable>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            {/* ── BILAN MODAL ── */}
            <Modal visible={bilanVisible} animationType="slide" transparent>
                <View style={s.overlay}>
                    <View style={s.modal}>
                        <View style={s.modalHead}>
                            <Text style={s.modalTitle}>Bilan Quotidien</Text>
                            <Pressable onPress={() => setBilanVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </Pressable>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={s.modalSub}>Saisis tes mesures pour adapter le programme.</Text>
                            <Text style={s.inputLabel}>Tension (Sys / Dia)</Text>
                            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                                <TextInput style={[s.input,{flex:1}]} placeholder="SYS" keyboardType="numeric" value={dailyData.sys} onChangeText={t => setDailyData({...dailyData,sys:t})} />
                                <Text style={{ fontSize: 20, color: '#94A3B8', alignSelf: 'center' }}>/</Text>
                                <TextInput style={[s.input,{flex:1}]} placeholder="DIA" keyboardType="numeric" value={dailyData.dia} onChangeText={t => setDailyData({...dailyData,dia:t})} />
                            </View>
                            <Text style={s.inputLabel}>Glycémie (g/L)</Text>
                            <TextInput style={[s.input,{marginBottom:16}]} placeholder="ex: 1.1" keyboardType="numeric" value={dailyData.gly} onChangeText={t => setDailyData({...dailyData,gly:t})} />
                            <Text style={s.inputLabel}>Niveau de Stress</Text>
                            <View style={{ flexDirection:'row', gap:8, marginBottom:16 }}>
                                {[1,3,5,7,10].map(n => (
                                    <Pressable key={n} onPress={() => setDailyData({...dailyData,stress:n})}
                                        style={[s.chip, dailyData.stress===n && s.chipActive]}>
                                        <Text style={[s.chipTxt, dailyData.stress===n && {color:'#FFF'}]}>{n}</Text>
                                    </Pressable>
                                ))}
                            </View>
                            <Pressable style={s.saveBtn} onPress={async () => {
                                try {
                                    await HealthEngineService.saveDailyMetrics({...dailyData, fatigue});
                                    setBilanVisible(false); setLoading(true); loadData();
                                    Alert.alert('Enregistré ✅', 'Programme mis à jour.');
                                } catch { Alert.alert('Erreur', 'Impossible d\'enregistrer.'); }
                            }}>
                                <Text style={s.saveTxt}>Valider mon bilan</Text>
                            </Pressable>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

// ── SHARED COMPONENTS ──
const StatCard = ({ label, value, unit }: { label: string, value: string, unit: string }) => (
    <View style={s.statCard}>
        <Text style={s.statLabel}>{label}</Text>
        <Text style={s.statValue}>{value}</Text>
        <Text style={s.statUnit}>{unit}</Text>
    </View>
);

const InstructionBox = ({ instructions, color, bg }: { instructions: string[], color: string, bg: string }) => (
    <View style={[s.instrBox, { backgroundColor: bg }]}>
        <Text style={[s.instrTitle, { color }]}>📋 Instructions</Text>
        {instructions.map((t, i) => <Text key={i} style={s.instrItem}>• {t}</Text>)}
    </View>
);

// ── STYLES ──
const s = StyleSheet.create({
    container:  { flex: 1, backgroundColor: '#F1F5F9' },
    loader:     { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Header
    header:    { paddingHorizontal: 20, paddingTop: 16, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, alignItems: 'center', paddingBottom: 24 },
    topRow:    { flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    backBtn:   { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
    modeBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
    modeBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
    dayCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 8 },
    dayNum:    { fontSize: 22, fontWeight: '900', color: '#0F172A' },
    dayLbl:    { fontSize: 8, color: '#64748B', fontWeight: '800' },
    objective: { fontSize: 15, fontWeight: '800', color: '#FFF', textAlign: 'left', marginBottom: 4 },
    phase:     { fontSize: 10, color: 'rgba(255,255,255,0.8)', fontWeight: '700', letterSpacing: 1 },
    emergency: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: 'rgba(239,68,68,0.85)', padding: 12, borderRadius: 14, marginTop: 16, marginHorizontal: 8 },
    emergencyText: { color: '#FFF', fontSize: 12, fontWeight: '700', flex: 1 },

    // Floating Timer
    timerFloat: { position: 'absolute', top: 200, left: 20, right: 20, borderRadius: 22, overflow: 'hidden', zIndex: 100, elevation: 12 },
    timerInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18 },
    timerLabel: { fontSize: 12, color: '#64748B', fontWeight: '700' },
    timerTime:  { fontSize: 32, fontWeight: '900', color: '#0F172A' },
    timerStop:  { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FEF2F2', justifyContent: 'center', alignItems: 'center' },

    // Stats
    sectionRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 28, paddingBottom: 12 },
    sectionTitle:{ fontSize: 18, fontWeight: '900', color: '#1E293B' },
    saisirBtn:   { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDFA', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
    saisirTxt:   { fontSize: 13, fontWeight: '800', color: '#039790' },
    statsRow:    { paddingHorizontal: 20, gap: 12 },
    statCard:    { width: 110, backgroundColor: '#FFF', borderRadius: 22, padding: 14, elevation: 2, alignItems: 'flex-start' },
    statLabel:   { fontSize: 11, color: '#94A3B8', fontWeight: '700', marginBottom: 4 },
    statValue:   { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    statUnit:    { fontSize: 11, color: '#94A3B8', fontWeight: '600', marginTop: 2 },

    // Stress shortcut
    stressBtn:      { marginHorizontal: 20, marginTop: 20, borderRadius: 22, overflow: 'hidden', elevation: 6, shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 },
    stressBtnInner: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 14 },
    stressBtnTitle: { fontSize: 16, fontWeight: '900', color: '#FFF' },
    stressBtnSub:   { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginTop: 2 },

    // Blocks
    blockCard:   { marginHorizontal: 20, marginBottom: 20, borderRadius: 28, overflow: 'hidden', backgroundColor: '#FFF', borderWidth: 1, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12 },
    blockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
    blockLeft:   { flexDirection: 'row', alignItems: 'center', gap: 14 },
    blockIcon:   { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    blockTitle:  { fontSize: 16, fontWeight: '900', color: '#FFF', letterSpacing: 0.5 },
    blockGoal:   { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '600', marginTop: 2 },
    blockBadge:  { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.2)' },
    blockBadgeText: { color: '#FFF', fontSize: 12, fontWeight: '900' },
    blockBody:   { padding: 20 },
    sectionSubhead: { fontSize: 13, fontWeight: '800', marginBottom: 12, marginTop: 4 },

    // Pre-Measure
    preMeasureBox:    { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 20 },
    preMeasureTitle:  { fontSize: 15, fontWeight: '900', marginBottom: 4 },
    preMeasureSub:    { fontSize: 12, color: '#64748B', marginBottom: 14, fontWeight: '500' },
    preMeasureOption: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: '#FFF', borderRadius: 14, marginBottom: 10, borderWidth: 1 },
    preMeasureOptIcon:{ width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    preMeasureOptLabel:{ fontSize: 14, fontWeight: '800' },
    preMeasureOptDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },

    // Fatigue Toggle
    fatigueToggle:       { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: '#F0FDF4', borderWidth: 1.5, borderColor: '#BBF7D0', marginBottom: 18 },
    fatigueToggleActive: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
    fatigueLabel:        { fontSize: 14, fontWeight: '800' },
    fatigueSub:          { fontSize: 11, color: '#94A3B8', marginTop: 2 },
    fatigueDot:          { width: 10, height: 10, borderRadius: 5 },

    // Actions
    actionRow:   { flexDirection: 'row', alignItems: 'center', gap: 14 },
    checkbox:    { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    actionText:  { fontSize: 15, fontWeight: '600', color: '#334155', flex: 1 },
    actionDone:  { color: '#94A3B8', textDecorationLine: 'line-through' },

    // Walk meta (timer + ideal time)
    walkMeta:    { marginLeft: 38, marginTop: 8, borderRadius: 14, borderWidth: 1, padding: 12, backgroundColor: '#F8FAFC', gap: 10 },
    walkIdeal:   { fontSize: 12, fontWeight: '700' },
    timerPill:   { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100, borderWidth: 1.5, backgroundColor: '#FFF', alignSelf: 'flex-start' },
    timerPillText:{ fontSize: 13, fontWeight: '800' },

    // Instructions
    instrBox:   { padding: 14, borderRadius: 16, marginTop: 8 },
    instrTitle: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
    instrItem:  { fontSize: 13, color: '#475569', marginBottom: 4, fontWeight: '500' },

    // SGR
    sgrBtn:   { marginTop: 14, borderRadius: 14, overflow: 'hidden' },
    sgrInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 13, gap: 8 },
    sgrText:  { color: '#FFF', fontWeight: '800', fontSize: 14 },

    // Relaxation
    relaxBtn:   { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14, padding: 14, backgroundColor: '#F8FAFC', borderRadius: 18 },
    relaxIcon:  { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    relaxTitle: { fontSize: 15, fontWeight: '800' },
    relaxSub:   { fontSize: 12, color: '#94A3B8', marginTop: 2 },

    // Advice (Deprecated/Removed but keeping style if needed elsewhere or cleaning up)
    adviceBox: { marginHorizontal: 20, marginBottom: 30, padding: 22, backgroundColor: '#EEF2FF', borderRadius: 28, borderWidth: 1, borderColor: '#C7D2FE' },
    adviceQuote: { fontSize: 15, fontStyle: 'italic', fontWeight: '700', color: '#3730A3', lineHeight: 22 },
    indicatorRow:{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(99,102,241,0.1)' },
    indicatorKey:{ fontSize: 12, color: '#64748B', fontWeight: '600' },
    indicatorVal:{ fontSize: 12, color: '#6366F1', fontWeight: '800', flex: 1, textAlign: 'right' },

    // Validation
    validationBox: { marginHorizontal: 20, marginBottom: 40, marginTop: 10 },
    validationInner: { padding: 24, borderRadius: 28, borderWidth: 1, borderColor: '#E2E8F0' },
    checkCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ECFDF5', justifyContent: 'center', alignItems: 'center' },
    validationTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    validationSub: { fontSize: 13, color: '#64748B', marginTop: 2, fontWeight: '500' },
    validationBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 18, marginTop: 8 },
    validationBtnTxt: { color: '#FFF', fontSize: 16, fontWeight: '900' },

    // Debug
    debug:       { margin: 20, padding: 16, backgroundColor: '#F8FAFC', borderRadius: 20, borderStyle: 'dashed', borderWidth: 1, borderColor: '#CBD5E1' },
    debugTitle:  { fontSize: 10, fontWeight: '900', color: '#94A3B8', textAlign: 'center', marginBottom: 12, letterSpacing: 1 },
    debugBtn:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF', padding: 12, borderRadius: 12, gap: 6, elevation: 1 },
    debugBtnTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },

    // Modals
    overlay:    { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'flex-end' },
    modal:      { backgroundColor: '#FFF', borderTopLeftRadius: 36, borderTopRightRadius: 36, padding: 24, paddingBottom: 60, maxHeight: '90%' },
    modalHead:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    modalTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B' },
    modalSub:   { fontSize: 14, color: '#64748B', marginBottom: 20 },
    mockOption: { padding: 18, backgroundColor: '#F0FDFA', borderRadius: 18, borderWidth: 1, borderColor: '#10B981', marginBottom: 10 },
    mockOptionText: { fontSize: 14, fontWeight: '800', color: '#065F46', textAlign: 'center' },
    closeBtn:   { marginTop: 24, paddingHorizontal: 40, paddingVertical: 14, borderRadius: 100, backgroundColor: '#0F172A' },

    inputLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 6 },
    input:      { backgroundColor: '#F1F5F9', borderRadius: 12, padding: 12, fontSize: 15, color: '#1E293B', borderWidth: 1, borderColor: '#E2E8F0' },
    chip:       { flex: 1, height: 42, borderRadius: 12, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    chipActive: { backgroundColor: '#039790', borderColor: '#039790' },
    chipTxt:    { fontSize: 14, fontWeight: '700', color: '#64748B' },
    saveBtn:    { backgroundColor: '#0F172A', padding: 16, borderRadius: 16, alignItems: 'center', marginTop: 8 },
    saveTxt:    { color: '#FFF', fontWeight: '800', fontSize: 16 },

    adaptNote:     { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', padding: 10, borderRadius: 12, marginTop: 14, marginHorizontal: 8 },
    adaptNoteText: { color: '#FFF', fontSize: 12, fontWeight: '600', flex: 1 },

    // Quick Measure Inline Form
    quickMeasureBtn:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, marginBottom: 4, padding: 12, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed' as any, backgroundColor: '#F8FAFC' },
    quickMeasureBtnText: { fontSize: 14, fontWeight: '800' },
    quickMeasureForm:    { marginTop: 8, padding: 16, borderRadius: 18, borderWidth: 1, marginBottom: 4 },
    quickMeasureLabel:   { fontSize: 13, fontWeight: '700', marginBottom: 8 },
    quickInput:          { backgroundColor: '#FFF', borderRadius: 12, padding: 12, fontSize: 15, color: '#1E293B', borderWidth: 1.5, borderColor: '#E2E8F0', fontWeight: '600' },
    quickSaveBtn:        { padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 4 },
    quickSaveBtnText:    { color: '#FFF', fontWeight: '900', fontSize: 15 },

    // Nutrition food examples
    exampleBox:          { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 6, padding: 10, borderRadius: 12, borderWidth: 1 },
    exampleText:         { fontSize: 12, flex: 1, fontWeight: '500', lineHeight: 18 },

    // Fatigue relax banner (in MENTAL block)
    fatigueRelaxBanner:  { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: 1.5, marginBottom: 16 },
    fatigueRelaxTitle:   { fontSize: 14, fontWeight: '800', marginBottom: 2 },
    fatigueRelaxSub:     { fontSize: 12, color: '#64748B', lineHeight: 16 },

    // Fatigue technique description card (inside Respirer + Détendre blocks)
    fatigueTechCard:     { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 4 },
    fatigueTechTitle:    { fontSize: 15, fontWeight: '900', color: '#0F172A', marginBottom: 6 },
    fatigueTechDesc:     { fontSize: 13, color: '#475569', lineHeight: 20 },

    chartContainer: { height: 180, marginTop: 16, position: 'relative' },
    thresholdLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#EF4444', borderStyle: 'dashed' as any, zIndex: 1 },
    thresholdText: { position: 'absolute', right: 0, fontSize: 10, color: '#EF4444', fontWeight: 'bold' },
    barsArea: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 30, paddingBottom: 20 },
    barWrapper: { alignItems: 'center', flex: 1 },
    bar: { width: 10, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#3B82F6', minHeight: 5 },
    barLabel: { fontSize: 10, color: '#64748B', position: 'absolute', bottom: -20, fontWeight: '800' },
    emptyText: { fontSize: 14, color: '#94A3B8', textAlign: 'center', width: '100%', marginTop: 24, fontWeight: '600' }
});
