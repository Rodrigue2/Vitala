import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import FraminghamCard from '../components/hta/FraminghamCard';
import { getHTALogs, getHTAProfil, saveHTAProfil, getPatientProfile } from '../services/database';
import { FraminghamService, FraminghamParams, FraminghamResult } from '../services/FraminghamService';

export default function HTAFraminghamScreen({ onClose }: { onClose?: () => void }) {
    const navigation = useNavigation<any>();

    const [isRiskModalVisible, setIsRiskModalVisible] = useState(false);
    const [framinghamResult, setFraminghamResult] = useState<FraminghamResult | null>(null);
    const [riskCategory, setRiskCategory] = useState<string | null>(null);
    const [riskFactors, setRiskFactors] = useState<FraminghamParams>({
        age: 45,
        gender: 'male',
        totalCholesterol: 200,
        hdlCholesterol: 50,
        systolicBP: 120,
        isTreatedForBP: false,
        smoker: false,
        diabetic: false
    });

    // Local inputs for g/L formatting (X,XX)
    const [cholInput, setCholInput] = useState('2,00');
    const [hdlInput, setHdlInput] = useState('0,50');
    const [imcValue, setImcValue] = useState<string>('--');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const sqlLogs = await getHTALogs();
        const savedProfil = await getHTAProfil();
        const userProfil = await getPatientProfile();

        // Calculate dynamic Age from profile
        let currentAge = riskFactors.age;
        if (userProfil?.date_de_naissance) {
            const birthYear = new Date(userProfil.date_de_naissance).getFullYear();
            const thisYear = new Date().getFullYear();
            if (!isNaN(birthYear)) currentAge = thisYear - birthYear;
        }

        // Calculate IMC dynamically from profile
        if (userProfil?.poids && userProfil?.taille) {
            const p = parseFloat(userProfil.poids.toString());
            const t = parseFloat(userProfil.taille.toString());
            if (p > 0 && t > 0) {
                const imc = p / ((t / 100) * (t / 100));
                setImcValue(imc.toFixed(1));
            }
        }

        const latestSysBP = sqlLogs[0]?.systolique || 120;

        let mergedFactors: FraminghamParams = {
            ...riskFactors,
            age: currentAge,
            systolicBP: latestSysBP
        };

        if (savedProfil) {
            setRiskCategory(savedProfil.category);
            mergedFactors = { ...mergedFactors, ...savedProfil.factors };
            // Ensure overrides from auto-fetch take priority over saved defaults
            mergedFactors.age = currentAge;
            mergedFactors.systolicBP = latestSysBP;
        }

        setRiskFactors(mergedFactors);

        // Sync the text inputs perfectly formatted as g/L
        setCholInput((mergedFactors.totalCholesterol / 100).toFixed(2).replace('.', ','));
        setHdlInput((mergedFactors.hdlCholesterol / 100).toFixed(2).replace('.', ','));

        // Recalculate based on loaded BP
        calculateRiskLocal(mergedFactors, latestSysBP);
    };

    const handleCholChange = (t: string) => {
        setCholInput(t);
        const parsed = parseFloat(t.replace(',', '.')) || 0;
        setRiskFactors(prev => ({ ...prev, totalCholesterol: parsed * 100 }));
    };

    const handleHdlChange = (t: string) => {
        setHdlInput(t);
        const parsed = parseFloat(t.replace(',', '.')) || 0;
        setRiskFactors(prev => ({ ...prev, hdlCholesterol: parsed * 100 }));
    };

    const formatOnBlurChol = () => {
        const parsed = parseFloat(cholInput.replace(',', '.')) || 0;
        setCholInput(parsed.toFixed(2).replace('.', ','));
    };

    const formatOnBlurHdl = () => {
        const parsed = parseFloat(hdlInput.replace(',', '.')) || 0;
        setHdlInput(parsed.toFixed(2).replace('.', ','));
    };

    const calculateRiskLocal = (factors: any, sysBPOverride?: number) => {
        // Use user-provided BP if they modified it, otherwise fallback to auto-fetched BP
        const finalSysBP = factors.systolicBP || sysBPOverride || 120;

        const result = FraminghamService.calculate({
            ...factors,
            systolicBP: finalSysBP
        });
        setFraminghamResult(result);
        const newCat = result.riskLevel === 'eleve' ? 'high' : result.riskLevel === 'modere' ? 'moderate' : 'low';
        setRiskCategory(newCat);
        return newCat;
    };

    const calculateRisk = async () => {
        const sqlLogs = await getHTALogs();
        const computedCat = calculateRiskLocal(riskFactors, sqlLogs[0]?.systolique);
        await saveHTAProfil(computedCat, riskFactors);
        setIsRiskModalVisible(false);
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => onClose ? onClose() : navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>Risque Framingham</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                <View style={{ padding: 24 }}>
                    <FraminghamCard
                        result={framinghamResult}
                        missingData={false}
                        onActivatePlan={() => navigation.navigate('Subscription')}
                    />

                    <Pressable
                        style={styles.updateProfileBtn}
                        onPress={() => setIsRiskModalVisible(true)}
                    >
                        <Ionicons name="calculator-outline" size={20} color="#3B82F6" />
                        <Text style={styles.updateProfileText}>Calculer mon risque</Text>
                    </Pressable>

                    <Pressable
                        style={{ marginTop: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}
                        onPress={() => Alert.alert(
                            "Important",
                            "Score calculé selon le modèle Framingham III 10 ans / d'AGOSTINO 2008. Estimation indicative du risque cardiovasculaire.\n\n⚠️ Ne remplace pas un avis médical. Facteurs non pris en compte : antécédents familiaux, stress, maladies rénales ou inflammatoires, qui augmentent le risque."
                        )}
                    >
                        <Ionicons name="information-circle-outline" size={18} color="#64748B" />
                        <Text style={{ color: '#64748B', fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>Important : À propos de ce score</Text>
                    </Pressable>
                </View>
            </ScrollView>

            {/* Risk Modal */}
            <Modal
                visible={isRiskModalVisible}
                animationType="slide"
                transparent={true}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Facteurs de Risque</Text>
                        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '80%' }}>

                            <Text style={styles.miniLabel}>Âge et Sexe</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Âge</Text>
                                    <TextInput
                                        style={styles.bpInput}
                                        keyboardType="numeric"
                                        value={riskFactors.age.toString()}
                                        onChangeText={(t) => setRiskFactors({ ...riskFactors, age: parseInt(t) || 0 })}
                                    />
                                </View>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Sexe</Text>
                                    <Pressable style={[styles.bpInput, { justifyContent: 'center' }]} onPress={() => setRiskFactors({ ...riskFactors, gender: riskFactors.gender === 'male' ? 'female' : 'male' })}>
                                        <Text style={{ textAlign: 'center', fontWeight: '900', color: '#0F172A' }}>{riskFactors.gender === 'male' ? 'Homme' : 'Femme'}</Text>
                                    </Pressable>
                                </View>
                            </View>

                            <Text style={[styles.miniLabel, { marginTop: 16 }]}>Corpulence (depuis Profil Global)</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>IMC</Text>
                                    <TextInput style={[styles.bpInput, styles.disabledInput]} editable={false} value={imcValue} />
                                </View>
                            </View>

                            <Text style={[styles.miniLabel, { marginTop: 16 }]}>Pression Artérielle (mmHg)</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Dernière mesure (PAS)</Text>
                                    <TextInput style={[styles.bpInput, styles.disabledInput]} editable={false} value={riskFactors.systolicBP.toString()} />
                                </View>
                            </View>

                            <Text style={[styles.miniLabel, { marginTop: 16 }]}>Profil Lipidique</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Chol. Total (g/L)</Text>
                                    <TextInput
                                        style={styles.bpInput}
                                        keyboardType="numeric"
                                        placeholder="ex: 2,00"
                                        value={cholInput}
                                        onChangeText={handleCholChange}
                                        onBlur={formatOnBlurChol}
                                    />
                                </View>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>HDL Chol. (g/L)</Text>
                                    <TextInput
                                        style={styles.bpInput}
                                        keyboardType="numeric"
                                        placeholder="ex: 0,55"
                                        value={hdlInput}
                                        onChangeText={handleHdlChange}
                                        onBlur={formatOnBlurHdl}
                                    />
                                </View>
                            </View>

                            <Text style={[styles.miniLabel, { marginTop: 16 }]}>Facteurs de risque cliniques</Text>
                            <RiskItem
                                label="Fumeur"
                                active={riskFactors.smoker}
                                onToggle={() => setRiskFactors({ ...riskFactors, smoker: !riskFactors.smoker })}
                            />
                            <RiskItem
                                label="Diabète"
                                active={riskFactors.diabetic}
                                onToggle={() => setRiskFactors({ ...riskFactors, diabetic: !riskFactors.diabetic })}
                            />
                            <RiskItem
                                label="Traitement hypertension"
                                active={riskFactors.isTreatedForBP}
                                onToggle={() => setRiskFactors({ ...riskFactors, isTreatedForBP: !riskFactors.isTreatedForBP })}
                            />
                        </ScrollView>
                        <Pressable style={styles.saveBtn} onPress={calculateRisk}>
                            <Text style={styles.saveBtnText}>Valider mon profil</Text>
                        </Pressable>
                        <Pressable style={styles.cancelBtn} onPress={() => setIsRiskModalVisible(false)}>
                            <Text style={styles.cancelBtnText}>Fermer</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const RiskItem = ({ label, active, onToggle }: any) => (
    <Pressable
        style={[styles.riskItem, active && styles.riskItemActive]}
        onPress={onToggle}
    >
        <Text style={[styles.riskLabel, active && styles.riskLabelActive]}>{label}</Text>
        <Ionicons
            name={active ? "checkbox" : "square-outline"}
            size={24}
            color={active ? "#3B82F6" : "#94A3B8"}
        />
    </Pressable>
);

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    updateProfileBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6FF', padding: 16, borderRadius: 16, marginTop: 20, gap: 10, borderWidth: 1, borderColor: '#BFDBFE' },
    updateProfileText: { color: '#1D4ED8', fontSize: 16, fontWeight: '800' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 40, paddingBottom: 40 },
    modalTitle: { fontSize: 26, fontWeight: '900', color: '#1E40AF', marginBottom: 24, textAlign: 'center' },
    miniLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', marginBottom: 16, letterSpacing: 0.5 },
    inputContainer: { flexDirection: 'row', gap: 16, marginBottom: 16 },
    inputGroup: { flex: 1 },
    inputLabel: { fontSize: 13, fontWeight: '700', color: '#64748B', marginBottom: 8 },
    bpInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 14, fontSize: 18, color: '#0F172A' },
    disabledInput: { backgroundColor: '#F1F5F9', color: '#94A3B8' },
    riskItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#F8FAFC', borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    riskItemActive: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
    riskLabel: { fontSize: 16, fontWeight: '600', color: '#475569' },
    riskLabelActive: { color: '#1E40AF', fontWeight: '800' },
    saveBtn: { backgroundColor: '#3B82F6', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 24 },
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    cancelBtn: { padding: 16, alignItems: 'center', marginTop: 8 },
    cancelBtnText: { color: '#64748B', fontSize: 16, fontWeight: '700' }
});
