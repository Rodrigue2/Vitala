import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const { width } = Dimensions.get('window');

export default function MedicalFolderHubScreen() {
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
            console.error('Error loading profile in MedicalFolderHub:', e);
        }
    };

    const isMale = userGender?.toLowerCase() === 'homme' || userGender?.toLowerCase() === 'masculin' || userGender === 'M';

    const menuItems = [
        isMale 
            ? { id: 'alpha', label: 'Vitalité-Alpha', sub: 'Virilité & Performance', icon: 'flash-outline', color: '#0284C7', route: 'AlphaVitality' }
            : { id: 'grossesse', label: 'Grossesse et Cycle', sub: 'Suivi de grossesse & cycle', icon: 'woman', color: '#EC4899', route: 'Grossesse' },
        { id: 'antecedent', label: 'Antécédent', sub: 'Suivi des antécédents', icon: 'clipboard', color: '#F59E0B', route: 'Antecedent' },
        { id: 'vaccin', label: 'Vitalia Kid', sub: 'Suivi enfant & carnet de santé', icon: 'happy', color: '#8B5CF6', route: 'Vaccin' },
        { id: 'traitement', label: 'Bilan & Vaccins', sub: 'Vaccin & suivi', icon: 'clipboard', color: '#039790', route: 'Traitement' },
        { id: 'risque', label: 'Risque maladie', sub: 'Évaluation des risques', icon: 'alert-circle', color: '#DC2626', route: 'DiseaseRisk' }
    ];




    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Custom Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.headerTitle}>Dossier Médical</Text>
                        <Text style={styles.headerSub}>Mes documents & antécédents</Text>
                    </View>
                    <View style={styles.folderIcon}>
                        <Ionicons name="folder-open" size={20} color="#4F46E5" />
                    </View>
                </View>

                {/* Grid - Exact replication of Home Grid style */}
                <View style={styles.grid}>
                    {menuItems.map((item) => (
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
                    ))}
                </View>

                {/* Info Box */}
                <View style={styles.infoBox}>
                    <LinearGradient colors={['#F8FAFF', '#F1F5F9']} style={styles.infoGradient}>
                        <Ionicons name="information-circle-outline" size={24} color="#4F46E5" />
                        <Text style={styles.infoText}>
                            Votre dossier médical est sécurisé et accessible à tout moment.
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
    folderIcon: { marginLeft: 'auto', width: 44, height: 44, borderRadius: 22, backgroundColor: '#E0E7FF', alignItems: 'center', justifyContent: 'center' },
    
    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 12, marginTop: 10 },
    gridItem: { overflow: 'hidden', position: 'relative' },
    gridWatermark: { position: 'absolute', zIndex: 0 },
    gridContent: { flex: 1, justifyContent: 'space-between', zIndex: 1 },
    gridIconCircle: {},
    gridTitleText: { color: '#0F172A', fontWeight: '900', fontSize: 16, marginBottom: 2 },
    gridSubtitleText: { color: '#64748B', fontSize: 11, fontWeight: '700' },
    gridChevronRight: { position: 'absolute', right: 18, top: 18, zIndex: 1, opacity: 0.6 },

    infoBox: { padding: 20, marginTop: 20 },
    infoGradient: { padding: 20, borderRadius: 20, flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    infoText: { flex: 1, fontSize: 14, color: '#475569', fontStyle: 'italic', lineHeight: 20 },
});
