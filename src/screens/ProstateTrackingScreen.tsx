import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

interface HistoryEntry {
    score: number;
    riskLevel: 'Faible' | 'Modéré' | 'Élevé';
    date: string;
}

export default function ProstateTrackingScreen() {
    const navigation = useNavigation<any>();
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const saved = await AsyncStorage.getItem('prostate_assessment_history');
            if (saved) {
                setHistory(JSON.parse(saved));
            }
        } catch (e) {
            console.error('Error loading history:', e);
        } finally {
            setLoading(false);
        }
    };

    const getBarColor = (risk: string) => {
        switch (risk) {
            case 'Élevé': return '#EF4444';
            case 'Modéré': return '#F59E0B';
            default: return '#10B981';
        }
    };

    const maxScore = 35; // Maximum possible score in the test

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.headerTitle}>Suivi & Évolution</Text>
                    <Text style={styles.headerSub}>Historique des 20 derniers tests</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {history.length > 0 ? (
                    <>
                        <View style={styles.chartCard}>
                            <Text style={styles.chartTitle}>Évolution du risque</Text>
                            <View style={styles.chartContainer}>
                                <View style={styles.yAxis}>
                                    <Text style={styles.axisLabel}>Max</Text>
                                    <View style={{ flex: 1 }} />
                                    <Text style={styles.axisLabel}>Milieu</Text>
                                    <View style={{ flex: 1 }} />
                                    <Text style={styles.axisLabel}>Min</Text>
                                </View>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.barsScroll}>
                                    <View style={styles.barsContainer}>
                                        {/* Grid lines */}
                                        <View style={styles.gridLinesContainer}>
                                            <View style={styles.gridLine} />
                                            <View style={styles.gridLine} />
                                            <View style={styles.gridLine} />
                                        </View>
                                        
                                        {history.slice().reverse().map((entry, idx) => (
                                            <View key={idx} style={styles.barWrapper}>
                                                <View 
                                                    style={[
                                                        styles.bar, 
                                                        { 
                                                            height: `${Math.max(5, (entry.score / maxScore) * 100)}%`,
                                                            backgroundColor: getBarColor(entry.riskLevel)
                                                        }
                                                    ]} 
                                                />
                                                <Text style={styles.barLabel}>{idx + 1}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </ScrollView>
                            </View>
                            <View style={styles.legend}>
                                <View style={styles.legendItem}><View style={[styles.dot, {backgroundColor: '#10B981'}]} /><Text style={styles.legendText}>Faible</Text></View>
                                <View style={styles.legendItem}><View style={[styles.dot, {backgroundColor: '#F59E0B'}]} /><Text style={styles.legendText}>Modéré</Text></View>
                                <View style={styles.legendItem}><View style={[styles.dot, {backgroundColor: '#EF4444'}]} /><Text style={styles.legendText}>Élevé</Text></View>
                            </View>
                        </View>

                        <Text style={styles.sectionTitle}>Détails des tests</Text>
                        {history.map((entry, idx) => (
                            <View key={idx} style={styles.historyItem}>
                                <View style={[styles.riskIndicator, { backgroundColor: getBarColor(entry.riskLevel) }]} />
                                <View style={{ flex: 1 }}>
                                    <View style={styles.itemHeader}>
                                        <Text style={styles.itemDate}>
                                            {new Date(entry.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                        </Text>
                                        <Text style={styles.itemScore}>Score: {entry.score}</Text>
                                    </View>
                                    <Text style={[styles.itemRisk, { color: getBarColor(entry.riskLevel) }]}>
                                        Risque {entry.riskLevel}
                                    </Text>
                                </View>
                            </View>
                        ))}
                    </>
                ) : (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="analytics" size={80} color="#E2E8F0" />
                        <Text style={styles.emptyTitle}>Aucun historique disponible</Text>
                        <Text style={styles.emptyText}>Réalisez votre premier test pour commencer le suivi de votre évolution.</Text>
                        <TouchableOpacity 
                            style={styles.emptyBtn}
                            onPress={() => navigation.navigate('ProstateAssessment')}
                        >
                            <Text style={styles.emptyBtnText}>Évaluer mon risque</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B', fontWeight: '600' },
    
    chartCard: { margin: 20, backgroundColor: '#fff', padding: 20, borderRadius: 24, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10 },
    chartTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 20 },
    chartContainer: { flexDirection: 'row', height: 200, alignItems: 'flex-start' },
    yAxis: { width: 40, height: 180, justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 8 },
    axisLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '700' },
    barsScroll: { paddingRight: 20 },
    barsContainer: { height: 180, flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
    gridLinesContainer: { ...StyleSheet.absoluteFillObject, height: 180, justifyContent: 'space-between' },
    gridLine: { height: 1, backgroundColor: '#F1F5F9', width: '100%' },
    barWrapper: { alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' },
    bar: { width: 24, borderRadius: 6 },
    barLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },
    legend: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 24 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 12, color: '#64748B', fontWeight: '700' },
    
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginHorizontal: 20, marginBottom: 16 },
    historyItem: { marginHorizontal: 20, marginBottom: 12, backgroundColor: '#fff', padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 16, borderLeftWidth: 0, elevation: 1 },
    riskIndicator: { width: 4, height: '100%', borderRadius: 2 },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    itemDate: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    itemScore: { fontSize: 13, color: '#64748B', fontWeight: '700' },
    itemRisk: { fontSize: 14, fontWeight: '700' },
    
    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 60 },
    emptyTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B', marginTop: 20, marginBottom: 8 },
    emptyText: { fontSize: 15, color: '#64748B', textAlign: 'center', lineHeight: 22, marginBottom: 32 },
    emptyBtn: { backgroundColor: '#3B82F6', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 16, elevation: 2 },
    emptyBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' }
});
