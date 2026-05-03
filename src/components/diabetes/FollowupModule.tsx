import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { G, Path, Circle, Text as SvgText } from 'react-native-svg';
import HabitImpactModule from './HabitImpactModule';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPatientProfile, InsulinLog, getActiveDossierCode } from '../../services/database';
import { calculateHabitImpact, HabitImpactInput, OptimizationModule, MEAL_PROGRAMS } from '../../utils/metabolicLogic';
import CorrelationChart from './CorrelationChart';

import { DiabetesService } from '../../services/DiabetesService';

const { width } = Dimensions.get('window');

import { DiabeticFlow, NonDiabeticFlow, CGTrendChart, PieChart, GlucoseLog, DiabeteProfile, Moment } from './MealFlowComponents';

interface FollowupModuleProps {
    profile: DiabeteProfile;
    logs: GlucoseLog[];
    insulinLogs?: InsulinLog[];
    onClose: () => void;
    onLogAdded?: (val: number | null, moment: Moment, extra?: any) => Promise<void>;
    onOpenReport?: () => void;
}


export default function FollowupModule({ profile, logs, insulinLogs, onClose, onLogAdded, onOpenReport }: FollowupModuleProps) {
    const isDiabetic = profile !== 'none';
    const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'all'>('all');
    const [isHabitModalVisible, setIsHabitModalVisible] = useState(false);
    const [selectedMealType, setSelectedMealType] = useState<'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation'>('déjeuner');
    const [userStats, setUserStats] = useState({ bmi: 25, findrisc: 5 });
    const [alerts, setAlerts] = useState<{ type: string, message: string, severity: string }[]>([]);

    React.useEffect(() => {
        const loadStats = async () => {
            try {
                const pat = await getPatientProfile();
                let bmiVal = 25;
                if (pat && pat.taille && pat.poids) {
                    const h = pat.taille / 100;
                    bmiVal = Math.round((pat.poids / (h * h)) * 10) / 10;
                }

                let fr = 5;
                const savedFindrisc = await AsyncStorage.getItem('last_findrisc_result');
                if (savedFindrisc) {
                    fr = JSON.parse(savedFindrisc).score || 5;
                }

                setUserStats({ bmi: bmiVal, findrisc: fr });

                if (isDiabetic) {
                    const code = await getActiveDossierCode();
                    if (code) {
                        const medicalAlerts = await DiabetesService.checkMedicalAlerts(code);
                        setAlerts(medicalAlerts);
                    }
                }
            } catch (e) {
                console.error("Error loading stats for followup", e);
            }
        };
        loadStats();
    }, []);

    // Helper for robust date parsing (handles SQLite YYYY-MM-DD HH:MM:SS)
    const parseDate = (dateStr: string) => {
        if (!dateStr) return new Date();
        const isoStr = dateStr.includes(' ') && !dateStr.includes('T') ? dateStr.replace(' ', 'T') : dateStr;
        return new Date(isoStr);
    };

    // Filter logs based on space and period
    const filteredLogs = useMemo(() => {
        let baseLogs = logs;

        // Separation logic
        if (profile === 'none') {
            // "Progrès et tendance" (Prevention) space
            baseLogs = logs.filter(l => l.space === 'prevention');
        } else {
            // "Mon suivi" (Followup) space
            // Includes 'followup' tagged logs OR legacy logs (undefined space)
            baseLogs = logs.filter(l => l.space === 'followup' || !l.space);
        }

        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        return baseLogs.filter(log => {
            const logDate = parseDate(log.date);
            if (period === 'day') {
                return logDate >= startOfDay;
            }
            if (period === 'week') {
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                return logDate >= weekAgo;
            }
            if (period === 'month') {
                const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                return logDate >= thirtyDaysAgo;
            }
            if (period === 'all') {
                const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                return logDate >= ninetyDaysAgo;
            }
            return true;
        });
    }, [logs, period, profile]);

    // 1️⃣ Latest Glucose for prediction
    const lastGlucoseVal = useMemo(() => {
        const last = logs.find(l => l.value !== undefined && l.value !== null);
        return last ? last.value : undefined;
    }, [logs]);

    // TIR Calculation Logic
    const tirStats = useMemo(() => {
        if (!filteredLogs || filteredLogs.length === 0) return { inRange: 0, above: 0, below: 0, total: 0 };

        let inRange = 0;
        let above = 0;
        let below = 0;

        filteredLogs.filter(l => l.value !== undefined && l.value !== null).forEach(log => {
            const val = log.value!;
            const moment = log.moment;

            let lowThreshold = 0.70;
            let highThreshold = 1.40; // Default post-meal-ish

            if (profile === 'none') {
                if (moment.includes('apres_repas')) {
                    highThreshold = 1.40;
                } else {
                    highThreshold = 1.10;
                }
            } else if (profile === 'prediabete') {
                highThreshold = 1.40;
            } else if (profile === 'gestational') {
                highThreshold = 1.20;
            } else {
                // T1D, T2D
                highThreshold = 1.80;
                lowThreshold = 0.70;
            }

            if (val < lowThreshold) below++;
            else if (val > highThreshold) above++;
            else inRange++;
        });

        const total = inRange + above + below;
        return { inRange, above, below, total };
    }, [filteredLogs, profile]);

    const chartData = [
        { value: tirStats.inRange, color: '#10B981' },
        { value: tirStats.above, color: '#F59E0B' },
        { value: tirStats.below, color: '#EF4444' },
    ];

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Pressable onPress={onClose} style={styles.backBtn}>
                    <Ionicons name="close" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>{isDiabetic ? "Repas et suivi" : "Évaluer mon repas"}</Text>
                <View style={{ width: 44 }} />
            </View>



            <ScrollView contentContainerStyle={styles.flowContainer}>

                {/* 1. TIR Card (Only for Diabetics) */}
                {isDiabetic && (
                    <View style={styles.tirCard}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <View>
                                <Text style={styles.tirTitle}>Temps dans la Cible</Text>
                            </View>
                            <Ionicons name="pie-chart" size={24} color="#6366F1" />
                        </View>

                        {/* Period Select Bar */}
                        <View style={styles.periodBar}>
                            {[
                                { id: 'day', label: 'Jour' },
                                { id: 'week', label: '7 jours' },
                                { id: 'month', label: '30 jours' },
                                { id: 'all', label: '90 jours' }
                            ].map(p => (
                                <Pressable
                                    key={p.id}
                                    onPress={() => setPeriod(p.id as any)}
                                    style={[styles.periodTab, period === p.id && styles.periodTabActive]}
                                >
                                    <Text style={[styles.periodText, period === p.id && styles.periodTextActive]}>
                                        {p.label}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>

                        <PieChart data={chartData} />

                        <View style={styles.tirLegend}>
                            <View style={styles.legendItem}>
                                <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
                                <View>
                                    <Text style={styles.legendLabel}>Cible</Text>
                                    <Text style={styles.legendValue}>{tirStats.total ? Math.round((tirStats.inRange / tirStats.total) * 100) : 0}%</Text>
                                </View>
                            </View>
                            <View style={styles.legendItem}>
                                <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
                                <View>
                                    <Text style={styles.legendLabel}>Hyper</Text>
                                    <Text style={styles.legendValue}>{tirStats.total ? Math.round((tirStats.above / tirStats.total) * 100) : 0}%</Text>
                                </View>
                            </View>
                            <View style={styles.legendItem}>
                                <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
                                <View>
                                    <Text style={styles.legendLabel}>Hypo</Text>
                                    <Text style={styles.legendValue}>{tirStats.total ? Math.round((tirStats.below / tirStats.total) * 100) : 0}%</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                )}

                {isDiabetic ? (
                    <DiabeticFlow
                        logs={filteredLogs}
                        globalLogs={logs}
                        profile={profile}
                        onOpenProgram={(type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => {
                            setSelectedMealType(type);
                            setIsHabitModalVisible(true);
                        }}
                        bmi={userStats.bmi}
                        findrisc={userStats.findrisc}
                    />
                ) : (
                    <NonDiabeticFlow
                        logs={filteredLogs}
                        globalLogs={logs}
                        onOpenProgram={(type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => {
                            setSelectedMealType(type);
                            setIsHabitModalVisible(true);
                        }}
                        profile={profile}
                        bmi={userStats.bmi}
                        findrisc={userStats.findrisc}
                    />
                )}

                <HabitImpactModule
                    visible={isHabitModalVisible}
                    mealType={selectedMealType}
                    onClose={() => setIsHabitModalVisible(false)}
                    onSave={(data) => onLogAdded ? onLogAdded(null, 'aleatoire', { ...data, mealContext: selectedMealType }) : Promise.resolve()}
                    profile={profile}
                    bmi={userStats.bmi}
                    findrisc={userStats.findrisc}
                    lastGlucose={lastGlucoseVal}
                />

                <Pressable
                    style={styles.fullReportBtn}
                    onPress={onOpenReport}
                >
                    <LinearGradient
                        colors={['#10B981', '#059669']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.fullReportGradient}
                    >
                        <Ionicons name="journal" size={24} color="#FFF" />
                        <View style={{ flex: 1, marginLeft: 16 }}>
                            <Text style={styles.fullReportTitle}>Carnet et Rapport Complet</Text>
                            <Text style={styles.fullReportDesc}>Consultez l'historique détaillé de vos habitudes.</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#FFF" />
                    </LinearGradient>
                </Pressable>

            </ScrollView>
        </SafeAreaView>
    );
}



const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#FFF' },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    flowContainer: { padding: 24 },

    // TIR Pie Chart
    tirCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, alignItems: 'stretch' },
    tirTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    tirSubtitle: { fontSize: 13, color: '#64748B', fontWeight: '700', marginBottom: 20 },
    chartContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 20, position: 'relative' },
    chartCenterText: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
    centerValue: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    centerLabel: { fontSize: 12, color: '#64748B', fontWeight: '700', textTransform: 'uppercase' },
    emptyChart: { height: 180, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', borderRadius: 90, borderStyle: 'dashed', borderWidth: 2, borderColor: '#E2E8F0', marginVertical: 20 },

    tirLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingHorizontal: 4 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    dot: { width: 12, height: 12, borderRadius: 6 },
    legendLabel: { fontSize: 11, fontWeight: '800', color: '#64748B', textTransform: 'uppercase' },
    legendValue: { fontSize: 13, fontWeight: '800', color: '#0F172A' },

    fullReportBtn: { marginHorizontal: 24, marginTop: 24, marginBottom: 40, borderRadius: 24, overflow: 'hidden', elevation: 4, shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 },
    fullReportGradient: { flexDirection: 'row', alignItems: 'center', padding: 24 },
    fullReportTitle: { fontSize: 16, fontWeight: '900', color: '#FFF' },
    fullReportDesc: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '700', marginTop: 2 },

    periodBar: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 14, padding: 4, marginBottom: 16 },
    periodTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
    periodTabActive: { backgroundColor: '#FFF', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3 },
    periodText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
    periodTextActive: { color: '#6366F1', fontWeight: '800' },

    routineCard: { backgroundColor: '#F8FAFC', padding: 24, borderRadius: 28, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 24 },
    routineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    routineTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
    routineDesc: { fontSize: 14, color: '#64748B', lineHeight: 22, fontWeight: '600', marginBottom: 20 },
    mockChart: { height: 120, backgroundColor: '#FFF', borderRadius: 20, borderStyle: 'dashed', borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },

    exportBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, borderRadius: 20, gap: 12, marginTop: 12 },
    exportBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },

    // Non-Diabetic
    sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A', marginBottom: 20 },
    bioCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24 },
    bioRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    bioLabel: { fontSize: 14, color: '#64748B', fontWeight: '700' },
    bioVal: { fontSize: 15, fontWeight: '900' },
    addBioBtn: { marginTop: 16, padding: 12, alignItems: 'center' },
    addBioBtnText: { color: '#2563EB', fontWeight: '800', fontSize: 14 },

    activityCard: { backgroundColor: '#EFF6FF', padding: 24, borderRadius: 28, marginBottom: 24 },
    activityHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    activityTitle: { fontSize: 16, fontWeight: '900', color: '#1E3A8A' },
    activityDesc: { fontSize: 14, color: '#1E40AF', lineHeight: 22, fontWeight: '600' },

    screeningCard: { backgroundColor: '#F5F3FF', padding: 24, borderRadius: 28, marginBottom: 24, borderWidth: 1.5, borderColor: '#DDD6FE' },
    screeningHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    screeningTitle: { fontSize: 16, fontWeight: '900', color: '#4C1D95' },
    screeningDesc: { fontSize: 14, color: '#5B21B6', fontWeight: '600', lineHeight: 20 },
    screeningBadge: { backgroundColor: '#EDE9FE', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginTop: 12 },
    screeningBadgeText: { color: '#6D28D9', fontWeight: '800', fontSize: 12 },
    miniChartPlaceholder: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, backgroundColor: '#FFF', padding: 12, borderRadius: 16 },
    placeholderText: { fontSize: 12, color: '#64748B', fontWeight: '700' },

    // Habit Impact
    habitCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    habitTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
    scoreCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 8, alignItems: 'center', justifyContent: 'center', marginVertical: 16 },
    scoreValue: { fontSize: 36, fontWeight: '900' },
    scoreUnit: { fontSize: 14, color: '#64748B', fontWeight: '700' },
    habitBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, marginBottom: 24 },
    habitBadgeText: { fontWeight: '900', fontSize: 15 },
    habitDetails: { width: '100%', gap: 12, marginBottom: 24 },
    habitDetailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    habitDetailLabel: { color: '#64748B', fontWeight: '700' },
    habitDetailVal: { fontWeight: '800', color: '#0F172A' },
    suggestionBox: { flexDirection: 'row', backgroundColor: '#EEF2FF', padding: 16, borderRadius: 20, gap: 12, width: '100%' },
    suggestionText: { flex: 1, fontSize: 14, color: '#4338CA', fontWeight: '700', lineHeight: 20 },
    emptyImpact: { alignItems: 'center', paddingVertical: 40 },
    emptyImpactText: { color: '#94A3B8', textAlign: 'center', fontWeight: '700', marginTop: 16, paddingHorizontal: 20 },
    programStartBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
    programStartText: { fontSize: 13, fontWeight: '800', color: '#6366F1' },

    optimizationCard: { backgroundColor: '#EFF6FF', padding: 24, borderRadius: 32, marginBottom: 24, elevation: 4, shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    optimizationHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
    bulbCircle: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' },
    optimizationTitle: { fontSize: 17, fontWeight: '900', color: '#1E40AF' },
    optimizationContent: { paddingLeft: 4 },
    optimizationMsg: { flex: 1, fontSize: 15, color: '#1E3A8A', fontWeight: '700', lineHeight: 24 },
    divider: { height: 1, backgroundColor: '#DBEAFE', width: '100%' },
    gainBadgeFollowup: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: '#DBEAFE' },
    gainTextFollowup: { color: '#2563EB', fontWeight: '800', fontSize: 13 },

    // Interactive Diabetic Flow
    lastGlucoseMini: { marginBottom: 16, backgroundColor: '#FFF', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: '#F1F5F9' },
    miniLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 1, marginBottom: 4 },
    miniValue: { fontSize: 24, fontWeight: '900', color: '#1E293B' },
    miniUnit: { fontSize: 10, color: '#94A3B8', fontWeight: '800', marginLeft: 2 },
    miniDate: { fontSize: 10, color: '#94A3B8', fontWeight: '600', marginLeft: 6 },

    // Added styles for Score & Alerts
    alertCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#FFF',
        borderRadius: 20,
        borderWidth: 2,
        gap: 12,
        elevation: 2,
    },
    alertText: {
        flex: 1,
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
    scoreCard: {
        padding: 20,
        borderRadius: 24,
        elevation: 4,
    },
    scoreLabel: {
        fontSize: 15,
        fontWeight: '900',
        color: '#FFF',
    },
    scoreSub: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '600',
        marginTop: 4,
    },
    dailyScoreCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 4,
        borderColor: '#10B981',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
    },
    dailyScoreValue: {
        fontSize: 20,
        fontWeight: '900',
        color: '#FFF',
    },
    interactionRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    interBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 16, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: 'transparent' },
    interBtnActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
    interBtnText: { fontSize: 13, fontWeight: '800', color: '#64748B' },
    interBtnTextActive: { color: '#FFF' },
    resultDisplayArea: { backgroundColor: '#FFF', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#F1F5F9' },
    propItem: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#F8FAFC', padding: 12, borderRadius: 16 },
    propIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' },
    propTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
    propDesc: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '600' },
});
