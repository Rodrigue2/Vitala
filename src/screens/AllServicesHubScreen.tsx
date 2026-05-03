import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function AllServicesHubScreen() {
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
            console.error('Error loading profile in AllServicesHub:', e);
        }
    };

    const isMale = userGender?.toLowerCase() === 'homme' || userGender?.toLowerCase() === 'masculin' || userGender === 'M';

    const medicalFolderItems = [
        { id: 'kid', label: 'Vitalia Kid', sub: 'Suivi enfant', icon: 'happy', color: '#8B5CF6', route: 'Vaccin' },
        { id: 'antecedent', label: 'Antécédents', sub: 'Historique médical', icon: 'clipboard', color: '#F59E0B', route: 'Antecedent' },
        { id: 'docs', label: 'Vaccins et bilans', sub: 'Suivi santé', icon: 'document-text', color: '#039790', route: 'Traitement' },
        isMale 
            ? { id: 'alpha', label: 'Vitalité-Alpha', sub: 'Virilité & Performance', icon: 'flash', color: '#0284C7', route: 'AlphaVitality' }
            : { id: 'grossesse', label: 'Grossesse & Cycle', sub: 'Suivi de maternité', icon: 'woman', color: '#EC4899', route: 'Grossesse' },
    ];

    const preventionItems = [
        { id: 'hta', label: 'Parcours HTA', sub: 'Tension artérielle', icon: 'heart', color: '#3B82F6', route: 'HTAPrevention' },
        { id: 'diabete', label: 'Parcours Diabète', sub: 'Glycémie & Suivi', icon: 'medical', color: '#10B981', route: 'DiabetePrevention' },
        { id: 'psy', label: 'Soutien Psy', sub: 'Spécialistes & Tests', icon: 'heart-half', color: '#EC4899', route: 'PsychologyProgramsHub' },
        ...(isMale 
            ? [{ id: 'prostate', label: 'Parcours Prostate', sub: 'Santé masculine', icon: 'shield-checkmark', color: '#0284C7', route: 'ProstatePrevention' }]
            : [{ id: 'sein', label: 'Cancer du sein', sub: 'Dépistage & Suivi', icon: 'ribbon', color: '#EC4899', route: 'CancerDashboard' }]
        ),
        { id: 'repas', label: 'Évaluation Repas', sub: 'Charge glycémique', icon: 'restaurant', color: '#F97316', route: 'MealEvaluation' },
        { id: 'equilibre', label: 'Retour Équilibre', sub: 'Programme Coaching', icon: 'compass', color: '#0F172A', route: 'EquilibreDashboard' },
        { id: 'deprano', label: 'Test Drépano', sub: 'Compatibilité génétique', icon: 'water', color: '#B91C1C', route: 'Pass' },
        { id: 'risque', label: 'Risque maladie', sub: 'Triage & Évaluation', icon: 'alert-circle', color: '#DC2626', route: 'DiseaseRisk' },
    ];



    const ServiceCard = ({ item }: { item: any }) => (
        <TouchableOpacity
            key={item.id}
            style={[
                styles.gridItem,
                {
                    backgroundColor: '#FFFFFF',
                    shadowColor: '#94A3B8',
                    shadowOpacity: 0.18,
                    shadowRadius: 20,
                    shadowOffset: { width: 0, height: 12 },
                    borderWidth: 1,
                    borderColor: item.color + '25',
                    borderRadius: 28,
                    height: 155,
                    width: (width - 52) / 2,
                    elevation: 8
                }
            ]}
            onPress={() => item.route && navigation.navigate(item.route as any)}
        >
            <LinearGradient
                colors={['#FFFFFF', `${item.color}06`]}
                style={StyleSheet.absoluteFillObject}
            />
            <Ionicons
                name={item.icon as any}
                size={95}
                color={item.color}
                style={[
                    styles.gridWatermark,
                    {
                        right: -15,
                        bottom: 5,
                        opacity: 0.16,
                        transform: [{ rotate: '-15deg' }]
                    }
                ]}
            />
            <View style={[styles.gridContent, { padding: 18 }]}>
                <View style={[
                    styles.gridIconCircle,
                    { 
                        backgroundColor: item.color + '18',
                        width: 40, height: 40, borderRadius: 12,
                        borderWidth: 1, borderColor: item.color + '40',
                        justifyContent: 'center', alignItems: 'center'
                    }
                ]}>
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                </View>
                <View style={{ marginTop: 12 }}>
                    <Text style={styles.gridTitleText} numberOfLines={2}>{item.label}</Text>
                    <Text style={styles.gridSubtitleText} numberOfLines={1}>{item.sub}</Text>
                </View>
            </View>
            <Ionicons
                name="chevron-forward"
                size={14}
                color="#CBD5E1"
                style={styles.gridChevronRight}
            />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>Tous les Services</Text>
                    <Text style={styles.headerSub}>Répertoire complet de Vitalia</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Dossier Médical Section */}
                <View style={{ paddingHorizontal: 20 }}>
                    <View style={styles.sectionHeader}>
                        <View style={[styles.titleAccent, { backgroundColor: '#4F46E5' }]} />
                        <Text style={styles.sectionTitle}>DOSSIER MÉDICAL</Text>
                    </View>
                    <View style={styles.grid}>
                        {medicalFolderItems.map((item) => (
                            <ServiceCard key={item.id} item={item} />
                        ))}
                    </View>

                    {/* Prévention & Suivi Section */}
                    <View style={[styles.sectionHeader, { marginTop: 30 }]}>
                        <View style={[styles.titleAccent, { backgroundColor: '#10B981' }]} />
                        <Text style={styles.sectionTitle}>PRÉVENTION & SUIVI</Text>
                    </View>
                    <View style={styles.grid}>
                        {preventionItems.map((item) => (
                            <ServiceCard key={item.id} item={item} />
                        ))}
                    </View>
                </View>

                {/* Footer Info */}
                <View style={[styles.infoBox, { marginTop: 40 }]}>
                    <LinearGradient colors={['#F8FAFF', '#F1F5F9']} style={styles.infoGradient}>
                        <Ionicons name="shield-checkmark" size={24} color="#4F46E5" />
                        <Text style={styles.infoText}>
                            Tous vos services sont centralisés et sécurisés selon les normes médicales.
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

    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    titleAccent: { width: 4, height: 16, borderRadius: 2, marginRight: 8 },
    sectionTitle: { fontSize: 13, fontWeight: '800', color: '#475569', letterSpacing: 1 },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    gridItem: { overflow: 'hidden', position: 'relative' },
    gridWatermark: { position: 'absolute', zIndex: 0 },
    gridContent: { flex: 1, justifyContent: 'space-between', zIndex: 1 },
    gridIconCircle: {},
    gridTitleText: { color: '#0F172A', fontWeight: '900', fontSize: 16, marginBottom: 2 },
    gridSubtitleText: { color: '#64748B', fontSize: 11, fontWeight: '700' },
    gridChevronRight: { position: 'absolute', right: 18, top: 18, zIndex: 1, opacity: 0.6 },

    infoBox: { paddingHorizontal: 20 },
    infoGradient: { padding: 20, borderRadius: 20, flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    infoText: { flex: 1, fontSize: 14, color: '#475569', fontStyle: 'italic', lineHeight: 20 },
});
