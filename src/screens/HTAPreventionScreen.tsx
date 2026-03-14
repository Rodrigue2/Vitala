import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions, Modal, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getHTALogs, getHTAProfil, HTALogEntry } from '../services/database';

import HTAMesuresScreen from './HTAMesuresScreen';
import HTAFraminghamScreen from './HTAFraminghamScreen';
import HTASuiviTab from '../components/hta/HTASuiviTab';
import HTAMedicationsTab from '../components/hta/HTAMedicationsTab';

const { width } = Dimensions.get('window');

export default function HTAPreventionScreen() {
    const navigation = useNavigation<any>();
    const isFocused = useIsFocused();
    const [latestLog, setLatestLog] = useState<HTALogEntry | null>(null);
    const [status, setStatus] = useState('Normale');
    const [riskCategory, setRiskCategory] = useState<string | null>(null);

    const [activeModal, setActiveModal] = useState<'mesures' | 'framingham' | 'suivi' | 'meds' | null>(null);

    useEffect(() => {
        if (isFocused && !activeModal) {
            loadSummaryData();
        }
    }, [isFocused, activeModal]);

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
        if (s >= 180 || d >= 110) setStatus('Urgence'); // Grade 3 / Crisis
        else if (s >= 140 || d >= 90) setStatus('HTA suspectée'); // Grade 1 & 2
        else setStatus('Normale');
    };

    const getStatusColor = () => {
        switch (status) {
            case 'Urgence': return '#EF4444'; // Red
            case 'HTA suspectée': return '#F59E0B'; // Orange
            case 'Normale': return '#10B981'; // Green
            default: return '#10B981';
        }
    };

    const getPathwayAdvice = () => {
        if (status === 'Urgence') return {
            title: "URGENCE MÉDICALE",
            desc: "Tension très élevée. Consultez immédiatement un médecin ou appelez les urgences.",
            color: '#EF4444',
            icon: 'alert-circle'
        };
        if (status === 'HTA suspectée') return {
            title: "Consultation Recommandée",
            desc: "Votre tension est au-dessus des normes (≥140/90). Un avis médical est nécessaire.",
            color: '#F59E0B',
            icon: 'warning'
        };
        return {
            title: "Tension Contrôlée",
            desc: "Bravo ! Votre tension est dans les objectifs. Continuez vos bonnes habitudes.",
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
                                {latestLog ? `${latestLog.systolique}/${latestLog.diastolique}` : '--/--'}
                                <Text style={styles.unit}> mmHg</Text>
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
                        
                        {status !== 'Normale' && (
                            <TouchableOpacity 
                                style={[styles.rdvBtn, { backgroundColor: advice.color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 12, marginTop: 12, gap: 8 }]}
                                onPress={() => navigation.navigate('ConsultationCategorie', { category: 'cardiologue' })}
                            >
                                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Prendre RDV</Text>
                                <Ionicons name="arrow-forward" size={18} color="#fff" />
                            </TouchableOpacity>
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
                        <Text style={styles.actionLabel}>Risque Cardio</Text>
                    </Pressable>

                    <Pressable
                        style={styles.actionCard}
                        onPress={() => setActiveModal('suivi')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#DCFCE7' }]}>
                            <Ionicons name="fitness" size={32} color="#16A34A" />
                        </View>
                        <Text style={styles.actionLabel}>Suivi Global</Text>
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
                        <Text style={styles.headerTitle}>Suivi Global</Text>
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
