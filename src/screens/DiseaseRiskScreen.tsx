import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function DiseaseRiskScreen() {
    const navigation = useNavigation<any>();
    const [userGender, setUserGender] = useState<string | null>(null);
    const [healthResults, setHealthResults] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [profileRaw, resultsRaw] = await Promise.all([
                AsyncStorage.getItem('user_profile_local'),
                AsyncStorage.getItem('vitalia_v2_results')
            ]);

            if (profileRaw) {
                const profile = JSON.parse(profileRaw);
                setUserGender(profile.sexe || profile.gender);
            }

            if (resultsRaw) {
                setHealthResults(JSON.parse(resultsRaw));
            }
        } catch (e) {
            console.error('Error loading data in DiseaseRiskScreen:', e);
        } finally {
            setLoading(false);
        }
    };

    const isMale = userGender?.toLowerCase() === 'homme' || userGender?.toLowerCase() === 'masculin' || userGender === 'M';
    
    // Logic for Risks
    const getCardioRisk = () => {
        if (!healthResults) return { level: 'Non évalué', color: '#94A3B8', icon: 'heart-outline' };
        const ageDelta = healthResults.age_delta || 0;
        if (ageDelta >= 8) return { level: 'Élevé', color: '#EF4444', icon: 'heart' };
        if (ageDelta >= 3) return { level: 'Modéré', color: '#F59E0B', icon: 'heart-half' };
        return { level: 'Faible', color: '#10B981', icon: 'heart' };
    };

    const getDiabeteRisk = () => {
        if (!healthResults) return { level: 'Non évalué', color: '#94A3B8', icon: 'water-outline' };
        // Findrisc logic
        const findriscModule = healthResults.modules?.find((m: any) => m.label && m.label.includes('FINDRISC'));
        const findriscText = findriscModule?.label || '';
        const scoreMatch = findriscText.match(/\d+/);
        const score = scoreMatch ? parseInt(scoreMatch[0]) : 0;
        
        if (score >= 15) return { level: 'Élevé', color: '#EF4444', icon: 'water' };
        if (score >= 7) return { level: 'Modéré', color: '#F59E0B', icon: 'water-outline' };
        return { level: 'Faible', color: '#10B981', icon: 'water' };
    };

    const cardio = getCardioRisk();
    const diabete = getDiabeteRisk();

    const specificRisk = isMale 
        ? { label: 'Risque Prostate', sub: 'Santé masculine', icon: 'bandage', color: '#0284C7', route: 'ProstatePrevention' }
        : { label: 'Risque Cancer du Sein', sub: 'Santé féminine', icon: 'woman', color: '#EC4899', route: 'CancerPrevention' };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>Risque maladie</Text>
                    <Text style={styles.headerSub}>Évaluation de vos risques santé</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
                {/* Risk Card: Cardiovasculaire */}
                <TouchableOpacity 
                    style={styles.riskCard}
                    onPress={() => navigation.navigate('HTAPrevention', { initialAction: 'framingham' })}
                >
                    <View style={[styles.iconCircle, { backgroundColor: cardio.color + '15' }]}>
                        <Ionicons name={cardio.icon as any} size={28} color={cardio.color} />
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardLabel}>Risque Cardiovasculaire</Text>
                        <Text style={styles.cardSub}>Basé sur l'âge de votre cœur et constantes</Text>
                        <View style={[styles.badge, { backgroundColor: cardio.color + '15' }]}>
                            <Text style={[styles.badgeText, { color: cardio.color }]}>{cardio.level}</Text>
                        </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>

                {/* Risk Card: Diabète */}
                <TouchableOpacity 
                    style={styles.riskCard}
                    onPress={() => navigation.navigate('DiabetePrevention', { initialAction: 'hba1c' })}
                >
                    <View style={[styles.iconCircle, { backgroundColor: diabete.color + '15' }]}>
                        <Ionicons name={diabete.icon as any} size={28} color={diabete.color} />
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardLabel}>Risque Diabète</Text>
                        <Text style={styles.cardSub}>Basé sur votre score FINDRISC</Text>
                        <View style={[styles.badge, { backgroundColor: diabete.color + '15' }]}>
                            <Text style={[styles.badgeText, { color: diabete.color }]}>{diabete.level}</Text>
                        </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>

                {/* Risk Card: Specific (Prostate/Breast) */}
                <TouchableOpacity 
                    style={styles.riskCard}
                    onPress={() => navigation.navigate(specificRisk.route as any, { initialAction: 'assessment' })}
                >
                    <View style={[styles.iconCircle, { backgroundColor: specificRisk.color + '15' }]}>
                        <Ionicons name={specificRisk.icon as any} size={28} color={specificRisk.color} />
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardLabel}>{specificRisk.label}</Text>
                        <Text style={styles.cardSub}>{specificRisk.sub}</Text>
                        <View style={[styles.badge, { backgroundColor: specificRisk.color + '20' }]}>
                            <Text style={[styles.badgeText, { color: specificRisk.color }]}>Voir les détails</Text>
                        </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>

                {/* Info Note */}
                <View style={styles.infoBox}>
                    <Ionicons name="information-circle-outline" size={20} color="#64748B" />
                    <Text style={styles.infoText}>
                        Ces évaluations sont basées sur vos réponses aux questionnaires. Elles ne remplacent pas un diagnostic clinique médical.
                    </Text>
                </View>

                {(cardio.level === 'Modéré' || cardio.level === 'Élevé') && (
                    <Pressable 
                        style={styles.premiumCard}
                        onPress={() => navigation.navigate('EquilibreDashboard')}
                    >
                        <LinearGradient
                            colors={cardio.level === 'Modéré' ? ['#F59E0B', '#D97706'] : ['#EF4444', '#DC2626']}
                            style={styles.premiumGradient}
                        >
                            <View style={styles.premiumHeader}>
                                <View style={styles.premiumIconWrap}>
                                    <Ionicons name="sparkles" size={18} color="#FFF" />
                                </View>
                                <Text style={styles.premiumTag}>RETOUR À L'ÉQUILIBRE</Text>
                            </View>
                            <Text style={styles.premiumText}>
                                Prends en mains ta tension artérielle et évite les complications telles que l'AVC en suivant notre programme équilibre
                            </Text>
                            <View style={styles.premiumBtn}>
                                <Text style={[styles.premiumBtnText, { color: cardio.level === 'Modéré' ? '#F59E0B' : '#EF4444' }]}>Commencer</Text>
                                <Ionicons name="arrow-forward" size={14} color={cardio.level === 'Modéré' ? '#F59E0B' : '#EF4444'} />
                            </View>
                        </LinearGradient>
                    </Pressable>
                )}

                {(diabete.level === 'Modéré' || diabete.level === 'Élevé') && (
                    <Pressable 
                        style={[styles.premiumCard, { marginTop: 12 }]}
                        onPress={() => navigation.navigate('EquilibreDashboard')}
                    >
                        <LinearGradient
                            colors={diabete.level === 'Modéré' ? ['#F59E0B', '#D97706'] : ['#EF4444', '#DC2626']}
                            style={styles.premiumGradient}
                        >
                            <View style={styles.premiumHeader}>
                                <View style={styles.premiumIconWrap}>
                                    <Ionicons name="sparkles" size={18} color="#FFF" />
                                </View>
                                <Text style={styles.premiumTag}>RETOUR À L'ÉQUILIBRE</Text>
                            </View>
                            <Text style={styles.premiumText}>
                                La régularisation du métabolisme est la première voie pour éviter le diabète avec notre programme équilibre
                            </Text>
                            <View style={styles.premiumBtn}>
                                <Text style={[styles.premiumBtnText, { color: diabete.level === 'Modéré' ? '#F59E0B' : '#EF4444' }]}>Commencer</Text>
                                <Ionicons name="arrow-forward" size={14} color={diabete.level === 'Modéré' ? '#F59E0B' : '#EF4444'} />
                            </View>
                        </LinearGradient>
                    </Pressable>
                )}
            </ScrollView>
        </SafeAreaView>


    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 2 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B' },

    riskCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#94A3B8',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3
    },
    iconCircle: {
        width: 56,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16
    },
    cardInfo: { flex: 1 },
    cardLabel: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginBottom: 4 },
    cardSub: { fontSize: 12, color: '#64748B', marginBottom: 10 },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 8
    },
    badgeText: { fontSize: 12, fontWeight: '800' },

    infoBox: {
        flexDirection: 'row',
        padding: 20,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
        gap: 12,
        marginTop: 10
    },
    infoText: { flex: 1, fontSize: 13, color: '#64748B', lineHeight: 18, fontStyle: 'italic' },
    premiumCard: {
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
    },
    premiumGradient: {
        padding: 20,
    },
    premiumHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 12,
    },
    premiumIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    premiumTag: {
        fontSize: 10,
        fontWeight: '900',
        color: 'rgba(255,255,255,0.8)',
        letterSpacing: 1.2,
    },
    premiumText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFF',
        lineHeight: 20,
        marginBottom: 16,
    },
    premiumBtn: {
        backgroundColor: '#FFF',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        alignSelf: 'flex-start',
    },
    premiumBtnText: {
        fontSize: 13,
        fontWeight: '900',
    }
});


