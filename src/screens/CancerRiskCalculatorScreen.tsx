import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal, TextInput, Alert, Dimensions, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPatientProfile } from '../services/database';
import { CancerRiskService, BreastCancerRiskParams, BreastCancerRiskResult } from '../services/CancerRiskService';

const { width } = Dimensions.get('window');

// Reusable Circular Progress Ring for the Result Score
const ScoreCircle = ({ percentage, color }: { percentage: number, color: string }) => {
    return (
        <View style={styles.scoreCircleBox}>
            <View style={[styles.scoreInnerCircle, { borderColor: color }]}>
                <Text style={[styles.scorePercentText, { color }]}>{percentage}%</Text>
                <Text style={styles.scoreSubText}>Sur 5 ans</Text>
            </View>
        </View>
    );
};

export default function CancerRiskCalculatorScreen() {
    const navigation = useNavigation<any>();

    const [isRiskModalVisible, setIsRiskModalVisible] = useState(false);
    const [riskResult, setRiskResult] = useState<BreastCancerRiskResult | null>(null);

    // Initial State of Model Variables
    const [riskFactors, setRiskFactors] = useState<BreastCancerRiskParams>({
        age: 40,
        imc: 25,
        menarchePrecoce: false,
        grossesseTardive: false,
        nombreParent1deg: 0,
        biopsie: false,
        allaitementCourt: false,
        contraceptionLongue: false
    });

    const [imcInput, setImcInput] = useState<string>('25.0');
    const [ageInput, setAgeInput] = useState<string>('40');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const userProfil = await getPatientProfile();

        let currentAge = riskFactors.age;
        if (userProfil?.date_de_naissance) {
            const birthYear = new Date(userProfil.date_de_naissance).getFullYear();
            const thisYear = new Date().getFullYear();
            if (!isNaN(birthYear)) currentAge = thisYear - birthYear;
        }

        let currentIMC = riskFactors.imc;
        if (userProfil?.poids && userProfil?.taille) {
            const p = parseFloat(userProfil.poids.toString());
            const t = parseFloat(userProfil.taille.toString());
            if (p > 0 && t > 0) {
                currentIMC = p / ((t / 100) * (t / 100));
            }
        }

        let mergedFactors = {
            ...riskFactors,
            age: currentAge,
            imc: currentIMC
        };

        try {
            const savedFactors = await AsyncStorage.getItem('breastCancerRiskFactors');
            if (savedFactors) {
                const parsedFactors = JSON.parse(savedFactors);
                // We keep the dynamic Age/IMC just in case the profile changed since last save
                mergedFactors = { ...parsedFactors, age: currentAge, imc: currentIMC };
            }

            const savedResult = await AsyncStorage.getItem('breastCancerRiskResult');
            if (savedResult) {
                setRiskResult(JSON.parse(savedResult));
            }
        } catch (e) {
            console.log("Error loading saved cancer risk data:", e);
        }

        setRiskFactors(mergedFactors);
        setAgeInput(mergedFactors.age.toString());
        setImcInput(mergedFactors.imc.toFixed(1));
    };

    const handleImcChange = (t: string) => {
        setImcInput(t);
        const parsed = parseFloat(t.replace(',', '.')) || 0;
        setRiskFactors(prev => ({ ...prev, imc: parsed }));
    };

    const handleAgeChange = (t: string) => {
        setAgeInput(t);
        const parsed = parseInt(t, 10) || 0;
        setRiskFactors(prev => ({ ...prev, age: parsed }));
    };

    const calculateRisk = async () => {
        const finalFactors = {
            ...riskFactors,
            age: parseInt(ageInput, 10) || riskFactors.age,
            imc: parseFloat(imcInput.replace(',', '.')) || riskFactors.imc
        };

        const result = CancerRiskService.calculateRisk(finalFactors);
        setRiskResult(result);

        try {
            await AsyncStorage.setItem('breastCancerRiskFactors', JSON.stringify(finalFactors));
            await AsyncStorage.setItem('breastCancerRiskResult', JSON.stringify(result));
        } catch (e) {
            console.log("Error saving cancer risk data:", e);
        }

        setIsRiskModalVisible(false);
    };

    const getRiskColor = (level: string) => {
        if (level === 'eleve') return '#E11D48'; // Red
        if (level === 'modere') return '#F59E0B'; // Orange
        return '#10B981'; // Green
    };

    const getRiskLabel = (level: string) => {
        if (level === 'eleve') return 'RISQUE ÉLEVÉ';
        if (level === 'modere') return 'RISQUE MODÉRÉ';
        return 'RISQUE FAIBLE';
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>Score de Risque</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                <View style={{ padding: 24 }}>

                    {/* Result Card */}
                    <LinearGradient
                        colors={
                            !riskResult ? ['#F8FAFF', '#F1F5F9'] :
                                riskResult.riskLevel === 'eleve' ? ['#FFF1F2', '#FFE4E6'] :
                                    riskResult.riskLevel === 'modere' ? ['#FFFBEB', '#FEF3C7'] :
                                        ['#F0FDF4', '#DCFCE7']
                        }
                        style={styles.resultCard}
                    >
                        {!riskResult ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="calculator" size={48} color="#94A3B8" />
                                <Text style={styles.emptyStateText}>Aucun calcul effectué</Text>
                                <Text style={styles.emptyStateSub}>Renseignez vos informations pour estimer votre risque à 5 ans.</Text>
                            </View>
                        ) : (
                            <View>
                                <View style={styles.resultHeader}>
                                    <View>
                                        <Text style={styles.resultLabel}>Vitalia Breast Score</Text>
                                        <Text style={[styles.resultCategory, { color: getRiskColor(riskResult.riskLevel) }]}>
                                            {getRiskLabel(riskResult.riskLevel)}
                                        </Text>
                                    </View>
                                    <ScoreCircle percentage={parseFloat(riskResult.probabilityPercent)} color={getRiskColor(riskResult.riskLevel)} />
                                </View>

                                <View style={styles.recommendationsBox}>
                                    <Text style={styles.recTitle}>Recommandations :</Text>
                                    {riskResult.recommendations.map((rec, idx) => (
                                        <View key={idx} style={styles.recRow}>
                                            <Ionicons name="checkmark-circle" size={16} color={getRiskColor(riskResult.riskLevel)} />
                                            <Text style={styles.recText}>{rec}</Text>
                                        </View>
                                    ))}
                                </View>

                                {/* Follow-up activation removed for moderate/high risk as requested */}
                                {/* 
                                {riskResult.riskLevel !== 'faible' && (
                                    <View style={[styles.ctaBox, { backgroundColor: getRiskColor(riskResult.riskLevel) + '15', borderColor: getRiskColor(riskResult.riskLevel) + '30' }]}>
                                        <Text style={styles.ctaText}>
                                            Activez un plan Vitalia pour un meilleur suivi afin de réduire votre risque.
                                        </Text>
                                        <Pressable 
                                            style={[styles.ctaBtn, { backgroundColor: getRiskColor(riskResult.riskLevel) }]}
                                            onPress={() => navigation.navigate('Subscription')}
                                        >
                                            <Text style={styles.ctaBtnText}>Activer mon plan de suivi</Text>
                                            <Ionicons name="sparkles-outline" size={16} color="#fff" />
                                        </Pressable>
                                    </View>
                                )}
                                */}
                            </View>
                        )}
                    </LinearGradient>

                    <Pressable
                        style={styles.updateBtn}
                        onPress={() => setIsRiskModalVisible(true)}
                    >
                        <Ionicons name="list" size={20} color="#fff" />
                        <Text style={styles.updateBtnText}>
                            {riskResult ? "Recalculer mon risque" : "Lancer le calcul"}
                        </Text>
                    </Pressable>

                    <Pressable
                        style={styles.infoLink}
                        onPress={() => Alert.alert(
                            "À propos du modèle",
                            "VITALIA BREAST RISK SCORE (v1.0) est basé sur le modèle de Gail et utilise un algorithme de régression logistique basé sur 8 facteurs de risque majeurs.\n\n⚠️ Ce score donne une probabilité statistique à 5 ans et ne constitue pas un diagnostic médical. Parlez-en toujours à votre médecin.\n\nExplication du score : Si votre score est de 10% cela veut dire que sur 100 femmes du même profil que vous, 10 auront le cancer du sein dans 5 ans. Le score idéal est en dessous de 1%."
                        )}
                    >
                        <Ionicons name="information-circle-outline" size={18} color="#64748B" />
                        <Text style={styles.infoLinkText}>Comment est calculé ce score ?</Text>
                    </Pressable>
                </View>
            </ScrollView>

            {/* Risk Factors Questionnaire Modal */}
            <Modal
                visible={isRiskModalVisible}
                animationType="slide"
                transparent={true}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Questionnaire de Risque</Text>
                            <Pressable style={styles.closeIconBtn} onPress={() => setIsRiskModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '80%' }}>

                            <Text style={styles.miniLabel}>Données Biométriques</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.inputGroupFull}>
                                    <Text style={styles.inputLabel}>Âge (années)</Text>
                                    <TextInput
                                        style={styles.textInput}
                                        keyboardType="numeric"
                                        value={ageInput}
                                        onChangeText={handleAgeChange}
                                    />
                                </View>
                                <View style={styles.inputGroupFull}>
                                    <Text style={styles.inputLabel}>Indice de Masse Corporelle (IMC)</Text>
                                    <TextInput
                                        style={styles.textInput}
                                        keyboardType="decimal-pad"
                                        value={imcInput}
                                        onChangeText={handleImcChange}
                                    />
                                </View>
                            </View>

                            <Text style={[styles.miniLabel, { marginTop: 16 }]}>Historique Gynécologique</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.switchRow}>
                                    <Text style={styles.switchLabel}>Premières règles à 12 ans ou avant</Text>
                                    <View style={styles.yesNoContainer}>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.menarchePrecoce === true && styles.yesNoBtnActiveYes]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, menarchePrecoce: true }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.menarchePrecoce === true && styles.yesNoTextActiveYes]}>Oui</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.menarchePrecoce === false && styles.yesNoBtnActiveNo]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, menarchePrecoce: false }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.menarchePrecoce === false && styles.yesNoTextActiveNo]}>Non</Text>
                                        </Pressable>
                                    </View>
                                </View>
                                <View style={styles.switchRow}>
                                    <Text style={styles.switchLabel}>1ère grossesse à 30 ans ou après, ou jamais d'enfant</Text>
                                    <View style={styles.yesNoContainer}>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.grossesseTardive === true && styles.yesNoBtnActiveYes]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, grossesseTardive: true }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.grossesseTardive === true && styles.yesNoTextActiveYes]}>Oui</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.grossesseTardive === false && styles.yesNoBtnActiveNo]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, grossesseTardive: false }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.grossesseTardive === false && styles.yesNoTextActiveNo]}>Non</Text>
                                        </Pressable>
                                    </View>
                                </View>
                                <View style={styles.switchRow}>
                                    <Text style={styles.switchLabel}>Allaitement total de moins de 6 mois</Text>
                                    <View style={styles.yesNoContainer}>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.allaitementCourt === true && styles.yesNoBtnActiveYes]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, allaitementCourt: true }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.allaitementCourt === true && styles.yesNoTextActiveYes]}>Oui</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.allaitementCourt === false && styles.yesNoBtnActiveNo]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, allaitementCourt: false }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.allaitementCourt === false && styles.yesNoTextActiveNo]}>Non</Text>
                                        </Pressable>
                                    </View>
                                </View>
                                <View style={styles.switchRow}>
                                    <Text style={styles.switchLabel}>Contraception hormonale de plus de 5 ans</Text>
                                    <View style={styles.yesNoContainer}>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.contraceptionLongue === true && styles.yesNoBtnActiveYes]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, contraceptionLongue: true }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.contraceptionLongue === true && styles.yesNoTextActiveYes]}>Oui</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.contraceptionLongue === false && styles.yesNoBtnActiveNo]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, contraceptionLongue: false }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.contraceptionLongue === false && styles.yesNoTextActiveNo]}>Non</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            </View>

                            <Text style={[styles.miniLabel, { marginTop: 16 }]}>Antécédents</Text>
                            <View style={styles.inputContainer}>
                                <View style={styles.switchRow}>
                                    <Text style={styles.switchLabel}>Biopsie mammaire antérieure</Text>
                                    <View style={styles.yesNoContainer}>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.biopsie === true && styles.yesNoBtnActiveYes]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, biopsie: true }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.biopsie === true && styles.yesNoTextActiveYes]}>Oui</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.yesNoBtn, riskFactors.biopsie === false && styles.yesNoBtnActiveNo]}
                                            onPress={() => setRiskFactors(prev => ({ ...prev, biopsie: false }))}
                                        >
                                            <Text style={[styles.yesNoText, riskFactors.biopsie === false && styles.yesNoTextActiveNo]}>Non</Text>
                                        </Pressable>
                                    </View>
                                </View>



                                <View style={styles.inputGroupFull}>
                                    <Text style={[styles.inputLabel, { marginBottom: 12 }]}>Parentes du 1er degré atteintes (Mère, sœur, fille)</Text>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                                        {[0, 1, 2].map((num) => (
                                            <Pressable
                                                key={num}
                                                style={[
                                                    styles.selectorBtn,
                                                    riskFactors.nombreParent1deg === num && styles.selectorBtnActive
                                                ]}
                                                onPress={() => setRiskFactors(prev => ({ ...prev, nombreParent1deg: num }))}
                                            >
                                                <Text style={[
                                                    styles.selectorText,
                                                    riskFactors.nombreParent1deg === num && styles.selectorTextActive
                                                ]}>
                                                    {num}{num === 2 ? ' ou plus' : ''} parente{num > 0 ? 's' : ''}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </View>
                                </View>
                            </View>

                            <Pressable style={styles.computeActionBtn} onPress={calculateRisk}>
                                <Text style={styles.computeActionText}>Valider et Calculer</Text>
                                <Ionicons name="arrow-forward" color="#fff" size={20} />
                            </Pressable>

                            {/* Bottom spacing */}
                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, paddingBottom: 12 },
    backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A' },

    // Result Card
    resultCard: { borderRadius: 32, padding: 24, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 },
    emptyState: { alignItems: 'center', paddingVertical: 20 },
    emptyStateText: { fontSize: 18, fontWeight: '800', color: '#64748B', marginTop: 12 },
    emptyStateSub: { fontSize: 13, color: '#94A3B8', textAlign: 'center', marginTop: 8, paddingHorizontal: 20, lineHeight: 18 },

    resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    resultLabel: { fontSize: 14, color: '#64748B', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
    resultCategory: { fontSize: 26, fontWeight: '900', marginTop: 4 },

    scoreCircleBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
    scoreInnerCircle: { width: 70, height: 70, borderRadius: 35, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
    scorePercentText: { fontSize: 18, fontWeight: '900' },
    scoreSubText: { fontSize: 10, color: '#94A3B8', fontWeight: '700', marginTop: -2 },

    recommendationsBox: { backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 20, padding: 16 },
    recTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 12 },
    recRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
    recText: { flex: 1, fontSize: 13, color: '#475569', lineHeight: 20, fontWeight: '600' },

    updateBtn: { backgroundColor: '#F43F5E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 18, borderRadius: 20, marginTop: 24, elevation: 4, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
    updateBtnText: { color: '#fff', fontSize: 16, fontWeight: '900' },

    infoLink: { marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    infoLinkText: { color: '#64748B', fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#F8FAFC', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 0 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B' },
    closeIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

    miniLabel: { fontSize: 13, fontWeight: '900', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
    inputContainer: { backgroundColor: '#fff', borderRadius: 24, padding: 16, marginBottom: 20, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },

    inputGroupFull: { marginBottom: 12 },
    inputLabel: { fontSize: 14, fontWeight: '700', color: '#475569', marginBottom: 8 },
    textInput: { backgroundColor: '#F1F5F9', borderRadius: 16, padding: 16, fontSize: 18, fontWeight: '800', color: '#1E293B' },

    switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    switchLabel: { flex: 1, fontSize: 13, fontWeight: '700', color: '#334155', paddingRight: 12 },

    yesNoContainer: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 12, padding: 4 },
    yesNoBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10 },
    yesNoBtnActiveYes: { backgroundColor: '#F43F5E', elevation: 2, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
    yesNoBtnActiveNo: { backgroundColor: '#10B981', elevation: 2, shadowColor: '#10B981', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
    yesNoText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
    yesNoTextActiveYes: { color: '#fff', fontWeight: '900' },
    yesNoTextActiveNo: { color: '#fff', fontWeight: '900' },

    selectorBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent' },
    selectorBtnActive: { backgroundColor: '#FFF1F2', borderColor: '#F43F5E' },
    selectorText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
    selectorTextActive: { color: '#BE123C', fontWeight: '900' },

    computeActionBtn: { backgroundColor: '#1E293B', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 18, borderRadius: 20, marginTop: 10, elevation: 4 },
    computeActionText: { color: '#fff', fontSize: 16, fontWeight: '900' },

    // CTA Styles
    ctaBox: {
        width: '100%',
        marginTop: 20,
        padding: 16,
        borderRadius: 24,
        borderWidth: 1,
        borderStyle: 'dashed',
        alignItems: 'center',
    },
    ctaText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#1E293B',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 20
    },
    ctaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
    },
    ctaBtnText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '900'
    }
});
