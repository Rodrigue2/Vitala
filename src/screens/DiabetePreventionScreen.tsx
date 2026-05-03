import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal, TextInput, Switch, Alert, Dimensions, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthTestReminder } from '../components/HealthTestReminder';
import {
    saveGlucoseLogFull,
    getGlucoseLogs,
    saveDiabeteProfile,
    getDiabeteProfile,
    getInsulinLogs,
    InsulinLog
} from '../services/database';
import DiabetesEducationCard from '../components/DiabetesEducationCard';
import GlucoseModule from '../components/diabetes/GlucoseModule';
import HbA1cModule from '../components/diabetes/HbA1cModule';
import FollowupModule from '../components/diabetes/FollowupModule';
import MedicationModule from '../components/diabetes/MedicationModule';

const { width } = Dimensions.get('window');

type DiabeteProfile = 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';
type Moment = 'jeun' | 'avant_repas' | 'apres_repas_1h' | 'apres_repas_2h' | 'coucher' | 'aleatoire';

type GlucoseLog = {
    id: string;
    value?: number; // optional for lifestyle-only logs
    moment: Moment;
    date: string;
    activity: boolean;
    medication: boolean;
    symptoms: string;
    sommeil?: string;
    type_repas?: string;
    niveau_energie?: string;
    imc?: number | null;
    status: 'normal' | 'warning' | 'emergency';
    portion?: string;
    boisson?: string;
    boisson_taille?: string;
    activite_apres_repas?: string;
    heure_repas?: string;
    score_findrisc?: number;
    est_prediabete?: boolean;
    cg_totale?: number;
    score_stabilite?: number;
    mealContext?: string;
    space?: string;
};

const evaluateReading = (val: number, moment: Moment, currentProfile: DiabeteProfile): 'normal' | 'warning' | 'emergency' => {
    if (val < 0.60 || val > 3.00) return 'emergency';

    switch (currentProfile) {
        case 'none':
            if (moment.includes('apres_repas')) {
                if (val >= 2.00) return 'emergency';
                if (val >= 1.40) return 'warning';
                return 'normal';
            }
            // Fasting / Default
            if (val >= 1.26) return 'emergency';
            if (val >= 1.10) return 'warning';
            if (val < 0.70) return 'warning';
            return 'normal';
        case 'prediabete':
            if (moment === 'jeun') {
                if (val >= 1.26) return 'emergency';
                if (val >= 1.10) return 'warning';
                return 'normal';
            }
            if (moment === 'apres_repas_2h' && val >= 1.60) return 'warning';
            return 'normal';
        case 't1d':
        case 't2d':
            if (moment === 'jeun' || moment === 'avant_repas') {
                if (val > 1.30) return val > 2.00 ? 'emergency' : 'warning';
                if (val < 0.80) return 'warning';
                return 'normal';
            }
            if (moment === 'apres_repas_2h' && val >= 1.60) return 'warning';
            if (moment === 'coucher' && (val < 1.00 || val > 1.50)) return 'warning';
            return 'normal';
        case 'gestational':
            if (moment === 'jeun' && val >= 0.95) return 'warning';
            if (moment === 'apres_repas_1h' && val >= 1.40) return 'warning';
            if (moment === 'apres_repas_2h' && val >= 1.20) return 'warning';
            return 'normal';
        default: return 'normal';
    }
};

const getStatusTheme = (s: string) => {
    switch (s) {
        case 'emergency': return {
            bg: ['#FEF2F2', '#FEE2E2'] as const,
            border: '#FECACA',
            text: '#EF4444',
            label: '#991B1B'
        };
        case 'warning': return {
            bg: ['#FFFBEB', '#FEF3C7'] as const,
            border: '#FDE68A',
            text: '#F59E0B',
            label: '#92400E'
        };
        default: return {
            bg: ['#F0FDF4', '#DCFCE7'] as const,
            border: '#BBF7D0',
            text: '#10B981',
            label: '#064E3B'
        };
    }
};

const getStatusColor = (s: string) => getStatusTheme(s).text;

const getStatusText = (s: string) => {
    switch (s) {
        case 'emergency': return 'Urgence';
        case 'warning': return 'Alerte';
        default: return 'Normal';
    }
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function DiabetePreventionScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const [logs, setLogs] = useState<GlucoseLog[]>([]);
    const [profile, setProfile] = useState<DiabeteProfile>('none');
    const [insulinLogs, setInsulinLogs] = useState<InsulinLog[]>([]);
    const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
    const [activeModal, setActiveModal] = useState<'mesures' | 'hba1c' | 'suivi' | 'meds' | 'historique_complet' | 'carnet_rapport' | 'habitudes' | null>(null);
    const [targetMoment, setTargetMoment] = useState<'jeun' | 'apres_repas'>('jeun');
    const [findriscResult, setFindriscResult] = useState<{ score: number, interpretation: string } | null>(null);
    const [acknowledgedAlertLogId, setAcknowledgedAlertLogId] = useState<string | null>(null);
    const [showReminder, setShowReminder] = useState(false);

    const blinkAnim = useRef(new Animated.Value(0)).current;

    useFocusEffect(
        useCallback(() => {
            const timer = setTimeout(async () => {
                const score = await AsyncStorage.getItem('health_score');
                if (!score || score === '0') {
                    setShowReminder(true);
                } else {
                    setShowReminder(false);
                }
            }, 2000);
            return () => clearTimeout(timer);
        }, [])
    );

    useEffect(() => {
        const lastLog = logs.find(l => l.value !== undefined && l.value !== null);
        const val = lastLog?.value;
        const logId = lastLog?.id?.toString() || null;
        const isCritical = profile !== 'none' && val !== undefined && (val < 0.7 || val > 1.8);

        if (isCritical && acknowledgedAlertLogId !== logId) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(blinkAnim, { toValue: 1, duration: 800, useNativeDriver: false }),
                    Animated.timing(blinkAnim, { toValue: 0, duration: 800, useNativeDriver: false }),
                ])
            ).start();
        } else {
            blinkAnim.stopAnimation();
            blinkAnim.setValue(0);
        }
    }, [logs, profile, acknowledgedAlertLogId]);

    // HbA1c Calculation (based on average glucose over last 90 days)
    const calculateHbA1c = (): number | null => {
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

        const recentLogs = logs.filter(log => log.value !== undefined && new Date(log.date) >= ninetyDaysAgo);
        if (recentLogs.length === 0) return null;

        const avgGlucoseGL = recentLogs.reduce((sum, log) => sum + (log.value || 0), 0) / recentLogs.length;
        const avgGlucoseMgDl = avgGlucoseGL * 100;

        const hba1cEstimated = (avgGlucoseMgDl + 46.7) / 28.7;
        return Math.round(hba1cEstimated * 10) / 10;
    };

    const hba1c = calculateHbA1c();
    const hba1cStatus = hba1c ? (hba1c < 5.7 ? 'normal' : hba1c < 6.5 ? 'prediabete' : 'diabete') : null;

    // Log form state
    const [inputValue, setInputValue] = useState('');
    const [logMoment, setLogMoment] = useState<Moment>('jeun');
    const [hasActivity, setHasActivity] = useState(false);
    const [hasMedication, setHasMedication] = useState(false);
    const [symptoms, setSymptoms] = useState('');

    useEffect(() => {
        loadData();
        
        if (route.params?.initialAction === 'hba1c') {
            setActiveModal('hba1c');
            navigation.setParams({ initialAction: null });
        }
    }, [route.params]);

    const loadData = async () => {
        const sqlLogs = await getGlucoseLogs();
        if (sqlLogs.length > 0) {
            // Map SQL logs to the local GlucoseLog type if needed
            setLogs(sqlLogs.map(l => ({
                id: l.id!,
                value: l.value,
                moment: l.moment as Moment,
                date: l.date_heure!,
                activity: l.activite || false,
                medication: l.medicament || false,
                symptoms: l.symptomes || '',
                status: (l.statut as any) || 'normal',
                portion: l.portion,
                boisson: l.boisson,
                boisson_taille: l.boisson_taille,
                activite_apres_repas: l.activite_apres_repas,
                heure_repas: l.heure_repas,
                score_findrisc: l.score_findrisc,
                est_prediabete: l.est_prediabete,
                cg_totale: l.cg_totale,
                score_stabilite: l.score_stabilite,
                mealContext: l.mealContext,
                space: l.space
            })));
        }

        const sqlInsulin = await getInsulinLogs(50);
        setInsulinLogs(sqlInsulin);

        const savedProfile = await getDiabeteProfile();
        if (savedProfile && savedProfile !== 'Non renseigné') {
            setProfile(savedProfile as DiabeteProfile);
        }

        // Fetch FINDRISC result
        try {
            const fr = await AsyncStorage.getItem('last_findrisc_result');
            if (fr) {
                setFindriscResult(JSON.parse(fr));
            }
        } catch (e) {
            console.error("Error loading FINDRISC result in dashboard", e);
        }
    };

    const saveProfileLocal = async (p: DiabeteProfile) => {
        setProfile(p);
        await saveDiabeteProfile(p);
        setIsProfileModalVisible(false);
    };


    const handleManualLog = async (val: number | null, moment: Moment, extra?: {
        activity?: boolean,
        medication?: boolean,
        symptoms?: string,
        sommeil?: string,
        type_repas?: string,
        niveau_energie?: string,
        imc?: number,
        portion?: string,
        boisson?: string,
        boisson_taille?: string,
        activite_apres_repas?: string,
        heure_repas?: string,
        score_findrisc?: number,
        est_prediabete?: boolean,
        cg_totale?: number,
        score_stabilite?: number,
        mealContext?: string
    }) => {
        const decodedProfile = profile === 'none' ? 'none' : profile;
        const status = val !== null ? evaluateReading(val, moment, decodedProfile) : 'normal';

        const newLog: any = {
            id: Date.now().toString(),
            value: val,
            moment: moment,
            date: new Date().toISOString(),
            activite: extra?.activity || false,
            medicament: extra?.medication || false,
            symptoms: extra?.symptoms || '',
            sommeil: extra?.sommeil || '',
            type_repas: extra?.type_repas || '',
            niveau_energie: extra?.niveau_energie || '',
            imc: extra?.imc || null,
            status: status,
            portion: extra?.portion || '',
            boisson: extra?.boisson || '',
            boisson_taille: extra?.boisson_taille || '',
            activite_apres_repas: extra?.activite_apres_repas || '',
            heure_repas: extra?.heure_repas || '',
            score_findrisc: extra?.score_findrisc || null,
            est_prediabete: extra?.est_prediabete || false,
            cg_totale: extra?.cg_totale || null,
            score_stabilite: extra?.score_stabilite || null,
            mealContext: extra?.mealContext || '',
            space: profile === 'none' ? 'prevention' : 'followup'
        };

        const updated = [newLog, ...logs];
        setLogs(updated);

        await saveGlucoseLogFull({
            value: val ?? undefined,
            moment: moment,
            activite: extra?.activity || false,
            medicament: extra?.medication || false,
            symptomes: extra?.symptoms || '',
            sommeil: extra?.sommeil || '',
            type_repas: extra?.type_repas || '',
            niveau_energie: extra?.niveau_energie || '',
            imc: extra?.imc || undefined,
            statut: status,
            portion: extra?.portion,
            boisson: extra?.boisson,
            boisson_taille: extra?.boisson_taille,
            activite_apres_repas: extra?.activite_apres_repas,
            heure_repas: extra?.heure_repas,
            score_findrisc: extra?.score_findrisc,
            est_prediabete: extra?.est_prediabete,
            cg_totale: extra?.cg_totale,
            score_stabilite: extra?.score_stabilite,
            mealContext: extra?.mealContext,
            space: profile === 'none' ? 'prevention' : 'followup'
        });

        if (val !== null) {
            // Optional: User requested not to show pop-up alerts after logging glucose.
            // Notifications/Alerts have been removed here.
        }
    };

    const saveLog = async () => {
        if (!inputValue) return;
        const val = parseFloat(inputValue.replace(',', '.'));
        await handleManualLog(val, logMoment, {
            activity: hasActivity,
            medication: hasMedication,
            symptoms: symptoms
        });

        setInputValue('');
        setSymptoms('');
        setHasActivity(false);
        setHasMedication(false);
        setActiveModal(null);
    };

    const getProfileLabel = (p: DiabeteProfile) => {
        return p === 'none' ? 'Prévention' : 'Suivi';
    };

    const getStatusColor = (s: string) => {
        switch (s) {
            case 'emergency': return '#EF4444';
            case 'warning': return '#F59E0B';
            default: return '#10B981';
        }
    };

    const getStatusText = (s: string) => {
        switch (s) {
            case 'emergency': return 'Urgence';
            case 'warning': return 'Alerte';
            default: return 'Normal';
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Header Style Precedent */}
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#0F172A" />
                    </Pressable>
                    <View style={{ alignItems: 'center' }}>
                        <Text style={styles.headerTitle}>Parcours Diabète</Text>
                        <Pressable onPress={() => setIsProfileModalVisible(true)}>
                            <Text style={styles.profileSummary}>{getProfileLabel(profile)} <Ionicons name="chevron-down" size={12} color="#64748B" /></Text>
                        </Pressable>
                    </View>
                    <View style={{ width: 44 }} />
                </View>

                {/* Status Hero (Design Premium) */}
                {(() => {
                    const currentLog = logs.find(l => l.value !== undefined && l.value !== null);
                    const currentStatus = currentLog && currentLog.value !== undefined && currentLog.value !== null ? evaluateReading(currentLog.value, currentLog.moment, profile) : 'normal';
                    const sColor = getStatusColor(currentStatus);
                    const sText = getStatusText(currentStatus);

                    return (
                        <View style={styles.heroContainer}>
                            <LinearGradient
                                colors={['#F0FDF4', '#DCFCE7']}
                                style={[styles.heroCard, { borderColor: '#BBF7D0', borderWidth: 1 }]}
                            >
                                <View style={[styles.statusIndicator, { backgroundColor: sColor }]} />
                                <View style={styles.heroTop}>
                                    <View>
                                        <Text style={[styles.heroLabel, { color: '#064E3B' }]}>Statut actuel</Text>
                                        <Text style={[styles.statusValue, { color: sColor }]}>
                                            {sText}
                                        </Text>
                                    </View>
                                    <Ionicons name="pulse" size={40} color={sColor} />
                                </View>

                                {profile === 'none' && findriscResult && (
                                    <View style={{ marginBottom: 4, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: 1 }}>
                                            Risque Diabète :
                                        </Text>
                                        <Text style={{
                                            fontSize: 16,
                                            fontWeight: '900',
                                            color: findriscResult.score < 12 ? '#10B981' : findriscResult.score < 15 ? '#F59E0B' : '#EF4444'
                                        }}>
                                            {findriscResult.interpretation}
                                        </Text>
                                        {findriscResult.score >= 12 && (
                                            <Pressable 
                                                style={{ width: '100%', marginTop: 8 }}
                                                onPress={() => navigation.navigate('EquilibreDashboard')}
                                            >
                                                <LinearGradient
                                                    colors={findriscResult.score < 15 ? ['#F59E0B', '#D97706'] : ['#EF4444', '#DC2626']}
                                                    style={{ padding: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                                                >
                                                    <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Ionicons name="sparkles" size={16} color="#FFF" />
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={{ fontSize: 9, fontWeight: '900', color: 'rgba(255,255,255,0.8)', letterSpacing: 1 }}>RETOUR À L'ÉQUILIBRE</Text>
                                                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFF', lineHeight: 14 }}>
                                                            Régulons votre métabolisme maintenant
                                                        </Text>
                                                    </View>
                                                    <Ionicons name="chevron-forward" size={18} color="#FFF" />
                                                </LinearGradient>
                                            </Pressable>
                                        )}
                                    </View>
                                )}



                                <View style={styles.lastLog}>
                                    <Text style={[styles.lastLogLabel, { color: sColor + 'CC' }]}>
                                        Dernière glycémie ({currentLog ? currentLog.moment.replace('_', ' ') : '--'}) :
                                    </Text>
                                    <Text style={[styles.lastLogValue, { color: sColor }]}>
                                        {currentLog ? currentLog.value : '--'}
                                        <Text style={[styles.unit, { color: sColor + 'BB' }]}> g/L</Text>
                                    </Text>
                                </View>
                            </LinearGradient>
                        </View>
                    );
                })()}

                {/* Dynamic Education Card */}
                <DiabetesEducationCard
                    profile={profile}
                    lastValue={logs.find(l => l.value !== undefined && l.value !== null)?.value}
                    lastMoment={logs.find(l => l.value !== undefined && l.value !== null)?.moment}
                />

                {/* ── Statut Diabète ── */}
                <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 24, marginTop: 12, marginBottom: 12 }}>
                    <Pressable
                        onPress={() => saveProfileLocal('none')}
                        style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            paddingVertical: 14,
                            borderRadius: 20,
                            borderWidth: 2,
                            borderColor: profile === 'none' ? '#10B981' : '#E2E8F0',
                            backgroundColor: profile === 'none' ? '#F0FDF4' : '#FFF',
                        }}
                    >
                        <Ionicons name="checkmark-circle" size={20} color={profile === 'none' ? '#10B981' : '#CBD5E1'} />
                        <Text style={{ fontSize: 13, fontWeight: '800', color: profile === 'none' ? '#065F46' : '#64748B' }}>
                            Non Diabétique
                        </Text>
                    </Pressable>
                    <Pressable
                        onPress={() => profile === 'none' && saveProfileLocal('t2d')}
                        style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            paddingVertical: 14,
                            borderRadius: 20,
                            borderWidth: 2,
                            borderColor: profile !== 'none' ? '#10B981' : '#E2E8F0',
                            backgroundColor: profile !== 'none' ? '#F0FDF4' : '#FFF',
                        }}
                    >
                        <Ionicons name="medical" size={20} color={profile !== 'none' ? '#10B981' : '#CBD5E1'} />
                        <Text style={{ fontSize: 13, fontWeight: '800', color: profile !== 'none' ? '#065F46' : '#64748B' }}>
                            Diabétique
                        </Text>
                    </Pressable>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Mes Dossiers</Text>
                </View>

                {/* Main Actions (Grid Design Precedent) */}
                <View style={styles.actionGrid}>
                    <Pressable style={styles.actionCard} onPress={() => setActiveModal('mesures')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#DBEAFE' }]}>
                            <Ionicons name="pulse" size={32} color="#2563EB" />
                        </View>
                        <Text style={styles.actionLabel}>
                            {profile === 'none' ? 'Noter ma glycémie' : 'Noter mes glycémies'}
                        </Text>
                    </Pressable>

                    <AnimatedPressable
                        style={[
                            styles.actionCard,
                            profile !== 'none' &&
                                logs.find(l => l.value !== undefined && l.value !== null)?.value !== undefined &&
                                (logs.find(l => l.value !== undefined && l.value !== null)!.value! < 0.7 || logs.find(l => l.value !== undefined && l.value !== null)!.value! > 1.8) &&
                                logs.find(l => l.value !== undefined && l.value !== null)?.id?.toString() !== acknowledgedAlertLogId
                                ? {
                                    backgroundColor: blinkAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: ['#ffffff', '#FEE2E2']
                                    }),
                                    borderColor: blinkAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: ['#F1F5F9', '#EF4444']
                                    }),
                                    borderWidth: 3
                                } : {}
                        ]}
                        onPress={() => setActiveModal('hba1c')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
                            <Ionicons name="analytics" size={32} color="#DC2626" />
                        </View>
                        <Text style={styles.actionLabel}>
                            {profile === 'none' ? 'Risque diabète\nen 2 min' : 'Risque hypo/hyper'}
                        </Text>
                    </AnimatedPressable>

                    <Pressable style={styles.actionCard} onPress={() => setActiveModal('suivi')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#DCFCE7' }]}>
                            <Ionicons name="restaurant" size={32} color="#16A34A" />
                        </View>
                        <Text style={styles.actionLabel}>
                            {profile === 'none' ? 'Evaluer mon repas' : 'repas et cible'}
                        </Text>
                    </Pressable>

                    <Pressable style={styles.actionCard} onPress={() => setActiveModal('meds')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
                            <Ionicons name="medkit" size={32} color="#D97706" />
                        </View>
                        <Text style={styles.actionLabel}>
                            {profile === 'none' ? 'Bien-être et compléments' : 'Médicaments et insuline'}
                        </Text>
                    </Pressable>
                </View>

                {/* Performance & Targets */}
                <View style={styles.adherenceContainer}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.sectionTitle}>Objectifs & Suivi</Text>
                    </View>
                    <View style={styles.adherenceGrid}>
                        <View style={styles.adherenceCard}>
                            <Text style={[styles.adherenceValue, { color: '#10B981' }]}>
                                {(() => {
                                    const lastRealLog = logs.find(l => l.value !== undefined && l.value !== null);
                                    const lastMoment = lastRealLog?.moment || 'jeun';
                                    const isAjun = lastMoment === 'jeun' || lastMoment === 'avant_repas';
                                    return isAjun
                                        ? (profile === 'none' ? '0.70 - 1.10' : profile === 'prediabete' ? '1.10 - 1.25' : profile === 'gestational' ? '< 0.95' : '0.80 - 1.30')
                                        : (profile === 'none' ? '< 1.40' : profile === 'gestational' ? '< 1.20' : '< 1.60');
                                })()}
                            </Text>
                            <Text style={styles.adherenceLabel}>Objectif</Text>
                            <Text style={styles.adherenceSub}>g/L</Text>
                        </View>
                        <View style={styles.adherenceCard}>
                            <Text style={[styles.adherenceValue, { color: '#6366F1' }]}>
                                {profile === 'none' ? '< 5.7%' : profile === 'prediabete' ? '< 6.0%' : profile === 'gestational' ? '< 6.0%' : '< 7.0%'}
                            </Text>
                            <Text style={styles.adherenceLabel}>Cible HbA1c</Text>
                            <Text style={styles.adherenceSub}>Estimation</Text>
                        </View>
                    </View>
                </View>



            </ScrollView>

            {/* Profile Modal (Design Precedent Style) */}
            <Modal visible={isProfileModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Votre Profil</Text>
                        <ScrollView style={{ maxHeight: 400 }}>
                            {(['prediabete', 't1d', 't2d', 'gestational'] as DiabeteProfile[]).map(p => (
                                <Pressable
                                    key={p}
                                    style={[styles.riskOption, profile === p && styles.riskOptionActive]}
                                    onPress={() => saveProfileLocal(p)}
                                >
                                    <Text style={[styles.riskText, profile === p && styles.riskTextActive]}>{getProfileLabel(p)}</Text>
                                    <Ionicons name={profile === p ? "radio-button-on" : "radio-button-off"} size={20} color={profile === p ? "#10B981" : "#94A3B8"} />
                                </Pressable>
                            ))}
                        </ScrollView>
                        <Pressable style={styles.closeBtn} onPress={() => setIsProfileModalVisible(false)}>
                            <Text style={styles.closeBtnText}>Fermer</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* Dynamic Folders Modals */}
            <Modal visible={activeModal === 'mesures'} animationType="slide">
                <SafeAreaView style={{ flex: 1 }}>
                    <GlucoseModule
                        profile={profile}
                        hba1c={hba1c}
                        hba1cStatus={hba1cStatus}
                        onOpenHistory={() => setActiveModal('historique_complet')}
                        onClose={() => setActiveModal(null)}
                        onLogAdded={handleManualLog as any}
                    />
                </SafeAreaView>
            </Modal>

            <Modal visible={activeModal === 'hba1c'} animationType="slide">
                <SafeAreaView style={{ flex: 1 }}>
                    <HbA1cModule
                        profile={profile}
                        currentGlucose={logs.find(l => l.value !== undefined && l.value !== null)?.value}
                        onClose={() => {
                            setActiveModal(null);
                            loadData();
                        }}
                        onActionDone={() => {
                            const lastLog = logs.find(l => l.value !== undefined && l.value !== null);
                            if (lastLog) setAcknowledgedAlertLogId(lastLog.id?.toString() || null);
                        }}
                    />
                </SafeAreaView>
            </Modal>

            <Modal visible={activeModal === 'suivi'} animationType="slide">
                <SafeAreaView style={{ flex: 1 }}>
                    <FollowupModule
                        profile={profile}
                        logs={logs}
                        insulinLogs={insulinLogs}
                        onClose={() => setActiveModal(null)}
                        onLogAdded={handleManualLog}
                        onOpenReport={() => setActiveModal('carnet_rapport')}
                    />
                </SafeAreaView>
            </Modal>

            <Modal visible={activeModal === 'meds'} animationType="slide">
                <SafeAreaView style={{ flex: 1 }}>
                    <MedicationModule profile={profile} onClose={() => setActiveModal(null)} />
                </SafeAreaView>
            </Modal>

            <HistoryModal
                visible={activeModal === 'historique_complet'}
                profile={profile}
                onClose={() => setActiveModal(null)}
            />

            <ReportModal
                visible={activeModal === 'carnet_rapport'}
                profile={profile}
                onClose={() => setActiveModal(null)}
            />

            <HealthTestReminder 
                visible={showReminder}
                onClose={() => setShowReminder(false)}
                onConfirm={() => {
                    setShowReminder(false);
                    navigation.navigate('Home', { triggerHealthTest: true });
                }}
            />
        </SafeAreaView >
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    profileSummary: { fontSize: 13, color: '#64748B', fontWeight: '700', marginTop: 2 },

    heroContainer: { paddingHorizontal: 24, paddingBottom: 10 },
    heroCard: { borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8, borderWidth: 1, borderColor: '#F1F5F9' },
    statusIndicator: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 6, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 },
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    heroLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: 1 },
    statusValue: { fontSize: 24, fontWeight: '900', marginTop: 4 },

    lastLog: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
    lastLogLabel: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
    lastLogValue: { fontSize: 20, fontWeight: '900', color: '#fff' },
    unit: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },

    actionGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 16 },
    actionCard: { width: (width - 56) / 2, backgroundColor: '#fff', padding: 20, borderRadius: 24, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4, borderWidth: 1, borderColor: '#F1F5F9' },
    iconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    actionLabel: { fontSize: 15, fontWeight: '800', color: '#0F172A', textAlign: 'center' },

    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginTop: 16, marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },

    adherenceContainer: { paddingHorizontal: 24, marginTop: 24 },
    adherenceGrid: { flexDirection: 'row', gap: 12, marginTop: 16 },
    adherenceCard: { flex: 1, backgroundColor: '#fff', padding: 16, borderRadius: 24, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
    adherenceLabel: { fontSize: 11, color: '#64748B', fontWeight: '700', textTransform: 'uppercase' },
    adherenceValue: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginVertical: 6 },
    adherenceSub: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },

    logList: { paddingHorizontal: 24, gap: 12, marginBottom: 24 },
    logItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 24, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 6 },
    logDateTime: { flex: 1.2 },
    logDate: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
    logTime: { fontSize: 11, color: '#94A3B8', fontWeight: '700', marginTop: 2 },
    logValues: { flex: 1, flexDirection: 'row', alignItems: 'baseline' },
    logVal: { fontSize: 22, fontWeight: '900' },
    logUnit: { fontSize: 12, color: '#94A3B8', fontWeight: '700', marginLeft: 2 },
    logStatusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    logStatusText: { fontSize: 11, fontWeight: '800' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.7)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: width - 40, backgroundColor: '#fff', borderRadius: 36, padding: 24, elevation: 20 },
    modalTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A', marginBottom: 24, textAlign: 'center' },

    inputGrid: { marginBottom: 24 },
    inputGroupFull: { gap: 10 },
    inputLabel: { fontSize: 14, fontWeight: '800', color: '#475569' },
    bpInput: { backgroundColor: '#F1F5F9', borderRadius: 20, padding: 20, fontSize: 24, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
    miniLabel: { fontSize: 12, fontWeight: '900', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 14, letterSpacing: 1 },

    momentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    momentChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#E2E8F0' },
    momentChipActive: { backgroundColor: '#F0FDFA', borderColor: '#10B981', elevation: 2 },
    momentText: { fontSize: 13, color: '#64748B', fontWeight: '700' },
    momentTextActive: { color: '#059669', fontWeight: '800' },

    switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 4 },
    switchLabel: { fontSize: 15, fontWeight: '700', color: '#475569' },

    modalActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
    cancelBtn: { flex: 1, padding: 18, borderRadius: 18, alignItems: 'center', backgroundColor: '#F1F5F9' },
    cancelBtnText: { color: '#64748B', fontWeight: '800', fontSize: 16 },
    saveBtn: { flex: 2, backgroundColor: '#10B981', padding: 18, borderRadius: 18, alignItems: 'center', elevation: 4, shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
    saveBtnText: { color: '#fff', fontWeight: '900', fontSize: 16 },

    riskOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderRadius: 20, backgroundColor: '#F8FAFC', marginBottom: 10, borderWidth: 1.5, borderColor: 'transparent' },
    riskOptionActive: { backgroundColor: '#F0FDFA', borderColor: '#10B981' },
    riskText: { fontSize: 16, fontWeight: '700', color: '#475569' },
    riskTextActive: { color: '#065F46', fontWeight: '800' },

    closeBtn: { marginTop: 20, padding: 16, alignItems: 'center' },
    closeBtnText: { color: '#10B981', fontWeight: '900', fontSize: 16 },

    modalContainerFull: { flex: 1, backgroundColor: '#FFF' },
    historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    historyTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    historyItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
    historyVal: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    historyMoment: { fontSize: 14, fontWeight: '700', color: '#64748B' },
    historyDate: { fontSize: 12, color: '#94A3B8' },

    reportItem: { padding: 20, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    reportRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    reportLabel: { fontSize: 12, fontWeight: '800', color: '#64748B', textTransform: 'uppercase' },
    reportVal: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
});

const HistoryModal = ({ visible, profile, onClose }: { visible: boolean, profile: DiabeteProfile, onClose: () => void }) => {
    const [history, setHistory] = React.useState<any[]>([]);

    React.useEffect(() => {
        if (visible) {
            import('../services/database').then(db => {
                db.getGlucoseHistory(150).then(all => {
                    const filtered = profile === 'none'
                        ? all.filter(h => h.space === 'prevention')
                        : all.filter(h => h.space === 'followup' || !h.space);
                    setHistory(filtered.slice(0, 50));
                });
            });
        }
    }, [visible, profile]);

    return (
        <Modal visible={visible} animationType="slide">
            <View style={{ flex: 1, backgroundColor: '#FFF' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                    <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A' }}>50 Dernières Glycémies</Text>
                    <Pressable onPress={onClose} style={{ padding: 8, backgroundColor: '#F1F5F9', borderRadius: 12 }}>
                        <Ionicons name="close" size={24} color="#0F172A" />
                    </Pressable>
                </View>
                <ScrollView contentContainerStyle={{ padding: 16 }}>
                    {history.map((h, i) => {
                        const sLevel = evaluateReading(h.value, h.moment as Moment, profile);
                        const sColor = getStatusColor(sLevel);
                        const sText = getStatusText(sLevel);

                        return (
                            <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: i % 2 === 0 ? '#F8FAFC' : '#FFF', borderRadius: 20, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: sColor }}>
                                <View>
                                    <Text style={{ fontSize: 20, fontWeight: '900', color: sColor }}>{h.value} <Text style={{ fontSize: 12, color: '#94A3B8' }}>g/L</Text></Text>
                                    <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 }}>{new Date(h.date_heure).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <View style={{ backgroundColor: sColor + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginBottom: 4 }}>
                                        <Text style={{ fontSize: 10, fontWeight: '800', color: sColor }}>{sText.toUpperCase()}</Text>
                                    </View>
                                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8' }}>{h.moment.replace('_', ' ').toUpperCase()}</Text>
                                </View>
                            </View>
                        );
                    })}
                </ScrollView>
            </View>
        </Modal>
    );
};

const ReportModal = ({ visible, profile, onClose }: { visible: boolean, profile: DiabeteProfile, onClose: () => void }) => {
    const [reports, setReports] = React.useState<any[]>([]);

    React.useEffect(() => {
        if (visible) {
            import('../services/database').then(db => {
                db.getLifestyleReport(100).then(all => {
                    const filtered = profile === 'none'
                        ? all.filter(h => h.space === 'prevention')
                        : all.filter(h => h.space === 'followup' || !h.space);
                    setReports(filtered.slice(0, 10));
                });
            });
        }
    }, [visible, profile]);

    return (
        <Modal visible={visible} animationType="slide">
            <View style={{ flex: 1, backgroundColor: '#FFF' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                    <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A' }}>Carnet (10 derniers logs)</Text>
                    <Pressable onPress={onClose} style={{ padding: 8, backgroundColor: '#F1F5F9', borderRadius: 12 }}>
                        <Ionicons name="close" size={24} color="#0F172A" />
                    </Pressable>
                </View>
                <ScrollView contentContainerStyle={{ padding: 16 }}>
                    {reports.map((h) => (
                        <View key={h.id} style={{ padding: 20, backgroundColor: '#F8FAFC', borderRadius: 24, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                                <Text style={{ fontSize: 12, fontWeight: '900', color: '#94A3B8' }}>JOURNAL DU {new Date(h.date_heure).toLocaleDateString()}</Text>
                                {h.imc && <Text style={{ fontSize: 12, fontWeight: '900', color: '#10B981' }}>IMC: {h.imc}</Text>}
                            </View>
                            <View style={{ gap: 10 }}>
                                {h.sommeil && (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Ionicons name="moon" size={16} color="#6366F1" />
                                        <Text style={{ fontWeight: '700', color: '#475569' }}>Sommeil: {h.sommeil}</Text>
                                    </View>
                                )}
                                {h.type_repas && (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Ionicons name="restaurant" size={16} color="#F59E0B" />
                                        <Text style={{ fontWeight: '700', color: '#475569' }}>Repas: {h.type_repas}</Text>
                                    </View>
                                )}
                                {h.niveau_energie && (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Ionicons name="flash" size={16} color="#EC4899" />
                                        <Text style={{ fontWeight: '700', color: '#475569' }}>Énergie: {h.niveau_energie}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    ))}
                </ScrollView>
            </View>
        </Modal>
    );
};
