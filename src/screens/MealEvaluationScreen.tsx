import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NonDiabeticFlow, DiabeticFlow, GlucoseLog, Moment } from '../components/diabetes/MealFlowComponents';
import { getPatientProfile, getDiabeteProfile, getGlucoseHistory, saveGlucoseLogFull } from '../services/database';
import HabitImpactModule from '../components/diabetes/HabitImpactModule';

const { width } = Dimensions.get('window');

export default function MealEvaluationScreen() {
    const navigation = useNavigation();
    const [logs, setLogs] = useState<GlucoseLog[]>([]);
    const [profile, setProfile] = useState<any>('none');
    const [userStats, setUserStats] = useState({ bmi: 22, findrisc: 5 });
    const [isHabitModalVisible, setIsHabitModalVisible] = useState(false);
    const [selectedMealType, setSelectedMealType] = useState<'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation'>('déjeuner');
    const [evalSource, setEvalSource] = useState<'prevention' | 'followup'>('prevention');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            // Use service functions instead of direct SQLite calls
            const history = await getGlucoseHistory(50);
            if (history) {
                setLogs(history.map(row => ({
                    ...row,
                    id: row.id || Math.random().toString(),
                    date: row.date_heure || new Date().toISOString(),
                    status: (row as any).statut || 'normal',
                    cg_totale: row.cg_totale || undefined,
                    score_stabilite: row.score_stabilite || undefined
                })) as GlucoseLog[]);
            }

            const userProfile = await getPatientProfile();
            const diabeteProfile = await getDiabeteProfile();

            if (userProfile) {
                // Calculate BMI: weight / (height/100)^2
                const heightM = userProfile.taille / 100;
                const bmi = heightM > 0 ? Math.round((userProfile.poids / (heightM * heightM)) * 10) / 10 : 22;

                setProfile(diabeteProfile || 'none');
                setUserStats({
                    bmi: bmi,
                    findrisc: 5 // Default for now as it's not directly in profile
                });
            }
        } catch (e) {
            console.log('Error loading data for MealEvaluationScreen', e);
        }
    };

    const handleOpenProgram = (type: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation', source: 'prevention' | 'followup' = 'prevention') => {
        setSelectedMealType(type);
        setEvalSource(source);
        setIsHabitModalVisible(true);
    };

    const handleSaveEvaluation = async (data: any) => {
        try {
            await saveGlucoseLogFull({
                ...data,
                moment: 'aleatoire' as Moment,
                space: evalSource
            });
            loadData(); // Refresh history
        } catch (e) {
            console.error('Error saving meal evaluation:', e);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </Pressable>
                <Text style={styles.headerTitle}>Évaluation Repas</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.introSection}>
                    <Text style={styles.introTitle}>Analysez l'impact de vos repas</Text>
                    <Text style={styles.introDesc}>
                        Découvrez comment vos choix alimentaires influencent votre stabilité glycémique.
                    </Text>
                </View>

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <View style={[styles.sectionIcon, { backgroundColor: '#EEF2FF' }]}>
                            <Ionicons name="leaf" size={20} color="#6366F1" />
                        </View>
                        <Text style={styles.sectionTitle}>Option 1 : Pour tous</Text>
                    </View>
                    <Text style={styles.sectionSubtitle}>Évaluer la charge glycémique (Non-diabétique)</Text>
                    <NonDiabeticFlow
                        logs={logs.filter(l => l.space === 'prevention')}
                        globalLogs={logs}
                        profile="none"
                        bmi={userStats.bmi}
                        findrisc={userStats.findrisc}
                        onOpenProgram={(type) => handleOpenProgram(type, 'prevention')}
                    />
                </View>

                <View style={[styles.section, { marginBottom: 40 }]}>
                    <View style={styles.sectionHeader}>
                        <View style={[styles.sectionIcon, { backgroundColor: '#ECFDF5' }]}>
                            <Ionicons name="medkit" size={20} color="#10B981" />
                        </View>
                        <Text style={styles.sectionTitle}>Option 2 : Pour diabétiques</Text>
                    </View>
                    <Text style={styles.sectionSubtitle}>
                        Notez d'abord votre glycémie <Text onPress={() => navigation.navigate('DiabetePrevention' as never)} style={{ color: '#EF4444', textDecorationLine: 'underline' }}>ici</Text>
                    </Text>
                    <DiabeticFlow
                        logs={logs.filter(l => l.space === 'followup' || !l.space)}
                        globalLogs={logs}
                        profile="t2d"
                        bmi={userStats.bmi}
                        findrisc={userStats.findrisc}
                        onOpenProgram={(type) => handleOpenProgram(type, 'followup')}
                        onNavigateToDiabetes={() => navigation.navigate('DiabetePrevention' as never)}
                    />
                </View>
            </ScrollView>

            <HabitImpactModule
                visible={isHabitModalVisible}
                mealType={selectedMealType}
                onClose={() => setIsHabitModalVisible(false)}
                onSave={handleSaveEvaluation}
                profile={profile === 'none' ? 'none' : 't2d'}
                bmi={userStats.bmi}
                findrisc={userStats.findrisc}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9'
    },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    content: { flex: 1, padding: 20 },
    introSection: { marginBottom: 24 },
    introTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
    introDesc: { fontSize: 15, color: '#64748B', lineHeight: 22, fontWeight: '600' },
    section: { marginBottom: 24, backgroundColor: '#FFF', padding: 20, borderRadius: 32, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
    sectionIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    sectionSubtitle: { fontSize: 14, color: '#64748B', fontWeight: '700', marginBottom: 20, marginLeft: 48 },
});
