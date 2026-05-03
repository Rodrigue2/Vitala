import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions, Modal, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused, useFocusEffect, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getHTALogs, getHTAProfil, HTALogEntry } from '../services/database';

import HTAMesuresScreen from './HTAMesuresScreen';
import HTAFraminghamScreen from './HTAFraminghamScreen';
import HTASuiviTab from '../components/hta/HTASuiviTab';
import HTAMedicationsTab from '../components/hta/HTAMedicationsTab';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthTestReminder } from '../components/HealthTestReminder';

const { width } = Dimensions.get('window');

export default function HTAPreventionScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const isFocused = useIsFocused();
    const [latestLog, setLatestLog] = useState<HTALogEntry | null>(null);
    const [status, setStatus] = useState('Excellente');
    const [riskCategory, setRiskCategory] = useState<string | null>(null);

    const [activeModal, setActiveModal] = useState<'mesures' | 'framingham' | 'suivi' | 'meds' | null>(null);
    const [showReminder, setShowReminder] = useState(false);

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
        if (isFocused && !activeModal) {
            loadSummaryData();
            
            // Handle deep links / initial actions
            if (route.params?.initialAction === 'framingham') {
                setActiveModal('framingham');
                // Optional: clear params to prevent re-opening on refocus if not desired
                navigation.setParams({ initialAction: null });
            }
        }
    }, [isFocused, activeModal, route.params]);

    const loadSummaryData = async () => {
        const sqlLogs = await getHTALogs();
        if (sqlLogs.length > 0) {
            setLatestLog(sqlLogs[0]);
            updateClassification(sqlLogs[0].systolique, sqlLogs[0].diastolique);
        }

        const savedProfil = await getHTAProfil();
        if (savedProfil) {
            setRiskCategory(savedProfil.category);
        }
    };

    const updateClassification = (s: number, d: number) => {
        if (s >= 180) setStatus('Urgence');
        else if (s >= 160 || d >= 100) setStatus('Élevée');
        else if (s >= 120 || d >= 80) setStatus('HTA suspectée');
        else setStatus('Excellente');
    };

    const getStatusColor = () => {
        switch (status) {
            case 'Urgence': return '#EF4444';
            case 'Élevée': return '#F97316';
            case 'HTA suspectée': return '#3B82F6';
            case 'Excellente': return '#10B981';
            default: return '#10B981';
        }
    };

    const getPathwayAdvice = () => {
        if (status === 'Urgence') return {
            title: "🚨 Urgence médicale",
            desc: "Votre tension est critique. Consultez immédiatement.",
            color: '#EF4444',
            icon: 'alert-circle'
        };
        if (status === 'Élevée') return {
            title: "⚠️ Consultation recommandée",
            desc: "Votre tension est élevée (>=160/100). Un suivi médical strict est requis.",
            color: '#F97316',
            icon: 'warning'
        };
        if (status === 'HTA suspectée') return {
            title: "✅ Retour à l'équilibre recommandé",
            desc: "Votre tension est à surveiller. Le programme Vitala peut vous aider.",
            color: '#3B82F6',
            icon: 'medical'
        };
        return {
            title: "Tension excellente",
            desc: "Bravo ! Continuez vos bonnes habitudes pour rester sous 12/8.",
            color: '#10B981',
            icon: 'checkmark-circle'
        };
    };

    const advice = getPathwayAdvice();

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Header */}
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={styles.headerTitle}>Parcours HTA</Text>
                    <View style={{ width: 44 }} />
                </View>

                {/* Status Hero */}
                <View style={styles.heroContainer}>
                    <LinearGradient
                        colors={['#EFF6FF', '#DBEAFE']}
                        style={[styles.heroCard, { borderColor: '#BFDBFE', borderWidth: 1 }]}
                    >
                        <View style={[styles.statusIndicator, { backgroundColor: '#3B82F6' }]} />
                        <View style={[styles.heroTop, { marginBottom: 12 }]}>
                            <View>
                                <Text style={[styles.heroLabel, { color: '#1E3A8A' }]}>Statut actuel</Text>
                                <Text style={[styles.statusValue, { color: getStatusColor() }]}>{status}</Text>
                            </View>
                            <Ionicons name="pulse" size={40} color={getStatusColor()} />
                        </View>

                        <View style={styles.lastBP}>
                            <Text style={styles.lastBPLabel}>Dernière moyenne :</Text>
                            <Text style={styles.lastBPValue}>
                                {latestLog ? `${latestLog.systolique / 10}/${latestLog.diastolique / 10}` : '--/--'}
                                <Text style={styles.unit}> cmHg</Text>
                            </Text>
                        </View>
                    </LinearGradient>
                </View>

                {/* Care Pathway Advice Card */}
                <View style={styles.adviceContainer}>
                    <LinearGradient
                        colors={[advice.color + '10', advice.color + '05']}
                        style={[styles.adviceCard, { borderColor: advice.color + '30' }]}
                    >
                        <View style={styles.adviceHeader}>
                            <Ionicons name={advice.icon as any} size={24} color={advice.color} />
                            <Text style={[styles.adviceTitle, { color: advice.color }]}>{advice.title}</Text>
                        </View>
                        <Text style={styles.adviceDesc}>{advice.desc}</Text>
                        
                        {status !== 'Excellente' && (
                            <View style={{ gap: 10, marginTop: 12 }}>
                                {status === 'HTA suspectée' ? (
                                    <>
                                        <TouchableOpacity 
                                            style={[styles.rdvBtn, { backgroundColor: advice.color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, gap: 8 }]}
                                            onPress={() => navigation.navigate('EquilibreDashboard')}
                                        >
                                            <Ionicons name="fitness" size={20} color="#fff" />
                                            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Retour à l'équilibre</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity 
                                            style={{ borderColor: advice.color, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, gap: 8 }}
                                            onPress={() => navigation.navigate('ConsultationCategorie', { category: 'cardiologue' })}
                                        >
                                            <Ionicons name="videocam" size={18} color={advice.color} />
                                            <Text style={{ color: advice.color, fontSize: 16, fontWeight: '800' }}>Téléconsultation/RDV</Text>
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <>
                                        <TouchableOpacity 
                                            style={[styles.rdvBtn, { backgroundColor: advice.color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, gap: 8 }]}
                                            onPress={() => navigation.navigate('ConsultationCategorie', { category: 'cardiologue' })}
                                        >
                                            <Ionicons name="videocam" size={20} color="#fff" />
                                            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Téléconsultation/RDV</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity 
                                            style={{ borderColor: advice.color, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, gap: 8 }}
                                            onPress={() => status === 'Urgence' ? navigation.navigate('Destress') : navigation.navigate('EquilibreDashboard')}
                                        >
                                            <Ionicons name={status === 'Urgence' ? 'leaf' : 'fitness'} size={18} color={advice.color} />
                                            <Text style={{ color: advice.color, fontSize: 16, fontWeight: '800' }}>{status === 'Urgence' ? 'Destresser' : "Retour à l'équilibre"}</Text>
                                        </TouchableOpacity>
                                    </>
                                )}
                            </View>
                        )}
                    </LinearGradient>
                </View>

                <View style={styles.sectionHeader}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: riskCategory === 'high' ? '#FEF2F2' : riskCategory === 'moderate' ? '#FFFBEB' : '#F0FDF4', padding: 12, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: riskCategory === 'high' ? '#FEE2E2' : riskCategory === 'moderate' ? '#FEF3C7' : '#DCFCE7' }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: riskCategory === 'high' ? '#991B1B' : riskCategory === 'moderate' ? '#92400E' : '#166534' }}>Risque Cardiovasculaire</Text>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: riskCategory === 'high' ? '#EF4444' : riskCategory === 'moderate' ? '#F59E0B' : '#10B981' }}>
                            {riskCategory === 'high' ? 'Élevé' : riskCategory === 'moderate' ? 'Modéré' : 'Faible'}
                        </Text>
                    </View>
                    <Text style={styles.sectionTitle}>Mes Dossiers</Text>
                </View>

                <View style={styles.actionGrid}>
                    <Pressable
                        style={styles.actionCard}
                        onPress={() => setActiveModal('mesures')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#DBEAFE' }]}>
                            <Ionicons name="pulse" size={32} color="#2563EB" />
                        </View>
                        <Text style={styles.actionLabel}>Mesures TA</Text>
                    </Pressable>

                    <Pressable
                        style={styles.actionCard}
                        onPress={() => setActiveModal('framingham')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
                            <Ionicons name="analytics" size={32} color="#DC2626" />
                        </View>
                        <Text style={styles.actionLabel}>Risque Cardio{"\n"}en 2 min</Text>
                    </Pressable>

                    <Pressable
                        style={styles.actionCard}
                        onPress={() => setActiveModal('suivi')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#DCFCE7' }]}>
                            <Ionicons name="fitness" size={32} color="#16A34A" />
                        </View>
                        <Text style={styles.actionLabel}>Tendance</Text>
                    </Pressable>

                    <Pressable
                        style={styles.actionCard}
                        onPress={() => setActiveModal('meds')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
                            <Ionicons name="medkit" size={32} color="#D97706" />
                        </View>
                        <Text style={styles.actionLabel}>Médicaments</Text>
                    </Pressable>
                </View>
            </ScrollView >

            {/* In-Line Modals */}
            < Modal visible={activeModal === 'mesures'
            } animationType="slide" >
                <HTAMesuresScreen onClose={() => setActiveModal(null)} />
            </Modal >

            <Modal visible={activeModal === 'framingham'} animationType="slide">
                <HTAFraminghamScreen onClose={() => setActiveModal(null)} />
            </Modal>

            <Modal visible={activeModal === 'suivi'} animationType="slide">
                <SafeAreaView style={styles.modalBg}>
                    <View style={styles.header}>
                        <Pressable onPress={() => setActiveModal(null)} style={styles.backBtn}>
                            <Ionicons name="close" size={24} color="#1E293B" />
                        </Pressable>
                        <Text style={styles.headerTitle}>Tendance</Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <HTASuiviTab />
                </SafeAreaView>
            </Modal>

            <Modal visible={activeModal === 'meds'} animationType="slide">
                <SafeAreaView style={styles.modalBg}>
                    <View style={styles.header}>
                        <Pressable onPress={() => setActiveModal(null)} style={styles.backBtn}>
                            <Ionicons name="close" size={24} color="#1E293B" />
                        </Pressable>
                        <Text style={styles.headerTitle}>Médicaments</Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <HTAMedicationsTab />
                </SafeAreaView>
            </Modal>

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
    modalBg: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    heroContainer: { paddingHorizontal: 24, paddingBottom: 20 },
    heroCard: { borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8, borderWidth: 1, borderColor: '#F1F5F9' },
    statusIndicator: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 6, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 },
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    heroLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: 1 },
    statusValue: { fontSize: 24, fontWeight: '900', marginTop: 4 },
    lastBP: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    lastBPLabel: { fontSize: 14, color: '#64748B', fontWeight: '600' },
    lastBPValue: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    unit: { fontSize: 14, fontWeight: '600', color: '#94A3B8' },
    adviceContainer: { paddingHorizontal: 24, paddingBottom: 24 },
    adviceCard: { padding: 20, borderRadius: 20, borderWidth: 1 },
    adviceHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
    adviceTitle: { fontSize: 16, fontWeight: '900' },
    adviceDesc: { fontSize: 14, color: '#475569', lineHeight: 20 },
    sectionHeader: { paddingHorizontal: 24, marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    actionGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 16 },
    actionCard: { width: (width - 56) / 2, backgroundColor: '#fff', padding: 20, borderRadius: 24, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4, borderWidth: 1, borderColor: '#F1F5F9' },
    iconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    actionLabel: { fontSize: 15, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
    rdvBtn: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 }
});
