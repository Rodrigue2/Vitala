import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, Alert, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getPatientProfile } from '../../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

interface GlucoseModuleProps {
    profile: 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';
    hba1c?: number | null;
    hba1cStatus?: 'normal' | 'prediabete' | 'diabete' | null;
    onOpenHistory?: () => void;
    onClose: () => void;
    onLogAdded: (val: number | null, moment: any, extra?: {
        activity?: boolean,
        medication?: boolean,
        symptoms?: string,
        sommeil?: string,
        type_repas?: string,
        niveau_energie?: string,
        imc?: number,
        portion?: string,
        boisson?: string,
        boisson_taille?: string,
        activite_apres_repas?: string,
        heure_repas?: string,
        score_findrisc?: number,
        est_prediabete?: boolean,
        cg_totale?: number,
        score_stabilite?: number
    }) => Promise<void>;
}

export default function GlucoseModule({ profile, hba1c, hba1cStatus, onOpenHistory, onClose, onLogAdded }: GlucoseModuleProps) {
    const isDiabetic = profile !== 'none';

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Pressable onPress={onClose} style={styles.backBtn}>
                    <Ionicons name="close" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>{isDiabetic ? "Noter mes glycémies" : "Noter ma glycémie"}</Text>
                <View style={{ width: 44 }} />
            </View>

            {isDiabetic ? (
                <DiabeticFlow
                    onClose={onClose}
                    onLogAdded={onLogAdded}
                    hba1c={hba1c}
                    hba1cStatus={hba1cStatus}
                    onOpenHistory={onOpenHistory}
                />
            ) : (
                <NonDiabeticFlow
                    onClose={onClose}
                    onLogAdded={onLogAdded}
                    hba1c={hba1c}
                    hba1cStatus={hba1cStatus}
                    onOpenHistory={onOpenHistory}
                />
            )}
        </SafeAreaView>
    );
}

const DiabeticFlow = ({ onClose, onLogAdded, hba1c, hba1cStatus, onOpenHistory }: {
    onClose: () => void,
    onLogAdded: GlucoseModuleProps['onLogAdded'],
    hba1c?: number | null,
    hba1cStatus?: 'normal' | 'prediabete' | 'diabete' | null,
    onOpenHistory?: () => void,
}) => {
    const [value, setValue] = useState('');
    const [moment, setMoment] = useState('À jeun');
    const [repasType, setRepasType] = useState('Équilibré');
    const [activite, setActivite] = useState('Repos');

    const moments = ["À jeun", "Avant repas", "Après repas", "Effort", "Nuit"];
    const repasOptions = ["Libre", "Équilibré", "Glucidique", "Léger"];
    const activiteOptions = ["Repos", "Marche", "Sport"];

    const handleValueChange = (text: string) => {
        // Auto-format: if user types "12", it becomes "1.2"
        let formatted = text.replace(/[^0-9]/g, '');
        if (formatted.length > 1) {
            formatted = formatted.charAt(0) + '.' + formatted.substring(1);
        }
        if (formatted.length > 4) formatted = formatted.substring(0, 4);
        setValue(formatted);
    };

    const handleSave = async () => {
        if (!value) return;
        const val = parseFloat(value.replace(',', '.'));

        // Map UI names to internal Moment types
        const momentMap: { [key: string]: any } = {
            "À jeun": 'jeun',
            "Avant repas": 'avant_repas',
            "Après repas": 'apres_repas_2h',
            "Effort": 'aleatoire',
            "Nuit": 'coucher'
        };

        await onLogAdded(val, momentMap[moment] || 'aleatoire', {
            type_repas: moment === "Après repas" ? repasType : undefined,
            activite_apres_repas: moment === "Après repas" ? activite : undefined
        });
        onClose();
    };

    return (
        <ScrollView contentContainerStyle={styles.flowContainer}>
            <View style={styles.syncCard}>
                <LinearGradient colors={['#EFF6FF', '#DBEAFE']} style={styles.syncGradient}>
                    <Ionicons name="bluetooth" size={32} color="#2563EB" />
                    <View style={{ flex: 1, marginLeft: 16 }}>
                        <Text style={styles.syncTitle}>Synchronisation Capteur</Text>
                        <Text style={styles.syncDesc}>Récupérez vos données CGM (FreeStyle Libre) via NFC/Bluetooth.</Text>
                    </View>
                    <Pressable style={styles.syncBtn}>
                        <Text style={styles.syncBtnText}>Scanner</Text>
                    </Pressable>
                </LinearGradient>
            </View>

            <View style={styles.inputFrame}>
                <Text style={styles.miniLabel}>Saisie manuelle (g/L)</Text>
                <TextInput
                    style={styles.mainInput}
                    placeholder="1.20"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={handleValueChange}
                />
            </View>

            <View style={styles.momentGrid}>
                {moments.map(m => (
                    <Pressable
                        key={m}
                        onPress={() => setMoment(m)}
                        style={[styles.momentChip, moment === m && styles.momentChipActive]}
                    >
                        <Text style={[styles.momentText, moment === m && styles.momentTextActive]}>{m}</Text>
                    </Pressable>
                ))}
            </View>

            {
                moment === "Après repas" && (
                    <View style={{ marginBottom: 24 }}>
                        <Text style={styles.miniLabel}>Nature du repas</Text>
                        <View style={styles.momentGrid}>
                            {repasOptions.map(r => (
                                <Pressable
                                    key={r}
                                    onPress={() => setRepasType(r)}
                                    style={[styles.momentChip, repasType === r && styles.momentChipActive]}
                                >
                                    <Text style={[styles.momentText, repasType === r && styles.momentTextActive]}>{r}</Text>
                                </Pressable>
                            ))}
                        </View>

                        <Text style={styles.miniLabel}>Activité après repas</Text>
                        <View style={styles.momentGrid}>
                            {activiteOptions.map(a => (
                                <Pressable
                                    key={a}
                                    onPress={() => setActivite(a)}
                                    style={[styles.momentChip, activite === a && styles.momentChipActive]}
                                >
                                    <Text style={[styles.momentText, activite === a && styles.momentTextActive]}>{a}</Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>
                )
            }


            <Pressable style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Valider la glycémie</Text>
            </Pressable>

            {/* HbA1c Estimation Card */}
            <LinearGradient
                colors={!hba1c ? ['#F8FAFF', '#EEF2FF'] : hba1cStatus === 'normal' ? ['#F0FDF4', '#DCFCE7'] : hba1cStatus === 'prediabete' ? ['#FFFBEB', '#FEF3C7'] : ['#FEF2F2', '#FEE2E2']}
                style={styles.hba1cCard}
            >
                <View style={styles.hba1cHeader}>
                    <View style={{ backgroundColor: !hba1c ? '#E0E7FF' : hba1cStatus === 'normal' ? '#DCFCE7' : hba1cStatus === 'prediabete' ? '#FEF3C7' : '#FEE2E2', padding: 10, borderRadius: 14 }}>
                        <Ionicons
                            name={!hba1c ? 'analytics' : hba1cStatus === 'normal' ? 'checkmark-circle' : hba1cStatus === 'prediabete' ? 'warning' : 'alert-circle'}
                            size={24}
                            color={!hba1c ? '#6366F1' : hba1cStatus === 'normal' ? '#10B981' : hba1cStatus === 'prediabete' ? '#F59E0B' : '#EF4444'}
                        />
                    </View>
                    <Text style={styles.hba1cTitle}>Estimation HbA1c</Text>
                </View>

                {!hba1c ? (
                    <View style={styles.hba1cBody}>
                        <Text style={[styles.hba1cValue, { color: '#94A3B8', fontSize: 24 }]}>Calcul en cours...</Text>
                        <Text style={styles.hba1cLabel}>Ajoutez vos premières mesures</Text>
                    </View>
                ) : (
                    <View style={styles.hba1cBody}>
                        <Text style={[styles.hba1cValue, { color: hba1cStatus === 'normal' ? '#059669' : hba1cStatus === 'prediabete' ? '#D97706' : '#DC2626' }]}>
                            {hba1c}%
                        </Text>
                        <View style={[styles.hba1cStatusBadge, { backgroundColor: (hba1cStatus === 'normal' ? '#10B981' : hba1cStatus === 'prediabete' ? '#F59E0B' : '#EF4444') + '20', marginTop: 8 }]}>
                            <Text style={[styles.hba1cStatusText, { color: hba1cStatus === 'normal' ? '#059669' : hba1cStatus === 'prediabete' ? '#D97706' : '#DC2626' }]}>
                                {hba1cStatus === 'normal' ? 'SANTÉ PARFAITE' : hba1cStatus === 'prediabete' ? 'VIGILANCE REQUISE' : 'SUIVI MÉDICAL IMPÉRATIF'}
                            </Text>
                        </View>
                    </View>
                )}
                <Text style={styles.hba1cNote}>
                    {!hba1c ? 'Mise à jour automatique' : `Basé sur l'historique des 90 derniers jours`}
                </Text>
            </LinearGradient>

            <View style={styles.hba1cActions}>
                <Pressable style={styles.hba1cBtn} onPress={onOpenHistory}>
                    <Ionicons name="list" size={18} color="#6366F1" />
                    <Text style={styles.hba1cBtnText}>Historique</Text>
                </Pressable>
            </View>
        </ScrollView>
    );
};

const NonDiabeticFlow = ({ onClose, onLogAdded, hba1c, hba1cStatus, onOpenHistory }: {
    onClose: () => void,
    onLogAdded: GlucoseModuleProps['onLogAdded'],
    hba1c?: number | null,
    hba1cStatus?: 'normal' | 'prediabete' | 'diabete' | null,
    onOpenHistory?: () => void,
}) => {
    const [glucoseValue, setGlucoseValue] = useState('');
    const [bmi, setBmi] = useState<number | null>(null);
    const [glucoseMoment, setGlucoseMoment] = useState<'À jeun' | 'Après repas'>('À jeun');

    React.useEffect(() => {
        const fetchProfile = async () => {
            const profile = await getPatientProfile();
            if (profile && profile.poids && profile.taille) {
                const heightM = profile.taille / 100;
                const calculatedBmi = profile.poids / (heightM * heightM);
                setBmi(Math.round(calculatedBmi * 10) / 10);
            }
        };
        fetchProfile();
    }, []);

    const handleGlucoseChange = (text: string) => {
        let formatted = text.replace(/[^0-9]/g, '');
        if (formatted.length > 1) {
            formatted = formatted.charAt(0) + '.' + formatted.substring(1);
        }
        if (formatted.length > 4) formatted = formatted.substring(0, 4);
        setGlucoseValue(formatted);
    };


    const handleGlucoseSave = async () => {
        if (!glucoseValue) return;
        const val = parseFloat(glucoseValue.replace(',', '.'));
        const mom = glucoseMoment === 'À jeun' ? 'jeun' : 'apres_repas_2h';
        await onLogAdded(val, mom);
        onClose();
    };

    return (
        <ScrollView contentContainerStyle={styles.flowContainer}>
            <View style={styles.infoCard}>
                <Ionicons name="information-circle" size={24} color="#10B981" />
                <Text style={styles.infoText}>
                    Journal de bord métabolique. La prévention active commence par l'observation.
                </Text>
            </View>

            {/* 1. Glycémie moved to TOP */}
            <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Glycémie</Text>
            <View style={styles.momentGrid}>
                {['À jeun', 'Après repas'].map(m => (
                    <Pressable
                        key={m}
                        onPress={() => setGlucoseMoment(m as any)}
                        style={[styles.momentChip, glucoseMoment === m && styles.momentChipActive]}
                    >
                        <Text style={[styles.momentText, glucoseMoment === m && styles.momentTextActive]}>{m}</Text>
                    </Pressable>
                ))}
            </View>

            <View style={[styles.inputFrame, { padding: 16, marginBottom: 12 }]}>
                <TextInput
                    style={[styles.mainInput, { fontSize: 24 }]}
                    placeholder="0.95"
                    keyboardType="numeric"
                    value={glucoseValue}
                    onChangeText={handleGlucoseChange}
                />
            </View>

            <Pressable style={[styles.saveBtn, { backgroundColor: '#10B981' }]} onPress={handleGlucoseSave}>
                <Text style={styles.saveBtnText}>Valider la glycémie</Text>
            </Pressable>

            {/* 2. BLOC IMC ACTUEL moved below glucose */}
            <View style={[styles.inputCardRow, { marginTop: 32 }]}>
                <View style={[styles.miniInputBox, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                    <View>
                        <Text style={styles.miniInputLabel}>IMC ACTUEL</Text>
                        <Text style={[styles.smallInput, { color: '#10B981' }]}>{bmi || '--'}</Text>
                    </View>
                    <View style={{ backgroundColor: '#F0FDF4', padding: 8, borderRadius: 12 }}>
                        <Ionicons name="fitness" size={24} color="#10B981" />
                    </View>
                </View>
            </View>

            {/* HbA1c Estimation Card */}
            <LinearGradient
                colors={!hba1c ? ['#F8FAFF', '#EEF2FF'] : hba1cStatus === 'normal' ? ['#F0FDF4', '#DCFCE7'] : hba1cStatus === 'prediabete' ? ['#FFFBEB', '#FEF3C7'] : ['#FEF2F2', '#FEE2E2']}
                style={styles.hba1cCard}
            >
                <View style={styles.hba1cHeader}>
                    <View style={{ backgroundColor: !hba1c ? '#E0E7FF' : hba1cStatus === 'normal' ? '#DCFCE7' : hba1cStatus === 'prediabete' ? '#FEF3C7' : '#FEE2E2', padding: 10, borderRadius: 14 }}>
                        <Ionicons
                            name={!hba1c ? 'analytics' : hba1cStatus === 'normal' ? 'checkmark-circle' : hba1cStatus === 'prediabete' ? 'warning' : 'alert-circle'}
                            size={24}
                            color={!hba1c ? '#6366F1' : hba1cStatus === 'normal' ? '#10B981' : hba1cStatus === 'prediabete' ? '#F59E0B' : '#EF4444'}
                        />
                    </View>
                    <Text style={styles.hba1cTitle}>Estimation HbA1c</Text>
                </View>

                {!hba1c ? (
                    <View style={styles.hba1cBody}>
                        <Text style={[styles.hba1cValue, { color: '#94A3B8', fontSize: 24 }]}>Calcul en cours...</Text>
                        <Text style={styles.hba1cLabel}>Ajoutez vos premières mesures</Text>
                    </View>
                ) : (
                    <View style={styles.hba1cBody}>
                        <Text style={[styles.hba1cValue, { color: hba1cStatus === 'normal' ? '#059669' : hba1cStatus === 'prediabete' ? '#D97706' : '#DC2626' }]}>
                            {hba1c}%
                        </Text>
                        <View style={[styles.hba1cStatusBadge, { backgroundColor: (hba1cStatus === 'normal' ? '#10B981' : hba1cStatus === 'prediabete' ? '#F59E0B' : '#EF4444') + '20', marginTop: 8 }]}>
                            <Text style={[styles.hba1cStatusText, { color: hba1cStatus === 'normal' ? '#059669' : hba1cStatus === 'prediabete' ? '#D97706' : '#DC2626' }]}>
                                {hba1cStatus === 'normal' ? 'SANTÉ PARFAITE' : hba1cStatus === 'prediabete' ? 'VIGILANCE REQUISE' : 'SUIVI MÉDICAL IMPÉRATIF'}
                            </Text>
                        </View>
                    </View>
                )}
                <Text style={styles.hba1cNote}>
                    {!hba1c ? 'Mise à jour automatique' : `Basé sur l'historique des 90 derniers jours`}
                </Text>
            </LinearGradient>

            <View style={styles.hba1cActions}>
                <Pressable style={styles.hba1cBtn} onPress={onOpenHistory}>
                    <Ionicons name="list" size={18} color="#6366F1" />
                    <Text style={styles.hba1cBtnText}>Historique</Text>
                </Pressable>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#FFF' },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    flowContainer: { padding: 24 },

    // Diabetic Styles
    syncCard: { borderRadius: 20, overflow: 'hidden', marginBottom: 24 },
    syncGradient: { flexDirection: 'row', alignItems: 'center', padding: 20 },
    syncTitle: { fontSize: 16, fontWeight: '800', color: '#1E3A8A' },
    syncDesc: { fontSize: 12, color: '#64748B', marginTop: 4 },
    syncBtn: { backgroundColor: '#2563EB', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
    syncBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },

    inputFrame: { backgroundColor: '#FFF', padding: 24, borderRadius: 24, borderWidth: 2, borderColor: '#E2E8F0', alignItems: 'center', marginBottom: 24 },
    miniLabel: { fontSize: 12, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', marginBottom: 12 },
    mainInput: { fontSize: 48, fontWeight: '900', color: '#0F172A' },

    momentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 32 },
    momentChip: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#E2E8F0' },
    momentChipActive: { backgroundColor: '#F0FDFA', borderColor: '#10B981' },
    momentText: { fontSize: 14, color: '#64748B', fontWeight: '700' },
    momentTextActive: { color: '#059669', fontWeight: '800' },


    // Non-Diabetic Styles
    infoCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ECFDF5', padding: 16, borderRadius: 16, gap: 12, marginBottom: 24 },
    infoText: { flex: 1, fontSize: 14, color: '#065F46', fontWeight: '700', lineHeight: 20 },
    sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A', marginBottom: 16 },
    tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tagChip: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#E2E8F0' },
    tagChipActive: { backgroundColor: '#F0FDFA', borderColor: '#10B981' },
    tagText: { color: '#64748B', fontWeight: '700' },
    tagTextActive: { color: '#059669', fontWeight: '800' },
    walkBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF', borderWidth: 2, borderColor: '#10B981', padding: 20, borderRadius: 20, gap: 12, marginTop: 32, marginBottom: 16 },
    walkBtnActive: { backgroundColor: '#10B981' },
    walkBtnText: { color: '#059669', fontWeight: '900', fontSize: 16 },
    walkBtnTextActive: { color: '#FFF' },

    saveBtn: { backgroundColor: '#0F172A', padding: 20, borderRadius: 20, alignItems: 'center', marginTop: 12 },
    saveBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },

    // Added styles for Non-Diabetic features
    inputCardRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    miniInputBox: { flex: 1, backgroundColor: '#FFF', padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: '#E2E8F0' },
    miniInputLabel: { fontSize: 11, fontWeight: '900', color: '#64748B', marginBottom: 4 },
    smallInput: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    tipTextMini: { fontSize: 12, color: '#059669', fontWeight: '700', marginTop: 8, fontStyle: 'italic' },

    // HbA1c Styles
    hba1cCard: { marginTop: 24, padding: 24, borderRadius: 32, borderWidth: 1, borderColor: 'rgba(0,0,0,0.03)', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    hba1cHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
    hba1cTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    hba1cBody: { alignItems: 'center', marginBottom: 16 },
    hba1cValue: { fontSize: 56, fontWeight: '900', letterSpacing: -1 },
    hba1cLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', marginTop: 4 },
    hba1cNote: { fontSize: 12, color: '#94A3B8', textAlign: 'center', fontStyle: 'italic', fontWeight: '600' },
    hba1cActions: { flexDirection: 'row', gap: 12, marginTop: 12, marginBottom: 24 },
    hba1cBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: '#6366F1', backgroundColor: '#FFF' },
    hba1cBtnText: { fontSize: 13, fontWeight: '800', color: '#6366F1' },
    hba1cStatusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    hba1cStatusText: { fontSize: 11, fontWeight: '800' },
});
