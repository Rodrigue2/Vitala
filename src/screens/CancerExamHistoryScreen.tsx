import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getBreastExamHistory, BreastExamEntry } from '../services/database';

export default function CancerExamHistoryScreen() {
    const navigation = useNavigation<any>();
    const [history, setHistory] = useState<BreastExamEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedExam, setSelectedExam] = useState<BreastExamEntry | null>(null);
    const [isCompareVisible, setIsCompareVisible] = useState(false);

    useFocusEffect(
        React.useCallback(() => {
            const loadHistory = async () => {
                const data = await getBreastExamHistory(12);
                setHistory(data);
                setIsLoading(false);
            };
            loadHistory();
        }, [])
    );

    const formatDate = (dateString?: string) => {
        if (!dateString) return "Date inconnue";
        const d = new Date(dateString);
        return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const getStatusInfo = (score: number) => {
        if (score === 0) return { label: 'Normal', color: '#10B981', icon: 'checkmark-circle' as const };
        if (score < 5) return { label: 'À surveiller', color: '#F59E0B', icon: 'warning' as const };
        return { label: 'Consultation recommandée', color: '#EF4444', icon: 'alert-circle' as const };
    };

    // Label Helpers for Details
    const getIsNewLabel = (v: number) => {
        if (v === 1) return "Nouvelle (Moins d'un mois)";
        if (v === 2) return "Nouvelle (Plus d'un mois)";
        return "Ancienne / Aucune";
    };
    const getSymmetryLabel = (v: number) => v === 0 ? "Normale" : "Asymétrie détectée";
    const getConsistencyLabel = (v: number) => {
        if (v === 5) return "Dure / Irrégulière";
        if (v === 2) return "Molle / Kystique";
        return "Normale";
    };
    const getMobilityLabel = (v: number) => {
        if (v === 4) return "Fixée";
        if (v === 1) return "Mobile";
        return "Normale (Aucune)";
    };
    const getEvolutionLabel = (v: number) => {
        if (v === 3) return "Grossit (Aggravation)";
        if (v === 1) return "Diminue (Amélioration)";
        if (v === 0) return "Stable";
        return "Non applicable";
    };

    const parseDetails = (details?: string) => {
        if (!details) return null;
        try {
            return JSON.parse(details);
        } catch (e) {
            return null;
        }
    };

    const renderItem = ({ item }: { item: BreastExamEntry }) => {
        const status = getStatusInfo(item.score);

        return (
            <Pressable style={styles.historyCard} onPress={() => setSelectedExam(item)}>
                <View style={styles.cardHeader}>
                    <View style={styles.dateBadge}>
                        <Ionicons name="calendar-outline" size={16} color="#475569" />
                        <Text style={styles.dateText}>{formatDate(item.date_examen)}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: status.color + '15' }]}>
                        <Ionicons name={status.icon} size={14} color={status.color} />
                        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                    </View>
                </View>

                {item.notes ? (
                    <View style={styles.notesContainer}>
                        <Ionicons name="document-text-outline" size={16} color="#64748B" />
                        <Text style={styles.notesText} numberOfLines={2}>{item.notes}</Text>
                    </View>
                ) : null}

                {item.details ? (
                    <View style={styles.detailsHint}>
                        <Text style={styles.detailsHintText}>Voir les détails de l'examen</Text>
                        <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                    </View>
                ) : null}
            </Pressable>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </Pressable>
                <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.headerTitle}>Historique</Text>
                    <Text style={styles.headerSub}>Auto-palpations mammaires</Text>
                </View>
                <View style={{ width: 44 }} />
            </View>

            {isLoading ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptySub}>Chargement...</Text>
                </View>
            ) : history.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <View style={styles.emptyIconBg}>
                        <Ionicons name="document-text" size={48} color="#CBD5E1" />
                    </View>
                    <Text style={styles.emptyTitle}>Aucun historique</Text>
                    <Text style={styles.emptySub}>
                        Vos prochaines auto-palpations apparaîtront ici.
                    </Text>
                    <Pressable
                        style={styles.actionBtn}
                        onPress={() => {
                            navigation.goBack();
                            navigation.navigate('CancerPrevention');
                        }}
                    >
                        <LinearGradient
                            colors={['#F43F5E', '#BE123C']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.actionBtnGradient}
                        >
                            <Text style={styles.actionBtnText}>Faire une auto-palpation</Text>
                        </LinearGradient>
                    </Pressable>
                </View>
            ) : (
                <FlatList
                    data={history}
                    keyExtractor={(_, index) => index.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={() => (
                        history.length > 1 ? (
                            <Pressable style={styles.compareBtn} onPress={() => setIsCompareVisible(true)}>
                                <Ionicons name="stats-chart" size={20} color="#F43F5E" />
                                <Text style={styles.compareBtnText}>Comparer l'évolution (Derniers examens)</Text>
                            </Pressable>
                        ) : null
                    )}
                />
            )}

            {/* DETAIL MODAL */}
            {selectedExam && (
                <Modal visible={!!selectedExam} animationType="slide" transparent={true}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Détails de l'examen</Text>
                                <Pressable onPress={() => setSelectedExam(null)}>
                                    <Ionicons name="close" size={24} color="#64748B" />
                                </Pressable>
                            </View>
                            <Text style={styles.modalSubtitle}>Réalisé le {formatDate(selectedExam.date_examen)}</Text>

                            <ScrollView showsVerticalScrollIndicator={false}>
                                {(() => {
                                    const details = parseDetails(selectedExam.details);
                                    if (!details) {
                                        return <Text style={styles.noDetailsText}>Aucun détail enregistré pour cet examen (Ancienne version).</Text>;
                                    }

                                    const status = getStatusInfo(selectedExam.score);

                                    return (
                                        <View style={{ gap: 16 }}>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Score Global</Text>
                                                <Text style={[styles.detailValue, { color: status.color, fontWeight: '800' }]}>{selectedExam.score} ({status.label})</Text>
                                            </View>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Apparition</Text>
                                                <Text style={styles.detailValue}>{getIsNewLabel(details.isNew)}</Text>
                                            </View>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Symétrie</Text>
                                                <Text style={styles.detailValue}>{getSymmetryLabel(details.symmetry)}</Text>
                                            </View>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Consistance</Text>
                                                <Text style={styles.detailValue}>{getConsistencyLabel(details.consistency)}</Text>
                                            </View>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Mobilité</Text>
                                                <Text style={styles.detailValue}>{getMobilityLabel(details.mobility)}</Text>
                                            </View>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Évolution</Text>
                                                <Text style={styles.detailValue}>{getEvolutionLabel(details.evolution)}</Text>
                                            </View>
                                            <View style={styles.detailRow}>
                                                <Text style={styles.detailLabel}>Signes associés</Text>
                                                <Text style={styles.detailValue}>
                                                    {details.associatedSignsList?.length > 0 ? details.associatedSignsList.join(', ') : 'Aucun'}
                                                </Text>
                                            </View>

                                            {selectedExam.notes ? (
                                                <View style={styles.detailNotesBox}>
                                                    <Text style={styles.detailLabel}>Journal</Text>
                                                    <Text style={styles.detailNotesText}>{selectedExam.notes}</Text>
                                                </View>
                                            ) : null}
                                        </View>
                                    );
                                })()}
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            )}

            {/* COMPARE MODAL */}
            {isCompareVisible && (
                <Modal visible={isCompareVisible} animationType="slide" transparent={true}>
                    <View style={styles.modalOverlay}>
                        <View style={[styles.modalContent, { height: '80%' }]}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Comparatif des 5 derniers</Text>
                                <Pressable onPress={() => setIsCompareVisible(false)}>
                                    <Ionicons name="close" size={24} color="#64748B" />
                                </Pressable>
                            </View>

                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 16 }}>
                                <View style={styles.compareTable}>
                                    <View style={styles.compareColHeader}>
                                        <Text style={styles.compareRowLabel}>Critère</Text>
                                        <Text style={styles.compareRowLabel}>Score Total</Text>
                                        <Text style={styles.compareRowLabel}>Symétrie</Text>
                                        <Text style={styles.compareRowLabel}>Consistance</Text>
                                        <Text style={styles.compareRowLabel}>Mobilité</Text>
                                        <Text style={styles.compareRowLabel}>Évolution</Text>
                                    </View>

                                    {history.slice(0, 5).map((exam, i) => {
                                        const details = parseDetails(exam.details) || {};
                                        const status = getStatusInfo(exam.score);
                                        return (
                                            <View key={i} style={styles.compareCol}>
                                                <Text style={styles.compareDate}>{formatDate(exam.date_examen)}</Text>
                                                <Text style={[styles.compareValue, { color: status.color, fontWeight: '800' }]}>{exam.score}</Text>
                                                <Text style={styles.compareValue} numberOfLines={2}>{getSymmetryLabel(details.symmetry || 0)}</Text>
                                                <Text style={styles.compareValue} numberOfLines={2}>{getConsistencyLabel(details.consistency || 0)}</Text>
                                                <Text style={styles.compareValue} numberOfLines={2}>{getMobilityLabel(details.mobility || 0)}</Text>
                                                <Text style={styles.compareValue} numberOfLines={2}>{getEvolutionLabel(details.evolution || 0)}</Text>
                                            </View>
                                        );
                                    })}
                                </View>
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, paddingBottom: 12 },
    backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 13, color: '#64748B', fontWeight: '600', marginTop: 2 },

    listContainer: { padding: 24, paddingBottom: 40 },
    historyCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    dateBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
    dateText: { fontSize: 13, fontWeight: '700', color: '#475569' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
    statusText: { fontSize: 12, fontWeight: '800' },

    notesContainer: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    notesText: { flex: 1, fontSize: 14, color: '#475569', lineHeight: 20, fontStyle: 'italic' },

    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    emptyIconBg: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
    emptyTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginBottom: 8 },
    emptySub: { fontSize: 15, color: '#64748B', textAlign: 'center', lineHeight: 22, marginBottom: 32 },
    actionBtn: { width: '100%' },
    actionBtnGradient: { padding: 18, borderRadius: 16, alignItems: 'center' },
    actionBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

    detailsHint: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    detailsHintText: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },

    compareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFF1F2', padding: 16, borderRadius: 16, marginBottom: 20 },
    compareBtnText: { color: '#F43F5E', fontSize: 14, fontWeight: '800' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40, maxHeight: '90%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    modalTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B' },
    modalSubtitle: { fontSize: 14, color: '#64748B', marginBottom: 24 },
    noDetailsText: { fontSize: 15, color: '#64748B', fontStyle: 'italic', textAlign: 'center', marginTop: 20 },

    detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    detailLabel: { fontSize: 14, color: '#64748B', fontWeight: '600' },
    detailValue: { fontSize: 14, color: '#1E293B', fontWeight: '700', textAlign: 'right', flex: 1, marginLeft: 16 },
    detailNotesBox: { backgroundColor: '#F8FAFC', padding: 16, borderRadius: 16, marginTop: 12 },
    detailNotesText: { fontSize: 14, color: '#334155', marginTop: 8, lineHeight: 22, fontStyle: 'italic' },

    compareTable: { flexDirection: 'row', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, overflow: 'hidden' },
    compareColHeader: { width: 120, backgroundColor: '#F8FAFC', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
    compareCol: { width: 140, borderRightWidth: 1, borderRightColor: '#E2E8F0' },
    compareRowLabel: { padding: 12, fontSize: 12, color: '#64748B', fontWeight: '700', height: 60, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', textAlignVertical: 'center' },
    compareDate: { padding: 12, fontSize: 13, color: '#1E293B', fontWeight: '800', height: 60, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: '#F8FAFC', textAlign: 'center', textAlignVertical: 'center' },
    compareValue: { padding: 12, fontSize: 12, color: '#334155', fontWeight: '600', height: 60, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', textAlign: 'center', textAlignVertical: 'center' },
});
