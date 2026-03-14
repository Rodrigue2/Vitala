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

type Moment = 'jeun' | 'avant_repas' | 'apres_repas_1h' | 'apres_repas_2h' | 'coucher' | 'aleatoire';
type DiabeteProfile = 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';

interface GlucoseLog {
    id: string;
    value?: number;
    moment: Moment;
    date: string;
    status: 'normal' | 'warning' | 'emergency';
    // Habit Impact fields
    portion?: string;
    boisson?: string;
    boisson_taille?: string;
    activite_apres_repas?: string;
    heure_repas?: string;
    type_repas?: string;
    cg_totale?: number;
    score_stabilite?: number;
    space?: string;
}

interface FollowupModuleProps {
    profile: DiabeteProfile;
    logs: GlucoseLog[];
    insulinLogs?: InsulinLog[];
    onClose: () => void;
    onLogAdded?: (val: number | null, moment: Moment, extra?: any) => Promise<void>;
    onOpenReport?: () => void;
}

// Helper for SVG Pie Chart
const PieChart = ({ data }: { data: { value: number, color: string }[] }) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return (
        <View style={styles.chartContainer}>
            <Svg width={180} height={180} viewBox="-1 -1 2 2" style={{ transform: [{ rotate: '-90deg' }] }}>
                <Circle cx="0" cy="0" r="1" fill="#E2E8F0" />
                <Circle cx="0" cy="0" r="0.6" fill="#FFF" />
            </Svg>
            <View style={styles.chartCenterText}>
                <Text style={styles.centerValue}>--</Text>
                <Text style={styles.centerLabel}>Données</Text>
            </View>
        </View>
    );

    let cumulativePercent = 0;

    function getCoordinatesForPercent(percent: number) {
        const x = Math.cos(2 * Math.PI * percent);
        const y = Math.sin(2 * Math.PI * percent);
        return [x, y];
    }

    return (
        <View style={styles.chartContainer}>
            <Svg width={180} height={180} viewBox="-1 -1 2 2" style={{ transform: [{ rotate: '-90deg' }] }}>
                {data.map((item, index) => {
                    if (item.value === 0) return null;
                    const percent = item.value / total;
                    const [startX, startY] = getCoordinatesForPercent(cumulativePercent);
                    cumulativePercent += percent;
                    const [endX, endY] = getCoordinatesForPercent(cumulativePercent);

                    const largeArcFlag = percent > 0.5 ? 1 : 0;
                    const pathData = [
                        `M ${startX} ${startY}`,
                        `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
                        `L 0 0`,
                    ].join(' ');

                    return <Path key={index} d={pathData} fill={item.color} />;
                })}
                {/* Inner circle for Donut effect */}
                <Path d="M 0.6 0 A 0.6 0.6 0 1 1 -0.6 0 A 0.6 0.6 0 1 1 0.6 0" fill="#FFF" />
            </Svg>
            <View style={styles.chartCenterText}>
                <Text style={styles.centerValue}>{Math.round((data[0].value / total) * 100)}%</Text>
                <Text style={styles.centerLabel}>Cible</Text>
            </View>
        </View>
    );
};

const CGTrendChart = ({ logs }: { logs: GlucoseLog[] }) => {
    const chartWidth = width - 48;
    const chartHeight = 200;
    const paddingX = 40;
    const paddingY = 30;
    const threshold = 80;

    const { data, daysInMonth, monthName } = useMemo(() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const startOfMonth = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const monthName = startOfMonth.toLocaleString('fr-FR', { month: 'long' });

        // Categorize logs by day and meal context
        const dailyLogs: Record<number, Record<string, { date: Date, cg: number }>> = {};
        logs.forEach(log => {
            const date = new Date(log.date);
            if (date.getFullYear() === year && date.getMonth() === month && log.cg_totale !== undefined) {
                const day = date.getDate();
                const mealType = (log as any).mealContext;
                if (!['petit-déjeuner', 'déjeuner', 'dîner', 'collation'].includes(mealType)) return;

                if (!dailyLogs[day]) dailyLogs[day] = {};
                const existing = dailyLogs[day][mealType];
                if (!existing || date > existing.date) {
                    dailyLogs[day][mealType] = { date, cg: log.cg_totale };
                }
            }
        });

        // Track rolling latest evaluation per category
        const latestPerMeal: Record<string, number> = {};
        const points: { x: number, y: number | null, value: number | null, day: number }[] = [];

        for (let i = 1; i <= daysInMonth; i++) {
            const dayMeals = dailyLogs[i];
            if (dayMeals) {
                Object.keys(dayMeals).forEach(m => {
                    latestPerMeal[m] = dayMeals[m].cg;
                });
            }

            const currentSum = Object.keys(latestPerMeal).length > 0
                ? Object.values(latestPerMeal).reduce((a, b) => a + b, 0)
                : null;

            points.push({
                x: paddingX + ((i - 1) / (daysInMonth - 1)) * (chartWidth - 2 * paddingX),
                y: currentSum !== null ? chartHeight - paddingY - (currentSum / 160) * (chartHeight - 2 * paddingY) : null,
                value: currentSum,
                day: i
            });
        }
        return { data: points, daysInMonth, monthName };
    }, [logs, chartWidth]);

    const { linePath, areaPath } = useMemo(() => {
        const validPoints = data.filter(p => p.y !== null);
        if (validPoints.length < 2) return { linePath: "", areaPath: "" };

        const lPath = validPoints.map((p, i) =>
            `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
        ).join(' ');

        const first = validPoints[0];
        const last = validPoints[validPoints.length - 1];
        const baseLine = chartHeight - paddingY;
        const aPath = `${lPath} L ${last.x} ${baseLine} L ${first.x} ${baseLine} Z`;

        return { linePath: lPath, areaPath: aPath };
    }, [data, chartHeight]);

    const thresholdY = chartHeight - paddingY - (threshold / 160) * (chartHeight - 2 * paddingY);

    return (
        <LinearGradient
            colors={['#FFF', '#F8F9FF']}
            style={[styles.tirCard, { padding: 0, overflow: 'hidden', borderWidth: 1, borderColor: '#E0E7FF' }]}
        >
            <View style={{ padding: 24, paddingBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                        <Text style={styles.tirTitle}>Tendance Glycémique</Text>
                        <Text style={[styles.tirSubtitle, { textTransform: 'capitalize', color: '#6366F1' }]}>{monthName} {new Date().getFullYear()}</Text>
                    </View>
                    <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#6366F1' }}>Objectif &lt; 80</Text>
                    </View>
                </View>
            </View>

            <Svg width={chartWidth} height={chartHeight}>
                <G>
                    {/* Y Axis Guide Lines */}
                    {[0, 40, 80, 120, 160].map(val => {
                        const y = chartHeight - paddingY - (val / 160) * (chartHeight - 2 * paddingY);
                        return (
                            <G key={val}>
                                <Path d={`M ${paddingX} ${y} L ${chartWidth - paddingX} ${y}`} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="5,5" />
                                <SvgText fontSize="10" fill="#94A3B8" fontWeight="700" x={8} y={y + 4}>{val}</SvgText>
                            </G>
                        );
                    })}

                    {/* Ideal Threshold Area */}
                    <Path
                        d={`M ${paddingX} ${thresholdY} L ${chartWidth - paddingX} ${thresholdY}`}
                        stroke="#EF4444"
                        strokeWidth="1.5"
                        strokeDasharray="4,4"
                        opacity={0.6}
                    />

                    {/* Area Fill */}
                    <Path d={areaPath} fill="rgba(99, 102, 241, 0.08)" />

                    {/* Data Line */}
                    <Path
                        d={linePath}
                        stroke="#6366F1"
                        strokeWidth="3"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                    {/* Points */}
                    {data.map((p, i) => p.y !== null && (
                        <Circle key={i} cx={p.x} cy={p.y} r="4" fill="#6366F1" stroke="#FFF" strokeWidth="2" />
                    ))}

                    {/* X Axis Range (First, Mid, Last) */}
                    <G transform={`translate(${paddingX}, ${chartHeight - 12})`}>
                        <SvgText fontSize="10" fill="#94A3B8" fontWeight="800" textAnchor="middle">1er</SvgText>
                    </G>
                    <G transform={`translate(${chartWidth / 2}, ${chartHeight - 12})`}>
                        <SvgText fontSize="10" fill="#94A3B8" fontWeight="800" textAnchor="middle">{Math.round(daysInMonth / 2)}</SvgText>
                    </G>
                    <G transform={`translate(${chartWidth - paddingX}, ${chartHeight - 12})`}>
                        <SvgText fontSize="10" fill="#94A3B8" fontWeight="800" textAnchor="middle">{daysInMonth}</SvgText>
                    </G>
                </G>
            </Svg>

            {data.filter(p => p.y !== null).length === 0 && (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.92)', justifyContent: 'center', alignItems: 'center' }]}>
                    <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                        <Ionicons name="stats-chart" size={32} color="#CBD5E1" />
                    </View>
                    <Text style={{ color: '#0F172A', fontWeight: '900', fontSize: 16 }}>Aucune donnée ce mois</Text>
                    <Text style={{ color: '#64748B', fontWeight: '700', fontSize: 13, marginTop: 4 }}>Évaluez vos repas pour voir la courbe</Text>
                </View>
            )}
        </LinearGradient>
    );
};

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

const DiabeticFlow = ({ logs, globalLogs, profile, onOpenProgram, bmi, findrisc }: {
    logs: GlucoseLog[],
    globalLogs: GlucoseLog[],
    profile: DiabeteProfile,
    onOpenProgram: (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => void,
    bmi: number,
    findrisc: number
}) => {
    const [activeTab, setActiveTab] = useState<'evaluation' | 'proposition'>('evaluation');
    const [showMealSelector, setShowMealSelector] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [showPropositionInfo, setShowPropositionInfo] = useState(false);
    const [recommendationType, setRecommendationType] = useState<'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation'>('déjeuner');

    const lastGlucose = useMemo(() => {
        return globalLogs.find(l => l.value !== undefined && l.value !== null);
    }, [globalLogs]);

    const habitStats = useMemo(() => {
        if (!logs || logs.length === 0) return null;

        const latestMeals = logs.filter(l => (l as any).mealContext);
        if (latestMeals.length === 0) return null;

        const recent = latestMeals[0];
        const input: HabitImpactInput = {
            mealContext: (recent as any).mealContext || 'déjeuner',
            repas_type: (recent as any).type_repas || 'repas équilibré',
            portion: (recent as any).portion || 'normale' as any,
            boisson: (recent as any).boisson || 'eau' as any,
            activite_apres_repas: (recent as any).activite_apres_repas || 'repos' as any,
            heure_repas: (recent as any).heure_repas || '13-15h' as any,
            imc: bmi,
            score_findrisc: findrisc,
            prediabete: profile === 'prediabete'
        };

        return calculateHabitImpact(input);
    }, [logs, bmi, findrisc, profile]);

    const recentMeals = useMemo(() => {
        return logs.filter(l => (l as any).mealContext).slice(0, 3).map(log => {
            const input: HabitImpactInput = {
                mealContext: (log as any).mealContext || 'déjeuner',
                repas_type: (log as any).type_repas || 'repas équilibré',
                portion: (log as any).portion || 'normale',
                boisson: (log as any).boisson || 'eau',
                activite_apres_repas: (log as any).activite_apres_repas || 'repos',
                heure_repas: (log as any).heure_repas || '13-15h',
                imc: bmi,
                score_findrisc: findrisc,
                prediabete: profile === 'prediabete'
            };
            return {
                log,
                impact: calculateHabitImpact(input)
            };
        });
    }, [logs, bmi, findrisc, profile]);

    const getPropositions = () => {
        const targetPeak = 1.2;

        // Helper to categorize meals based on keys
        const getMealCategory = (mealName: string): string => {
            const ptDejKeys = ['Bouillie de mil', 'Pain complet + avocat', 'Yaourt nature + avoine', 'Bouillie de maïs', 'Attiéké petit bol', 'Pain complet + omelette', 'Fromage + fruit', 'Bouillie de sorgho', 'Omelette + avocat', 'Pain complet + thon'];
            const collationKeys = ['Yaourt nature + arachides', 'Pomme + arachides', 'Papaye + yaourt', 'Avocat + citron', 'Fromage + concombre', 'Noix + fruit', 'Yaourt + graines', 'Arachides grillées', 'Lait + noix', 'Fruit + fromage', 'Banane petite', 'Papaye + graines', 'Yaourt + flocons', 'Concombre + thon', 'Salade de fruits'];
            const dinerKeys = ['Salade + poisson grillé', 'Omelette légumes', 'Salade avocat', 'Poisson grillé + légumes sautés', 'Petite portion foutou', 'Salade tomate concombre', 'Poulet grillé + légumes vapeur', 'Poisson braisé + salade verte', 'Omelette + légumes', 'Salade composée + fromage'];

            if (ptDejKeys.some(k => mealName.includes(k))) return 'petit-déjeuner';
            if (collationKeys.some(k => mealName.includes(k))) return 'collation';
            if (dinerKeys.some(k => mealName.includes(k))) return 'dîner';
            return 'déjeuner'; // Default for the rest
        };

        const allMeals = Object.keys(MEAL_PROGRAMS)
            .filter(mealName => {
                const category = getMealCategory(mealName);
                return category === recommendationType;
            })
            .map(mealName => {
                const input: HabitImpactInput = {
                    mealContext: recommendationType,
                    repas_type: mealName,
                    portion: 'normale',
                    boisson: 'eau',
                    activite_apres_repas: 'repos',
                    heure_repas: recommendationType === 'petit-déjeuner' ? '8-10h' : recommendationType === 'déjeuner' ? '13-15h' : '19-21h',
                    imc: bmi,
                    score_findrisc: findrisc,
                    prediabete: profile === 'prediabete',
                    lastGlucose: lastGlucose?.value
                };
                const impact = calculateHabitImpact(input);
                const ecart = Math.abs(impact.prediction_pic - targetPeak);
                return {
                    title: mealName,
                    ...impact,
                    ecart
                };
            });

        // Sort by how close they are to the 1.2 peak target
        allMeals.sort((a, b) => a.ecart - b.ecart);

        return allMeals.slice(0, 5);
    };

    const handleSelectMeal = (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => {
        onOpenProgram(type);
        setShowMealSelector(false);
    };

    return (
        <View style={styles.routineCard}>
            {/* Meal Type Selection Modal */}
            <Modal visible={showMealSelector} transparent animationType="fade" onRequestClose={() => setShowMealSelector(false)}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                    <View style={{ backgroundColor: '#FFF', borderRadius: 32, padding: 24, width: '100%', maxWidth: 400 }}>
                        <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 20, textAlign: 'center' }}>Quel repas évaluez-vous ?</Text>
                        <View style={{ gap: 12 }}>
                            {[
                                { id: 'petit-déjeuner', label: 'Petit-déjeuner', icon: 'sunny', color: '#F59E0B' },
                                { id: 'déjeuner', label: 'Déjeuner', icon: 'restaurant', color: '#10B981' },
                                { id: 'dîner', label: 'Dîner', icon: 'moon', color: '#6366F1' },
                                { id: 'collation', label: 'Collation', icon: 'cafe', color: '#64748B' }
                            ].map(meal => (
                                <Pressable
                                    key={meal.id}
                                    onPress={() => handleSelectMeal(meal.id as any)}
                                    style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: 20, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#F1F5F9' }}
                                >
                                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: meal.color + '15', alignItems: 'center', justifyContent: 'center' }}>
                                        <Ionicons name={meal.icon as any} size={24} color={meal.color} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B' }}>{meal.label}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                                </Pressable>
                            ))}
                        </View>
                        <Pressable
                            onPress={() => setShowMealSelector(false)}
                            style={{ marginTop: 20, padding: 16, alignItems: 'center' }}
                        >
                            <Text style={{ color: '#64748B', fontWeight: '800' }}>Annuler</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            <View style={styles.routineHeader}>
                <Text style={styles.routineTitle}>Repas et glycémie</Text>
                <Ionicons name="restaurant-outline" size={20} color="#64748B" />
            </View>



            {/* Interaction Buttons */}
            <View style={styles.interactionRow}>
                <Pressable
                    onPress={() => { setShowMealSelector(true); setActiveTab('evaluation'); }}
                    style={[styles.interBtn, activeTab === 'evaluation' && styles.interBtnActive]}
                >
                    <Ionicons name="analytics" size={18} color={activeTab === 'evaluation' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.interBtnText, activeTab === 'evaluation' && styles.interBtnTextActive]}>Évaluer repas</Text>
                </Pressable>
                <Pressable
                    onPress={() => { setShowPropositionInfo(true); }}
                    style={[styles.interBtn, activeTab === 'proposition' && styles.interBtnActive]}
                >
                    <Ionicons name="bulb" size={18} color={activeTab === 'proposition' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.interBtnText, activeTab === 'proposition' && styles.interBtnTextActive]}>Proposition</Text>
                </Pressable>
            </View>

            {/* Proposition Info Modal */}
            <Modal visible={showPropositionInfo} transparent animationType="fade" onRequestClose={() => setShowPropositionInfo(false)}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                    <View style={{ backgroundColor: '#FFF', borderRadius: 28, padding: 28, width: '100%', maxWidth: 400, alignItems: 'center' }}>
                        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                            <Ionicons name="information-circle" size={32} color="#2563EB" />
                        </View>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B', textAlign: 'center', lineHeight: 24, marginBottom: 20 }}>
                            Ces menus vous sont proposés en fonction de votre glycémie actuelle qui est de :{' '}
                            <Text style={{ fontWeight: '900', color: lastGlucose ? '#10B981' : '#94A3B8' }}>
                                {lastGlucose ? `${lastGlucose.value} g/L` : '--'}
                            </Text>
                        </Text>
                        <Pressable
                            onPress={() => { setShowPropositionInfo(false); setActiveTab('proposition'); }}
                            style={{ backgroundColor: '#2563EB', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 16 }}
                        >
                            <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 15 }}>Voir les propositions</Text>
                        </Pressable>
                        <Pressable onPress={() => setShowPropositionInfo(false)} style={{ marginTop: 12, padding: 10 }}>
                            <Text style={{ color: '#94A3B8', fontWeight: '700', fontSize: 13 }}>Annuler</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* Dynamic Result Card */}
            <View style={styles.resultDisplayArea}>
                {activeTab === 'evaluation' ? (
                    habitStats ? (
                        <View style={{ gap: 8 }}>
                            {!showHistory ? (
                                <>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                        <View style={{ backgroundColor: habitStats.statutColor + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 }}>
                                            <Text style={{ fontSize: 13, fontWeight: '900', color: habitStats.statutColor, textAlign: 'center' }}>{habitStats.statut.split(' – ')[0]}</Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Pic estimé</Text>
                                            <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B' }}>{habitStats.prediction_pic} g/L</Text>
                                        </View>
                                    </View>
                                    <Text style={{ fontSize: 14, color: '#1E293B', lineHeight: 20, fontWeight: '600' }}>
                                        {habitStats.message}
                                    </Text>
                                </>
                            ) : (
                                <View>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#1E293B' }}>Mes 3 derniers choix</Text>
                                        <Pressable onPress={() => setShowHistory(false)}>
                                            <Text style={{ color: '#64748B', fontWeight: '700', fontSize: 13 }}>Fermer</Text>
                                        </Pressable>
                                    </View>
                                    <View style={{ gap: 12 }}>
                                        {recentMeals.map((item, index) => (
                                            <View key={index} style={{ padding: 12, backgroundColor: '#F8FAFC', borderRadius: 16, borderWidth: 1, borderColor: '#F1F5F9' }}>
                                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A', flex: 1 }} numberOfLines={1}>{(item.log as any).type_repas || 'Repas'}</Text>
                                                    <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600' }}>{new Date(item.log.date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
                                                </View>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                                    <View style={{ backgroundColor: item.impact.statutColor + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                                                        <Text style={{ fontSize: 12, fontWeight: '800', color: item.impact.statutColor }}>{item.impact.statut.split(' – ')[0]}</Text>
                                                    </View>
                                                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#64748B' }}>Pic: <Text style={{ color: '#1E293B', fontWeight: '900' }}>{item.impact.prediction_pic} g/L</Text></Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                            <Text style={{ color: '#94A3B8', fontSize: 13, textAlign: 'center', marginBottom: 12 }}>Aucun repas évalué récemment.</Text>
                            <Pressable
                                onPress={() => setShowMealSelector(true)}
                                style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 }}
                            >
                                <Text style={{ color: '#1E293B', fontWeight: '800', fontSize: 13 }}>Évaluer maintenant</Text>
                            </Pressable>
                        </View>
                    )
                ) : (
                    <View style={{ gap: 12 }}>
                        {/* Horizontal Meal Category Selector */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                            <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
                                {[
                                    { id: 'petit-déjeuner', label: 'Petit-déj' },
                                    { id: 'déjeuner', label: 'Déjeuner' },
                                    { id: 'dîner', label: 'Dîner' },
                                    { id: 'collation', label: 'Collation' }
                                ].map(cat => (
                                    <Pressable
                                        key={cat.id}
                                        onPress={() => setRecommendationType(cat.id as any)}
                                        style={{
                                            paddingHorizontal: 16,
                                            paddingVertical: 8,
                                            borderRadius: 20,
                                            backgroundColor: recommendationType === cat.id ? '#1E293B' : '#F1F5F9',
                                        }}
                                    >
                                        <Text style={{
                                            fontSize: 13,
                                            fontWeight: '800',
                                            color: recommendationType === cat.id ? '#FFF' : '#64748B'
                                        }}>
                                            {cat.label}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>

                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#64748B', marginBottom: 4 }}>Repas recommandés :</Text>
                        {getPropositions().map((prop, index) => {
                            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index === 3 ? '4️⃣' : '5️⃣';
                            return (
                                <View key={index} style={styles.propItem}>
                                    <Text style={{ fontSize: 24 }}>{medal}</Text>
                                    <View style={{ flex: 1, marginLeft: 8 }}>
                                        <Text style={styles.propTitle}>{prop.title}</Text>
                                        <Text style={styles.propDesc}>Pic estimé : {prop.prediction_pic} g/L</Text>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}
            </View>
        </View>
    );
};
const NonDiabeticFlow = ({ logs, globalLogs, onOpenProgram, profile, bmi, findrisc }: {
    logs: GlucoseLog[],
    globalLogs: GlucoseLog[],
    onOpenProgram: (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => void,
    profile: DiabeteProfile,
    bmi: number,
    findrisc: number
}) => {
    const [selectedView, setSelectedView] = useState<'all' | 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation'>('all');
    const [showMealSelector, setShowMealSelector] = useState(false);

    // 14️⃣ Agrégation (Moyenne pondérée par type de repas ou repas spécifique)
    const habitStats = useMemo(() => {
        const getMealStats = (type: string) => {
            const mealLogs = logs.filter(l => (l as any).mealContext === type);
            // Sort by date desc to get newest first
            const sortedLogs = [...mealLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            const latest = sortedLogs[0];

            return {
                latestScore: latest?.score_stabilite ?? null,
                latestCG: latest?.cg_totale ?? null,
                avgScore: mealLogs.length > 0 ? mealLogs.reduce((acc, curr) => acc + (curr.score_stabilite || 0), 0) / mealLogs.length : null,
                avgCG: mealLogs.length > 0 ? mealLogs.reduce((acc, curr) => acc + (curr.cg_totale || 0), 0) / mealLogs.length : null
            };
        };

        if (selectedView === 'all') {
            const statsPtDej = getMealStats('petit-déjeuner');
            const statsDej = getMealStats('déjeuner');
            const statsDin = getMealStats('dîner');
            const statsCol = getMealStats('collation');

            const latestCGs = [statsPtDej.latestCG, statsDej.latestCG, statsDin.latestCG, statsCol.latestCG].filter(v => v !== null) as number[];
            const latestScores = [statsPtDej.latestScore, statsDej.latestScore, statsDin.latestScore, statsCol.latestScore].filter(v => v !== null) as number[];

            const globalCG = latestCGs.reduce((a, b) => a + b, 0);
            const globalScore = latestScores.length > 0 ? latestScores.reduce((a, b) => a + b, 0) / latestScores.length : 0;

            const hasAnyData = latestScores.length > 0;

            let interpretation = "Global : Aucune évaluation";
            let color = "#94A3B8";
            let badgeColor = "#F1F5F9";

            if (hasAnyData) {
                if (globalScore >= 80) { interpretation = "Excellente stabilité"; color = "#10B981"; badgeColor = "#DCFCE7"; }
                else if (globalScore >= 60) { interpretation = "Bonne stabilité"; color = "#059669"; badgeColor = "#ECFDF5"; }
                else if (globalScore >= 40) { interpretation = "Impact modéré"; color = "#F59E0B"; badgeColor = "#FEF3C7"; }
                else { interpretation = "Impact élevé"; color = "#EF4444"; badgeColor = "#FEE2E2"; }
            }

            let impactHbA1c = "Impact faible";
            if (globalCG > 80) impactHbA1c = "+0,4% sur 3 mois";
            else if (globalCG >= 50) impactHbA1c = "+0,2% sur 3 mois";
            if (!hasAnyData) impactHbA1c = "—";

            return {
                avgScore: hasAnyData ? Math.round(globalScore) : "—",
                avgCG: latestCGs.length > 0 ? Math.round(globalCG) : "—",
                interpretation,
                color,
                badgeColor,
                impactHbA1c,
                hasData: hasAnyData,
                title: "GLOBAL"
            };
        } else {
            const stats = getMealStats(selectedView);
            const hasData = stats.avgScore !== null;

            let interpretation = `${selectedView.charAt(0).toUpperCase() + selectedView.slice(1)} : Aucun log`;
            let color = "#94A3B8";
            let badgeColor = "#F1F5F9";

            if (hasData) {
                if (stats.avgScore! >= 80) { interpretation = "Excellente stabilité"; color = "#10B981"; badgeColor = "#DCFCE7"; }
                else if (stats.avgScore! >= 60) { interpretation = "Bonne stabilité"; color = "#059669"; badgeColor = "#ECFDF5"; }
                else if (stats.avgScore! >= 40) { interpretation = "Impact modéré"; color = "#F59E0B"; badgeColor = "#FEF3C7"; }
                else { interpretation = "Impact élevé"; color = "#EF4444"; badgeColor = "#FEE2E2"; }
            }

            let impactHbA1c = "Impact faible";
            if (stats.avgCG && stats.avgCG > 40) impactHbA1c = "+0,4% sur 3 mois";
            else if (stats.avgCG && stats.avgCG >= 25) impactHbA1c = "+0,2% sur 3 mois";
            if (!hasData) impactHbA1c = "—";

            return {
                avgScore: hasData ? Math.round(stats.avgScore!) : "—",
                avgCG: stats.avgCG !== null ? (Math.round(stats.avgCG * 10) / 10) : "—",
                interpretation,
                color,
                badgeColor,
                impactHbA1c,
                hasData,
                title: selectedView.toUpperCase()
            };
        }
    }, [logs, selectedView, bmi, findrisc, profile]);

    const handleSelectMeal = (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => {
        setSelectedView(type);
        onOpenProgram(type);
        setShowMealSelector(false);
    };

    return (
        <View style={{ gap: 24 }}>
            {/* Meal Type Selection Modal (Non-Diabetic) */}
            <Modal visible={showMealSelector} transparent animationType="fade" onRequestClose={() => setShowMealSelector(false)}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                    <View style={{ backgroundColor: '#FFF', borderRadius: 32, padding: 24, width: '100%', maxWidth: 400 }}>
                        <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 24, textAlign: 'center' }}>Évaluer quel repas ?</Text>
                        <View style={{ gap: 12 }}>
                            {[
                                { id: 'petit-déjeuner', label: 'Petit-déjeuner', icon: 'sunny', color: '#F59E0B' },
                                { id: 'déjeuner', label: 'Déjeuner', icon: 'restaurant', color: '#10B981' },
                                { id: 'dîner', label: 'Dîner', icon: 'moon', color: '#6366F1' },
                                { id: 'collation', label: 'Collation', icon: 'leaf', color: '#8B5CF6' }
                            ].map(meal => (
                                <Pressable
                                    key={meal.id}
                                    onPress={() => handleSelectMeal(meal.id as any)}
                                    style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: 24, backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#F1F5F9' }}
                                >
                                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: meal.color + '15', alignItems: 'center', justifyContent: 'center' }}>
                                        <Ionicons name={meal.icon as any} size={24} color={meal.color} />
                                    </View>
                                    <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', flex: 1 }}>{meal.label}</Text>
                                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                                </Pressable>
                            ))}
                        </View>
                        <Pressable onPress={() => setShowMealSelector(false)} style={{ marginTop: 24, padding: 16, alignItems: 'center' }}>
                            <Text style={{ color: '#64748B', fontWeight: '800' }}>Annuler</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* Impact Habitude/Glycémique Card */}
            <View style={[
                styles.habitCard,
                habitStats && { backgroundColor: habitStats.badgeColor, shadowColor: habitStats.color, shadowOpacity: 0.15 }
            ]}>
                <View style={{ alignItems: 'center', marginBottom: 12 }}>
                    <Text style={[styles.habitTitle, { color: habitStats.color, textAlign: 'center' }]}>Habitudes & Glycémie</Text>

                    {/* Single Evaluation Button */}
                    <Pressable
                        style={[styles.programStartBtn, { backgroundColor: habitStats.color, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 20, marginTop: 16, elevation: 4 }]}
                        onPress={() => setShowMealSelector(true)}
                    >
                        <Ionicons name="add-circle" size={22} color="#FFF" />
                        <Text style={[styles.programStartText, { color: '#FFF', fontSize: 15, fontWeight: '900' }]}>Évaluer mon repas</Text>
                    </Pressable>
                </View>

                {/* Optional: Navigation Bar to switch views */}
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                    {['all', 'petit-déjeuner', 'déjeuner', 'dîner', 'collation'].map(view => (
                        <Pressable
                            key={view}
                            onPress={() => setSelectedView(view as any)}
                            style={{
                                paddingHorizontal: 12,
                                paddingVertical: 6,
                                borderRadius: 12,
                                backgroundColor: selectedView === view ? habitStats.color : 'transparent',
                                borderWidth: 1,
                                borderColor: selectedView === view ? 'transparent' : habitStats.color + '30'
                            }}
                        >
                            <Text style={{
                                fontSize: 11,
                                fontWeight: '800',
                                color: selectedView === view ? '#FFF' : habitStats.color
                            }}>
                                {view === 'all' ? 'GLOBAL' : view === 'petit-déjeuner' ? 'P. DÉJ' : view === 'collation' ? 'COLL.' : view.toUpperCase()}
                            </Text>
                        </Pressable>
                    ))}
                </View>

                <View style={{ alignItems: 'center', marginTop: 16 }}>
                    <View style={[styles.scoreCircle, { borderColor: habitStats.color, backgroundColor: '#FFF' }]}>
                        <Text style={[styles.scoreValue, { color: habitStats.color }]}>{habitStats.avgScore}</Text>
                        <Text style={styles.scoreUnit}>{habitStats.avgScore === '—' ? '' : '/100'}</Text>
                    </View>

                    <View style={[styles.habitBadge, { backgroundColor: '#FFF', borderColor: habitStats.color + '40', borderWidth: 1 }]}>
                        <Text style={[styles.habitBadgeText, { color: habitStats.color }]}>{habitStats.interpretation}</Text>
                    </View>

                    <View style={styles.habitDetails}>
                        <View style={[styles.habitDetailRow, { borderBottomColor: habitStats.color + '20' }]}>
                            <Text style={styles.habitDetailLabel}>Charge Glycémique globale</Text>
                            <Text style={styles.habitDetailVal}>{habitStats.avgCG}</Text>
                        </View>
                        <View style={[styles.habitDetailRow, { borderBottomColor: habitStats.color + '20' }]}>
                            <Text style={styles.habitDetailLabel}>Estimation HbA1c</Text>
                            <Text style={[styles.habitDetailVal, { color: habitStats.color }]}>{habitStats.impactHbA1c}</Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* CG Trend Chart */}
            <CGTrendChart logs={logs} />
        </View>
    );
};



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
