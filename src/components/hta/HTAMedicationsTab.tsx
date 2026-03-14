import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { getHTAMedications, saveHTAMedication, removeHTAMedication, getHTAIntakeHistory, saveHTAIntake, getActiveDossierCode } from '../../services/database';

const HTA_MEDS_LIST = [
    { name: 'Cardiovalam', doses: ['5 mg', '10 mg'] },
    { name: 'Amlocard', doses: ['5 mg', '10 mg'] },
    { name: 'Norvasc', doses: ['5 mg', '10 mg'] },
    { name: 'Amlodipine Denk', doses: ['5 mg', '10 mg'] },
    { name: 'Tenox', doses: ['5 mg', '10 mg'] },
    { name: 'Adalat LP', doses: ['20 mg', '30 mg'] },
    { name: 'Lercadip', doses: ['10 mg', '20 mg'] },
    { name: 'Esidrex', doses: ['25 mg'] },
    { name: 'Fludex', doses: ['2,5 mg'] },
    { name: 'Natrilix LP', doses: ['1,5 mg'] },
    { name: 'Lasix', doses: ['20 mg', '40 mg'] },
    { name: 'Aldactone', doses: ['25 mg', '50 mg'] },
    { name: 'Moduretic', doses: ['5 mg/50 mg'] },
    { name: 'Renitec', doses: ['5 mg', '10 mg', '20 mg'] },
    { name: 'Coversyl', doses: ['4 mg', '8 mg'] },
    { name: 'Tritace', doses: ['2,5 mg', '5 mg', '10 mg'] },
    { name: 'Capoten', doses: ['25 mg', '50 mg'] },
    { name: 'Zestril', doses: ['5 mg', '10 mg', '20 mg'] },
    { name: 'Cozaar', doses: ['50 mg', '100 mg'] },
    { name: 'Hyzaar', doses: ['50/12,5 mg', '100/25 mg'] },
    { name: 'Diovan', doses: ['80 mg', '160 mg'] },
    { name: 'Exforge', doses: ['5/80 mg', '5/160 mg'] },
    { name: 'Micardis', doses: ['40 mg', '80 mg'] },
    { name: 'MicardisPlus', doses: ['40/12,5 mg', '80/25 mg'] },
    { name: 'Aprovel', doses: ['150 mg', '300 mg'] },
    { name: 'Atacand', doses: ['8 mg', '16 mg'] },
    { name: 'Olmetec', doses: ['20 mg', '40 mg'] },
    { name: 'Concor', doses: ['5 mg', '10 mg'] },
    { name: 'Tenormin', doses: ['50 mg', '100 mg'] },
    { name: 'Lopressor', doses: ['50 mg', '100 mg'] },
    { name: 'Seloken', doses: ['50 mg', '100 mg'] },
    { name: 'Coreg', doses: ['6,25 mg', '12,5 mg', '25 mg'] },
    { name: 'Nebilet', doses: ['5 mg'] },
    { name: 'Preterax', doses: ['4/1,25 mg', '8/2,5 mg'] },
    { name: 'Coveram', doses: ['5/4 mg', '10/8 mg'] },
    { name: 'CoAprovel', doses: ['150/12,5 mg', '300/25 mg'] },
    { name: 'Twynsta', doses: ['5/40 mg', '5/80 mg'] },
    { name: 'Exforge HCT', doses: ['5/160/12,5 mg'] },
];

export default function HTAMedicationsTab() {
    const navigation = useNavigation<any>();
    const isFocused = useIsFocused();

    const [medications, setMedications] = useState<any[]>([]);
    const [intakeHistory, setIntakeHistory] = useState<any[]>([]);

    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [selectedMed, setSelectedMed] = useState<{ name: string, doses: string[] } | null>(null);
    const [selectedDose, setSelectedDose] = useState<string | null>(null);

    useEffect(() => {
        if (isFocused) {
            loadData();
        }
    }, [isFocused]);

    const loadData = async () => {
        const dossierCode = await getActiveDossierCode();
        if (dossierCode) {
            const meds = await getHTAMedications(dossierCode);
            setMedications(meds.map(m => ({
                id: m.id,
                name: m.nom_medicament,
                dosage: m.dosage,
                freq: m.frequence,
                time: m.moment_prise
            })));

            const history = await getHTAIntakeHistory(dossierCode);
            setIntakeHistory(history);
        }
    };

    const getAdherenceForMed = (medId: number) => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const intakes = intakeHistory.filter(h => h.medId === medId && new Date(h.date) >= thirtyDaysAgo);
        const uniqueDays = new Set(intakes.map(h => new Date(h.date).toDateString())).size;
        return Math.min(100, Math.round((uniqueDays / 30) * 100));
    };

    const getGlobalAdherence = () => {
        if (medications.length === 0) return 0;
        const total = medications.reduce((sum, med) => sum + getAdherenceForMed(med.id), 0);
        return Math.round(total / medications.length);
    };

    const isTakenToday = (medId: number) => {
        const todayStr = new Date().toDateString();
        return intakeHistory.some(h => h.medId === medId && new Date(h.date).toDateString() === todayStr);
    };

    const handleRemoveMedication = (id: number) => {
        Alert.alert(
            "Supprimer",
            "Voulez-vous vraiment supprimer ce traitement de votre liste ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer", style: "destructive", onPress: async () => {
                        await removeHTAMedication(id);
                        loadData();
                    }
                }
            ]
        );
    };

    const handleLogIntake = async (id: number) => {
        const todayStr = new Date().toDateString();
        // Check if already logged today
        const alreadyLogged = intakeHistory.some(h => h.medId === id && new Date(h.date).toDateString() === todayStr);
        if (alreadyLogged) {
            Alert.alert("Déjà enregistré", "Vous avez déjà enregistré la prise de ce médicament aujourd'hui.");
            return;
        }

        await saveHTAIntake(id);
        Alert.alert("Prise enregistrée", "Votre prise a bien été notée pour aujourd'hui !");
        loadData();
    };

    const handleAddMedication = async () => {
        if (!selectedMed || !selectedDose) {
            Alert.alert("Erreur", "Veuillez sélectionner un médicament et sa dose.");
            return;
        }

        const dossierCode = await getActiveDossierCode();
        if (dossierCode) {
            await saveHTAMedication(dossierCode, selectedMed.name, selectedDose, '1 fois/j', 'Matin');
            loadData();
        }

        setIsAddModalVisible(false);
        setSelectedMed(null);
        setSelectedDose(null);
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

                <View style={styles.adherenceHero}>
                    <View style={styles.adherenceRing}>
                        <Text style={styles.adherenceHeroValue}>{getGlobalAdherence()}%</Text>
                        <Text style={styles.adherenceHeroLabel}>Adhérence</Text>
                    </View>
                    <Text style={styles.adherenceDesc}>
                        L'adhérence est calculée sur les 30 derniers jours pour vous offrir un suivi précis de vos prises.
                    </Text>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Traitements HTA</Text>
                    <Pressable
                        style={styles.addBtn}
                        onPress={() => setIsAddModalVisible(true)}
                    >
                        <Ionicons name="add" size={20} color="#fff" />
                        <Text style={styles.addBtnText}>Ajouter</Text>
                    </Pressable>
                </View>

                <View style={styles.medList}>
                    {medications.map(med => {
                        const taken = isTakenToday(med.id);
                        return (
                            <View key={med.id} style={styles.medCard}>
                                <View style={styles.medIconBox}>
                                    <Ionicons name="medical" size={24} color="#3B82F6" />
                                </View>

                                <View style={styles.medInfo}>
                                    <View style={styles.medHeaderRow}>
                                        <Text style={styles.medName} numberOfLines={1}>{med.name} <Text style={styles.medDosage}>{med.dosage}</Text></Text>
                                        <Pressable onPress={() => handleRemoveMedication(med.id)} style={styles.deleteIconBtn} hitSlop={10}>
                                            <Ionicons name="close" size={20} color="#94A3B8" />
                                        </Pressable>
                                    </View>
                                    <Text style={styles.medFreq}>{med.freq} • {med.time}</Text>

                                    <View style={styles.medActionRowBottom}>
                                        {taken ? (
                                            <View style={styles.takenPill}>
                                                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                                                <Text style={styles.takenPillText}>Pris</Text>
                                            </View>
                                        ) : (
                                            <Pressable style={styles.takeActionBtn} onPress={() => handleLogIntake(med.id)}>
                                                <Text style={styles.takeActionText}>Pris</Text>
                                            </Pressable>
                                        )}
                                    </View>
                                </View>
                            </View>
                        );
                    })}

                    {medications.length === 0 && (
                        <View style={styles.emptyState}>
                            <Ionicons name="medkit-outline" size={48} color="#CBD5E1" />
                            <Text style={styles.emptyText}>Aucun traitement enregistré.</Text>
                        </View>
                    )}
                </View>

                {/* Intake History Calendar List */}
                {intakeHistory.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="calendar" size={24} color="#6366F1" />
                            <Text style={styles.sectionTitle}>Historique des prises</Text>
                        </View>
                        <View style={styles.calendarCard}>
                            {intakeHistory.slice().reverse().map((log, index) => {
                                const medName = medications.find(m => m.id === log.medId)?.name || 'Médicament supprimé';
                                const d = new Date(log.date);
                                return (
                                    <View key={index.toString()} style={styles.logItem}>
                                        <View style={styles.logDateBox}>
                                            <Text style={styles.logDateDay}>{d.getDate()}</Text>
                                            <Text style={styles.logDateMonth}>{d.toLocaleString('fr-FR', { month: 'short' }).toUpperCase()}</Text>
                                        </View>
                                        <View style={styles.logDetails}>
                                            <Text style={styles.logMedName}>{medName}</Text>
                                            <Text style={styles.logTime}>{d.getHours().toString().padStart(2, '0')}:{d.getMinutes().toString().padStart(2, '0')}</Text>
                                        </View>
                                        <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                )}

            </ScrollView>

            <Modal visible={isAddModalVisible} animationType="slide" presentationStyle="pageSheet">
                <SafeAreaView style={styles.modalBg}>
                    <View style={styles.modalHeader}>
                        <Pressable onPress={() => { setIsAddModalVisible(false); setSelectedMed(null); setSelectedDose(null); }} style={styles.modalCloseBtn}>
                            <Ionicons name="close" size={24} color="#1E293B" />
                        </Pressable>
                        <Text style={styles.modalTitle}>Ajouter un Médicament HTA</Text>
                        <View style={{ width: 44 }} />
                    </View>

                    {!selectedMed ? (
                        <View style={styles.modalBody}>
                            <Text style={styles.modalDesc}>Sélectionnez votre traitement dans la liste ci-dessous :</Text>
                            <FlatList
                                data={HTA_MEDS_LIST}
                                keyExtractor={(item) => item.name}
                                showsVerticalScrollIndicator={false}
                                renderItem={({ item }) => (
                                    <Pressable
                                        style={styles.medPickerItem}
                                        onPress={() => setSelectedMed(item)}
                                    >
                                        <View style={styles.medPickerIcon}>
                                            <Ionicons name="medical" size={20} color="#3B82F6" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.medPickerName}>{item.name}</Text>
                                            <Text style={styles.medPickerDesc}>Doses dispos : {item.doses.length}</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                                    </Pressable>
                                )}
                                contentContainerStyle={{ paddingBottom: 40 }}
                            />
                        </View>
                    ) : (
                        <View style={styles.modalBody}>
                            <Pressable style={styles.backToMedsBtn} onPress={() => { setSelectedMed(null); setSelectedDose(null); }}>
                                <Ionicons name="arrow-back" size={20} color="#3B82F6" />
                                <Text style={styles.backToMedsText}>Retour à la liste</Text>
                            </Pressable>

                            <Text style={styles.selectedMedHero}>{selectedMed.name}</Text>
                            <Text style={styles.modalDesc}>Sélectionnez le dosage prescrit :</Text>

                            <ScrollView>
                                {selectedMed.doses.map((dose) => (
                                    <Pressable
                                        key={dose}
                                        style={[
                                            styles.doseItem,
                                            selectedDose === dose && styles.doseItemActive
                                        ]}
                                        onPress={() => setSelectedDose(dose)}
                                    >
                                        <View style={[
                                            styles.radioBtn,
                                            selectedDose === dose && styles.radioBtnActive
                                        ]}>
                                            {selectedDose === dose && <View style={styles.radioInner} />}
                                        </View>
                                        <Text style={[
                                            styles.doseText,
                                            selectedDose === dose && styles.doseTextActive
                                        ]}>{dose}</Text>
                                    </Pressable>
                                ))}
                            </ScrollView>

                            {selectedDose && (
                                <Pressable style={styles.confirmAddBtn} onPress={handleAddMedication}>
                                    <Text style={styles.confirmAddBtnText}>Ajouter {selectedMed.name} ({selectedDose})</Text>
                                </Pressable>
                            )}
                        </View>
                    )}
                </SafeAreaView>
            </Modal>

        </View >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1
    },
    adherenceHero: {
        backgroundColor: '#EFF6FF',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#DBEAFE'
    },
    adherenceRing: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#fff',
        borderWidth: 6,
        borderColor: '#3B82F6',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16
    },
    adherenceHeroValue: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1E40AF'
    },
    adherenceHeroLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#60A5FA',
        textTransform: 'uppercase'
    },
    adherenceDesc: {
        textAlign: 'center',
        color: '#1D4ED8',
        fontSize: 14,
        fontWeight: '600',
        lineHeight: 20
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#0F172A'
    },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#3B82F6',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 16,
        gap: 6
    },
    addBtnText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 13
    },
    medList: {
        gap: 12,
        marginBottom: 24
    },
    medCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2
    },
    medIconBox: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16
    },
    medInfo: {
        flex: 1
    },
    medName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0F172A'
    },
    medDosage: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B'
    },
    medFreq: {
        fontSize: 13,
        color: '#94A3B8',
        marginTop: 4,
        fontWeight: '600'
    },
    medAdherence: {
        alignItems: 'flex-end'
    },
    adherenceValue: {
        fontSize: 18,
        fontWeight: '900'
    },
    adherenceLabel: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '700',
        textTransform: 'uppercase'
    },
    reminderCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFBEB',
        padding: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#FEF3C7',
        gap: 16
    },
    reminderIconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FEF3C7',
        alignItems: 'center',
        justifyContent: 'center'
    },
    reminderTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#B45309',
        marginBottom: 4
    },
    reminderDesc: {
        fontSize: 13,
        color: '#D97706',
        lineHeight: 18
    },
    emptyState: {
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderStyle: 'dashed'
    },
    emptyText: {
        marginTop: 12,
        color: '#94A3B8',
        fontWeight: '600'
    },
    medHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2
    },
    deleteIconBtn: {
        padding: 4
    },
    medActionRowBottom: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 12
    },
    adherencePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
        gap: 4
    },
    adherencePillText: {
        fontSize: 10,
        fontWeight: '800'
    },
    takeActionBtn: {
        backgroundColor: '#3B82F6',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12
    },
    takeActionText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '800'
    },
    takenPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        gap: 4
    },
    takenPillText: {
        color: '#10B981',
        fontSize: 12,
        fontWeight: '800'
    },
    section: {
        marginBottom: 24
    },
    calendarCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    logItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9'
    },
    logDateBox: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        width: 48,
        height: 48,
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0'
    },
    logDateDay: {
        fontSize: 16,
        fontWeight: '900',
        color: '#0F172A'
    },
    logDateMonth: {
        fontSize: 10,
        fontWeight: '700',
        color: '#64748B'
    },
    logDetails: {
        flex: 1
    },
    logMedName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 4
    },
    logTime: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500'
    },
    modalBg: { flex: 1, backgroundColor: '#F8FAFC' },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    modalCloseBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    modalTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    modalBody: { flex: 1, padding: 24 },
    modalDesc: { fontSize: 14, color: '#64748B', marginBottom: 16, fontWeight: '500' },
    medPickerItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F1F5F9' },
    medPickerIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    medPickerName: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 2 },
    medPickerDesc: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
    backToMedsBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, paddingVertical: 8 },
    backToMedsText: { fontSize: 15, fontWeight: '700', color: '#3B82F6', marginLeft: 8 },
    selectedMedHero: { fontSize: 24, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
    doseItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    doseItemActive: { borderColor: '#3B82F6', backgroundColor: '#EFF6FF' },
    radioBtn: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    radioBtnActive: { borderColor: '#3B82F6' },
    radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#3B82F6' },
    doseText: { fontSize: 18, fontWeight: '600', color: '#475569' },
    doseTextActive: { color: '#1D4ED8', fontWeight: '800' },
    confirmAddBtn: { backgroundColor: '#3B82F6', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 24, marginBottom: 40 },
    confirmAddBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' }
});
