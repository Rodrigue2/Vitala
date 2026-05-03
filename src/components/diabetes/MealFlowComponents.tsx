import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { G, Path, Circle, Text as SvgText } from 'react-native-svg';
import { calculateHabitImpact, HabitImpactInput, MEAL_PROGRAMS } from '../../utils/metabolicLogic';

const { width } = Dimensions.get('window');

export type Moment = 'jeun' | 'avant_repas' | 'apres_repas_1h' | 'apres_repas_2h' | 'coucher' | 'aleatoire';
export type DiabeteProfile = 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';

export interface GlucoseLog {
    id: string;
    value?: number;
    moment: Moment;
    date: string;
    status: 'normal' | 'warning' | 'emergency';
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

// Helper for SVG Pie Chart
export const PieChart = ({ data }: { data: { value: number, color: string }[] }) => {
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
                <Path d="M 0.6 0 A 0.6 0.6 0 1 1 -0.6 0 A 0.6 0.6 0 1 1 0.6 0" fill="#FFF" />
            </Svg>
            <View style={styles.chartCenterText}>
                <Text style={styles.centerValue}>{Math.round((data[0].value / total) * 100)}%</Text>
                <Text style={styles.centerLabel}>Cible</Text>
            </View>
        </View>
    );
};

export const CGTrendChart = ({ logs }: { logs: GlucoseLog[] }) => {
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
                    {[0, 40, 80, 120, 160].map(val => {
                        const y = chartHeight - paddingY - (val / 160) * (chartHeight - 2 * paddingY);
                        return (
                            <G key={val}>
                                <Path d={`M ${paddingX} ${y} L ${chartWidth - paddingX} ${y}`} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="5,5" />
                                <SvgText fontSize="10" fill="#94A3B8" fontWeight="700" x={8} y={y + 4}>{val}</SvgText>
                            </G>
                        );
                    })}
                    <Path d={areaPath} fill="rgba(99, 102, 241, 0.08)" />
                    <Path
                        d={linePath}
                        stroke="#6366F1"
                        strokeWidth="3"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    {data.map((p, i) => p.y !== null && (
                        <Circle key={i} cx={p.x} cy={p.y} r="4" fill="#6366F1" stroke="#FFF" strokeWidth="2" />
                    ))}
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

export const DiabeticFlow = ({ logs, globalLogs, profile, onOpenProgram, onNavigateToDiabetes, bmi, findrisc }: {
    logs: GlucoseLog[],
    globalLogs: GlucoseLog[],
    profile: DiabeteProfile,
    onOpenProgram: (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => void,
    onNavigateToDiabetes?: () => void,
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
            return { log, impact: calculateHabitImpact(input) };
        });
    }, [logs, bmi, findrisc, profile]);

    const getPropositions = () => {
        const targetPeak = 1.2;
        const getMealCategory = (mealName: string): string => {
            const ptDejKeys = ['Bouillie de mil', 'Pain complet + avocat', 'Yaourt nature + avoine', 'Bouillie de maïs', 'Attiéké petit bol', 'Pain complet + omelette', 'Fromage + fruit', 'Bouillie de sorgho', 'Omelette + avocat', 'Pain complet + thon'];
            const collationKeys = ['Yaourt nature + arachides', 'Pomme + arachides', 'Papaye + yaourt', 'Avocat + citron', 'Fromage + concombre', 'Noix + fruit', 'Yaourt + graines', 'Arachides grillées', 'Lait + noix', 'Fruit + fromage', 'Banane petite', 'Papaye + graines', 'Yaourt + flocons', 'Concombre + thon', 'Salade de fruits'];
            const dinerKeys = ['Salade + poisson grillé', 'Omelette légumes', 'Salade avocat', 'Poisson grillé + légumes sautés', 'Petite portion foutou', 'Salade tomate concombre', 'Poulet grillé + légumes vapeur', 'Poisson braisé + salade verte', 'Omelette + légumes', 'Salade composée + fromage'];
            if (ptDejKeys.some(k => mealName.includes(k))) return 'petit-déjeuner';
            if (collationKeys.some(k => mealName.includes(k))) return 'collation';
            if (dinerKeys.some(k => mealName.includes(k))) return 'dîner';
            return 'déjeuner';
        };

        const allMeals = Object.keys(MEAL_PROGRAMS)
            .filter(mealName => getMealCategory(mealName) === recommendationType)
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
                return { title: mealName, ...impact, ecart };
            });
        allMeals.sort((a, b) => a.ecart - b.ecart);
        return allMeals.slice(0, 5);
    };

    const handleSelectMeal = (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => {
        onOpenProgram(type);
        setShowMealSelector(false);
    };

    return (
        <View style={styles.routineCard}>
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
                        <Pressable onPress={() => setShowMealSelector(false)} style={{ marginTop: 20, padding: 16, alignItems: 'center' }}>
                            <Text style={{ color: '#64748B', fontWeight: '800' }}>Annuler</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            <View style={styles.routineHeader}>
                <Text style={styles.routineTitle}>Repas et glycémie</Text>
                <Ionicons name="restaurant-outline" size={20} color="#64748B" />
            </View>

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

            <View style={styles.resultDisplayArea}>
                {activeTab === 'evaluation' ? (
                    (onNavigateToDiabetes && !lastGlucose) ? (
                        <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                            <Ionicons name="water-outline" size={32} color="#EF4444" style={{ marginBottom: 12 }} />
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginBottom: 16 }}>
                                <Pressable 
                                    onPress={onNavigateToDiabetes} 
                                    style={{ backgroundColor: '#EF4444', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}
                                >
                                    <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>ICI</Text>
                                </Pressable>
                                <Text style={{ color: '#0F172A', fontWeight: '800', fontSize: 13 }}>
                                    notez d'abord votre glycémie pour des résultats précis.
                                </Text>
                            </View>
                            <Pressable 
                                onPress={onNavigateToDiabetes}
                                style={{ backgroundColor: '#EF4444', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}
                            >
                                <Ionicons name="add-circle" size={20} color="#FFF" />
                                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>Noter ma glycémie</Text>
                            </Pressable>
                        </View>
                    ) : habitStats ? (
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
                                    <Text style={{ fontSize: 14, color: '#1E293B', lineHeight: 20, fontWeight: '600' }}>{habitStats.message}</Text>
                                    <Pressable onPress={() => setShowHistory(true)} style={{ marginTop: 8 }}>
                                        <Text style={{ color: '#2563EB', fontSize: 12, fontWeight: '700' }}>Voir l'historique</Text>
                                    </Pressable>
                                </>
                            ) : (
                                <View>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#1E293B' }}>Mes 3 derniers choix</Text>
                                        <Pressable onPress={() => setShowHistory(false)}><Text style={{ color: '#64748B', fontWeight: '700', fontSize: 13 }}>Fermer</Text></Pressable>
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
                            <Pressable onPress={() => setShowMealSelector(true)} style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 }}>
                                <Text style={{ color: '#64748B', fontSize: 13, fontWeight: '800' }}>Évaluer maintenant</Text>
                            </Pressable>
                        </View>
                    )
                ) : (
                    <View style={{ gap: 12 }}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                            <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
                                {['petit-déjeuner', 'déjeuner', 'dîner', 'collation'].map(cat => (
                                    <Pressable key={cat} onPress={() => setRecommendationType(cat as any)} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: recommendationType === cat ? '#1E293B' : '#F1F5F9' }}>
                                        <Text style={{ fontSize: 13, fontWeight: '800', color: recommendationType === cat ? '#FFF' : '#64748B' }}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</Text>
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


export const NonDiabeticFlow = ({ logs, globalLogs, onOpenProgram, profile, bmi, findrisc }: {
    logs: GlucoseLog[],
    globalLogs: GlucoseLog[],
    onOpenProgram: (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => void,
    profile: DiabeteProfile,
    bmi: number,
    findrisc: number
}) => {
    const [selectedView, setSelectedView] = useState<'all' | 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation'>('all');
    const [showMealSelector, setShowMealSelector] = useState(false);

    const habitStats = useMemo(() => {
        const getMealStats = (type: string) => {
            const mealLogs = logs.filter(l => (l as any).mealContext === type);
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
            let interpretation = "Global : Aucune évaluation", color = "#2563EB", badgeColor = "#EEF2FF";
            if (hasAnyData) {
                if (globalScore >= 80) { interpretation = "Excellente stabilité"; color = "#10B981"; badgeColor = "#DCFCE7"; }
                else if (globalScore >= 60) { interpretation = "Bonne stabilité"; color = "#059669"; badgeColor = "#ECFDF5"; }
                else if (globalScore >= 40) { interpretation = "Impact modéré"; color = "#F59E0B"; badgeColor = "#FEF3C7"; }
                else { interpretation = "Impact élevé"; color = "#EF4444"; badgeColor = "#FEE2E2"; }
            }
            let impactHbA1c = globalCG > 80 ? "+0,4% sur 3 mois" : globalCG >= 50 ? "+0,2% sur 3 mois" : "Impact faible";
            if (!hasAnyData) impactHbA1c = "—";
            return { avgScore: hasAnyData ? Math.round(globalScore) : "—", avgCG: latestCGs.length > 0 ? Math.round(globalCG) : "—", interpretation, color, badgeColor, impactHbA1c, hasData: hasAnyData, title: "GLOBAL" };
        } else {
            const stats = getMealStats(selectedView);
            const hasData = stats.avgScore !== null;
            let interpretation = `${selectedView.charAt(0).toUpperCase() + selectedView.slice(1)} : Aucun log`, color = "#2563EB", badgeColor = "#EEF2FF";
            if (hasData) {
                if (stats.avgScore! >= 80) { interpretation = "Excellente stabilité"; color = "#10B981"; badgeColor = "#DCFCE7"; }
                else if (stats.avgScore! >= 60) { interpretation = "Bonne stabilité"; color = "#059669"; badgeColor = "#ECFDF5"; }
                else if (stats.avgScore! >= 40) { interpretation = "Impact modéré"; color = "#F59E0B"; badgeColor = "#FEF3C7"; }
                else { interpretation = "Impact élevé"; color = "#EF4444"; badgeColor = "#FEE2E2"; }
            }
            let impactHbA1c = (stats.avgCG && stats.avgCG > 40) ? "+0,4% sur 3 mois" : (stats.avgCG && stats.avgCG >= 25) ? "+0,2% sur 3 mois" : "Impact faible";
            if (!hasData) impactHbA1c = "—";
            return { avgScore: hasData ? Math.round(stats.avgScore!) : "—", avgCG: stats.avgCG !== null ? (Math.round(stats.avgCG * 10) / 10) : "—", interpretation, color, badgeColor, impactHbA1c, hasData, title: selectedView.toUpperCase() };
        }
    }, [logs, selectedView, bmi, findrisc, profile]);

    const handleSelectMeal = (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation') => {
        setSelectedView(type);
        onOpenProgram(type);
        setShowMealSelector(false);
    };

    return (
        <View style={{ gap: 24 }}>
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
                        <Pressable onPress={() => setShowMealSelector(false)} style={{ marginTop: 24, padding: 16, alignItems: 'center' }}><Text style={{ color: '#64748B', fontWeight: '800' }}>Annuler</Text></Pressable>
                    </View>
                </View>
            </Modal>

            <View style={[styles.habitCard, habitStats && { backgroundColor: habitStats.badgeColor, shadowColor: habitStats.color, shadowOpacity: 0.15 }]}>
                <View style={{ alignItems: 'center', marginBottom: 12 }}>
                    <Text style={[styles.habitTitle, { color: habitStats.color, textAlign: 'center' }]}>Habitudes & Glycémie</Text>
                    <Pressable
                        style={[styles.programStartBtn, { backgroundColor: habitStats.color, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 20, marginTop: 16, elevation: 4 }]}
                        onPress={() => setShowMealSelector(true)}
                    >
                        <Ionicons name="add-circle" size={22} color="#FFF" />
                        <Text style={[styles.programStartText, { color: '#FFF', fontSize: 15, fontWeight: '900' }]}>Évaluer mon repas</Text>
                    </Pressable>
                </View>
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
                            <Text style={{ fontSize: 11, fontWeight: '800', color: selectedView === view ? '#FFF' : habitStats.color }}>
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
        </View>
    );
};

const styles = StyleSheet.create({
    chartContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 20, position: 'relative' },
    chartCenterText: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
    centerValue: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    centerLabel: { fontSize: 12, color: '#64748B', fontWeight: '700', textTransform: 'uppercase' },
    tirCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, alignItems: 'stretch' },
    tirTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    tirSubtitle: { fontSize: 13, color: '#64748B', fontWeight: '700', marginBottom: 20 },
    routineCard: { backgroundColor: '#F8FAFC', padding: 24, borderRadius: 28, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 24 },
    routineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    routineTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
    interactionRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    interBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 16, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: 'transparent' },
    interBtnActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
    interBtnText: { fontSize: 13, fontWeight: '800', color: '#64748B' },
    interBtnTextActive: { color: '#FFF' },
    resultDisplayArea: { backgroundColor: '#FFF', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#F1F5F9' },
    propItem: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#F8FAFC', padding: 12, borderRadius: 16 },
    propTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
    propDesc: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '600' },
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
    programStartBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
    programStartText: { fontSize: 13, fontWeight: '800', color: '#6366F1' },
});
