import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal, TextInput, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
    getHTALogs,
    saveHTALog,
    getHTAProfil,
    saveHTAProfil,
    HTALogEntry
} from '../services/database';
import { FraminghamService, FraminghamParams } from '../services/FraminghamService';

export default function HTAMesuresScreen({ onClose }: { onClose?: () => void }) {
    const navigation = useNavigation<any>();
    const [logs, setLogs] = useState<HTALogEntry[]>([]);
    const [status, setStatus] = useState('Normale');
    const [riskCategory, setRiskCategory] = useState<string | null>(null);

    // Modal state
    const [isLogModalVisible, setIsLogModalVisible] = useState(false);
    const [sys1, setSys1] = useState('');
    const [dia1, setDia1] = useState('');
    const [sys2, setSys2] = useState('');
    const [dia2, setDia2] = useState('');
    const [moment, setMoment] = useState<'Matin' | 'Soir'>('Matin');
    const [contexts, setContexts] = useState<string[]>([]);
    const [riskFactors, setRiskFactors] = useState<FraminghamParams>({
        age: 45,
        gender: 'male',
        totalCholesterol: 200,
        hdlCholesterol: 50,
        systolicBP: 120, // default
        isTreatedForBP: false,
        smoker: false,
        diabetic: false
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const sqlLogs = await getHTALogs();
        setLogs(sqlLogs);

        const savedProfil = await getHTAProfil();
        if (savedProfil) {
            setRiskCategory(savedProfil.category);
            setRiskFactors({ ...riskFactors, ...savedProfil.factors });
        }

        if (sqlLogs.length > 0) {
            updateClassification(sqlLogs[0].systolique, sqlLogs[0].diastolique);
        }
    };

    const saveBP = async () => {
        if (!sys1 || !dia1 || !sys2 || !dia2) {
            Alert.alert("Erreur", "Veuillez remplir les 2 prises (SYS et DIA).");
            return;
        }

        const avgSys = Math.round((parseInt(sys1) + parseInt(sys2)) / 2);
        const avgDia = Math.round((parseInt(dia1) + parseInt(dia2)) / 2);

        await saveHTALog({
            systolique: avgSys,
            diastolique: avgDia,
            moment: moment,
            measurements: JSON.stringify(contexts)
        });
        loadData();

        if (onClose) onClose();
        else navigation.goBack();

        setSys1(''); setDia1('');
        setSys2(''); setDia2('');
        setContexts([]);
        setIsLogModalVisible(false);
    };

    const updateClassification = (s: number, d: number) => {
        if (s >= 180 || d >= 110) setStatus('Urgence');
        else if (s >= 140 || d >= 90) setStatus('HTA suspecte');
        else if (s >= 120 || d >= 80) setStatus('Pré-HTA');
        else setStatus('Normale');
    };

    const getStatusColor = () => {
        switch (status) {
            case 'Urgence': return '#EF4444';
            case 'HTA suspecte': return '#F59E0B';
            case 'Pré-HTA': return '#3B82F6';
            case 'Normale': return '#10B981';
            default: return '#64748B';
        }
    };

    // Placeholder for 'advice' content
    const advice = {
        desc: "Votre tension artérielle est normale. Continuez vos bonnes habitudes !",
        color: "#10B981"
    };
    if (status === 'Urgence') {
        advice.desc = "Votre tension est très élevée. Consultez un médecin en urgence.";
        advice.color = "#EF4444";
    } else if (status === 'HTA suspecte') {
        advice.desc = "Votre tension est élevée. Il est recommandé de consulter un médecin.";
        advice.color = "#F59E0B";
    } else if (status === 'Pré-HTA') {
        advice.desc = "Votre tension est à surveiller. Parlez-en à votre médecin.";
        advice.color = "#3B82F6";
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => onClose ? onClose() : navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>Mesures TA</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>

                {/* Direct Measurement Entry Form */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Nouvelle Prise</Text>
                </View>
                <View style={styles.formCard}>
                    <View style={[styles.momentSelector, { marginBottom: 20 }]}>
                        <Pressable
                            style={[styles.momentBtn, moment === 'Matin' && styles.momentBtnActive]}
                            onPress={() => setMoment('Matin')}
                        >
                            <Ionicons name="sunny" size={20} color={moment === 'Matin' ? '#fff' : '#64748B'} />
                            <Text style={[styles.momentText, moment === 'Matin' && styles.momentTextActive]}>Matin</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.momentBtn, moment === 'Soir' && styles.momentBtnActive]}
                            onPress={() => setMoment('Soir')}
                        >
                            <Ionicons name="moon" size={20} color={moment === 'Soir' ? '#fff' : '#64748B'} />
                            <Text style={[styles.momentText, moment === 'Soir' && styles.momentTextActive]}>Soir</Text>
                        </Pressable>
                    </View>

                    <View style={styles.measurementRow}>
                        <Text style={styles.measureLabel}>Prise 1</Text>
                        <View style={styles.inputContainer}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>SYS</Text>
                                <TextInput
                                    style={[styles.bpInput, { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }]}
                                    placeholder="120"
                                    keyboardType="numeric"
                                    value={sys1}
                                    onChangeText={setSys1}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>DIA</Text>
                                <TextInput
                                    style={[styles.bpInput, { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }]}
                                    placeholder="80"
                                    keyboardType="numeric"
                                    value={dia1}
                                    onChangeText={setDia1}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.measurementRow}>
                        <Text style={styles.measureLabel}>Prise 2</Text>
                        <View style={styles.inputContainer}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>SYS</Text>
                                <TextInput
                                    style={[styles.bpInput, { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }]}
                                    placeholder="120"
                                    keyboardType="numeric"
                                    value={sys2}
                                    onChangeText={setSys2}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>DIA</Text>
                                <TextInput
                                    style={[styles.bpInput, { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }]}
                                    placeholder="80"
                                    keyboardType="numeric"
                                    value={dia2}
                                    onChangeText={setDia2}
                                />
                            </View>
                        </View>
                    </View>

                    <Text style={styles.measureLabel}>Contexte de la prise</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                        {['Repos', 'Stress', 'Sport', 'Médicament pris', 'Fatigue'].map(ctx => (
                            <Pressable
                                key={ctx}
                                style={[
                                    styles.contextChip,
                                    contexts.includes(ctx) && styles.contextChipActive
                                ]}
                                onPress={() => {
                                    if (contexts.includes(ctx)) setContexts(contexts.filter(c => c !== ctx));
                                    else setContexts([...contexts, ctx]);
                                }}
                            >
                                <Text style={[styles.contextText, contexts.includes(ctx) && styles.contextTextActive]}>{ctx}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <LinearGradient
                        colors={['#3B82F6', '#2563EB']}
                        style={[styles.saveBtn, { width: '100%', marginBottom: 0 }]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        <Pressable
                            onPress={saveBP}
                            style={{ width: '100%', alignItems: 'center', padding: 16 }}
                        >
                            <Text style={styles.saveBtnText}>Calculer & Sauver</Text>
                        </Pressable>
                    </LinearGradient>
                </View>

                {status !== 'Normale' && (
                    <View style={[styles.formCard, { marginTop: 0, paddingTop: 20 }]}>
                        <Text style={styles.adviceDesc}>{advice.desc}</Text>

                        <TouchableOpacity
                            style={[styles.rdvBtn, { backgroundColor: advice.color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 12, marginTop: 12, gap: 8 }]}
                            onPress={() => navigation.navigate('ConsultationCategorie', { category: 'cardiologue' })}
                        >
                            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Prendre RDV</Text>
                            <Ionicons name="arrow-forward" size={18} color="#fff" />
                        </TouchableOpacity>
                    </View>
                )}

                {/* History */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Historique (Moyennes)</Text>
                </View>

                <View style={styles.logList}>
                    {logs.slice(0, 5).map(log => {
                        const isHigh = log.systolique >= 140 || log.diastolique >= 90;
                        const statusColor = isHigh ? '#EF4444' : '#10B981';
                        return (
                            <View key={log.id} style={styles.logItem}>
                                <View style={styles.logDateTime}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Ionicons
                                            name={log.moment === 'Soir' ? 'moon' : 'sunny'}
                                            size={14}
                                            color={log.moment === 'Soir' ? '#6366F1' : '#F59E0B'}
                                        />
                                        <Text style={styles.logDate}>
                                            {log.date_heure ? new Date(log.date_heure).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '--'}
                                        </Text>
                                    </View>
                                    <Text style={styles.logTime}>
                                        {log.date_heure ? new Date(log.date_heure).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                                    </Text>
                                </View>
                                <View style={styles.logValues}>
                                    <Text style={styles.logSys}>{log.systolique}</Text>
                                    <Text style={styles.logDia}>/{log.diastolique}</Text>
                                    <Text style={styles.unit}> mmHg</Text>
                                </View>
                                <View style={[styles.logStatus, { backgroundColor: statusColor + '15' }]}>
                                    <Text style={[styles.logStatusText, { color: statusColor }]}>
                                        {isHigh ? 'Élevée' : 'Normale'}
                                    </Text>
                                </View>
                            </View>
                        );
                    })}
                    {logs.length === 0 && (
                        <Text style={styles.emptyText}>Aucune mesure enregistrée.</Text>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    heroContainer: { paddingHorizontal: 24, paddingBottom: 24 },
    heroCard: { borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8, borderWidth: 1, borderColor: '#F1F5F9' },
    statusIndicator: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 6, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 },
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    heroLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: 1 },
    statusValue: { fontSize: 24, fontWeight: '900', marginTop: 4 },
    lastBP: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    lastBPLabel: { fontSize: 14, color: '#64748B', fontWeight: '600' },
    lastBPValue: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    unit: { fontSize: 14, fontWeight: '600', color: '#94A3B8' },
    sectionHeader: { paddingHorizontal: 24, marginBottom: 12 },
    sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    formCard: { backgroundColor: '#fff', marginHorizontal: 24, padding: 20, borderRadius: 24, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    momentSelector: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 16, padding: 4 },
    momentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12 },
    momentBtnActive: { backgroundColor: '#3B82F6', shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    momentText: { fontSize: 15, fontWeight: '700', color: '#64748B' },
    momentTextActive: { color: '#fff' },
    measurementRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 16 },
    measureLabel: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    inputContainer: { flex: 1, flexDirection: 'row', gap: 12 },
    inputGroup: { flex: 1 },
    inputLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 6, textTransform: 'uppercase' },
    bpInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 16, fontSize: 24, fontWeight: '900', color: '#0F172A', textAlign: 'center' },
    adviceDesc: { fontSize: 15, color: '#475569', textAlign: 'center', marginBottom: 10 }, // Added style
    actionLabel: { fontSize: 15, fontWeight: '800', color: '#0F172A', textAlign: 'center' }, // Added style
    rdvBtn: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 }, // Added style
    contextChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
    contextChipActive: { backgroundColor: '#EFF6FF', borderColor: '#3B82F6' },
    contextText: { fontSize: 13, fontWeight: '600', color: '#475569' },
    contextTextActive: { color: '#2563EB', fontWeight: '800' },
    saveBtn: { backgroundColor: '#3B82F6', padding: 0, borderRadius: 16, alignItems: 'center', overflow: 'hidden' }, // Modified padding to 0 and added overflow
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    logList: { paddingHorizontal: 24, gap: 12 },
    logItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    logDateTime: { width: 80, borderRightWidth: 1, borderRightColor: '#F1F5F9', paddingRight: 12 },
    logDate: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
    logTime: { fontSize: 12, color: '#64748B', marginTop: 4 },
    logValues: { flex: 1, flexDirection: 'row', alignItems: 'baseline', paddingLeft: 16 },
    logSys: { fontSize: 22, fontWeight: '900', color: '#0F172A' },
    logDia: { fontSize: 18, fontWeight: '700', color: '#64748B' },
    logStatus: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    logStatusText: { fontSize: 12, fontWeight: '800' },
    emptyText: { textAlign: 'center', color: '#94A3B8', marginTop: 20, fontStyle: 'italic' }
});
