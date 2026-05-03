import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const { width } = Dimensions.get('window');

export default function PreventionHomeScreen() {
    const navigation = useNavigation<any>();
    const [userGender, setUserGender] = useState<string | null>(null);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const savedProfile = await AsyncStorage.getItem('user_profile_local');
            if (savedProfile) {
                const data = JSON.parse(savedProfile);
                if (data && data.sexe) {
                    setUserGender(data.sexe);
                }
            }
        } catch (e) {
            console.error('Error loading profile in PreventionHome:', e);
        }
    };

    const CategoryCard = ({ title, subtitle, icon, colors, route, routeParams, badge, textColor = "#fff", iconColor = "#fff" }: any) => (
        <Pressable
            style={({ pressed }) => [
                styles.catCard,
                { transform: [{ scale: pressed ? 0.98 : 1 }] }
            ]}
            onPress={() => routeParams ? navigation.navigate(route, routeParams) : navigation.navigate(route)}
        >
            <LinearGradient
                colors={colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.catGradient}
            >
                <View style={styles.catContent}>
                    <View style={styles.catInfo}>
                        <View style={[styles.badge, textColor !== '#fff' && { backgroundColor: 'rgba(244,63,94,0.1)' }]}>
                            <Text style={[styles.badgeText, textColor !== '#fff' && { color: '#F43F5E' }]}>{badge}</Text>
                        </View>
                        <Text style={[styles.catTitle, { color: textColor }]}>{title}</Text>
                        <Text style={[styles.catSubtitle, { color: textColor !== '#fff' ? '#64748B' : 'rgba(255,255,255,0.9)' }]}>{subtitle}</Text>
                    </View>
                    <View style={[styles.catIconBox, textColor !== '#fff' && { backgroundColor: 'rgba(244,63,94,0.1)' }]}>
                        <Ionicons name={icon} size={40} color={textColor !== '#fff' ? '#F43F5E' : '#fff'} />
                    </View>
                </View>
            </LinearGradient>
        </Pressable>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Custom Header */}
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <View>
                        <Text style={styles.headerTitle}>Bouclier Santé</Text>
                        <Text style={styles.headerSub}>Anticiper pour mieux vivre</Text>
                    </View>
                    <View style={styles.healthScore}>
                        <Ionicons name="shield-checkmark" size={20} color="#10B981" />
                    </View>
                </View>

                {/* Hero Hub */}
                <View style={styles.hubContainer}>
                    <CategoryCard
                        title="Parcours HTA"
                        subtitle="Protection AVC & Risque (2 min)"
                        icon="heart"
                        colors={['#3B82F6', '#1E40AF']}
                        route="HTAPrevention"
                        badge="PARCOURS"
                    />

                    <CategoryCard
                        title="Parcours Diabète"
                        subtitle="Éviter complications & Risque (2 min)"
                        icon="medical"
                        colors={['#10B981', '#065F46']}
                        route="DiabetePrevention"
                        badge="PARCOURS"
                    />

                    <CategoryCard
                        title="Retour à l’Équilibre"
                        subtitle="Ramène ta tension ou ta glycémie à la normale"
                        icon="compass"
                        colors={['#0F172A', '#039790']}
                        route="EquilibreDashboard"
                        badge="PROGRAMME"
                    />

                    <CategoryCard
                        title="Évaluation Repas"
                        subtitle="Connaître la charge glycémique de son repas"
                        icon="restaurant"
                        colors={['#8B5CF6', '#5B21B6']}
                        route="MealEvaluation"
                        badge="NOUVEAU"
                    />

                    <CategoryCard
                        title="Besoin d'un psychologue"
                        subtitle="Prendre rendez-vous avec un spécialiste"
                        icon="heart-half"
                        colors={['#EC4899', '#BE185D']}
                        route="PsychologyAssessment"
                        badge="SOUTIEN"
                    />

                    {(userGender === 'Féminin' || userGender === 'Femme') && (
                        <CategoryCard
                            title="Cancer du sein"
                            subtitle="Dépistage et auto-palpation"
                            icon="ribbon"
                            colors={['#FFF1F2', '#FFE4E6']}
                            route="CancerDashboard"
                            badge="SANTÉ"
                            textColor="#1E293B"
                        />
                    )}

                    {(userGender === 'Masculin' || userGender === 'Homme') && (
                        <CategoryCard
                            title="Parcours Prostate"
                            subtitle="Dépistage et santé masculine"
                            icon="shield-checkmark"
                            colors={['#E0F2FE', '#BAE6FD']}
                            route="ProstatePrevention"
                            badge="SANTÉ"
                            textColor="#1E293B"
                        />
                    )}
                </View>



                {/* AI Tip */}
                <View style={styles.aiBox}>
                    <LinearGradient colors={['#F8FAFF', '#F1F5F9']} style={styles.aiGradient}>
                        <Ionicons name="sparkles" size={24} color="#6366F1" />
                        <Text style={styles.aiText}>
                            "80% des maladies cardiovasculaires et des cancers environnementaux sont évitables."
                        </Text>
                    </LinearGradient>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, gap: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 2 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B' },
    healthScore: { marginLeft: 'auto', width: 44, height: 44, borderRadius: 22, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' },
    hubContainer: { paddingHorizontal: 20, gap: 20, marginTop: 10 },
    catCard: { borderRadius: 24, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10 },
    catGradient: { padding: 24 },
    catContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    catInfo: { flex: 1 },
    badge: { backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginBottom: 8 },
    badgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
    catTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
    catSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 4 },
    catIconBox: { width: 60, height: 60, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    aiBox: { padding: 20, marginTop: 20 },
    aiGradient: { padding: 20, borderRadius: 20, flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    aiText: { flex: 1, fontSize: 14, color: '#475569', fontStyle: 'italic', lineHeight: 20 },

    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40 },
    modalTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
    modalSubtitle: { fontSize: 15, color: '#64748B', textAlign: 'center', marginBottom: 24, marginTop: 4 },
    modalOption: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 24, borderWidth: 1.5, backgroundColor: '#fff', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
    modalIconBox: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    modalOptionTitle: { fontSize: 17, fontWeight: '900', color: '#1E293B' },
    modalOptionDesc: { fontSize: 13, color: '#64748B', marginTop: 2 },
    modalCloseBtn: { marginTop: 24, padding: 16, alignItems: 'center' },
    modalCloseText: { fontSize: 16, fontWeight: '800', color: '#94A3B8' }
});
