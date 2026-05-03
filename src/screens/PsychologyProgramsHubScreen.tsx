import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function PsychologyProgramsHubScreen() {
    const navigation = useNavigation<any>();
    const [testDone, setTestDone] = useState(false);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            checkTestStatus();
        }, [])
    );

    const checkTestStatus = async () => {
        try {
            // const status = await AsyncStorage.getItem('vitalia_psychology_test_done');
            // setTestDone(status === 'true');
            setTestDone(true); // Bypassed for testing
        } catch (e) {
            console.error('Error checking psycho test status:', e);
        } finally {
            setLoading(false);
        }
    };

    const programs = [
        { 
            id: '7days', 
            label: 'Parcours 7 Jours', 
            sub: 'Régulation émotionnelle d\'urgence',  
            icon: 'leaf', 
            color: '#8B5CF6', 
            route: 'PsychologySevenDay' 
        },
        { 
            id: '14days', 
            label: 'Parcours 14 Jours', 
            sub: 'Restructuration cognitive — TCC', 
            icon: 'sunny', 
            color: '#6366F1', 
            route: 'PsychologyFourteenDay'
        },
        { 
            id: '30days', 
            label: 'Parcours 30 Jours', 
            sub: 'Résilience & bien-être durable — PERMA', 
            icon: 'heart', 
            color: '#4F46E5', 
            route: 'PsychologyThirtyDay'
        }
    ];

    const handleProgramPress = (item: any) => {
        if (!testDone) {
            Alert.alert(
                "Test requis",
                "Vous devez obligatoirement effectuer votre test psychologique avant de pouvoir activer un programme.",
                [
                    { text: "Faire le test maintenant", onPress: () => navigation.navigate('PsychologyAssessment') },
                    { text: "Plus tard", style: "cancel" }
                ]
            );
            return;
        }

        if (item.id !== '7days' && item.id !== '14days' && item.id !== '30days') {
            Alert.alert("Bientôt disponible", "Ce programme est en cours de développement.");
            return;
        }

        navigation.navigate(item.route);
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Santé Mentale</Text>
                        <Text style={styles.headerSub}>Programmes d'accompagnement</Text>
                    </View>
                </View>

                {/* Mandatory Note / Test Status Card */}
                <View style={styles.testSection}>
                    <LinearGradient
                        colors={testDone ? ['#10B981', '#059669'] : ['#F59E0B', '#D97706']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.testCard}
                    >
                        <View style={styles.testHeader}>
                            <View style={styles.testIconContainer}>
                                <Ionicons name={testDone ? "checkmark-circle" : "warning"} size={28} color="#FFFFFF" />
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                                <Text style={styles.testTitle}>
                                    {testDone ? "Évaluation effectuée" : "Test obligatoire requis"}
                                </Text>
                                <Text style={styles.testSub}>
                                    {testDone ? "Vos programmes sont maintenant activés." : "Indispensable pour personnaliser votre parcours."}
                                </Text>
                            </View>
                        </View>

                        <TouchableOpacity 
                            style={styles.testBtn}
                            onPress={() => navigation.navigate('PsychologyAssessment')}
                        >
                            <Text style={[styles.testBtnText, { color: testDone ? '#059669' : '#D97706' }]}>
                                {testDone ? "Refaire l'évaluation" : "Faire mon test maintenant"}
                            </Text>
                            <Ionicons name="arrow-forward" size={18} color={testDone ? '#059669' : '#D97706'} />
                        </TouchableOpacity>
                    </LinearGradient>

                    {!testDone && (
                        <View style={styles.warningNote}>
                            <Ionicons name="information-circle" size={16} color="#475569" />
                            <Text style={styles.warningNoteText}>
                                Les programmes de 7, 14 et 30 jours ne peuvent être activés qu'après validation de votre profil psychologique.
                            </Text>
                        </View>
                    )}
                </View>

                {/* Programs Grid */}
                <View style={styles.programsContainer}>
                    <Text style={styles.sectionTitle}>Choisissez votre durée</Text>
                    
                    {programs.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            activeOpacity={0.7}
                            onPress={() => handleProgramPress(item)}
                            style={[
                                styles.programCard,
                                !testDone && styles.programCardLocked
                            ]}
                        >
                            <View style={[styles.iconBox, { backgroundColor: item.color + '15' }]}>
                                <Ionicons name={item.icon as any} size={28} color={testDone ? item.color : '#94A3B8'} />
                            </View>
                            
                            <View style={{ flex: 1, marginLeft: 16 }}>
                                <Text style={[styles.programTitle, !testDone && styles.textLocked]}>{item.label}</Text>
                                <Text style={styles.programSub}>{item.sub}</Text>
                            </View>

                            {!testDone ? (
                                <View style={styles.lockIcon}>
                                    <Ionicons name="lock-closed" size={20} color="#94A3B8" />
                                </View>
                            ) : (
                                <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                            )}
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Bottom Disclaimer */}
                <View style={styles.disclaimer}>
                    <Text style={styles.disclaimerText}>
                        Nos programmes sont basés sur les approches TCC (Thérapies Cognitives et Comportementales) pour vous aider à mieux gérer l'anxiété et le stress au quotidien.
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, gap: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: "#FFFFFF", alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B' },

    testSection: { paddingHorizontal: 20, marginBottom: 30 },
    testCard: { borderRadius: 24, padding: 20, elevation: 0 },
    testHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    testIconContainer: { width: 50, height: 50, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    testTitle: { color: "#1a1a1a", fontSize: 18, fontWeight: '800' },
    testSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '500', marginTop: 2 },
    testBtn: { backgroundColor: "#1a1a1a", borderRadius: 14, paddingVertical: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    testBtnText: { fontSize: 15, fontWeight: '700', color: "#FFFFFF" },
    
    warningNote: { flexDirection: 'row', gap: 8, marginTop: 12, paddingHorizontal: 10 },
    warningNoteText: { flex: 1, fontSize: 12, color: '#475569', fontStyle: 'italic', lineHeight: 18 },

    programsContainer: { paddingHorizontal: 20 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 20 },
    programCard: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: "#FFFFFF", 
        borderRadius: 20, 
        padding: 18, 
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        elevation: 0
    },
    programCardLocked: {
        backgroundColor: '#F8FAFC',
        borderColor: '#E2E8F0',
        opacity: 0.8
    },
    iconBox: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    programTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    textLocked: { color: '#94A3B8' },
    programSub: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '600' },
    lockIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },

    disclaimer: { padding: 30, alignItems: 'center' },
    disclaimerText: { fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 20, fontStyle: 'italic' }
});
