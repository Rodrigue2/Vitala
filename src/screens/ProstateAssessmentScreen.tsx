import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Animated, ActivityIndicator, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROSTATE_MODULES, ProstateModule } from '../data/prostateModules';

const { width } = Dimensions.get('window');

type RiskLevel = 'Faible' | 'Modéré' | 'Élevé';

interface Question {
    id: number;
    text: string;
    options: { label: string; value: any; points: number }[];
}

const QUESTIONS: Question[] = [
    {
        id: 1,
        text: "Un membre de votre famille proche (père, frère, fils) a-t-il déjà eu un cancer de la prostate ?",
        options: [
            { label: "Oui", value: "yes", points: 3 },
            { label: "Non", value: "no", points: 0 },
            { label: "Je ne sais pas", value: "unsure", points: 0 }
        ]
    },
    {
        id: 2,
        text: "Avez-vous des origines africaines ou antillaises ?",
        options: [
            { label: "Oui", value: "yes", points: 2 },
            { label: "Non", value: "no", points: 0 }
        ]
    },
    {
        id: 3,
        text: "Au cours du dernier mois, avez-vous eu besoin d'uriner moins de deux heures après être déjà passé aux toilettes ?",
        options: [
            { label: "Rarement", value: "rarely", points: 0 },
            { label: "Parfois", value: "sometimes", points: 1 },
            { label: "Souvent", value: "often", points: 2 }
        ]
    },
    {
        id: 4,
        text: "Combien de fois par nuit vous levez-vous en moyenne pour uriner ?",
        options: [
            { label: "0-1 fois", value: "0-1", points: 0 },
            { label: "2-3 fois", value: "2-3", points: 1 },
            { label: "4 fois ou plus", value: "4+", points: 2 }
        ]
    },
    {
        id: 5,
        text: "Avez-vous remarqué que votre jet d'urine est faible, lent, ou s'interrompt ?",
        options: [
            { label: "Jamais", value: "never", points: 0 },
            { label: "Parfois", value: "sometimes", points: 1 },
            { label: "Souvent", value: "often", points: 2 }
        ]
    },
    {
        id: 6,
        text: "Avez-vous souvent l'impression que votre vessie n'est pas complètement vide après avoir uriné ?",
        options: [
            { label: "Oui", value: "yes", points: 1 },
            { label: "Non", value: "no", points: 0 }
        ]
    },
    {
        id: 7,
        text: "Ressentez-vous des douleurs ou des brûlures lors de la miction ?",
        options: [
            { label: "Oui", value: "yes", points: 10 },
            { label: "Non", value: "no", points: 0 }
        ]
    },
    {
        id: 8,
        text: "Avez-vous remarqué du sang dans vos urines ou votre sperme ?",
        options: [
            { label: "Oui", value: "yes", points: 20 },
            { label: "Non", value: "no", points: 0 }
        ]
    }
];

export default function ProstateAssessmentScreen() {
    const navigation = useNavigation<any>();
    const [step, setStep] = useState(0); // 0: Intro, 1-8: Qs, 9: Analysis, 10: Result
    const [responses, setResponses] = useState<any>({});
    const [age, setAge] = useState<number>(0);
    const [riskLevel, setRiskLevel] = useState<RiskLevel>('Faible');
    const [totalScore, setTotalScore] = useState(0);
    const [selectedModules, setSelectedModules] = useState<ProstateModule[]>([]);
    const [showNote, setShowNote] = useState(false);

    const progressAnim = React.useRef(new Animated.Value(0)).current;

    useEffect(() => {
        loadAge();
    }, []);

    useEffect(() => {
        if (step >= 1 && step <= 8) {
            Animated.timing(progressAnim, {
                toValue: (step / 8),
                duration: 300,
                useNativeDriver: false
            }).start();
        }
    }, [step]);

    const loadAge = async () => {
        try {
            const savedProfile = await AsyncStorage.getItem('user_profile_local');
            if (savedProfile) {
                const data = JSON.parse(savedProfile);
                if (data && data.age) {
                    setAge(Number(data.age));
                }
            }
        } catch (e) {
            console.error('Error loading age:', e);
        }
    };

    const handleAnswer = (questionId: number, value: any, points: number) => {
        const newResponses = { ...responses, [questionId]: points };
        setResponses(newResponses);
        
        if (step < 8) {
            setStep(step + 1);
        } else {
            calculateResult(newResponses);
            setStep(9);
            setTimeout(() => setStep(10), 3000);
        }
    };

    const calculateResult = async (finalResponses: any) => {
        let score = 0;
        
        // Age score
        if (age >= 60) score += 2;
        else if (age >= 50) score += 1;

        // Responses score
        Object.values(finalResponses).forEach((pts: any) => {
            score += pts;
        });

        setTotalScore(score);

        const level: RiskLevel = score >= 10 ? 'Élevé' : (score >= 5 ? 'Modéré' : 'Faible');
        setRiskLevel(level);

        // Select Modules
        const modules = PROSTATE_MODULES.filter(m => {
            if (m.condition) return m.condition(score, finalResponses);
            if (level === 'Élevé' && m.categorie === 'alerte') return true;
            if (level === 'Modéré' && m.categorie === 'surveillance') return true;
            if (level === 'Faible' && m.categorie === 'prevention') return true;
            return false;
        });

        // Sort by priority (Alerte > Surveillance > Prevention) and limit to 3
        const priorityOrder = { 'alerte': 0, 'surveillance': 1, 'prevention': 2 };
        const sorted = modules.sort((a, b) => priorityOrder[a.categorie] - priorityOrder[b.categorie]);
        const finalModules = sorted.slice(0, 3);
        setSelectedModules(finalModules);

        // Save result
        const result = {
            score,
            riskLevel: level,
            responses: finalResponses,
            date: new Date().toISOString(),
            modules: finalModules.map(m => m.id)
        };

        // Update latest and also append to history (max 20)
        await AsyncStorage.setItem('prostate_assessment_result', JSON.stringify(result));
        
        try {
            const historyStr = await AsyncStorage.getItem('prostate_assessment_history');
            let history = historyStr ? JSON.parse(historyStr) : [];
            // Add new at start
            history.unshift(result);
            // Limit to last 20
            if (history.length > 20) history = history.slice(0, 20);
            await AsyncStorage.setItem('prostate_assessment_history', JSON.stringify(history));
        } catch (e) {
            console.error('Error saving history:', e);
        }
    };

    const renderIntro = () => (
        <View style={styles.content}>
            <View style={styles.iconContainer}>
                <LinearGradient colors={['#3B82F6', '#1D4ED8']} style={styles.mainIcon}>
                    <Ionicons name="fitness" size={50} color="#fff" />
                </LinearGradient>
            </View>
            <Text style={styles.title}>Votre santé prostatique{"\n"}en 2 minutes.</Text>
            <Text style={styles.description}>
                Prendre soin de sa prostate est une étape normale après 40 ans. Ce bilan rapide nous aide à évaluer votre situation et à vous orienter.{"\n\n"}
                Vos données sont 100% confidentielles.
            </Text>
            <TouchableOpacity 
                style={styles.noteBtn} 
                onPress={() => setShowNote(true)}
            >
                <Text style={styles.noteBtnText}>Note importante</Text>
                <Ionicons name="information-circle-outline" size={18} color="#64748B" />
            </TouchableOpacity>

            <Pressable style={styles.primaryBtn} onPress={() => setStep(1)}>
                <Text style={styles.primaryBtnText}>Démarrer mon bilan</Text>
            </Pressable>

            <Modal
                animationType="fade"
                transparent={true}
                visible={showNote}
                onRequestClose={() => setShowNote(false)}
            >
                <TouchableOpacity 
                    style={styles.modalOverlay} 
                    activeOpacity={1} 
                    onPress={() => setShowNote(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Ionicons name="warning-outline" size={28} color="#F59E0B" />
                            <Text style={styles.modalTitle}>Important</Text>
                        </View>
                        <Text style={styles.modalText}>
                            Ce calcul de risque est fourni à titre informatif uniquement.{"\n\n"}
                            Il ne remplace pas un bilan médical complet ni l’avis d’un professionnel de santé.{"\n\n"}
                            Pour toute décision concernant votre santé ou la réalisation d’un test PSA, consultez un médecin.
                        </Text>
                        <TouchableOpacity 
                            style={styles.modalCloseBtn} 
                            onPress={() => setShowNote(false)}
                        >
                            <Text style={styles.modalCloseBtnText}>J'ai compris</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );

    const renderQuestion = () => {
        const question = QUESTIONS[step - 1];
        return (
            <View style={styles.content}>
                <View style={styles.progressHeader}>
                    <Text style={styles.stepText}>Question {step} sur 8</Text>
                    <View style={styles.progressBarBg}>
                        <Animated.View style={[styles.progressBarFill, { width: progressAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', '100%']
                        }) }]} />
                    </View>
                </View>
                <Text style={styles.questionText}>{question.text}</Text>
                <View style={styles.optionsContainer}>
                    {question.options.map((opt, index) => (
                        <Pressable 
                            key={index} 
                            style={styles.optionBtn}
                            onPress={() => handleAnswer(question.id, opt.value, opt.points)}
                        >
                            <Text style={styles.optionText}>{opt.label}</Text>
                            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
                        </Pressable>
                    ))}
                </View>
            </View>
        );
    };

    const renderAnalysis = () => (
        <View style={[styles.content, { justifyContent: 'center' }]}>
            <View style={styles.analysisIconContainer}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <View style={styles.pulseIcon}>
                    <Ionicons name="shield-checkmark" size={60} color="#3B82F6" />
                </View>
            </View>
            <Text style={styles.analysisText}>Analyse sécurisée de vos réponses...</Text>
        </View>
    );

    const renderResult = () => {
        const config = {
            'Faible': {
                title: "Tout semble normal !",
                desc: "Vos symptômes urinaires sont minimes ou absents.",
                action: "Programmer mon rappel annuel",
                icon: "checkmark-circle",
                color: "#10B981"
            },
            'Modéré': {
                title: "Faisons le point.",
                desc: "Vous présentez quelques symptômes fréquents qui méritent d'être discutés pour votre confort au quotidien.",
                action: "Prendre RDV en téléconsultation",
                icon: "information-circle",
                color: "#F59E0B"
            },
            'Élevé': {
                title: "Un examen est nécessaire.",
                desc: "Certains signes nécessitent une attention particulière. Nous vous recommandons de consulter un spécialiste.",
                action: "Trouver un urologue à proximité",
                icon: "alert-circle",
                color: "#EF4444"
            }
        }[riskLevel];

        return (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
                <View style={[styles.resultHeader, { backgroundColor: config.color + '15' }]}>
                    <Ionicons name={config.icon as any} size={80} color={config.color} />
                </View>
                <Text style={[styles.resultTitle, { color: config.color }]}>{config.title}</Text>
                <Text style={styles.resultDesc}>{config.desc}</Text>

                <View style={styles.resultStats}>
                    <View style={styles.statItem}>
                        <Text style={styles.statLabel}>Score Total</Text>
                        <Text style={styles.statValue}>{totalScore}</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statLabel}>Risque</Text>
                        <Text style={[styles.statValue, { color: config.color }]}>{riskLevel}</Text>
                    </View>
                </View>

                {/* Modules Section */}
                <View style={styles.modulesContainer}>
                    <Text style={styles.modulesHeader}>Recommandations sur-mesure</Text>
                    {selectedModules.map((module) => (
                        <View key={module.id} style={styles.moduleCard}>
                            <View style={[styles.moduleIconBox, { backgroundColor: module.color + '10' }]}>
                                <Ionicons name={module.icon as any} size={24} color={module.color} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.moduleTitle}>{module.titre}</Text>
                                <Text style={styles.moduleDesc}>{module.message_court}</Text>
                                <View style={styles.moduleActions}>
                                    {module.actions.map((action, i) => (
                                        <View key={i} style={styles.actionItem}>
                                            <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                                            <Text style={styles.actionText}>{action}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        </View>
                    ))}
                </View>

                <View style={{ width: '100%', marginTop: 20 }}>
                    <Pressable 
                        style={[styles.primaryBtn, { backgroundColor: config.color, marginTop: 0 }]}
                        onPress={() => {
                            if (riskLevel === 'Élevé') navigation.navigate('HospitalMap');
                            else if (riskLevel === 'Modéré') navigation.navigate('ConsultationCategorie', { category: 'urologie' });
                            else navigation.goBack();
                        }}
                    >
                        <Text style={styles.primaryBtnText}>{config.action}</Text>
                    </Pressable>

                    <Pressable style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
                        <Text style={styles.secondaryBtnText}>Retour à l'accueil</Text>
                    </Pressable>
                </View>
            </ScrollView>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="close" size={24} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>Bilan Prostate</Text>
            </View>

            {step === 0 && renderIntro()}
            {(step >= 1 && step <= 8) && renderQuestion()}
            {step === 9 && renderAnalysis()}
            {step === 10 && renderResult()}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    backBtn: { padding: 8 },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800', color: '#1E293B', marginRight: 40 },
    content: { flex: 1, padding: 24, alignItems: 'center' },
    iconContainer: { marginVertical: 40 },
    mainIcon: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
    title: { fontSize: 28, fontWeight: '900', color: '#1E293B', textAlign: 'center', marginBottom: 20 },
    description: { fontSize: 16, color: '#64748B', textAlign: 'center', lineHeight: 24, paddingHorizontal: 10 },
    primaryBtn: { backgroundColor: '#3B82F6', width: '100%', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 'auto', elevation: 2 },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    noteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16, padding: 10 },
    noteBtnText: { color: '#64748B', fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
    
    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: '#fff', borderRadius: 24, padding: 24, width: '100%', maxWidth: 400, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    modalTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
    modalText: { fontSize: 15, color: '#475569', lineHeight: 22, fontWeight: '600', marginBottom: 24 },
    modalCloseBtn: { backgroundColor: '#F1F5F9', padding: 16, borderRadius: 16, alignItems: 'center' },
    modalCloseBtnText: { color: '#1E293B', fontSize: 16, fontWeight: '800' },

    secondaryBtn: { marginTop: 15, padding: 10 },
    secondaryBtnText: { color: '#64748B', fontWeight: '700' },
    
    // Question Styles
    progressHeader: { width: '100%', marginBottom: 30 },
    stepText: { fontSize: 14, color: '#94A3B8', fontWeight: '700', marginBottom: 10 },
    progressBarBg: { height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, overflow: 'hidden' },
    progressBarFill: { height: '100%', backgroundColor: '#3B82F6' },
    questionText: { fontSize: 22, fontWeight: '800', color: '#1E293B', marginBottom: 30, lineHeight: 30, textAlign: 'left', alignSelf: 'flex-start' },
    optionsContainer: { width: '100%', gap: 12 },
    optionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', elevation: 1 },
    optionText: { fontSize: 16, fontWeight: '700', color: '#334155' },

    // Analysis Styles
    analysisIconContainer: { marginBottom: 30, alignItems: 'center' },
    pulseIcon: { position: 'absolute', top: -10 },
    analysisText: { fontSize: 18, color: '#64748B', fontWeight: '600' },

    // Result Styles
    resultHeader: { width: 160, height: 160, borderRadius: 80, alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
    resultTitle: { fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 15 },
    resultDesc: { fontSize: 16, color: '#64748B', textAlign: 'center', lineHeight: 24, paddingHorizontal: 20, marginBottom: 40 },
    resultStats: { flexDirection: 'row', backgroundColor: '#F8FAFC', padding: 20, borderRadius: 24, width: '100%', marginBottom: 40, alignItems: 'center' },
    statItem: { flex: 1, alignItems: 'center' },
    statLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', marginBottom: 5 },
    statValue: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
    statDivider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
    scrollContent: { padding: 24, alignItems: 'center' },
    modulesContainer: { width: '100%', marginBottom: 30 },
    modulesHeader: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 15, alignSelf: 'flex-start' },
    moduleCard: { flexDirection: 'row', backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, marginBottom: 12, gap: 12, borderWidth: 1, borderColor: '#F1F5F9' },
    moduleIconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    moduleTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 2 },
    moduleDesc: { fontSize: 13, color: '#64748B', lineHeight: 18, marginBottom: 10 },
    moduleActions: { gap: 6 },
    actionItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    actionText: { fontSize: 12, color: '#475569', fontWeight: '600' }
});
