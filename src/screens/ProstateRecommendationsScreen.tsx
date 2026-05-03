import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROSTATE_MODULES, ProstateModule } from '../data/prostateModules';

export default function ProstateRecommendationsScreen() {
    const navigation = useNavigation<any>();
    const [selectedModules, setSelectedModules] = useState<ProstateModule[]>([]);
    const [result, setResult] = useState<any>(null);

    useEffect(() => {
        loadResult();
    }, []);

    const loadResult = async () => {
        try {
            const savedResult = await AsyncStorage.getItem('prostate_assessment_result');
            if (savedResult) {
                const data = JSON.parse(savedResult);
                setResult(data);
                
                const modules = PROSTATE_MODULES.filter(m => {
                    if (m.condition) return m.condition(data.score, data.responses);
                    if (data.riskLevel === 'Élevé' && m.categorie === 'alerte') return true;
                    if (data.riskLevel === 'Modéré' && m.categorie === 'surveillance') return true;
                    if (data.riskLevel === 'Faible' && m.categorie === 'prevention') return true;
                    return false;
                });
                
                const priorityOrder = { 'alerte': 0, 'surveillance': 1, 'prevention': 2 };
                const sorted = modules.sort((a, b) => priorityOrder[a.categorie] - priorityOrder[b.categorie]);
                setSelectedModules(sorted.slice(0, 3));
            } else {
                // Default modules if no test done
                setSelectedModules(PROSTATE_MODULES.filter(m => m.categorie === 'prevention').slice(0, 3));
            }
        } catch (e) {
            console.error('Error loading result:', e);
        }
    };

    const getRiskColor = (level: string) => {
        if (level === 'Élevé') return '#EF4444';
        if (level === 'Modéré') return '#F59E0B';
        return '#10B981';
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>Mes Conseils</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {result ? (
                    <View style={styles.resultSummary}>
                        <View style={[styles.riskIndicator, { backgroundColor: getRiskColor(result.riskLevel) + '15' }]}>
                            <Text style={[styles.riskText, { color: getRiskColor(result.riskLevel) }]}>
                                État : {result.riskLevel}
                            </Text>
                            <Text style={styles.dateText}>Dernier bilan : {new Date(result.date).toLocaleDateString()}</Text>
                        </View>
                    </View>
                ) : (
                    <View style={styles.noResultBox}>
                        <Ionicons name="information-circle-outline" size={40} color="#94A3B8" />
                        <Text style={styles.noResultText}>Aucun bilan récent trouvé. Voici quelques conseils généraux de prévention.</Text>
                    </View>
                )}

                <View style={styles.modulesList}>
                    {selectedModules.map((module) => (
                        <View key={module.id} style={styles.moduleCard}>
                            <View style={[styles.moduleHeader, { backgroundColor: module.color + '10' }]}>
                                <Ionicons name={module.icon as any} size={28} color={module.color} />
                                <Text style={[styles.moduleTitle, { color: module.color }]}>{module.titre}</Text>
                            </View>
                            <View style={styles.moduleBody}>
                                <Text style={styles.moduleDesc}>{module.message_court}</Text>
                                <Text style={styles.moduleDetails}>{module.details}</Text>
                                <View style={styles.actionsBox}>
                                    {module.actions.map((action, i) => (
                                        <View key={i} style={styles.actionItem}>
                                            <Ionicons name="checkmark-done" size={16} color="#10B981" />
                                            <Text style={styles.actionText}>{action}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        </View>
                    ))}
                </View>

                {!result && (
                    <Pressable 
                        style={styles.primaryBtn}
                        onPress={() => navigation.navigate('ProstateAssessment')}
                    >
                        <Text style={styles.primaryBtnText}>Faire mon bilan maintenant</Text>
                    </Pressable>
                )}

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Ces conseils sont donnés à titre indicatif et ne remplacent pas un avis médical.</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    backBtn: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginLeft: 10 },
    scrollContent: { padding: 20 },
    resultSummary: { marginBottom: 25 },
    riskIndicator: { padding: 16, borderRadius: 20, alignItems: 'center' },
    riskText: { fontSize: 18, fontWeight: '900', marginBottom: 4 },
    dateText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
    noResultBox: { padding: 20, alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, marginBottom: 25, borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed' },
    noResultText: { textAlign: 'center', color: '#64748B', marginTop: 10, lineHeight: 20 },
    modulesList: { gap: 20 },
    moduleCard: { backgroundColor: '#fff', borderRadius: 24, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    moduleHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
    moduleTitle: { fontSize: 18, fontWeight: '800' },
    moduleBody: { padding: 16 },
    moduleDesc: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 8 },
    moduleDetails: { fontSize: 14, color: '#64748B', lineHeight: 22, marginBottom: 15 },
    actionsBox: { gap: 10, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 16 },
    actionItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    actionText: { fontSize: 13, color: '#334155', fontWeight: '600', flex: 1 },
    primaryBtn: { backgroundColor: '#3B82F6', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 30 },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    footer: { marginTop: 40, paddingBottom: 20 },
    footerText: { textAlign: 'center', fontSize: 12, color: '#94A3B8', fontStyle: 'italic', lineHeight: 18 }
});
