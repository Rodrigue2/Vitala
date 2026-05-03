import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert, Dimensions, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

interface HbA1cModuleProps {
    profile: 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';
    currentGlucose?: number;
    onClose: () => void;
    onActionDone: () => void;
}

export default function HbA1cModule({ profile, currentGlucose, onClose, onActionDone }: HbA1cModuleProps) {
    const isDiabetic = profile !== 'none';

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Pressable onPress={onClose} style={styles.backBtn}>
                    <Ionicons name="close" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>{isDiabetic ? "Risque hypo/hyper" : "Risque diabète"}</Text>
                <View style={{ width: 44 }} />
            </View>

            {isDiabetic ? (
                <DiabeticFlow glucose={currentGlucose} onClose={onClose} onActionDone={onActionDone} />
            ) : (
                <NonDiabeticFlow onClose={onClose} />
            )}
        </SafeAreaView>
    );
}

const DiabeticFlow = ({ glucose, onClose, onActionDone }: { glucose?: number, onClose: () => void, onActionDone: () => void }) => {
    const navigation = useNavigation<any>();
    const [timer, setTimer] = useState(0);
    const [activeTimerType, setActiveTimerType] = useState<'15min' | '1h' | '2h' | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [actionDone, setActionDone] = useState(false);

    useEffect(() => {
        let interval: any;
        if (isRunning && timer > 0) {
            interval = setInterval(() => setTimer(prev => prev - 1), 1000);
        } else if (timer === 0 && isRunning) {
            setIsRunning(false);
            setActiveTimerType(null);
            Alert.alert("⏰ Temps écoulé", "Il est temps de re-tester votre glycémie !");
        }
        return () => clearInterval(interval);
    }, [isRunning, timer]);

    const startTimer = (durationMinutes: number, type: '15min' | '1h' | '2h') => {
        setTimer(durationMinutes * 60);
        setActiveTimerType(type);
        setIsRunning(true);
    };

    const handleActionDone = () => {
        onActionDone();
        setActionDone(true);
        Alert.alert("Succès", "Action enregistrée. Le clignotement s'arrêtera sur le tableau de bord.");
    };

    const isHypo = glucose && glucose < 0.70;
    const isHyper = glucose && glucose > 1.80;

    const formatTime = (sec: number) => {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = sec % 60;
        if (h > 0) return `${h}h ${m < 10 ? '0' : ''}${m}m`;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    return (
        <ScrollView contentContainerStyle={styles.flowContainer}>
            {isHypo && (
                <View style={[styles.urgentCard, { backgroundColor: '#FEF2F2', borderColor: '#EF4444' }]}>
                    <Ionicons name="alert-circle" size={32} color="#EF4444" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.urgentTitle, { color: '#991B1B' }]}>CONDUITE À TENIR : HYPOGLYCÉMIE</Text>
                        <Text style={styles.urgentDesc}>Votre glycémie est de {glucose} g/L (Seuil {"<"} 0,70).</Text>
                    </View>
                </View>
            )}

            {isHyper && (
                <View style={[styles.urgentCard, { backgroundColor: '#FFFBEB', borderColor: '#F59E0B' }]}>
                    <Ionicons name="warning" size={32} color="#F59E0B" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.urgentTitle, { color: '#92400E' }]}>CONDUITE À TENIR : HYPERGLYCÉMIE</Text>
                        <Text style={styles.urgentDesc}>Votre glycémie est de {glucose} g/L (Seuil {">"} 1,80).</Text>
                    </View>
                </View>
            )}

            {isHypo ? (
                <View style={styles.ruleCard}>
                    <Text style={styles.sectionTitle}>Procédure (Règle des 15)</Text>
                    <Text style={styles.ruleStep}>1. Vérifier immédiatement la glycémie.</Text>
                    <Text style={styles.ruleStep}>2. Prendre 15g de sucre rapide :{"\n"}• 3 morceaux de sucre{"\n"}• 1 cuillère à soupe de sucre dans l'eau{"\n"}• 1 verre de jus sucré (≈150ml){"\n"}• 1 cuillère de miel ou 3 bonbons.</Text>
                    <Text style={styles.ruleStep}>3. Attendre 15 minutes.</Text>
                    <Pressable
                        style={[styles.timerBtn, isRunning && activeTimerType === '15min' && styles.timerBtnActive, { marginBottom: 16 }]}
                        onPress={() => startTimer(15, '15min')}
                        disabled={isRunning && activeTimerType === '15min'}
                    >
                        <Text style={styles.timerBtnText}>
                            {isRunning && activeTimerType === '15min' ? `Compte à rebours : ${formatTime(timer)}` : "Lancer le minuteur 15 min"}
                        </Text>
                    </Pressable>
                    <Text style={styles.ruleStep}>4. Contrôler à nouveau la glycémie.</Text>
                    <Text style={styles.ruleStep}>5. Si toujours {"<"} 0,70 g/L, reprendre 15g et attendre 15 min.</Text>
                    <Text style={styles.ruleStep}>6. Une fois {"≥"} 0,70 g/L, prendre un encas (glucides + protéines) : pain/arachide ou biscuit/yaourt.</Text>
                    <Text style={styles.ruleStep}>7. Surveiller et recontrôler si nécessaire.</Text>

                    <View style={styles.dangerBox}>
                        <Text style={styles.dangerTitle}>⚠️ URGENCE MÉDICALE SI :</Text>
                        <Text style={styles.dangerText}>• Glycémie {"<"} 0,50 g/L{"\n"}• Perte de connaissance{"\n"}• Convulsions ou incapacité à avaler</Text>
                        <Text style={styles.dangerAction}>Appelez immédiatement les secours.</Text>
                    </View>

                    <View style={styles.actionRow}>
                        <Pressable style={[styles.doneBtn, actionDone && styles.doneBtnActive]} onPress={handleActionDone}>
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                            <Text style={styles.doneBtnText}>{actionDone ? "Alerte traitée" : "Action effectuée"}</Text>
                        </Pressable>
                        <Pressable
                            style={styles.rdvBtn}
                            onPress={() => navigation.navigate('ConsultationBooking', { category: 'diabetologue' })}
                        >
                            <Ionicons name="calendar" size={20} color="#0F172A" />
                            <Text style={styles.rdvBtnText}>Prendre RDV</Text>
                        </Pressable>
                    </View>
                </View>
            ) : isHyper ? (
                <View style={styles.ruleCard}>
                    <Text style={styles.sectionTitle}>Procédure Hyperglycémie</Text>
                    <Text style={styles.ruleStep}>1. Confirmer l'hyperglycémie ({">"} 1,80 g/L).</Text>
                    <Text style={styles.ruleStep}>2. Boire de l'eau immédiatement et régulièrement pour prévenir la déshydratation.</Text>
                    <Text style={styles.ruleStep}>3. Éviter tout sucre rapide (sodas, jus, pâtisseries).</Text>
                    <Text style={styles.ruleStep}>4. Faire une marche légère (10-20 min) si l'état le permet.</Text>
                    <Pressable
                        style={[styles.smallTimerBtn, isRunning && activeTimerType === '15min' && styles.timerBtnActive, { alignSelf: 'flex-start', marginBottom: 16 }]}
                        onPress={() => startTimer(15, '15min')}
                        disabled={isRunning}
                    >
                        <Text style={styles.smallTimerText}>
                            {isRunning && activeTimerType === '15min' ? formatTime(timer) : "Minuteur 15 min"}
                        </Text>
                    </Pressable>
                    <Text style={styles.ruleStep}>5. Respecter le traitement prescrit (ne pas modifier sans avis médical).</Text>
                    <Text style={styles.ruleStep}>6. Recontrôler après 1 à 2 heures.</Text>
                    <View style={[styles.timerRow, { marginBottom: 16 }]}>
                        <Pressable
                            style={[styles.smallTimerBtn, isRunning && activeTimerType === '1h' && styles.timerBtnActive]}
                            onPress={() => startTimer(60, '1h')}
                            disabled={isRunning}
                        >
                            <Text style={styles.smallTimerText}>
                                {isRunning && activeTimerType === '1h' ? formatTime(timer) : "Minuteur 1h"}
                            </Text>
                        </Pressable>
                        <Pressable
                            style={[styles.smallTimerBtn, isRunning && activeTimerType === '2h' && styles.timerBtnActive]}
                            onPress={() => startTimer(120, '2h')}
                            disabled={isRunning}
                        >
                            <Text style={styles.smallTimerText}>
                                {isRunning && activeTimerType === '2h' ? formatTime(timer) : "Minuteur 2h"}
                            </Text>
                        </Pressable>
                    </View>
                    <Text style={styles.ruleStep}>7. Consulter si glycémie reste élevée ({"≥"} 2,5 - 3 g/L) ou symptômes importants.</Text>

                    <View style={styles.dangerBox}>
                        <Text style={styles.dangerTitle}>⚠️ URGENCE MÉDICALE SI :</Text>
                        <Text style={styles.dangerText}>Glycémie {">"} 3 g/L avec malaise, vomissements ou troubles de la conscience.</Text>
                        <Text style={styles.dangerAction}>Appelez immédiatement les secours.</Text>
                    </View>

                    <View style={styles.actionRow}>
                        <Pressable style={[styles.doneBtn, actionDone && styles.doneBtnActive]} onPress={handleActionDone}>
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                            <Text style={styles.doneBtnText}>{actionDone ? "Alerte traitée" : "Action effectuée"}</Text>
                        </Pressable>
                        <Pressable
                            style={styles.rdvBtn}
                            onPress={() => navigation.navigate('ConsultationBooking', { category: 'diabetologue' })}
                        >
                            <Ionicons name="calendar" size={20} color="#0F172A" />
                            <Text style={styles.rdvBtnText}>Prendre RDV</Text>
                        </Pressable>
                    </View>
                </View>
            ) : (
                <View style={styles.ruleCard}>
                    <Text style={styles.sectionTitle}>État Normal</Text>
                    <Text style={styles.ruleStep}>Votre dernière glycémie est dans les normes ou n'est pas encore enregistrée.</Text>
                </View>
            )}

            {/* HbA1C Estimation removed as requested */}
        </ScrollView>
    );
};

const NonDiabeticFlow = ({ onClose }: { onClose: () => void }) => {
    const [showQuestionnaire, setShowQuestionnaire] = useState(false);
    const [crashAnalysisVisible, setCrashAnalysisVisible] = useState(false);

    // Questionnaire State
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState({
        sexe: 'femme',
        age: '',
        poids: '',
        taille: '',
        tourTaille: '',
        activite: false,
        legumes: false,
        hypertension: false,
        hyperglycemie: false,
        famille: false
    });
    const [lastResult, setLastResult] = useState<{ score: number, interpretation: string } | null>(null);
    const [tempResult, setTempResult] = useState<{ score: number, interpretation: string } | null>(null);

    // Persistence Logic
    useEffect(() => {
        loadLastResult();
    }, []);

    const loadLastResult = async () => {
        try {
            const saved = await AsyncStorage.getItem('last_findrisc_result');
            if (saved) {
                setLastResult(JSON.parse(saved));
            }
        } catch (e) {
            console.error("Error loading FINDRISC result", e);
        }
    };

    const saveResult = async (data: { score: number, interpretation: string }) => {
        try {
            await AsyncStorage.setItem('last_findrisc_result', JSON.stringify(data));
        } catch (e) {
            console.error("Error saving FINDRISC result", e);
        }
    };

    const calculateResult = () => {
        const age = parseInt(answers.age) || 0;
        const poids = parseFloat(answers.poids) || 0;
        const tailleCm = parseFloat(answers.taille) || 0;
        const tourTaille = parseFloat(answers.tourTaille) || 0;
        const heightM = tailleCm / 100;
        const imc = heightM > 0 ? poids / (heightM * heightM) : 0;

        // 1. Age
        let ptsAge = 0;
        if (age < 45) ptsAge = 0;
        else if (age <= 54) ptsAge = 2;
        else if (age <= 64) ptsAge = 3;
        else ptsAge = 4;

        // 2. IMC
        let ptsImc = 0;
        if (imc < 25) ptsImc = 0;
        else if (imc <= 30) ptsImc = 1;
        else ptsImc = 3;

        // 3. Tour de taille West Africa
        let ptsTaille = 0;
        if (answers.sexe === 'homme') {
            if (tourTaille < 94) ptsTaille = 0;
            else if (tourTaille <= 100) ptsTaille = 3;
            else ptsTaille = 4;
        } else {
            if (tourTaille < 88) ptsTaille = 0;
            else if (tourTaille <= 95) ptsTaille = 3;
            else ptsTaille = 4;
        }

        // 4. WHtR
        const whtr = tailleCm > 0 ? tourTaille / tailleCm : 0;
        const ptsWhtr = whtr >= 0.5 ? 2 : 0;

        // 5. Activité
        const ptsActivite = answers.activite ? 0 : 2;

        // 6. Légumes
        const ptsLegumes = answers.legumes ? 0 : 1;

        // 7. Famille
        const ptsFamille = answers.famille ? 5 : 0;

        // 8. HT
        const ptsHt = answers.hypertension ? 2 : 0;

        // 9. Hyper
        const ptsHyper = answers.hyperglycemie ? 5 : 0;

        const score = ptsAge + ptsImc + ptsTaille + ptsWhtr + ptsActivite + ptsLegumes + ptsFamille + ptsHt + ptsHyper;

        // Interpretation
        let interpretation = "";
        if (score < 7) interpretation = "Très faible";
        else if (score <= 11) interpretation = "Faible";
        else if (score <= 14) interpretation = "Moyen";
        else if (score <= 20) interpretation = "Élevé";
        else interpretation = "Très élevé";

        const newResult = { score, interpretation };
        setTempResult(newResult);
        setLastResult(newResult); // Update the persistent result as well
        saveResult(newResult); // Save the new result
        setStep(10); // Result step
    };

    const navigation = useNavigation<any>();

    const resetTest = () => {
        setStep(0);
        setTempResult(null); // Reset only the temporary result
        setAnswers({
            sexe: 'femme',
            age: '',
            poids: '',
            taille: '',
            tourTaille: '',
            activite: false,
            legumes: false,
            hypertension: false,
            hyperglycemie: false,
            famille: false
        });
    };

    const renderStep = () => {
        switch (step) {
            case 0: // Intro
                return (
                    <View style={styles.qCard}>
                        <Ionicons name="shield-checkmark" size={48} color="#10B981" />
                        <Text style={styles.qTitle}>Prêt pour votre bilan ?</Text>
                        <Text style={styles.qDesc}>Le score FINDRISC (adapté Afrique) évalue vos risques métaboliques sur 9 points clés.</Text>
                        <Pressable style={styles.qNextBtn} onPress={() => setStep(1)}>
                            <Text style={styles.qNextText}>Commencer</Text>
                        </Pressable>
                    </View>
                );
            case 1: // Sexe & Age
                return (
                    <View style={styles.qCard}>
                        <Text style={styles.qLabel}>Quel est votre profil ?</Text>
                        <View style={styles.selectRow}>
                            <Pressable
                                style={[styles.selectBtn, answers.sexe === 'homme' && styles.selectBtnActive]}
                                onPress={() => setAnswers({ ...answers, sexe: 'homme' })}
                            >
                                <Ionicons name="male" size={20} color={answers.sexe === 'homme' ? '#FFF' : '#64748B'} />
                                <Text style={[styles.selectText, answers.sexe === 'homme' && styles.selectTextActive]}>Homme</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.selectBtn, answers.sexe === 'femme' && styles.selectBtnActive]}
                                onPress={() => setAnswers({ ...answers, sexe: 'femme' })}
                            >
                                <Ionicons name="female" size={20} color={answers.sexe === 'femme' ? '#FFF' : '#64748B'} />
                                <Text style={[styles.selectText, answers.sexe === 'femme' && styles.selectTextActive]}>Femme</Text>
                            </Pressable>
                        </View>
                        <Text style={styles.qLabel}>Votre âge</Text>
                        <TextInput
                            style={styles.qInput}
                            placeholder="ex: 45"
                            keyboardType="numeric"
                            value={answers.age}
                            onChangeText={(t) => setAnswers({ ...answers, age: t })}
                        />
                        <Pressable style={styles.qNextBtn} onPress={() => setStep(2)}>
                            <Text style={styles.qNextText}>Continuer</Text>
                        </Pressable>
                    </View>
                );
            case 2: // Poids & Taille
                return (
                    <View style={styles.qCard}>
                        <Text style={styles.qLabel}>Poids (kg)</Text>
                        <TextInput
                            style={styles.qInput}
                            placeholder="ex: 75"
                            keyboardType="numeric"
                            value={answers.poids}
                            onChangeText={(t) => setAnswers({ ...answers, poids: t })}
                        />
                        <Text style={styles.qLabel}>Taille (cm)</Text>
                        <TextInput
                            style={styles.qInput}
                            placeholder="ex: 170"
                            keyboardType="numeric"
                            value={answers.taille}
                            onChangeText={(t) => setAnswers({ ...answers, taille: t })}
                        />
                        <Pressable style={styles.qNextBtn} onPress={() => setStep(3)}>
                            <Text style={styles.qNextText}>Continuer</Text>
                        </Pressable>
                    </View>
                );
            case 3: // Tour de taille
                return (
                    <View style={styles.qCard}>
                        <Text style={styles.qLabel}>Tour de taille (cm)</Text>
                        <Text style={styles.qInfo}>Mesurez au niveau du nombril.</Text>
                        <TextInput
                            style={styles.qInput}
                            placeholder="ex: 90"
                            keyboardType="numeric"
                            value={answers.tourTaille}
                            onChangeText={(t) => setAnswers({ ...answers, tourTaille: t })}
                        />
                        <Pressable style={styles.qNextBtn} onPress={() => setStep(4)}>
                            <Text style={styles.qNextText}>Continuer</Text>
                        </Pressable>
                    </View>
                );
            case 4: // Lifestyle Yes/No
                return (
                    <View style={styles.qCard}>
                        <Text style={styles.qLabel}>Faites-vous 30 min d'activité physique par jour ? (Marche, sport...)</Text>
                        <View style={styles.toggleRow}>
                            <Pressable
                                style={[styles.toggleBtn, answers.activite && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, activite: true })}
                            >
                                <Text style={[styles.toggleText, answers.activite && styles.toggleTextActive]}>OUI</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.toggleBtn, !answers.activite && styles.toggleBtnActiveRed]}
                                onPress={() => setAnswers({ ...answers, activite: false })}
                            >
                                <Text style={[styles.toggleText, !answers.activite && styles.toggleTextActive]}>NON</Text>
                            </Pressable>
                        </View>
                        <Text style={[styles.qLabel, { marginTop: 20 }]}>Mangez-vous des fruits et légumes quotidiennement ?</Text>
                        <View style={styles.toggleRow}>
                            <Pressable
                                style={[styles.toggleBtn, answers.legumes && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, legumes: true })}
                            >
                                <Text style={[styles.toggleText, answers.legumes && styles.toggleTextActive]}>OUI</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.toggleBtn, !answers.legumes && styles.toggleBtnActiveRed]}
                                onPress={() => setAnswers({ ...answers, legumes: false })}
                            >
                                <Text style={[styles.toggleText, !answers.legumes && styles.toggleTextActive]}>NON</Text>
                            </Pressable>
                        </View>
                        <Pressable style={styles.qNextBtn} onPress={() => setStep(5)}>
                            <Text style={styles.qNextText}>Continuer</Text>
                        </Pressable>
                    </View>
                );
            case 5: // Medical Yes/No
                return (
                    <View style={styles.qCard}>
                        <Text style={styles.qLabel}>Prenez-vous des médicaments pour l'hypertension ?</Text>
                        <View style={styles.toggleRow}>
                            <Pressable
                                style={[styles.toggleBtn, answers.hypertension && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, hypertension: true })}
                            >
                                <Text style={[styles.toggleText, answers.hypertension && styles.toggleTextActive]}>OUI</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.toggleBtn, !answers.hypertension && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, hypertension: false })}
                            >
                                <Text style={[styles.toggleText, !answers.hypertension && styles.toggleTextActive]}>NON</Text>
                            </Pressable>
                        </View>
                        <Text style={[styles.qLabel, { marginTop: 20 }]}>Avez-vous déjà eu un taux élevé de sucre dans le sang ?</Text>
                        <View style={styles.toggleRow}>
                            <Pressable
                                style={[styles.toggleBtn, answers.hyperglycemie && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, hyperglycemie: true })}
                            >
                                <Text style={[styles.toggleText, answers.hyperglycemie && styles.toggleTextActive]}>OUI</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.toggleBtn, !answers.hyperglycemie && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, hyperglycemie: false })}
                            >
                                <Text style={[styles.toggleText, !answers.hyperglycemie && styles.toggleTextActive]}>NON</Text>
                            </Pressable>
                        </View>
                        <Pressable style={styles.qNextBtn} onPress={() => setStep(6)}>
                            <Text style={styles.qNextText}>Continuer</Text>
                        </Pressable>
                    </View>
                );
            case 6: // Famille
                return (
                    <View style={styles.qCard}>
                        <Text style={styles.qLabel}>Un membre de votre famille proche (parent, frère, sœur) est-il diabétique ?</Text>
                        <View style={styles.toggleRow}>
                            <Pressable
                                style={[styles.toggleBtn, answers.famille && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, famille: true })}
                            >
                                <Text style={[styles.toggleText, answers.famille && styles.toggleTextActive]}>OUI</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.toggleBtn, !answers.famille && styles.toggleBtnActive]}
                                onPress={() => setAnswers({ ...answers, famille: false })}
                            >
                                <Text style={[styles.toggleText, !answers.famille && styles.toggleTextActive]}>NON</Text>
                            </Pressable>
                        </View>
                        <Pressable style={[styles.qNextBtn, { backgroundColor: '#0F172A' }]} onPress={calculateResult}>
                            <Text style={styles.qNextText}>Voir mon résultat</Text>
                        </Pressable>
                    </View>
                );
            case 10: // Result
                const riskColor = tempResult?.score! < 12 ? '#10B981' : tempResult?.score! < 15 ? '#F59E0B' : '#EF4444';
                return (
                    <View style={styles.qCard}>
                        <View style={[styles.scoreCircle, { borderColor: riskColor }]}>
                            <Text style={[styles.scoreValue, { color: riskColor }]}>{tempResult?.score}</Text>
                            <Text style={styles.scoreLabel}>POINTS</Text>
                        </View>
                        <Text style={styles.resultTitle}>Risque de Diabète : {tempResult?.interpretation}</Text>
                        <Text style={styles.resultDesc}>
                            {tempResult?.score! < 7 ? "Votre risque est très faible. Continuez vos bonnes habitudes !" :
                                tempResult?.score! < 12 ? "Risque faible, mais restez vigilant sur l'alimentation." :
                                    tempResult?.score! < 15 ? "Risque modéré. Un test de glycémie annuel est conseillé." :
                                        "Risque élevé. Nous vous conseillons d'en parler à votre médecin prochainement."}
                        </Text>

                        {tempResult && tempResult.score >= 12 && (
                            <View style={styles.premiumCtaCard}>
                                <LinearGradient
                                    colors={tempResult.score < 15 ? ['#F59E0B', '#D97706'] : ['#EF4444', '#DC2626']}
                                    style={styles.premiumCtaGradient}
                                >
                                    <View style={styles.premiumCtaContent}>
                                        <View style={styles.premiumCtaIconWrap}>
                                            <Ionicons name="sparkles" size={24} color="#FFF" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.premiumCtaTitle}>RETOUR À L'ÉQUILIBRE</Text>
                                            <Text style={styles.premiumCtaDesc}>
                                                La régularisation du métabolisme est la première voie pour éviter le diabète avec notre programme équilibre
                                            </Text>
                                        </View>
                                    </View>
                                    <Pressable 
                                        style={styles.premiumCtaBtn}
                                        onPress={() => {
                                            onClose();
                                            navigation.navigate('EquilibreDashboard');
                                        }}
                                    >
                                        <Text style={[styles.premiumCtaBtnText, { color: tempResult.score < 15 ? '#F59E0B' : '#EF4444' }]}>Lancer le programme</Text>
                                        <Ionicons name="arrow-forward" size={18} color={tempResult.score < 15 ? '#F59E0B' : '#EF4444'} />
                                    </Pressable>
                                </LinearGradient>
                            </View>
                        )}



                        <Pressable style={styles.qNextBtn} onPress={resetTest}>
                            <Text style={styles.qNextText}>Recommencer</Text>
                        </Pressable>

                        {/* Follow-up activation removed for moderate/high risk as requested */}
                        {/* 
                        {tempResult?.score! >= 12 && (
                            <View style={{ width: '100%', alignItems: 'center' }}>
                                <Text style={styles.ctaText}>
                                    Activez un plan Vitalia pour un meilleur suivi afin de réduire votre risque.
                                </Text>
                                <Pressable 
                                    style={[styles.ctaBtn, { backgroundColor: riskColor, marginTop: 0 }]}
                                    onPress={() => navigation.navigate('Subscription')}
                                >
                                    <Text style={styles.ctaBtnText}>Activer mon plan Vitalia</Text>
                                    <Ionicons name="sparkles" size={16} color="#fff" />
                                </Pressable>
                            </View>
                        )}
                        */}
                    </View>
                );
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.flowContainer}>
            <LinearGradient colors={['#F0FDF4', '#DCFCE7']} style={styles.findriscCard}>
                <Ionicons name="shield-checkmark" size={40} color="#10B981" />
                <Text style={styles.findriscTitle}>Score FINDRISC</Text>
                <Text style={styles.findriscDesc}>Calculez votre probabilité de devenir diabétique d'ici 10 ans.</Text>
                <Pressable style={styles.startBtn} onPress={() => { resetTest(); setShowQuestionnaire(true); }}>
                    <Text style={styles.startBtnText}>{lastResult ? "Refaire le test" : "Démarrer le test"}</Text>
                </Pressable>
            </LinearGradient>

            {lastResult && (
                <View style={[styles.lastResultCard, { borderColor: lastResult.score < 12 ? '#10B981' : lastResult.score < 15 ? '#F59E0B' : '#EF4444' }]}>
                    <View style={styles.lastResultHeader}>
                        <Text style={styles.lastResultLabel}>Votre Dernier Score : {lastResult.score} pts</Text>
                        <View style={[styles.riskBadge, { backgroundColor: lastResult.score < 12 ? '#DCFCE7' : lastResult.score < 15 ? '#FEF3C7' : '#FEF2F2' }]}>
                            <Text style={[styles.riskBadgeText, { color: lastResult.score < 12 ? '#16A34A' : lastResult.score < 15 ? '#D97706' : '#DC2626' }]}>
                                {lastResult.interpretation}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.lastResultNote}>
                        {lastResult.score < 7 ? "Risque très faible. Profil métabolique excellent." :
                            lastResult.score < 12 ? "Risque faible. Continuez vos efforts alimentaires." :
                                lastResult.score < 15 ? "Risque modéré. Un contrôle annuel est préconisé." :
                                    "Risque élevé. Vigilance accrue et avis médical suggéré."}
                    </Text>

                    {lastResult.score >= 12 && (
                        <View style={[styles.premiumCtaCard, { marginTop: 16 }]}>
                            <LinearGradient
                                colors={lastResult.score < 15 ? ['#F59E0B', '#D97706'] : ['#EF4444', '#DC2626']}
                                style={[styles.premiumCtaGradient, { padding: 16 }]}
                            >
                                <View style={[styles.premiumCtaContent, { marginBottom: 12 }]}>
                                    <View style={[styles.premiumCtaIconWrap, { width: 36, height: 36, borderRadius: 12 }]}>
                                        <Ionicons name="sparkles" size={18} color="#FFF" />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.premiumCtaTitle, { fontSize: 10 }]}>RETOUR À L'ÉQUILIBRE</Text>
                                        <Text style={[styles.premiumCtaDesc, { fontSize: 12, lineHeight: 18 }]}>
                                            La régularisation du métabolisme est la première voie pour éviter le diabète avec notre programme équilibre
                                        </Text>
                                    </View>
                                </View>
                                <Pressable 
                                    style={[styles.premiumCtaBtn, { paddingVertical: 8, borderRadius: 10 }]}
                                    onPress={() => navigation.navigate('EquilibreDashboard')}
                                >
                                    <Text style={[styles.premiumCtaBtnText, { fontSize: 13, color: lastResult.score < 15 ? '#F59E0B' : '#EF4444' }]}>Lancer le programme</Text>
                                    <Ionicons name="arrow-forward" size={16} color={lastResult.score < 15 ? '#F59E0B' : '#EF4444'} />
                                </Pressable>
                            </LinearGradient>
                        </View>
                    )}



                    {/* Follow-up activation removed for moderate/high risk as requested */}
                    {/* 
                    {lastResult.score >= 12 && (
                        <View style={{ marginTop: 16, alignItems: 'center' }}>
                            <Text style={[styles.ctaText, { fontSize: 13, marginBottom: 8 }]}>
                                Activez un plan Vitalia pour un meilleur suivi afin de réduire votre risque.
                            </Text>
                            <Pressable 
                                style={[styles.smallCtaBtn, { backgroundColor: lastResult.score < 15 ? '#F59E0B' : '#EF4444', marginTop: 0 }]}
                                onPress={() => navigation.navigate('Subscription')}
                            >
                                <Text style={styles.ctaBtnText}>Activer mon suivi</Text>
                                <Ionicons name="arrow-forward" size={14} color="#fff" />
                            </Pressable>
                        </View>
                    )}
                    */}
                </View>
            )}

            <View style={styles.crashCard}>
                <View style={styles.crashHeader}>
                    <Ionicons name="flash-off" size={24} color="#F59E0B" />
                    <Text style={styles.crashTitle}>Analyse des "Sugar Crashes"</Text>
                </View>
                <Text style={styles.crashDesc}>
                    Si vous ressentez une fatigue intense vers 11h ou 16h, cela peut être dû à un pic de glycémie suivi d'une chute brutale.
                </Text>
                <Pressable style={styles.infoBtn} onPress={() => setCrashAnalysisVisible(!crashAnalysisVisible)}>
                    <Text style={[styles.infoBtnText, { color: '#64748B' }]}>
                        {crashAnalysisVisible ? "Masquer les conseils" : "Comprendre et éviter"}
                    </Text>
                    <Ionicons name={crashAnalysisVisible ? "chevron-up" : "chevron-down"} size={16} color="#64748B" />
                </Pressable>

                {crashAnalysisVisible && (
                    <View style={styles.tipBox}>
                        <Text style={styles.tipText}>
                            💡 **Conseil** : Demain, essayez d'ajouter des fibres ou du vinaigre de cidre en début de repas pour lisser votre glycémie.
                        </Text>
                    </View>
                )}
            </View>

            <Pressable
                style={{ marginTop: 24, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}
                onPress={() => Alert.alert(
                    "Note importante",
                    "Le score FINDRISC (Finnish Diabetes Risk Score) est un outil de dépistage utilisé pour estimer le risque de développer un diabète de type 2.\n\nIl est calculé à partir de plusieurs facteurs : l’âge, l’IMC, le tour de taille, l’activité physique, l’alimentation, et les antécédents.\n\n⚠️ Ce résultat est indicatif et ne constitue pas un diagnostic médical. En cas de risque élevé, il est recommandé de consulter un professionnel de santé."
                )}
            >
                <Ionicons name="information-circle-outline" size={18} color="#64748B" />
                <Text style={{ color: '#64748B', fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>Important : À propos de ce score</Text>
            </Pressable>

            <Modal visible={showQuestionnaire} animationType="slide">
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Pressable onPress={() => setShowQuestionnaire(false)} style={styles.backBtn}>
                            <Ionicons name="close" size={24} color="#1E293B" />
                        </Pressable>
                        <Text style={styles.headerTitle}>Score FINDRISC</Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <ScrollView contentContainerStyle={{ padding: 24 }}>
                        {renderStep()}
                    </ScrollView>
                </View>
            </Modal>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#FFF' },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    flowContainer: { padding: 24 },
    modalContainer: { flex: 1, backgroundColor: '#F8FAFC' },

    // Diabetic
    urgentCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 24, borderWidth: 2, marginBottom: 24 },
    urgentTitle: { fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },
    urgentDesc: { fontSize: 14, color: '#475569', marginTop: 4, fontWeight: '600' },

    ruleCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 28, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, marginBottom: 24 },
    sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginBottom: 16 },
    ruleStep: { fontSize: 15, color: '#475569', fontWeight: '700', marginBottom: 12, lineHeight: 22 },
    timerBtn: { backgroundColor: '#F1F5F9', padding: 18, borderRadius: 18, alignItems: 'center', marginTop: 12 },
    timerBtnActive: { backgroundColor: '#F0FDFA', borderWidth: 1.5, borderColor: '#10B981' },
    timerBtnText: { color: '#0F172A', fontWeight: '900', fontSize: 15 },

    estCard: { backgroundColor: '#0F172A', padding: 24, borderRadius: 28 },
    estHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    estLabel: { color: 'rgba(255,255,255,0.7)', fontWeight: '800', fontSize: 13, textTransform: 'uppercase' },
    estValue: { color: '#FFF', fontSize: 44, fontWeight: '900' },
    estNote: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 8, fontStyle: 'italic' },

    // Non-Diabetic
    findriscCard: { padding: 32, borderRadius: 32, alignItems: 'center', marginBottom: 24 },
    findriscTitle: { fontSize: 24, fontWeight: '900', color: '#065F46', marginTop: 16 },
    findriscDesc: { fontSize: 14, color: '#065F46', textAlign: 'center', marginTop: 8, lineHeight: 20, opacity: 0.8 },
    startBtn: { backgroundColor: '#10B981', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 20, marginTop: 24, elevation: 8, shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
    startBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },

    crashCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 28, borderWidth: 1, borderColor: '#F1F5F9' },
    crashHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    crashTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
    crashDesc: { fontSize: 14, color: '#64748B', lineHeight: 22, fontWeight: '600' },
    tipBox: { backgroundColor: '#FFFBEB', padding: 16, borderRadius: 16, marginTop: 16, borderWidth: 1, borderColor: '#FEF3C7' },
    tipText: { color: '#92400E', fontSize: 13, fontWeight: '700', lineHeight: 20 },
    infoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
    infoBtnText: { fontSize: 13, fontWeight: '800' },
    saveBtn: { backgroundColor: '#0F172A', padding: 18, borderRadius: 20, alignItems: 'center' },
    saveBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },

    // Result Card Styles
    lastResultCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 24, borderWidth: 2, marginBottom: 24, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    lastResultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    lastResultLabel: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase' },
    riskBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    riskBadgeText: { fontSize: 12, fontWeight: '900' },
    lastResultNote: { fontSize: 14, color: '#475569', fontWeight: '700', lineHeight: 20 },

    // Questionnaire Styles
    qCard: { alignItems: 'center', paddingVertical: 20 },
    qTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A', marginTop: 20 },
    qDesc: { fontSize: 16, color: '#64748B', textAlign: 'center', marginTop: 12, lineHeight: 24, fontWeight: '600' },
    qLabel: { fontSize: 18, fontWeight: '900', color: '#0F172A', alignSelf: 'flex-start', marginBottom: 16 },
    qInfo: { fontSize: 13, color: '#64748B', alignSelf: 'flex-start', marginBottom: 16, fontStyle: 'italic' },
    qInput: { width: '100%', backgroundColor: '#FFF', borderWidth: 2, borderColor: '#E2E8F0', borderRadius: 16, padding: 16, fontSize: 18, fontWeight: '800', marginBottom: 24 },
    qNextBtn: { width: '100%', backgroundColor: '#10B981', padding: 20, borderRadius: 20, alignItems: 'center', marginTop: 10 },
    qNextText: { color: '#FFF', fontWeight: '900', fontSize: 16 },
    selectRow: { flexDirection: 'row', gap: 12, marginBottom: 24, width: '100%' },
    selectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9', padding: 16, borderRadius: 16, gap: 8 },
    selectBtnActive: { backgroundColor: '#10B981' },
    selectText: { fontWeight: '800', color: '#64748B' },
    selectTextActive: { color: '#FFF' },
    toggleRow: { flexDirection: 'row', gap: 12, width: '100%' },
    toggleBtn: { flex: 1, padding: 16, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
    toggleBtnActive: { backgroundColor: '#DCFCE7', borderColor: '#10B981' },
    toggleBtnActiveRed: { backgroundColor: '#FEF2F2', borderColor: '#EF4444' },
    toggleText: { fontWeight: '900', color: '#64748B' },
    toggleTextActive: { color: '#0F172A' },
    scoreCircle: { width: 150, height: 150, borderRadius: 75, borderWidth: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
    scoreValue: { fontSize: 56, fontWeight: '900' },
    scoreLabel: { fontSize: 14, fontWeight: '900' },
    dangerBox: { backgroundColor: '#FEF2F2', padding: 16, borderRadius: 16, marginTop: 20, borderWidth: 1, borderColor: '#FCA5A5' },
    dangerTitle: { color: '#B91C1C', fontWeight: '900', fontSize: 14, marginBottom: 8 },
    dangerText: { color: '#7F1D1D', fontSize: 13, fontWeight: '700', lineHeight: 20 },
    dangerAction: { color: '#B91C1C', fontSize: 13, fontWeight: '900', marginTop: 12, textTransform: 'uppercase' },
    resultTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A', textAlign: 'center', marginBottom: 12 },
    resultDesc: { fontSize: 16, color: '#64748B', textAlign: 'center', lineHeight: 24, fontWeight: '700', marginBottom: 32 },

    actionRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
    doneBtn: { flex: 1.2, backgroundColor: '#10B981', padding: 14, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    doneBtnActive: { backgroundColor: '#059669', opacity: 0.8 },
    doneBtnText: { color: '#fff', fontWeight: '900', fontSize: 14 },
    rdvBtn: { flex: 1, backgroundColor: '#F1F5F9', padding: 14, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#E2E8F0' },
    rdvBtnText: { color: '#0F172A', fontWeight: '900', fontSize: 14 },

    timerRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
    smallTimerBtn: { flex: 1, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#E2E8F0' },
    smallTimerText: { color: '#64748B', fontWeight: '900', fontSize: 13 },

    // CTA Styles
    ctaBtn: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: 18,
        borderRadius: 20,
        marginTop: 12,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8
    },
    ctaText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#1E293B',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 20
    },
    smallCtaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 14,
        marginTop: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
    },
    ctaBtnText: {
        color: '#FFF',
        fontWeight: '900',
        fontSize: 14
    },
    premiumCtaCard: {
        width: '100%',
        marginTop: 20,
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
    },
    premiumCtaGradient: {
        padding: 20,
    },
    premiumCtaContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 16,
    },
    premiumCtaIconWrap: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    premiumCtaTitle: {
        fontSize: 12,
        fontWeight: '900',
        color: 'rgba(255,255,255,0.8)',
        letterSpacing: 1.5,
        marginBottom: 4,
    },
    premiumCtaDesc: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFF',
        lineHeight: 20,
    },
    premiumCtaBtn: {
        backgroundColor: '#FFF',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    premiumCtaBtnText: {
        fontSize: 14,
        fontWeight: '900',
    }
});


