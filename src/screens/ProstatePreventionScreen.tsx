import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthTestReminder } from '../components/HealthTestReminder';

import { PROSTATE_MODULES, ProstateModule } from '../data/prostateModules';

const { width } = Dimensions.get('window');

export default function ProstatePreventionScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const scrollRef = React.useRef<ScrollView>(null);
    const [selectedModules, setSelectedModules] = React.useState<ProstateModule[]>([]);
    const [assessmentResult, setAssessmentResult] = React.useState<any>(null);
    const [showReminder, setShowReminder] = React.useState(false);

    useFocusEffect(
        React.useCallback(() => {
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

    useFocusEffect(
        React.useCallback(() => {
            loadRecommendations();
        }, [])
    );

    useEffect(() => {
        if (route.params?.initialAction === 'assessment') {
            navigation.navigate('ProstateAssessment');
            navigation.setParams({ initialAction: null });
        }
    }, [route.params]);

    const loadRecommendations = async () => {
        try {
            const savedResult = await AsyncStorage.getItem('prostate_assessment_result');
            if (savedResult) {
                const result = JSON.parse(savedResult);
                setAssessmentResult(result);
                const modules = PROSTATE_MODULES.filter(m => {
                    if (m.condition) return m.condition(result.score, result.responses);
                    if (result.riskLevel === 'Élevé' && m.categorie === 'alerte') return true;
                    if (result.riskLevel === 'Modéré' && m.categorie === 'surveillance') return true;
                    if (result.riskLevel === 'Faible' && m.categorie === 'prevention') return true;
                    return false;
                });
                const priorityOrder = { 'alerte': 0, 'surveillance': 1, 'prevention': 2 };
                const sorted = modules.sort((a, b) => priorityOrder[a.categorie] - priorityOrder[b.categorie]);
                setSelectedModules(sorted.slice(0, 3));
            } else {
                // Default prevention modules
                setSelectedModules(PROSTATE_MODULES.filter(m => m.categorie === 'prevention').slice(0, 3));
            }
        } catch (e) {
            console.error('Error loading recommendations:', e);
            setSelectedModules(PROSTATE_MODULES.filter(m => m.categorie === 'prevention').slice(0, 3));
        }
    };

    const AdviceCard = ({ title, content, icon, color }: any) => (
        <View style={styles.adviceItem}>
            <View style={[styles.iconCircle, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={24} color={color} />
            </View>
            <View style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 16 }}>
                <Text style={styles.adviceTitle}>{title}</Text>
                <Text style={styles.adviceContent}>{content}</Text>
            </View>
        </View>
    );
    
    const ResultCard = ({ result }: { result: any }) => {
        if (!result) return null;
        
        const riskLevel = result.riskLevel || 'Faible';
        const isHigh = riskLevel === 'Élevé';
        const isModerate = riskLevel === 'Modéré';
        
        const colors = {
            'Faible': { main: '#10B981', bg: '#F0FDF4', border: '#DCFCE7', text: '#065F46' },
            'Modéré': { main: '#F59E0B', bg: '#FFFBEB', border: '#FEF3C7', text: '#92400E' },
            'Élevé': { main: '#EF4444', bg: '#FEF2F2', border: '#FEE2E2', text: '#991B1B' }
        }[riskLevel as 'Faible'|'Modéré'|'Élevé'] || { main: '#10B981', bg: '#F0FDF4', border: '#DCFCE7', text: '#065F46' };

        const message = {
            'Faible': 'Votre santé prostatique est rassurante.',
            'Modéré': 'Certains symptômes nécessitent un suivi.',
            'Élevé': 'Une consultation médicale est recommandée rapidement.'
        }[riskLevel as 'Faible'|'Modéré'|'Élevé'] || 'Bilan effectué';

        return (
            <View style={[styles.resultCardContainer, { backgroundColor: colors.bg, borderColor: colors.border }]}>
                <View style={styles.resultCardHeader}>
                    <View style={[styles.riskBadge, { backgroundColor: colors.main }]}>
                        <Text style={styles.riskBadgeText}>Statut : {riskLevel}</Text>
                    </View>
                    <Ionicons name={isHigh ? "alert-circle" : (isModerate ? "warning" : "checkmark-circle")} size={24} color={colors.main} />
                </View>
                
                <Text style={[styles.resultMessage, { color: colors.text }]}>{message}</Text>
                
                {(isHigh || isModerate) && (
                    <View style={styles.resultActions}>
                        <Pressable 
                            style={[styles.resultActionBtn, { backgroundColor: colors.main }]}
                            onPress={() => navigation.navigate('ConsultationCategorie', { category: 'urologie' })}
                        >
                            <Ionicons name="medical" size={18} color="#fff" />
                            <Text style={styles.resultActionText}>Trouver un urologue</Text>
                        </Pressable>
                        
                        <Pressable 
                            style={[styles.resultActionBtn, { backgroundColor: '#1E293B' }]}
                            onPress={() => navigation.navigate('TeleconsultationLauncher')}
                        >
                            <Ionicons name="videocam" size={18} color="#fff" />
                            <Text style={styles.resultActionText}>Téléconsulter</Text>
                        </Pressable>
                    </View>
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView 
                ref={scrollRef}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <View>
                        <Text style={styles.headerTitle}>Parcours Prostate</Text>
                        <Text style={styles.headerSub}>Prévention & Santé Masculine</Text>
                    </View>
                </View>

                {/* Result Hero Card */}
                {assessmentResult && <ResultCard result={assessmentResult} />}

                {/* Info Section moved to the top */}
                <View style={styles.heroSection}>
                    <LinearGradient
                        colors={['#3B82F6', '#1E40AF']}
                        style={styles.heroGradient}
                    >
                        <Ionicons name="shield-checkmark" size={60} color="#fff" style={{ opacity: 0.2, position: 'absolute', right: 20, top: 20 }} />
                        <Text style={styles.heroTitle}>Anticiper pour protéger</Text>
                        <Text style={styles.heroText}>
                            Ce bilan est principalement recommandé à partir de 40 ans, mais vous pouvez le faire pour mieux comprendre votre corps.
                        </Text>
                    </LinearGradient>
                </View>

                {/* Main Feature Cards Row 1 */}
                <View style={styles.featureCardsRow}>
                    <Pressable 
                        style={styles.featureCard}
                        onPress={() => navigation.navigate('ProstateAssessment')}
                    >
                        <LinearGradient colors={['#EFF6FF', '#DBEAFE']} style={styles.featureGradient}>
                            <View style={[styles.featureIconBox, { backgroundColor: '#3B82F6' }]}>
                                <Ionicons name="shield-checkmark" size={24} color="#fff" />
                            </View>
                            <Text style={styles.featureLabel}>Évaluer risque{"\n"}en 2 min</Text>
                        </LinearGradient>
                    </Pressable>

                    <Pressable 
                        style={styles.featureCard}
                        onPress={() => {
                            navigation.navigate('ProstateRecommendations');
                        }}
                    >
                        <LinearGradient colors={['#F0FDF4', '#DCFCE7']} style={styles.featureGradient}>
                            <View style={[styles.featureIconBox, { backgroundColor: '#10B981' }]}>
                                <Ionicons name="list" size={24} color="#fff" />
                            </View>
                            <Text style={styles.featureLabel}>Recommandation</Text>
                        </LinearGradient>
                    </Pressable>
                </View>

                {/* Main Feature Cards Row 2 */}
                <View style={[styles.featureCardsRow, { marginTop: -8 }]}>
                    <Pressable 
                        style={styles.featureCard}
                        onPress={() => {
                            navigation.navigate('ProstateTracking'); 
                        }}
                    >
                        <LinearGradient colors={['#F5F3FF', '#EDE9FE']} style={styles.featureGradient}>
                            <View style={[styles.featureIconBox, { backgroundColor: '#8B5CF6' }]}>
                                <Ionicons name="stats-chart" size={24} color="#fff" />
                            </View>
                            <Text style={styles.featureLabel}>Suivi et{"\n"}Évolution</Text>
                        </LinearGradient>
                    </Pressable>

                    <Pressable 
                        style={styles.featureCard}
                        onPress={() => {
                            navigation.navigate('ProstatePlan');
                        }}
                    >
                        <LinearGradient colors={['#FFF7ED', '#FFEDD5']} style={styles.featureGradient}>
                            <View style={[styles.featureIconBox, { backgroundColor: '#F59E0B' }]}>
                                <Ionicons name="calendar" size={24} color="#fff" />
                            </View>
                            <Text style={styles.featureLabel}>Plan{"\n"}7 jours</Text>
                        </LinearGradient>
                    </Pressable>
                </View>

            </ScrollView>

            <HealthTestReminder 
                visible={showReminder}
                onClose={() => setShowReminder(false)}
                onConfirm={() => {
                    setShowReminder(false);
                    navigation.navigate('Home', { triggerHealthTest: true });
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, gap: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 2 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B' },
    featureCardsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
    featureCard: { flex: 1, height: 120, borderRadius: 24, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    featureGradient: { flex: 1, padding: 16, justifyContent: 'center', alignItems: 'center', gap: 10 },
    featureIconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    featureLabel: { fontSize: 14, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
    assessmentBox: { paddingHorizontal: 20, marginBottom: 20 },
    assessmentGradient: { padding: 20, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 15, borderWidth: 1, borderColor: '#BBF7D0' },
    assessmentTitle: { fontSize: 18, fontWeight: '900', color: '#064E3B' },
    assessmentDesc: { fontSize: 13, color: '#065F46', marginTop: 4, marginBottom: 15, lineHeight: 18 },
    assessmentBtn: { backgroundColor: '#10B981', alignSelf: 'flex-start', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8, elevation: 2 },
    assessmentBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
    assessmentIconBox: { width: 64, height: 64, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 1 },
    heroSection: { paddingHorizontal: 20, marginBottom: 20 },
    heroGradient: { padding: 24, borderRadius: 24, overflow: 'hidden' },
    heroTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 8 },
    heroText: { fontSize: 14, color: 'rgba(255,255,255,0.9)', lineHeight: 20 },
    section: { paddingHorizontal: 20, gap: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
    adviceItem: { flexDirection: 'row', paddingVertical: 12, gap: 16 },
    iconCircle: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    adviceTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
    adviceContent: { fontSize: 14, color: '#64748B', lineHeight: 20 },
    ctaBox: { padding: 24, marginTop: 10 },
    mainCta: { backgroundColor: '#1E40AF', padding: 18, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, elevation: 4 },
    mainCtaText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    
    // Result Card Styles
    resultCardContainer: { marginHorizontal: 20, marginTop: 10, marginBottom: 20, padding: 20, borderRadius: 24, borderWidth: 1, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    resultCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    riskBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
    riskBadgeText: { color: '#fff', fontSize: 13, fontWeight: '900' },
    resultMessage: { fontSize: 15, fontWeight: '700', lineHeight: 22, marginBottom: 16 },
    resultActions: { gap: 10 },
    resultActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14, gap: 8 },
    resultActionText: { color: '#fff', fontSize: 14, fontWeight: '800' }
});
