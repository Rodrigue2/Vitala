import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getPatientProfile, updateMedicalProfile, saveWeightHistory, saveHTASymptoms, getHTASymptoms, HTASymptomLog, getHTALogs, HTALogEntry } from '../../services/database';
import { HTAProgramService } from '../../services/HTAProgramService';
import { HTAMaintenanceService, MaintenanceDayData } from '../../services/HTAMaintenanceService';
import HTAProgramDailyModal from './HTAProgramDailyModal';

export default function HTASuiviTab() {
    const [symptoms, setSymptoms] = useState<string[]>([]);
    const [history, setHistory] = useState<HTASymptomLog[]>([]);
    const [htaLogs, setHtaLogs] = useState<HTALogEntry[]>([]);
    const [weight, setWeight] = useState('');
    const [height, setHeight] = useState('');
    
    // 90 Day Program State
    const [programDay, setProgramDay] = useState(1);
    const [isDailyModalVisible, setIsDailyModalVisible] = useState(false);

    // Maintenance State
    const [isMaintenanceActive, setIsMaintenanceActive] = useState(false);
    const [maintenanceDay, setMaintenanceDay] = useState(1);
    const [cycleCount, setCycleCount] = useState(0);
    const [maintenanceContent, setMaintenanceContent] = useState<MaintenanceDayData | null>(null);

    useEffect(() => {
        loadProfile();
        loadHistory();
        loadProgramDay();
        loadMaintenanceState();
    }, []);

    const loadMaintenanceState = async () => {
        const active = await HTAMaintenanceService.isMaintenanceActive();
        setIsMaintenanceActive(active);
        if (active) {
            const mDay = await HTAMaintenanceService.getMaintenanceDay();
            const count = await HTAMaintenanceService.getCycleCount();
            setMaintenanceDay(mDay);
            setCycleCount(count);
            setMaintenanceContent(HTAMaintenanceService.getDayContent(mDay));
        }
    };

    const loadProgramDay = async () => {
        const day = await HTAProgramService.getCurrentDay();
        setProgramDay(day);
    };

    const handleResetProgram = () => {
        Alert.alert(
            "Recommencer le défi ?",
            "Êtes-vous sûr de vouloir reprendre à zéro ? Toute progression actuelle sera réinitialisée.",
            [
                { text: "Annuler", style: "cancel" },
                { 
                   text: "Recommencer", 
                   style: "destructive", 
                   onPress: async () => { 
                       await HTAProgramService.resetProgram(); 
                       await loadProgramDay(); 
                   } 
                }
            ]
        );
    };

    const loadProfile = async () => {
        const profile = await getPatientProfile();
        if (profile) {
            if (profile.poids) setWeight(profile.poids.toString());
            if (profile.taille) setHeight(profile.taille.toString());
        }
    };

    const loadHistory = async () => {
        const h = await getHTASymptoms();
        setHistory(h);

        const logs = await getHTALogs();
        // Get last 20, reversed so oldest is left, newest is right
        setHtaLogs(logs.slice(0, 20).reverse());
    };

    const handleSaveBmi = async () => {
        const p = parseFloat(weight.replace(',', '.'));
        const t = parseFloat(height.replace(',', '.'));

        if (!isNaN(p) && !isNaN(t) && p > 0 && t > 0) {
            await saveWeightHistory(p, 'hta_suivi');
            await updateMedicalProfile('taille', t);
        }
    };

    const commonSymptoms = [
        'Maux de tête',
        'Vertiges',
        'Troubles de la vue',
        'Bourdonnements d\'oreilles',
        'Saignements de nez',
        'Palpitations',
        'Fatigue anormale'
    ];

    const bmi = (parseFloat(weight) / Math.pow(parseFloat(height) / 100, 2)).toFixed(1);

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>


            {/* Trend Chart Section */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="trending-up" size={24} color="#EF4444" />
                    <Text style={styles.sectionTitle}>Repère de tendance</Text>
                </View>
                <View style={styles.card}>
                    <Text style={styles.desc}>Vos 20 dernières mesures systoliques.</Text>

                    <View style={styles.chartContainer}>
                        {/* Threshold Line at SYS 12.0 (Objectif TA 12/8) */}
                        <View style={[styles.thresholdLine, { top: '60%' }]} />
                        <Text style={[styles.thresholdText, { top: '52%' }]}>12.0 (Objectif)</Text>

                        <View style={styles.barsArea}>
                            {htaLogs.length === 0 ? (
                                <Text style={styles.emptyText}>Aucune mesure de tension enregistrée.</Text>
                            ) : (
                                htaLogs.map((log, i) => {
                                    // Map SYS 90-180 to 10%-100% height approx
                                    const sys = log.systolique || 120;
                                    const heightPct = Math.min(100, Math.max(10, ((sys - 80) / 100) * 100));
                                    const isOverThresh = sys > 120;
                                    return (
                                        <View key={log.id || i} style={styles.barWrapper}>
                                            <View style={[
                                                styles.bar,
                                                { height: `${heightPct}%`, backgroundColor: isOverThresh ? '#EF4444' : '#3B82F6' }
                                            ]} />
                                            <Text style={styles.barLabel}>{sys / 10}</Text>
                                        </View>
                                    );
                                })
                            )}
                        </View>
                    </View>
                </View>
            </View>

            {/* History Section */}
            {history.length > 0 && (
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="time" size={24} color="#6366F1" />
                        <Text style={styles.sectionTitle}>Historique des bilans</Text>
                    </View>
                    <View style={styles.card}>
                        {history.map((item, index) => (
                            <View key={item.id?.toString() || index.toString()} style={styles.historyItem}>
                                <Text style={styles.historyDate}>
                                    {new Date(item.date_heure).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </Text>
                                <Text style={styles.historySymptoms}>
                                    {item.symptomes.join(' • ')}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            <HTAProgramDailyModal
                visible={isDailyModalVisible}
                onClose={() => setIsDailyModalVisible(false)}
                onDayCompleted={(newDay) => {
                    if (isMaintenanceActive) {
                        loadMaintenanceState();
                    } else {
                        setProgramDay(newDay);
                    }
                    Alert.alert('Félicitations !', 'Vous avez terminé cette journée de suivi. Continuez vos efforts !');
                }}
            />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    section: {
        marginBottom: 24
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 12
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A'
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F1F5F9'
    },
    bmiRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center'
    },
    inputGroup: {
        flex: 1,
    },
    label: {
        fontSize: 12,
        fontWeight: '800',
        color: '#64748B',
        marginBottom: 6,
        textTransform: 'uppercase'
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        padding: 12,
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
        textAlign: 'center'
    },
    bmiDisplay: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#3B82F6'
    },
    bmiValue: {
        fontSize: 22,
        fontWeight: '900',
        color: '#1E40AF'
    },
    bmiLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#3B82F6'
    },
    desc: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 16,
        lineHeight: 20
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 20
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0'
    },
    chipActive: {
        backgroundColor: '#FFFBEB',
        borderColor: '#F59E0B'
    },
    chipText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#475569'
    },
    chipTextActive: {
        color: '#B45309',
        fontWeight: '800'
    },
    saveBtn: {
        backgroundColor: '#3B82F6',
        padding: 16,
        borderRadius: 16,
        alignItems: 'center'
    },
    saveBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800'
    },
    habitRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center'
    },
    habitTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0F172A'
    },
    habitDesc: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2
    },
    checkBtn: {
        padding: 4
    },
    divider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginVertical: 16
    },
    historyItem: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9'
    },
    historyDate: {
        fontSize: 12,
        fontWeight: '800',
        color: '#64748B',
        marginBottom: 4
    },
    historySymptoms: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0F172A',
        lineHeight: 20
    },
    chartContainer: {
        height: 180,
        marginTop: 16,
        position: 'relative'
    },
    thresholdLine: {
        position: 'absolute',
        top: '40%', // Roughly 135 mapping out of 80 to 180 total range (180-135=45 / 100)
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: '#EF4444',
        borderStyle: 'dashed',
        zIndex: 1
    },
    thresholdText: {
        position: 'absolute',
        top: '32%',
        right: 0,
        fontSize: 10,
        color: '#EF4444',
        fontWeight: 'bold'
    },
    barsArea: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        marginTop: 30,
        paddingBottom: 20
    },
    barWrapper: {
        alignItems: 'center',
        flex: 1
    },
    bar: {
        width: 10,
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
        backgroundColor: '#3B82F6',
        minHeight: 5
    },
    barLabel: {
        fontSize: 10,
        color: '#64748B',
        position: 'absolute',
        bottom: -20,
        fontWeight: '800'
    },
    emptyText: {
        fontSize: 14,
        color: '#94A3B8',
        textAlign: 'center',
        width: '100%',
        marginTop: 24,
        fontWeight: '600'
    }
});
