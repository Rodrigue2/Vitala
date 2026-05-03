import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function CancerDashboardScreen() {
    const navigation = useNavigation<any>();
    const [riskLevel, setRiskLevel] = useState<string | null>(null);

    useFocusEffect(
        React.useCallback(() => {
            const fetchRisk = async () => {
                try {
                    const savedResult = await AsyncStorage.getItem('breastCancerRiskResult');
                    if (savedResult) {
                        const parsed = JSON.parse(savedResult);
                        setRiskLevel(parsed.riskLevel);
                    }
                } catch (e) {
                    console.log("Error loading saved cancer risk data:", e);
                }
            };
            fetchRisk();
        }, [])
    );

    const formatRiskLevel = (level: string | null) => {
        if (!level) return "Non évalué";
        const l = level.toLowerCase();
        if (l.includes('eleve') || l.includes('élevé')) return 'Élevé';
        if (l.includes('modere') || l.includes('modéré')) return 'Modéré';
        if (l.includes('faible')) return 'Faible';
        return 'Effectué';
    };

    const getRiskColor = (level: string | null) => {
        if (!level) return '#64748B';
        const l = level.toLowerCase();
        if (l.includes('eleve') || l.includes('élevé')) return '#E11D48'; // Red
        if (l.includes('modere') || l.includes('modéré')) return '#F59E0B'; // Orange
        if (l.includes('faible')) return '#10B981'; // Green
        return '#64748B';
    };

    const getAdviceByRiskLevel = (level: string | null) => {
        if (!level) return "";
        const l = level.toLowerCase();
        if (l.includes('faible')) return "Conseil : Auto-palpation mensuelle";
        if (l.includes('modere') || l.includes('modéré')) return "Conseil : Auto-palpation mensuelle et mammographie";
        if (l.includes('eleve') || l.includes('élevé')) return "Conseil : Auto-palpation mensuelle recommandée et mammographie";
        return "Suivez les recommandations de votre médecin";
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header Style Precedent */}
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </Pressable>
                <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.headerTitle}>Cancer du sein</Text>
                    <Text style={styles.profileSummary}>Dépistage & Prévention <Ionicons name="ribbon" size={12} color="#F43F5E" /></Text>
                </View>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
                {/* Status Hero (Design Premium - Pink Theme) */}
                <View style={styles.heroContainer}>
                    <LinearGradient
                        colors={['#FFF1F2', '#FFE4E6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroCard}
                    >
                        <View style={styles.heroTop}>
                            <View>
                                <Text style={[styles.heroLabel, { color: '#64748B' }]}>Votre prévention</Text>
                                <Text style={[styles.statusValue, { color: '#1E293B', fontSize: 24 }]}>
                                    Active
                                </Text>
                            </View>
                            <View style={{ backgroundColor: 'rgba(244,63,94,0.1)', padding: 12, borderRadius: 20 }}>
                                <Ionicons name="ribbon" size={32} color="#F43F5E" />
                            </View>
                        </View>

                        <View style={[styles.lastLog, { backgroundColor: '#fff' }]}>
                            <Text style={[styles.lastLogLabel, { color: '#64748B' }]}>
                                Risque cancer :
                            </Text>
                            <Text style={[styles.lastLogValue, { color: getRiskColor(riskLevel) }]}>
                                {formatRiskLevel(riskLevel)}
                            </Text>
                        </View>

                        {riskLevel && (
                            <View style={styles.adviceContainer}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.adviceText}>{getAdviceByRiskLevel(riskLevel)}</Text>
                                </View>
                                {(riskLevel.toLowerCase().includes('eleve') || riskLevel.toLowerCase().includes('élevé')) && (
                                    <Pressable
                                        style={styles.bookBtn}
                                        onPress={() => navigation.navigate('ConsultationBooking', {
                                            category: 'gynecologue',
                                            doctor: { name: 'Service de Gynécologie', specialty: 'Dépistage Cancer' }
                                        })}
                                    >
                                        <Text style={styles.bookBtnText}>RDV</Text>
                                        <Ionicons name="calendar" size={12} color="#fff" />
                                    </Pressable>
                                )}
                            </View>
                        )}
                    </LinearGradient>
                </View>

                {/* Main Actions (Grid Design Precedent) */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Mes Actions</Text>
                </View>

                <View style={styles.actionGrid}>
                    <Pressable style={styles.actionCard} onPress={() => navigation.navigate('CancerPrevention')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#FFF1F2' }]}>
                            <Ionicons name="body" size={24} color="#F43F5E" />
                        </View>
                        <Text style={styles.actionLabel}>Auto palpation</Text>
                        <Text style={styles.actionSub}>Guide mensuel</Text>
                    </Pressable>

                    <Pressable style={styles.actionCard} onPress={() => navigation.navigate('CancerRiskCalculator')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#F0F9FF' }]}>
                            <Ionicons name="calculator" size={24} color="#0EA5E9" />
                        </View>
                        <Text style={styles.actionLabel}>Risque cancer{"\n"}en 2 min</Text>
                        <Text style={styles.actionSub}>Score personnalisé</Text>
                    </Pressable>

                    <Pressable style={styles.actionCard} onPress={() => navigation.navigate('CancerExamHistory')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
                            <Ionicons name="time" size={24} color="#D97706" />
                        </View>
                        <Text style={styles.actionLabel}>Historique</Text>
                        <Text style={styles.actionSub}>Exams & scores</Text>
                    </Pressable>

                    <Pressable style={styles.actionCard} onPress={() => navigation.navigate('CancerRadiology')}>
                        <View style={[styles.iconCircle, { backgroundColor: '#F3E8FF' }]}>
                            <Ionicons name="medical" size={24} color="#9333EA" />
                        </View>
                        <Text style={styles.actionLabel}>Radiologie</Text>
                        <Text style={styles.actionSub}>Mammographie</Text>
                    </Pressable>
                </View>

                {/* Info Card */}
                <View style={styles.infoContainer}>
                    <LinearGradient
                        colors={['#FFF1F2', '#FFE4E6']}
                        style={styles.infoCard}
                    >
                        <View style={styles.infoHeader}>
                            <Ionicons name="information-circle" size={24} color="#E11D48" />
                            <Text style={styles.infoTitle}>Le saviez-vous ?</Text>
                        </View>
                        <Text style={styles.infoText}>
                            La détection précoce du cancer du sein grâce à l'auto-palpation régulière et la mammographie augmente le taux de survie à plus de 90%. Prenez soin de vous !
                        </Text>
                    </LinearGradient>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, paddingBottom: 12 },
    backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    profileSummary: { fontSize: 13, color: '#64748B', fontWeight: '700', marginTop: 2 },

    heroContainer: { paddingHorizontal: 24, marginVertical: 16 },
    heroCard: { borderRadius: 32, padding: 24, backgroundColor: '#fff', elevation: 8, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20 },
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    heroLabel: { fontSize: 13, color: '#64748B', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
    statusValue: { fontSize: 32, fontWeight: '900', marginTop: 4 },

    lastLog: { marginTop: 12, padding: 16, backgroundColor: '#F8FAFC', borderRadius: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    lastLogLabel: { fontSize: 13, color: '#64748B', fontWeight: '700' },
    lastLogValue: { fontSize: 16, fontWeight: '900', color: '#1E293B' },

    adviceContainer: { marginTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(244,63,94,0.1)', paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
    adviceText: { flex: 1, fontSize: 12, color: '#475569', fontWeight: '600', lineHeight: 16, marginRight: 8 },
    bookBtn: { backgroundColor: '#F43F5E', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
    bookBtnText: { color: '#fff', fontSize: 11, fontWeight: '800' },

    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginTop: 16, marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },

    actionGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 12 },
    actionCard: { width: (width - 52) / 2, backgroundColor: '#fff', padding: 20, borderRadius: 28, alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    iconCircle: { width: 56, height: 56, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    actionLabel: { fontSize: 15, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
    actionSub: { fontSize: 12, color: '#64748B', marginTop: 4, textAlign: 'center', fontWeight: '600' },

    infoContainer: { paddingHorizontal: 24, marginTop: 32 },
    infoCard: { padding: 24, borderRadius: 24, borderWidth: 1, borderColor: '#FECDD3' },
    infoHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
    infoTitle: { fontSize: 16, fontWeight: '900', color: '#BE123C' },
    infoText: { fontSize: 14, color: '#9F1239', lineHeight: 22, fontWeight: '600' }
});
