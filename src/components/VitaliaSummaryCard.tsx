import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    Platform,
    StyleSheet,
    Modal,
    Pressable,
    Vibration
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { META } from '../utils/HealthScoreV2';

const { width } = Dimensions.get('window');

interface Mission {
    id: string;
    label: string;
}

interface Slot {
    mission: Mission;
    pilier: string;
}

interface VitaliaSummaryCardProps {
    score: number;
    label: string;
    color: string;
    signaux: any;
    recDay: number;
    todayObj: { [key: string]: Slot };
    currentSteps: number;
    completedMissions: string[];
    didDismissCheckin: boolean;
    onMissionPress: (missionId: string) => void;
    onNewTest: () => void;
    onBilanAction: () => void;
    onBilanDismiss: () => void;
    navigation?: any;
    sportStateConfirmed?: boolean;
    fatigue?: boolean;
    onConfirmSportState?: (isFatigued: boolean) => void;
    totalDays?: number;
}

const SLOTS = [
    { key: 'slot1', label: 'Matin' },
    { key: 'slot2', label: 'Midi' },
    { key: 'slot3', label: 'Soir' }
];

export const VitaliaSummaryCard: React.FC<VitaliaSummaryCardProps> = ({
    score,
    label,
    color,
    signaux,
    recDay,
    todayObj,
    currentSteps,
    completedMissions,
    didDismissCheckin,
    onMissionPress,
    onNewTest,
    onBilanAction,
    onBilanDismiss,
    navigation,
    sportStateConfirmed,
    fatigue,
    onConfirmSportState,
    totalDays = 7
}) => {
    // Timer state
    const [timerSlot, setTimerSlot] = useState<string | null>(null);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const [timerActive, setTimerActive] = useState<boolean>(false);
    const [isTimerModalVisible, setIsTimerModalVisible] = useState(false);
    const [activeMissionLabel, setActiveMissionLabel] = useState('');

    useEffect(() => {
        let interval: any = null;
        if (timerActive && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && timerActive) {
            setTimerActive(false);
            if (timerSlot) {
                const slot = todayObj[timerSlot];
                if (slot?.mission) onMissionPress(slot.mission.id);
                setTimerSlot(null);
            }
            setIsTimerModalVisible(false);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [timerActive, timeLeft, timerSlot]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const extractMinutes = (lbl: string) => {
        const match = lbl.match(/(\d+)\s*min/i);
        return match ? parseInt(match[1]) : 0;
    };

    const startTimer = (key: string, lbl: string) => {
        const minutes = extractMinutes(lbl);
        if (minutes > 0) {
            setTimerSlot(key);
            setActiveMissionLabel(lbl);
            setTimeLeft(minutes * 60);
            setTimerActive(true);
            setIsTimerModalVisible(true);
        }
    };

    // ── Mission type detection ──────────────────────────────────────────────────
    const isRespirationMission = (lbl: string) =>
        /respiration|respire|souffle|calmer|calm|coh[ée]rence|cardiaque|relaxation/i.test(lbl);

    const isMeditationMission = (lbl: string) =>
        /m[ée]ditation|pleine\s+conscience|pause\s+silencieuse/i.test(lbl);

    const isRelaxationMission = (lbl: string) =>
        isRespirationMission(lbl) || isMeditationMission(lbl) || /visualisation|reset|mental/i.test(lbl);

    // ── Central tap handler ─────────────────────────────────────────────────────
    const handleMissionTap = (
        key: string,
        missionId: string,
        missionLabel: string,
        completed: boolean
    ) => {
        Vibration.vibrate(18);

        // If already completed → DESELECT (toggle off)
        if (completed) {
            onMissionPress(missionId);
            return;
        }

        // Respiration → Se calmer maintenant (calm_now)
        if (isRespirationMission(missionLabel)) {
            onMissionPress(missionId);
            navigation?.navigate('RelaxationExercise', {
                type: 'calm_now',
                title: 'Se calmer maintenant'
            });
            return;
        }

        // Méditation → Méditation guidée
        if (isMeditationMission(missionLabel)) {
            onMissionPress(missionId);
            navigation?.navigate('RelaxationExercise', {
                type: 'meditation',
                title: 'Méditation guidée'
            });
            return;
        }

        const isStep = missionId === 'ACT-08' || missionLabel?.toLowerCase().includes('5000 pas');
        // Use extractMinutes to avoid false matches on words like 'minimum', 'matin', 'minimum'
        const isTimer = extractMinutes(missionLabel) > 0 && !isStep;

        if (isTimer) {
            startTimer(key, missionLabel);
            return;
        }

        // Mental Reset
        if (/reset|mental/i.test(missionLabel)) {
            onMissionPress(missionId);
            navigation?.navigate('RelaxationExercise', {
                type: 'mental_reset',
                title: 'Reset Mental'
            });
            return;
        }

        // Visualisation
        if (/visualisation/i.test(missionLabel)) {
            onMissionPress(missionId);
            navigation?.navigate('RelaxationExercise', {
                type: 'visualization',
                title: 'Visualisation apaisante'
            });
            return;
        }

        // Advice / simple missions → validate immediately
        onMissionPress(missionId);
    };

    // Extract valid risk factors (limit to 4)
    const riskFactors = signaux
        ? Array.from(new Set(Object.values(signaux).flat())).slice(0, 4)
        : [];

    return (
        <View style={styles.container}>
            <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
                {/* Left Section */}
                <LinearGradient
                    colors={[color, color + 'CC']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={styles.leftSection}
                >
                    <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>{label}</Text>
                    </View>

                    <View style={styles.scoreCircle}>
                        <Text style={[styles.scoreValue, { color }]}>{score}%</Text>
                        <Text style={styles.vitaliaBranding}>VITALIA</Text>
                    </View>

                    <View style={{ width: '100%', gap: 4 }}>
                        <Text style={styles.risksTitle}>FACTEURS DE RISQUE</Text>
                        {riskFactors.length > 0 ? (
                            riskFactors.map((s: any, i: number) => (
                                <View key={i} style={styles.riskItem}>
                                    <View style={styles.riskDot} />
                                    <Text style={styles.riskText} numberOfLines={1}>{s}</Text>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.emptyRiskText}>Profil équilibré</Text>
                        )}
                    </View>

                    <TouchableOpacity onPress={onNewTest} style={styles.newTestBtn}>
                        <Ionicons name="refresh-circle" size={14} color="#fff" style={{ marginRight: 6 }} />
                        <Text style={styles.newTestText}>NOUVEAU TEST</Text>
                    </TouchableOpacity>
                </LinearGradient>

                {/* Right Section */}
                <View style={styles.rightSection}>
                    {recDay >= 2 && !didDismissCheckin ? (
                        <View style={{ flex: 1, justifyContent: 'center' }}>
                            <View style={styles.bilanCard}>
                                <View style={styles.bilanHeader}>
                                    <View style={styles.bilanIconBox}>
                                        <Ionicons name="analytics-outline" size={18} color="#039790" />
                                    </View>
                                    <Text style={styles.bilanTitle}>Bilan mi-parcours</Text>
                                </View>
                                <Text style={styles.bilanBody}>
                                    Tu es actif depuis {recDay + 1} jours. C'est bien. Mais pour te construire un programme vraiment adapté à toi, j'ai besoin de 2 mesures : ta tension et ton tour de taille. Ça prend 3 minutes et ça change tout.
                                </Text>
                                <View style={{ gap: 8 }}>
                                    <TouchableOpacity onPress={onBilanAction} style={styles.bilanActionBtn}>
                                        <Text style={styles.bilanActionText}>
                                            {recDay === 2 ? 'Je connais mes mesures' : 'On y va !'}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={onBilanDismiss} style={styles.bilanDismissBtn}>
                                        <Text style={styles.bilanDismissText}>ça ne m'intéresse pas</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    ) : (
                        <>
                            <View style={{ marginBottom: 4 }}>
                                <View style={styles.missionsHeader}>
                                    <Text style={styles.missionsTitle}>Missions du jour</Text>
                                    <View style={styles.dayBadge}>
                                        <Text style={styles.dayText}>Jour {recDay + 1}/{totalDays}</Text>
                                    </View>
                                </View>
                                
                                {/* Visual Progress Bar */}
                                <View style={{ height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, marginTop: 6, marginBottom: 4, overflow: 'hidden' }}>
                                    <View style={{ width: `${Math.min(100, (recDay / totalDays) * 100)}%`, height: '100%', backgroundColor: color }} />
                                </View>
                                
                                <Text style={styles.missionsSubtitle}>Appuie sur une mission pour l'activer</Text>
                            </View>

                            {SLOTS.map(({ key }) => {
                                const slot = todayObj[key];
                                if (!slot?.mission) return null;

                                const isStepMission =
                                    slot.mission.id === 'ACT-08' ||
                                    slot.mission.label?.toLowerCase().includes('5000 pas');
                                const isTimerMission =
                                    slot.mission.label?.toLowerCase().includes('min') && !isStepMission;
                                const isRelaxation = isRelaxationMission(slot.mission.label);

                                const isCompleted = isStepMission
                                    ? currentSteps >= 5000 || completedMissions.includes(slot.mission.id)
                                    : completedMissions.includes(slot.mission.id);

                                // Pick hint icon
                                let hintIcon: any = 'checkmark-circle-outline';
                                let hintColor = '#10B981';
                                if (isRelaxation) { hintIcon = 'sparkles'; hintColor = '#8B5CF6'; }
                                else if (isTimerMission) { hintIcon = 'timer-outline'; hintColor = '#039790'; }
                                else if (isStepMission) { hintIcon = 'footsteps-outline'; hintColor = '#3B82F6'; }

                                 const isSportPillar = slot.pilier === 'SPORT' || slot.pilier === 'activite' && (slot.mission.label.toLowerCase().includes('marche') || slot.mission.label.toLowerCase().includes('sport'));

                                return (
                                    <View key={key}>
                                        {(isSportPillar && !sportStateConfirmed) ? (
                                            <View style={[styles.missionItem, { flexDirection: 'column', height: 'auto', padding: 12, backgroundColor: '#F8FAFC' }]}>
                                                <Text style={[styles.missionPillar, { color: '#039790', marginBottom: 8 }]}>Évaluation de forme</Text>
                                                <Text style={{ fontSize: 13, color: '#1E293B', marginBottom: 12, fontWeight: '700' }}>Comment te sens-tu pour le sport aujourd'hui ?</Text>
                                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                                    <TouchableOpacity 
                                                        style={{ flex: 1, backgroundColor: '#FEE2E2', paddingVertical: 8, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#FECACA' }}
                                                        onPress={() => onConfirmSportState?.(true)}
                                                    >
                                                        <Text style={{ color: '#B91C1C', fontWeight: '800', fontSize: 11 }}>Épuisé(e)</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity 
                                                        style={{ flex: 1, backgroundColor: '#D1FAE5', paddingVertical: 8, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#A7F3D0' }}
                                                        onPress={() => onConfirmSportState?.(false)}
                                                    >
                                                        <Text style={{ color: '#065F46', fontWeight: '800', fontSize: 11 }}>En forme</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                activeOpacity={0.72}
                                                onPress={() =>
                                                    handleMissionTap(key, slot.mission.id, slot.mission.label, isCompleted)
                                                }
                                                style={[
                                                    styles.missionItem,
                                                    {
                                                        backgroundColor: isCompleted ? '#F0FDFA' : '#F8FAFC',
                                                        borderColor: isCompleted ? '#10B981' : '#F1F5F9'
                                                    }
                                                ]}
                                            >
                                                {/* Checkbox */}
                                                <View style={[
                                                    styles.missionCheck,
                                                    {
                                                        borderWidth: isCompleted ? 0 : 2,
                                                        backgroundColor: isCompleted ? '#10B981' : 'transparent'
                                                    }
                                                ]}>
                                                    {isCompleted && <Ionicons name="checkmark" size={12} color="#fff" />}
                                                </View>

                                                {/* Content */}
                                                <View style={{ flex: 1 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                        <Text style={[
                                                            styles.missionPillar,
                                                            { color: (META as any)[slot.pilier]?.color || '#94A3B8' }
                                                        ]}>
                                                            {(META as any)[slot.pilier]?.label || 'Action'}
                                                        </Text>
                                                        {(isSportPillar && sportStateConfirmed) && (
                                                            <View style={{ backgroundColor: fatigue ? '#FEE2E2' : '#D1FAE5', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 }}>
                                                                <Text style={{ fontSize: 9, fontWeight: '800', color: fatigue ? '#EF4444' : '#059669' }}>
                                                                    {fatigue ? 'DOUX' : 'ACTIF'}
                                                                </Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                    <Text style={[
                                                        styles.missionLabel,
                                                        { color: isCompleted ? '#10B981' : '#1E293B' }
                                                    ]}>
                                                        {slot.mission.label}
                                                    </Text>

                                                    {isStepMission && (
                                                        <View style={{ marginTop: 6 }}>
                                                            <View style={styles.stepInfo}>
                                                                <Text style={styles.stepText}>{currentSteps}/5000 pas</Text>
                                                                <Text style={styles.stepPercent}>
                                                                    {Math.min(100, Math.round((currentSteps / 5000) * 100))}%
                                                                </Text>
                                                            </View>
                                                            <View style={styles.progressBar}>
                                                                <View style={[
                                                                    styles.progressFill,
                                                                    { width: `${Math.min(100, (currentSteps / 5000) * 100)}%` }
                                                                ]} />
                                                            </View>
                                                        </View>
                                                    )}
                                                </View>

                                                {/* Right badge / hint */}
                                                {isCompleted ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 4, gap: 4 }}>
                                                        <View style={styles.validatedBadge}>
                                                            <Text style={styles.validatedText}>VALIDÉ</Text>
                                                        </View>
                                                        <Ionicons name="close-circle-outline" size={14} color="#94A3B8" />
                                                    </View>
                                                ) : (
                                                    <View style={styles.actionHint}>
                                                        <Ionicons name={hintIcon} size={15} color={hintColor} />
                                                    </View>
                                                )}
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })}

                            {(!todayObj.slot1?.mission && !todayObj.slot2?.mission && !todayObj.slot3?.mission) && (
                                <View style={styles.emptyMissions}>
                                    <View style={{ backgroundColor: '#F0FDFA', padding: 16, borderRadius: 18, alignItems: 'center', width: '100%' }}>
                                        <Ionicons name="sparkles-outline" size={24} color="#039790" style={{ marginBottom: 8 }} />
                                        <Text style={[styles.emptyMissionsText, { textAlign: 'center', lineHeight: 18, marginBottom: 12, color: '#0F172A', fontWeight: '600' }]}>
                                            Commencez vos missions maintenant en faisant ce test de 60 secondes
                                        </Text>
                                        <TouchableOpacity 
                                            onPress={onNewTest}
                                            style={{
                                                backgroundColor: '#039790',
                                                paddingVertical: 10,
                                                paddingHorizontal: 20,
                                                borderRadius: 12,
                                                shadowColor: '#039790',
                                                shadowOffset: { width: 0, height: 4 },
                                                shadowOpacity: 0.2,
                                                shadowRadius: 8,
                                                elevation: 3
                                            }}
                                        >
                                            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Vitalia Score de Santé</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </>
                    )}
                </View>
            </View>

            {/* ── Timer Modal ──────────────────────────────────────────────────── */}
            <Modal
                visible={isTimerModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => {
                    setTimerActive(false);
                    setIsTimerModalVisible(false);
                }}
            >
                <BlurView intensity={30} tint="dark" style={styles.modalOverlay}>
                    <Pressable
                        style={StyleSheet.absoluteFill}
                        onPress={() => {
                            setTimerActive(false);
                            setIsTimerModalVisible(false);
                        }}
                    />
                    <View style={styles.timerModalContent}>
                        <LinearGradient
                            colors={['#1E293B', '#0F172A']}
                            style={styles.timerModalGradient}
                        >
                            <TouchableOpacity
                                style={styles.closeModalBtn}
                                onPress={() => {
                                    setTimerActive(false);
                                    setIsTimerModalVisible(false);
                                }}
                            >
                                <Ionicons name="close" size={24} color="rgba(255,255,255,0.5)" />
                            </TouchableOpacity>

                            <View style={styles.timerModalHeader}>
                                <View style={styles.timerIconBox}>
                                    <Ionicons name="timer-outline" size={32} color="#039790" />
                                </View>
                                <Text style={styles.timerMissionLabel}>{activeMissionLabel}</Text>
                                <Text style={styles.timerMissionStatus}>
                                    {timerActive ? 'Session en cours' : 'Session en pause'}
                                </Text>
                            </View>

                            <View style={styles.bigTimerContainer}>
                                <Text style={styles.bigTimerValue}>{formatTime(timeLeft)}</Text>
                                <View style={styles.timerProgressBg}>
                                    <View style={[
                                        styles.timerProgressFill,
                                        {
                                            width: `${extractMinutes(activeMissionLabel) > 0
                                                ? (timeLeft / (extractMinutes(activeMissionLabel) * 60)) * 100
                                                : 0}%`
                                        }
                                    ]} />
                                </View>
                            </View>

                            <View style={styles.timerControls}>
                                <TouchableOpacity
                                    style={styles.resetBtn}
                                    onPress={() => {
                                        setTimeLeft(extractMinutes(activeMissionLabel) * 60);
                                        setTimerActive(false);
                                    }}
                                >
                                    <Ionicons name="refresh-outline" size={24} color="#fff" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.playPauseBtn, { backgroundColor: timerActive ? '#EF4444' : '#039790' }]}
                                    onPress={() => setTimerActive(!timerActive)}
                                >
                                    <Ionicons name={timerActive ? 'pause' : 'play'} size={32} color="#fff" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.finishBtn}
                                    onPress={() => {
                                        if (timerSlot) {
                                            const slot = todayObj[timerSlot];
                                            if (slot?.mission) onMissionPress(slot.mission.id);
                                        }
                                        setTimerActive(false);
                                        setIsTimerModalVisible(false);
                                    }}
                                >
                                    <Ionicons name="checkmark-done-outline" size={24} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        </LinearGradient>
                    </View>
                </BlurView>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
        borderRadius: 32,
        marginTop: 12,
        marginHorizontal: 0,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.1,
        shadowRadius: 24,
        elevation: 8,
        overflow: 'hidden',
        marginBottom: 16
    },
    leftSection: {
        width: 120,
        padding: 12,
        alignItems: 'center',
        justifyContent: 'flex-start'
    },
    statusBadge: {
        backgroundColor: 'rgba(255,255,255,0.25)',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 8,
        marginBottom: 8,
        width: '100%',
    },
    statusText: {
        fontSize: 11, fontWeight: '900', color: '#fff', textTransform: 'uppercase', textAlign: 'center'
    },
    scoreCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 4,
        borderColor: 'rgba(255,255,255,0.4)',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        marginBottom: 8
    },
    scoreValue: {
        fontSize: 26, fontWeight: '900'
    },
    vitaliaBranding: {
        fontSize: 8, fontWeight: '800', color: '#94A3B8', marginTop: -2
    },
    risksTitle: {
        fontSize: 9, fontWeight: '900', color: 'rgba(255,255,255,0.8)', textAlign: 'center',
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.2)', paddingBottom: 2, marginBottom: 2
    },
    riskItem: {
        flexDirection: 'row', alignItems: 'flex-start'
    },
    riskDot: {
        width: 4, height: 4, borderRadius: 2, backgroundColor: '#fff', marginRight: 4, marginTop: 3
    },
    riskText: {
        fontSize: 9, color: '#fff', fontWeight: '700', flex: 1, lineHeight: 12
    },
    emptyRiskText: {
        fontSize: 8, color: 'rgba(255,255,255,0.6)', textAlign: 'center', fontStyle: 'italic'
    },
    newTestBtn: {
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
        width: '100%',
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 10
    },
    newTestText: {
        fontSize: 9, fontWeight: '900', color: '#fff'
    },
    rightSection: {
        flex: 1, padding: 12, gap: 8
    },
    bilanCard: {
        backgroundColor: '#F8FAFC', padding: 15, borderRadius: 18, borderWidth: 1, borderColor: '#E2E8F0'
    },
    bilanHeader: {
        flexDirection: 'row', alignItems: 'center', marginBottom: 10
    },
    bilanIconBox: {
        width: 32, height: 32, borderRadius: 10, backgroundColor: '#03979020',
        alignItems: 'center', justifyContent: 'center', marginRight: 8
    },
    bilanTitle: {
        fontSize: 13, fontWeight: '900', color: '#0F172A'
    },
    bilanBody: {
        fontSize: 12, color: '#475569', lineHeight: 18, marginBottom: 15
    },
    bilanActionBtn: {
        backgroundColor: '#039790', paddingVertical: 10, borderRadius: 12, alignItems: 'center'
    },
    bilanActionText: {
        color: '#fff', fontSize: 12, fontWeight: '800'
    },
    bilanDismissBtn: {
        paddingVertical: 8, alignItems: 'center'
    },
    bilanDismissText: {
        color: '#64748B', fontSize: 11, fontWeight: '700'
    },
    missionsHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2
    },
    missionsTitle: {
        fontSize: 13, fontWeight: '900', color: '#0F172A'
    },
    dayBadge: {
        backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6
    },
    dayText: {
        fontSize: 9, fontWeight: '800', color: '#64748B'
    },
    missionsSubtitle: {
        fontSize: 10, color: '#64748B'
    },
    missionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 14,
        borderWidth: 1.5,
    },
    missionCheck: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderColor: '#CBD5E1',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8
    },
    missionPillar: {
        fontSize: 9, fontWeight: '800', textTransform: 'uppercase', marginBottom: 2
    },
    missionLabel: {
        fontSize: 11, fontWeight: '700', lineHeight: 15
    },
    stepInfo: {
        flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3, alignItems: 'center'
    },
    stepText: {
        fontSize: 8, color: '#64748B', fontWeight: '800'
    },
    stepPercent: {
        fontSize: 8, color: '#039790', fontWeight: '900'
    },
    progressBar: {
        height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, overflow: 'hidden'
    },
    progressFill: {
        height: '100%', backgroundColor: '#039790'
    },
    validatedBadge: {
        backgroundColor: '#10B98120', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginLeft: 4
    },
    validatedText: {
        fontSize: 9, color: '#10B981', fontWeight: '900'
    },
    actionHint: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: 'rgba(0,0,0,0.04)',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 4,
    },
    emptyMissions: {
        flex: 1, justifyContent: 'center', alignItems: 'center'
    },
    emptyMissionsText: {
        fontSize: 11, color: '#94A3B8', fontStyle: 'italic'
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    timerModalContent: {
        width: width * 0.85,
        borderRadius: 32,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.5,
        shadowRadius: 30,
        elevation: 20,
    },
    timerModalGradient: {
        padding: 30,
        alignItems: 'center',
    },
    closeModalBtn: {
        position: 'absolute',
        top: 20,
        right: 20,
        padding: 5,
    },
    timerModalHeader: {
        alignItems: 'center',
        marginBottom: 30,
    },
    timerIconBox: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(3, 151, 144, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    timerMissionLabel: {
        fontSize: 18,
        fontWeight: '800',
        color: '#fff',
        textAlign: 'center',
        marginBottom: 4,
    },
    timerMissionStatus: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    bigTimerContainer: {
        alignItems: 'center',
        marginBottom: 40,
        width: '100%',
    },
    bigTimerValue: {
        fontSize: 72,
        fontWeight: '900',
        color: '#fff',
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
        marginBottom: 20,
    },
    timerProgressBg: {
        width: '100%',
        height: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 3,
        overflow: 'hidden',
    },
    timerProgressFill: {
        height: '100%',
        backgroundColor: '#039790',
    },
    timerControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 30,
    },
    playPauseBtn: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 15,
        elevation: 8,
    },
    resetBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    finishBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    }
});
