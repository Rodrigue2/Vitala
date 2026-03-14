import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    Animated,
    Modal,
    Pressable,
    Platform,
    TextInput,
    Image,
    Share,
    Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveHealthScoreHistory, getHealthScoreHistory, getPatientProfile } from '../services/database';

const { width, height } = Dimensions.get('window');

interface HealthScoreModalProps {
    visible: boolean;
    onClose: () => void;
    onComplete?: (score: number) => void;
    onNavigate?: (route: string) => void;
}

const STEPS = [
    {
        id: 'start',
        title: 'Score de Santé',
        subtitle: 'Évaluez votre santé en moins de 2 minutes.',
        description: 'Vitalia calcule votre score basé sur vos habitudes et antécédents afin de vous proposer un parcours personnalisé.',
        buttonText: 'Commencer le test',
        icon: 'fitness',
        color: '#039790'
    },
    {
        id: 'current_health',
        title: 'Votre santé aujourd’hui',
        question: 'Avez-vous déjà été diagnostiqué(e) avec l’une de ces maladies ?',
        type: 'multiple',
        options: [
            { id: 'htn', label: 'Hypertension', value: 0 },
            { id: 'diabetes', label: 'Diabète', value: 0 },
            { id: 'heart', label: 'Maladie cardiaque', value: 0 },
            { id: 'asthma', label: 'Asthme / Problèmes respiratoires', value: 0 },
            { id: 'chronic', label: 'Autre maladie chronique', value: 0 },
            { id: 'none', label: 'Aucune', value: 0, exclusive: true }
        ],
        conditional: {
            showIf: (answers: any) => answers.current_health?.length > 0 && !answers.current_health.includes('none'),
            question: 'Êtes-vous suivi(e) par un professionnel de santé ?',
            type: 'single',
            options: [
                { id: 'regular', label: 'Oui régulièrement', value: 0 },
                { id: 'sometimes', label: 'Parfois', value: 0 },
                { id: 'no', label: 'Non', value: 0 }
            ]
        }
    },
    {
        id: 'family_history',
        title: 'Santé dans votre famille',
        question: 'Dans votre famille proche (parents, frères/sœurs) :',
        type: 'multiple',
        options: [
            { id: 'diabetes', label: 'Diabète', value: 0 },
            { id: 'htn', label: 'Hypertension', value: 0 },
            { id: 'heart', label: 'Maladie cardiaque', value: 0 },
            { id: 'cancer', label: 'Cancer', value: 0 },
            { id: 'none', label: 'Aucun', value: 0, exclusive: true }
        ]
    },
    {
        id: 'biometry',
        title: 'Votre Biométrie',
        subtitle: 'Optionnel : aide à calculer votre IMC.',
        icon: 'bar-chart',
        color: '#0EA5E9',
        questions: [
            {
                id: 'weight',
                question: 'Votre poids (kg) :',
                type: 'numeric',
                placeholder: 'Ex: 75'
            },
            {
                id: 'height',
                question: 'Votre taille (cm) :',
                type: 'numeric',
                placeholder: 'Ex: 180'
            }
        ]
    },
    {
        id: 'activity',
        title: 'Votre niveau d’activité',
        questions: [
            {
                id: 'days',
                question: '1. Combien de jours par semaine faites-vous au moins 30 minutes d’activité ?',
                type: 'single',
                options: [
                    { id: '0', label: '0', value: 0 },
                    { id: '1-2', label: '1–2', value: 8 },
                    { id: '3-4', label: '3–4', value: 14 },
                    { id: '5+', label: '5+', value: 20 }
                ]
            },
            {
                id: 'type',
                question: '2. Type d’activité principale :',
                type: 'single',
                options: [
                    { id: 'walk', label: 'Marche', value: 0 },
                    { id: 'moderate', label: 'Sport modéré', value: 0 },
                    { id: 'intense', label: 'Sport intense', value: 0 },
                    { id: 'none', label: 'Aucune', value: 0 }
                ]
            },
            {
                id: 'sitting',
                question: '3. Temps passé assis par jour :',
                type: 'single',
                options: [
                    { id: '<4h', label: '< 4h', value: 0 },
                    { id: '4-6h', label: '4–6h', value: 0 },
                    { id: '6-8h', label: '6–8h', value: 0 },
                    { id: '>8h', label: '> 8h', value: -4 }
                ]
            }
        ]
    },
    {
        id: 'diet',
        title: 'Vos habitudes alimentaires',
        questions: [
            {
                id: 'fruits',
                question: '1. Fruits et légumes :',
                type: 'single',
                options: [
                    { id: 'rarely', label: 'Rarement', value: 0 },
                    { id: '1-2', label: '1–2 fois/semaine', value: 0 },
                    { id: '3-5', label: '3–5 fois/semaine', value: 0 },
                    { id: 'daily', label: 'Tous les jours', value: 6 }
                ]
            },
            {
                id: 'junk',
                question: '2. Boissons sucrées / fast-food :',
                type: 'single',
                options: [
                    { id: 'rarely', label: 'Rarement', value: 5 },
                    { id: 'occasional', label: 'Occasionnellement', value: 0 },
                    { id: 'often', label: 'Souvent', value: 0 }
                ]
            },
            {
                id: 'salt',
                question: '3. Sel dans votre alimentation :',
                type: 'single',
                options: [
                    { id: 'low', label: 'Faible', value: 4 },
                    { id: 'moderate', label: 'Modéré', value: 4 },
                    { id: 'high', label: 'Élevé', value: 0 }
                ]
            }
        ]
    },
    {
        id: 'risks',
        title: 'Quelques habitudes',
        questions: [
            {
                id: 'tobacco',
                question: '1. Tabac :',
                type: 'single',
                options: [
                    { id: 'never', label: 'Jamais', value: 0 },
                    { id: 'former', label: 'Ancien fumeur', value: 0 },
                    { id: 'occasional', label: 'Occasionnel', value: 0 },
                    { id: 'regular', label: 'Régulier', value: 0 }
                ]
            },
            {
                id: 'alcohol',
                question: '2. Alcool :',
                type: 'single',
                options: [
                    { id: 'never', label: 'Jamais', value: 0 },
                    { id: 'occasional', label: 'Occasionnel', value: 0 },
                    { id: 'regular', label: 'Régulier', value: 0 },
                    { id: 'excessive', label: 'Excessif', value: 0 }
                ]
            }
        ]
    },
    {
        id: 'sleep',
        title: 'Votre sommeil',
        questions: [
            {
                id: 'duration',
                question: '1. Durée moyenne par nuit :',
                type: 'single',
                options: [
                    { id: '<5h', label: '< 5h', value: 0 },
                    { id: '5-6h', label: '5–6h', value: 2 },
                    { id: '7-8h', label: '7–8h', value: 5 },
                    { id: '>8h', label: '> 8h', value: 4 }
                ]
            },
            {
                id: 'quality',
                question: '2. Qualité perçue du sommeil :',
                type: 'single',
                options: [
                    { id: 'bad', label: 'Mauvaise', value: 0 },
                    { id: 'average', label: 'Moyenne', value: 0 },
                    { id: 'good', label: 'Bonne', value: 0 }
                ]
            }
        ]
    },
    {
        id: 'wellbeing',
        title: 'Comment vous sentez-vous ?',
        questions: [
            {
                id: 'stress',
                question: '1. Niveau de stress quotidien :',
                type: 'single',
                options: [
                    { id: 'low', label: 'Faible', value: 15 },
                    { id: 'moderate', label: 'Modéré', value: 10 },
                    { id: 'high', label: 'Élevé', value: 5 },
                    { id: 'very_high', label: 'Très élevé', value: 0 }
                ]
            },
            {
                id: 'feeling',
                question: '2. Ressentez-vous souvent :',
                type: 'multiple',
                options: [
                    { id: 'fatigue', label: 'Fatigue', value: -2 },
                    { id: 'anxiety', label: 'Anxiété', value: -2 },
                    { id: 'lack_of_mo', label: 'Démotivation', value: -2 },
                    { id: 'none', label: 'Aucun', value: 0, exclusive: true }
                ]
            }
        ]
    },
    {
        id: 'prevention',
        title: 'Suivi médical',
        questions: [
            {
                id: 'last_check',
                question: '1. Dernière consultation médicale :',
                type: 'single',
                options: [
                    { id: '<1y', label: '< 1 an', value: 8 },
                    { id: '1-3y', label: '1–3 ans', value: 5 },
                    { id: '>3y', label: '> 3 ans', value: 2 },
                    { id: 'never', label: 'Jamais', value: 0 }
                ]
            },
            {
                id: 'exams',
                question: '2. Examens récents :',
                type: 'multiple',
                options: [
                    { id: 'bp', label: 'Tension', value: 1 },
                    { id: 'sugar', label: 'Glycémie', value: 1 },
                    { id: 'chol', label: 'Cholestérol', value: 1 },
                    { id: 'none', label: 'Aucun', value: 0, exclusive: true }
                ]
            }
        ]
    },
    {
        id: 'heart_age',
        title: 'Votre santé cardiaque',
        subtitle: 'Un indicateur clé de votre vitalité cardiaque.',
        description: 'Ce test évalue l’écart entre votre âge civil et l’âge réel de votre système cardiovasculaire.',
        icon: 'heart',
        color: '#E11D48',
        questions: [
            {
                id: 'sex',
                question: 'Sexe',
                type: 'single',
                options: [
                    { id: 'M', label: 'Masculin', value: 0 },
                    { id: 'F', label: 'Féminin', value: 0 }
                ]
            },
            {
                id: 'civil',
                question: '1. Quel est votre âge actuel ?',
                type: 'numeric',
                placeholder: 'Votre âge'
            },
            {
                id: 'avatar',
                question: '2. choisissez l\'icône qui va le plus avec votre forme',
                type: 'single',
                options: [
                    { id: 'athletic', label: 'Athlétique', value: 0, image: require('../../assets/characters/athletic.jpg') },
                    { id: 'rectilinear', label: 'Rectiligne', value: 1, image: require('../../assets/characters/rectilinear.jpg') },
                    { id: 'pear', label: 'Poire', value: 2, image: require('../../assets/characters/pear.jpg') },
                    { id: 'apple', label: 'Pomme', value: 5, image: require('../../assets/characters/apple.jpg') }
                ]
            },
            {
                id: 'breathing',
                question: '3. Comment évaluez-vous votre confort respiratoire au quotidien ?',
                type: 'single',
                options: [
                    { id: 'green', label: 'Normal / Fluide (aucune gêne particulière)', value: 0 },
                    { id: 'smoke', label: 'Difficile / Essoufflement rapide (fumeur, asthme ou autre gêne)', value: 7 }
                ]
            },
            {
                id: 'heritage',
                question: '4. Des membres de votre famille proche (parents, fratrie) souffrent-ils de pathologies chroniques ?',
                type: 'single',
                options: [
                    { id: 'no', label: 'Aucun antécédent connu.', value: 0 },
                    { id: 'yes', label: 'Oui (Hypertension, diabète, maladies cardiaques, etc.).', value: 3 },
                    { id: 'unknown', label: 'Je ne sais pas', value: 1 }
                ]
            },
            {
                id: 'resistance',
                question: '5. Comment réagissez-vous lors d\'un effort physique modéré (ex: monter deux étages à pied) ?',
                type: 'single',
                options: [
                    { id: 'fit', label: 'Je récupère facilement sans essoufflement marqué.', value: 0 },
                    { id: 'weak', label: 'Je me sens rapidement essoufflé ou fatigué.', value: 2 },
                    { id: 'palpitations', label: 'J\'ai des palpitations', value: 4 }
                ]
            }
        ]
    }
];

export const HealthScoreModal = ({ visible, onClose, onComplete, onNavigate }: HealthScoreModalProps) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [answers, setAnswers] = useState<any>({});
    const [score, setScore] = useState(0);
    const [isFinished, setIsFinished] = useState(false);
    const [view, setView] = useState<'menu' | 'test' | 'summary' | 'recommendations' | 'evolution' | 'about'>('menu');
    const [history, setHistory] = useState<any[]>([]);
    const [activeRecommendations, setActiveRecommendations] = useState<any[]>([]);
    const [lastScoreDetails, setLastScoreDetails] = useState<any>(null);
    const [profileAge, setProfileAge] = useState<string>("");
    const [profileSex, setProfileSex] = useState<string>("");
    const [profileWeight, setProfileWeight] = useState<number | null>(null);
    const [profileHeight, setProfileHeight] = useState<number | null>(null);

    const progressAnim = useRef(new Animated.Value(0)).current;
    const scrollRef = useRef<ScrollView>(null);

    useEffect(() => {
        if (visible) {
            loadInitialData();
        }
    }, [visible]);

    useEffect(() => {
        const progress = (currentStep / STEPS.length) * 100;
        Animated.timing(progressAnim, {
            toValue: progress,
            duration: 300,
            useNativeDriver: false
        }).start();
    }, [currentStep]);

    const handleShare = async () => {
        Alert.alert(
            "Partager mon score",
            "Voulez-vous inclure votre score de santé dans le message ?",
            [
                { 
                    text: "Sans mon score", 
                    onPress: () => executeShare(false) 
                },
                { 
                    text: "Avec mon score", 
                    onPress: () => executeShare(true) 
                },
                { text: "Annuler", style: "cancel" }
            ]
        );
    };

    const executeShare = async (includeScore: boolean) => {
        try {
            let message = "";
            const s = score;

            if (s >= 90) {
                message = includeScore 
                    ? `Salut ! Je me sens super bien 💪 Mon cœur bat fort 💚 et mon score santé Vitalia est de *${s}* ! Je suis dans le top des Ivoiriens de mon âge 🏆 Et toi, es-tu dans le top ? 👉 Faire le test`
                    : `Salut ! Je me sens super bien 💪 Mon cœur bat fort 💚. Je suis dans le top des Ivoiriens de mon âge 🏆 Et toi, es-tu dans le top ? 👉 Faire le test`;
            } else if (s >= 80) {
                message = includeScore
                    ? `Hey ! Je viens de tester mon cœur 💓 Mon score Vitalia : *${s}*💚 Mon cœur est au top 😎 Qui peut me rattraper ? 👉 Relever le défi`
                    : `Hey ! Je viens de tester mon cœur 💓 Mon cœur est au top 😎 Qui peut me rattraper ? 👉 Relever le défi`;
            } else if (s >= 75) {
                message = includeScore
                    ? `Salut ! Je me sens plutôt bien 🌿 Mon cœur bat 💚 et mon score santé Vitalia est de *${s}*. Pas mal, mais je peux encore progresser 😉 Et toi, ton cœur est-il prêt ? 👉 Faire le test`
                    : `Salut ! Je me sens plutôt bien 🌿 Mon cœur bat 💚. Pas mal, mais je peux encore progresser 😉 Et toi, ton cœur est-il prêt ? 👉 Faire le test`;
            } else if (s >= 70) {
                message = includeScore
                    ? `Coucou ! Mon score Vitalia : *${s}* 💚 Mon cœur va bien, mais je veux encore m’améliorer 💪 Qui veut tester son cœur pour progresser avec moi ? 👉 Tester ton cœur`
                    : `Coucou ! Mon cœur va bien, mais je veux encore m’améliorer 💪 Qui veut tester son cœur pour progresser avec moi ? 👉 Tester ton cœur`;
            } else if (s >= 65) {
                message = includeScore
                    ? `Salut ! Je me sens bien 💛 Mon cœur bat 💚 et mon score santé Vitalia est de *${s}*. Je vais m’améliorer et protéger mon cœur ! Et toi, ton cœur est-il prêt à progresser ? 👉 Faire le test`
                    : `Salut ! Je me sens bien 💛 Mon cœur bat 💚. Je vais m’améliorer et protéger mon cœur ! Et toi, ton cœur est-il prêt à progresser ? 👉 Faire le test`;
            } else if (s >= 60) {
                message = includeScore
                    ? `Hey ! Mon score Vitalia : *${s}* 💚 Mon cœur a besoin d’un petit boost 💪 Mais ensemble, on peut progresser ! 👉 Découvrir ton score`
                    : `Hey ! Mon cœur a besoin d’un petit boost 💪 Mais ensemble, on peut progresser ! 👉 Découvrir ton score`;
            } else if (s > 50) {
                message = includeScore
                    ? `Salut ! Je commence à travailler sur ma santé ⚡ Mon cœur bat 💓 et mon score santé Vitalia est de *${s}*. Je vais progresser, et toi ? Teste ton score pour protéger ton cœur ! 👉 Faire le test`
                    : `Salut ! Je commence à travailler sur ma santé ⚡ Mon cœur bat 💓. Je vais progresser, et toi ? Teste ton score pour protéger ton cœur ! 👉 Faire le test`;
            } else {
                message = includeScore
                    ? `Hey ! Mon score Vitalia : *${s}* 💚 Mon cœur a encore du chemin à faire 💪 Mais on peut s’améliorer ensemble ! 👉 Découvrir ton score`
                    : `Hey ! Mon cœur a encore du chemin à faire 💪 Mais on peut s’améliorer ensemble ! 👉 Découvrir ton score`;
            }

            await Share.share({
                message: message,
                title: "Mon Score de Santé Vitalia"
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    const loadInitialData = async () => {
        try {
            console.log('🔄 Loading Health Score Initial Data...');
            let hist = await getHealthScoreHistory();

            if (hist.length === 0) {
                const backup = await AsyncStorage.getItem('vitala_health_history_backup');
                if (backup) {
                    hist = JSON.parse(backup);
                }
            }

            setHistory(hist);
            if (hist.length > 0) {
                setLastScoreDetails(hist[0]);
                setScore(hist[0].score_global);
                setActiveRecommendations(getRecommendations(
                    hist[0].score_global, 
                    hist[0].facteurs_faibles || [],
                    { 
                        S1: (hist[0].s_mode_vie || 100) / 100,
                        S2: (hist[0].s_risques || 100) / 100,
                        S3: (hist[0].s_mental || 100) / 100,
                        S4: (hist[0].s_prevention || 100) / 100
                    },
                    hist[0].score_heart_age,
                    parseInt(hist[0].answers?.heart_age?.civil) || 0
                ));
            } else {
                setScore(0);
                setLastScoreDetails(null);
                setActiveRecommendations([]);
            }

            // Prefill data from profile
            const profile = await getPatientProfile();
            console.log('👤 [HealthScore] Fetched profile:', profile);
            if (profile) {
                const ageStr = profile.age ? profile.age.toString() : "";
                const sexStr = profile.sexe || "";
                const weightVal = profile.poids || null;
                const heightVal = profile.taille || null;

                setProfileAge(ageStr);
                setProfileSex(sexStr);
                setProfileWeight(weightVal);
                setProfileHeight(heightVal);

                setAnswers((prev: any) => ({
                    ...prev,
                    heart_age: {
                        ...(prev.heart_age || {}),
                        civil: ageStr,
                        sex: sexStr
                    },
                    biometry: {
                        weight: weightVal ? weightVal.toString() : "",
                        height: heightVal ? heightVal.toString() : ""
                    }
                }));
            }

            setView('menu');
        } catch (error) {
            console.error('❌ [HealthScore] loadInitialData failed:', error);
            setView('menu');
        }
    };

    const resetForm = () => {
        setIsFinished(false);
        setCurrentStep(0);
        setAnswers({
            heart_age: { 
                civil: profileAge || "",
                sex: profileSex || "" 
            },
            biometry: {
                weight: profileWeight ? profileWeight.toString() : "",
                height: profileHeight ? profileHeight.toString() : ""
            }
        });
    };

    const handleAnswer = (stepId: string, value: any, multi: boolean = false, subId?: string) => {
        setAnswers((prev: any) => {
            const next = { ...prev };
            if (subId) {
                if (!next[stepId]) next[stepId] = {};
                if (multi) {
                    const current = next[stepId][subId] || [];
                    const step = STEPS.find(s => s.id === stepId);
                    const q = step?.questions?.find((q: any) => q.id === subId);
                    const isExclusive = (q?.options?.find((o: any) => o.id === value) as any)?.exclusive;
                    
                    if (isExclusive) {
                        next[stepId][subId] = [value];
                    } else {
                        const filtered = current.filter((i: any) => {
                            const opt = q?.options?.find((o: any) => o.id === i) as any;
                            return !opt?.exclusive;
                        });
                        next[stepId][subId] = filtered.includes(value)
                            ? filtered.filter((i: any) => i !== value)
                            : [...filtered, value];
                    }
                } else {
                    next[stepId][subId] = value;
                }
            } else {
                if (multi) {
                    const current = next[stepId] || [];
                    const step = STEPS.find(s => s.id === stepId);
                    const isExclusive = (step?.options?.find((o: any) => o.id === value) as any)?.exclusive;
                    
                    if (isExclusive) {
                        next[stepId] = [value];
                    } else {
                        const filtered = current.filter((i: any) => {
                            const opt = step?.options?.find((o: any) => o.id === i) as any;
                            return !opt?.exclusive;
                        });
                        next[stepId] = filtered.includes(value)
                            ? filtered.filter((i: any) => i !== value)
                            : [...filtered, value];
                    }
                } else {
                    next[stepId] = value;
                }
            }
            return next;
        });
    };

    const calculateScore = () => {
        const heartAnswers = answers.heart_age || {};
        const civilAge = parseInt(heartAnswers.civil) || 0;
        let heartAgePoints = 0;

        // --- Heart Age Algorithm (Self-contained) ---
        const heartStep = STEPS.find(s => s.id === 'heart_age');
        ['avatar', 'breathing', 'heritage', 'resistance'].forEach(qId => {
            const ans = heartAnswers[qId];
            const q = heartStep?.questions?.find((q: any) => q.id === qId) as any;
            const opt = q?.options?.find((o: any) => o.id === ans);
            if (opt) heartAgePoints += opt.value || 0;
        });

        const dietAns = answers.diet?.fruits;
        if (dietAns === 'daily') heartAgePoints -= 1;
        else if (dietAns === 'rarely') heartAgePoints += 2;

        const sportAns = answers.activity?.days;
        if (sportAns === '5+') heartAgePoints -= 2;
        else if (sportAns === 'none' || sportAns === '0') heartAgePoints += 3;

        const rawHeartAge = civilAge + heartAgePoints;
        const finalHeartAge = Math.max(civilAge - 5, Math.min(civilAge + 20, rawHeartAge));

        // --- Global Health Score Algorithm v2 ---
        
        // S1: Mode de Vie (40%)
        let A = 0; // Activité
        const days = answers.activity?.days;
        if (days === '5+') A = 1;
        else if (days === '3-4') A = 0.7;
        else if (days === '1-2') A = 0.4;
        else A = 0;

        let N = 0.5; // Nutrition (default neutral)
        const fruits = answers.diet?.fruits;
        if (fruits === 'daily') N = 1;
        else if (fruits === 'rarely') N = 0;

        let imcVal = 1; // IMC (default normal)
        const weight = parseFloat(answers.biometry?.weight);
        const height = parseFloat(answers.biometry?.height);
        if (weight > 0 && height > 0) {
            const bmi = weight / ((height / 100) * (height / 100));
            if (bmi < 18.5) imcVal = 0.6;
            else if (bmi >= 18.5 && bmi < 25) imcVal = 1;
            else if (bmi >= 25 && bmi < 30) imcVal = 0.6;
            else imcVal = 0.2;
        }

        let S = 0.8; // Sommeil (default good)
        const sleepDur = answers.sleep?.duration;
        if (sleepDur === '7-8h') S = 1;
        else if (sleepDur === '5-6h') S = 0.4;
        else if (sleepDur === '>8h') S = 0.8;
        else if (sleepDur === '<5h') S = 0;

        const S1 = 0.40 * A + 0.30 * N + 0.20 * imcVal + 0.10 * S;

        // S2: Risques (30%)
        let P = 1; // Personal
        const currentHealth = answers.current_health || [];
        if (currentHealth.includes('none')) P = 1;
        else if (currentHealth.length >= 2) P = 0;
        else if (currentHealth.length === 1) {
            const followed = answers.current_health_cond === 'regular';
            P = followed ? 0.6 : 0.3;
        }

        let F = 1; // Family
        const famHistory = answers.family_history || [];
        if (famHistory.includes('none')) F = 1;
        else if (famHistory.length >= 2) F = 0.2;
        else F = 0.6;

        const S2 = 0.67 * P + 0.33 * F;

        // S3: Mental (15%)
        let stressScore = 0.7; // default moderate
        const stressAns = answers.wellbeing?.stress;
        if (stressAns === 'low') stressScore = 1;
        else if (stressAns === 'moderate') stressScore = 0.7;
        else if (stressAns === 'high') stressScore = 0.3;
        else if (stressAns === 'very_high') stressScore = 0;

        const symptoms = (answers.wellbeing?.feeling || []).filter((s: string) => s !== 'none').length;
        const S3 = Math.max(0, stressScore - (symptoms * 0.1));

        // S4: Prévention (15%)
        let C = 0; // Consultation
        const lastCheck = answers.prevention?.last_check;
        if (lastCheck === '<1y') C = 1;
        else if (lastCheck === '1-3y') C = 0.6;
        else if (lastCheck === '>3y') C = 0.3;
        else C = 0;

        let E = 0; // Exams
        const exams = (answers.prevention?.exams || []).filter((e: string) => e !== 'none').length;
        if (exams >= 2) E = 1;
        else if (exams === 1) E = 0.6;
        else E = 0;

        const S4 = 0.5 * C + 0.5 * E;

        const baseScore = Math.floor(100 * (0.4 * S1 + 0.3 * S2 + 0.15 * S3 + 0.15 * S4));

        // --- Heart Age Influence Algorithm ---
        // Formula: Impact = (Age_cardiaque - Age_reel) / Age_reel
        // Final_Score = Base_Score - (Impact * 40)
        
        let finalScoreValue = baseScore;
        if (civilAge > 0) {
            const impact = (finalHeartAge - civilAge) / civilAge;
            const adjustment = impact * 40;
            finalScoreValue = Math.round(baseScore - adjustment);
        }

        // Clamp final score between 0 and 100
        finalScoreValue = Math.max(0, Math.min(100, finalScoreValue));
        const factors = getRiskFactors(S1, S2, S3, S4);

        const details = {
            score_global: finalScoreValue,
            score_heart_age: finalHeartAge,
            date_test: new Date().toISOString(),
            facteurs_faibles: factors,
            answers: answers,
            s_mode_vie: Math.round(S1 * 100),
            s_risques: Math.round(S2 * 100),
            s_mental: Math.round(S3 * 100),
            s_prevention: Math.round(S4 * 100)
        };

        saveHealthScoreHistory(details);

        setScore(finalScoreValue);
        setLastScoreDetails(details);
        setActiveRecommendations(getRecommendations(finalScoreValue, factors, { S1, S2, S3, S4 }, finalHeartAge, civilAge));
        setHistory(prev => [details, ...prev]);
        onComplete?.(finalScoreValue);
    };

    const getRiskFactors = (S1: number, S2: number, S3: number, S4: number) => {
        const factors = [];
        if (S1 < 0.6) factors.push('Mode de vie à améliorer');
        if (S2 < 0.6) factors.push('Risques médicaux identifiés');
        if (S3 < 0.6) factors.push('Niveau de stress élevé');
        if (S4 < 0.6) factors.push('Suivi préventif insuffisant');
        return factors;
    };

    const getRecommendations = (score: number, factors: string[], subScores: any, heartAge?: number, civilAge?: number) => {
        const recs = [];
        const { S1, S2, S3, S4 } = subScores;

        // Lifestyle Modules
        if (parseFloat(answers.activity?.days) < 3 || answers.activity?.days === '0' || answers.activity?.days === '1-2') {
            recs.push({ id: 'activity', title: 'Reprise du sport', desc: 'Commencez par 20 min de marche 3x/semaine.', icon: 'walk', color: '#039790' });
        }
        
        const weight = parseFloat(answers.biometry?.weight);
        const height = parseFloat(answers.biometry?.height);
        if (weight > 0 && height > 0) {
            const bmi = weight / ((height / 100) * (height / 100));
            if (bmi >= 25) {
                recs.push({ id: 'imc', title: 'Gestion du poids', desc: 'Objectif : -5% de poids en 3 mois via une nutrition adaptée.', icon: 'scale', color: '#F59E0B' });
            }
        }

        if (answers.risks?.tobacco === 'regular' || answers.risks?.tobacco === 'occasional') {
            recs.push({ id: 'smoke', title: 'Sevrage tabagique', desc: 'Chaque jour sans tabac réduit votre risque d\'infarctus.', icon: 'no-smoking', color: '#EF4444' });
        }

        if (answers.risks?.alcohol === 'regular' || answers.risks?.alcohol === 'excessive') {
            recs.push({ id: 'alcohol', title: 'Réduction alcool', desc: 'Fixez-vous 2 jours sans alcool par semaine.', icon: 'wine', color: '#8B5CF6' });
        }

        if (S3 < 0.6) {
            recs.push({ id: 'mental', title: 'Gestion du stress', desc: 'Pratiquez 5 min de respiration par jour.', icon: 'brain', color: '#EC4899' });
        }

        if (S4 < 0.6) {
            recs.push({ id: 'medical', title: 'Bilan de santé', desc: 'Prenez rendez-vous pour un check-up complet.', icon: 'medical', color: '#6366F1' });
        }

        if (heartAge && civilAge && heartAge > civilAge) {
            const diff = heartAge - civilAge;
            // Ensure sport is recommended if heart is older
            if (!recs.find(r => r.id === 'activity')) {
                recs.unshift({ 
                    id: 'activity_heart', 
                    title: 'Sport & Cœur', 
                    desc: `Votre cœur a ${diff} ans de plus que vous. Pratiquez une activité physique régulière.`, 
                    icon: 'walk', 
                    color: '#039790' 
                });
            }
            // Add HTA followup
            recs.push({ 
                id: 'hta_followup', 
                title: 'Suivi parcours HTA', 
                desc: 'Consultez le parcours Hypertension Artérielle dans le module Bouclier Santé.', 
                icon: 'shield-checkmark', 
                color: '#EF4444',
                route: 'HTAPrevention'
            });
        }

        if (recs.length === 0 && score > 80) {
            recs.push({ id: 'keepup', title: 'Continuez ainsi !', desc: 'Activez la prévention pour rester en excellente santé.', icon: 'checkmark-circle', color: '#10B981' });
        }

        return recs;
    };

    const isStepValid = () => {
        const step = STEPS[currentStep];
        if (step.id === 'start') return true;
        
        // Make the biometry step completely optional as requested
        if (step.id === 'biometry') return true;

        if (step.questions) {
            return step.questions.every((q: any) => {
                const ans = answers[step.id]?.[q.id];
                if (q.type === 'multiple') {
                    return Array.isArray(ans) && ans.length > 0;
                }
                return ans !== undefined && ans !== null && ans !== '';
            });
        }

        const mainAns = answers[step.id];
        let isValid = false;
        if (step.type === 'multiple') {
            isValid = Array.isArray(mainAns) && mainAns.length > 0;
        } else {
            isValid = mainAns !== undefined && mainAns !== null && mainAns !== '';
        }

        if (isValid && step.conditional && step.conditional.showIf(answers)) {
            const condAns = answers[step.id + '_cond'];
            if (condAns === undefined || condAns === null || condAns === '') {
                return false;
            }
        }

        return isValid;
    };

    const nextStep = () => {
        if (!isStepValid()) return;
        if (currentStep < STEPS.length - 1) {
            setCurrentStep(prev => prev + 1);
            scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
        } else {
            calculateScore();
            setIsFinished(true);
            setView('summary');
            scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
        }
    };

    const prevStep = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
            scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
        }
    };

    const renderOption = (item: any, selected: boolean, onSelect: () => void, icon?: string) => (
        <TouchableOpacity
            key={item.id}
            style={[styles.optionButton, selected && styles.optionButtonSelected]}
            onPress={onSelect}
        >
            <View style={[styles.optionRadio, selected && styles.optionRadioSelected]}>
                {selected && <Ionicons name="checkmark" size={14} color="#FFF" />}
            </View>
            {item.image ? (
                <View style={[styles.optionIconBox, selected && styles.optionIconBoxSelected]}>
                    <Image source={item.image} style={styles.optionImage} resizeMode="contain" />
                </View>
            ) : icon ? (
                <View style={styles.optionIconBox}>
                    <Ionicons name={icon as any} size={20} color={selected ? "#039790" : "#64748B"} />
                </View>
            ) : null}
            <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{item.label}</Text>
        </TouchableOpacity>
    );

    const renderStepContent = () => {
        const step = STEPS[currentStep];
        if (step.id === 'start') {
            return (
                <View style={styles.startContent}>
                    <View style={styles.startIconBox}>
                        <LinearGradient colors={['#039790', '#05C1B8']} style={styles.startIconGradient}>
                            <Ionicons name={step.icon as any} size={50} color="#FFF" />
                        </LinearGradient>
                    </View>
                    <Text style={styles.startTitle}>{step.title}</Text>
                    <Text style={styles.startSubtitle}>{step.subtitle}</Text>
                    <Text style={styles.startDescription}>{step.description}</Text>
                    <TouchableOpacity style={styles.primaryButton} onPress={nextStep}>
                        <Text style={styles.primaryButtonText}>{step.buttonText}</Text>
                        <Ionicons name="arrow-forward" size={20} color="#FFF" />
                    </TouchableOpacity>
                </View>
            );
        }

        return (
            <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} style={styles.stepScroll}>
                <View style={styles.stepHeaderIntro}>
                    <View style={styles.stepHeaderIcon}>
                        <LinearGradient colors={[step.color || '#039790', (step.color || '#039790') + 'CC']} style={styles.stepIconGradient}>
                            <Ionicons name={(step.icon || 'fitness') as any} size={32} color="#FFF" />
                        </LinearGradient>
                    </View>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepSubtitle}>{step.subtitle}</Text>
                    {step.description && <Text style={styles.stepDescription}>{step.description}</Text>}
                </View>

                {step.questions ? (
                    step.questions.map((qBlock: any) => (
                        <View key={qBlock.id} style={styles.questionBlock}>
                            <Text style={styles.questionText}>{qBlock.question}</Text>
                            
                            {qBlock.id === 'sex' ? (
                                <View style={styles.discreteRow}>
                                    <View style={styles.discreteInfo}>
                                        <Ionicons 
                                            name={answers[step.id]?.[qBlock.id] === 'F' ? 'woman' : 'man'} 
                                            size={20} 
                                            color="#039790" 
                                            style={{ marginRight: 10 }} 
                                        />
                                        <Text style={styles.discreteText}>
                                            Sexe : <Text style={{ fontWeight: '800', color: '#0F172A' }}>
                                                {answers[step.id]?.[qBlock.id] === 'F' ? 'Féminin' : 'Masculin'}
                                            </Text>
                                        </Text>
                                    </View>
                                    <TouchableOpacity 
                                        style={styles.modifyBtn}
                                        onPress={() => {
                                            const current = answers[step.id]?.[qBlock.id] || 'M';
                                            handleAnswer(step.id, current === 'M' ? 'F' : 'M', false, qBlock.id);
                                        }}
                                    >
                                        <Text style={styles.modifyBtnText}>Modifier</Text>
                                        <Ionicons name="swap-horizontal" size={14} color="#039790" />
                                    </TouchableOpacity>
                                </View>
                            ) : qBlock.type === 'numeric' ? (
                                <View style={styles.numericInputContainer}>
                                    <TextInput
                                        style={styles.numericInput}
                                        placeholder={qBlock.placeholder}
                                        keyboardType="numeric"
                                        value={answers[step.id]?.[qBlock.id] || ''}
                                        onChangeText={(val) => handleAnswer(step.id, val, false, qBlock.id)}
                                    />
                                </View>
                            ) : null}

                            {step.id === 'heart_age' && qBlock.id === 'civil' && (
                                <View style={styles.autoSummaryContainer}>
                                    <Text style={[styles.autoSummaryLabel, { marginBottom: 10, color: '#039790', fontSize: 12 }]}>RAPPEL DE VOS HABITUDES :</Text>
                                    <View style={styles.autoSummaryRow}>
                                        <Ionicons name="walk" size={16} color="#039790" style={{ marginRight: 8 }} />
                                        <Text style={styles.autoSummaryLabel}>Sport : </Text>
                                        <Text style={styles.autoSummaryValue}>
                                            {(() => {
                                                const val = answers.activity?.days;
                                                const actStep = STEPS.find(s => s.id === 'activity') as any;
                                                const q = actStep?.questions?.find((q: any) => q.id === 'days') as any;
                                                const opt = q?.options?.find((o: any) => o.id === val);
                                                return opt ? `${opt.label} jours / semaine` : 'À renseigner';
                                            })()}
                                        </Text>
                                    </View>
                                    <View style={styles.autoSummaryRow}>
                                        <Ionicons name="restaurant" size={16} color="#F59E0B" style={{ marginRight: 8 }} />
                                        <Text style={styles.autoSummaryLabel}>Fruits & Légumes : </Text>
                                        <Text style={styles.autoSummaryValue}>
                                            {(() => {
                                                const val = answers.diet?.fruits;
                                                const dietStep = STEPS.find(s => s.id === 'diet') as any;
                                                const q = dietStep?.questions?.find((q: any) => q.id === 'fruits') as any;
                                                const opt = q?.options?.find((o: any) => o.id === val);
                                                return opt ? opt.label : 'À renseigner';
                                            })()}
                                        </Text>
                                    </View>
                                </View>
                            )}

                            {qBlock.type !== 'numeric' && qBlock.id !== 'sex' && (
                                <View style={styles.optionsGrid}>
                                    {qBlock.options.map((opt: any) => (
                                        renderOption(
                                            opt,
                                            qBlock.type === 'multiple'
                                                ? answers[step.id]?.[qBlock.id]?.includes(opt.id)
                                                : answers[step.id]?.[qBlock.id] === opt.id,
                                            () => handleAnswer(step.id, opt.id, qBlock.type === 'multiple', qBlock.id),
                                            opt.icon
                                        )
                                    ))}
                                </View>
                            )}
                        </View>
                    ))
                ) : (
                    <View style={styles.questionBlock}>
                        <Text style={styles.questionText}>{step.question}</Text>
                        <View style={styles.optionsGrid}>
                            {step.options?.map((opt: any) => (
                                renderOption(
                                    opt,
                                    step.type === 'multiple'
                                        ? answers[step.id]?.includes(opt.id)
                                        : answers[step.id] === opt.id,
                                    () => handleAnswer(step.id, opt.id, step.type === 'multiple'),
                                    opt.icon
                                )
                            ))}
                        </View>
                        {step.conditional && step.conditional.showIf(answers) && (
                            <View style={styles.conditionalBlock}>
                                <Text style={styles.questionText}>{step.conditional.question}</Text>
                                <View style={styles.optionsGrid}>
                                    {(step.conditional.options as any[]).map((opt: any) => (
                                        renderOption(
                                            opt,
                                            answers[step.id + '_cond'] === opt.id,
                                            () => handleAnswer(step.id + '_cond', opt.id)
                                        )
                                    ))}
                                </View>
                            </View>
                        )}
                    </View>
                )}
            </ScrollView>
        );
    };

    const renderSummary = () => {
        if (!lastScoreDetails) return null;
        const s = lastScoreDetails.score_global;
        const color = s > 80 ? '#10B981' : s > 60 ? '#F59E0B' : '#EF4444';
        const label = s > 80 ? 'EXCELLENT' : s > 60 ? 'BON' : 'À AMÉLIORER';

        return (
            <ScrollView showsVerticalScrollIndicator={false} style={styles.menuContainer}>
                <View style={styles.resultContent}>
                    <View style={styles.scoreCircleContainer}>
                        <View style={[styles.scoreOuterRing, { borderColor: color + '20' }]} />
                        <LinearGradient colors={[color, color + 'CC']} style={styles.scoreCircle}>
                            <Text style={styles.scoreValue}>{s}</Text>
                            <Text style={[styles.scoreLabel, { color: 'rgba(255,255,255,0.9)' }]}>{label}</Text>
                            <Text style={styles.scoreTotal}>SUR 100</Text>
                        </LinearGradient>
                    </View>

                    {lastScoreDetails.score_heart_age > 0 && (
                        <View style={[styles.heartAgeCard, { marginTop: 20 }]}>
                            <View style={styles.heartAgeHeader}>
                                <View style={styles.heartAgeIconBox}>
                                    <Ionicons name="heart" size={24} color="#E11D48" />
                                </View>
                                <View style={styles.heartAgeTextContent}>
                                    <Text style={styles.heartAgeTitle}>Âge Cardiaque</Text>
                                    <Text style={styles.heartAgeValue}>{lastScoreDetails.score_heart_age} ans</Text>
                                </View>
                            </View>
                            <View style={styles.heartAgeVerdictContainer}>
                                {(() => {
                                    const civil = parseInt(lastScoreDetails.answers?.heart_age?.civil) || 0;
                                    const diff = lastScoreDetails.score_heart_age - civil;
                                    const isYounger = diff < 0;
                                    return (
                                        <Text style={styles.heartAgeVerdict}>
                                            {isYounger
                                                ? "Votre cœur est plus jeune que votre âge civil ! Continuez ainsi."
                                                : diff === 0 
                                                    ? "Votre cœur a exactement votre âge."
                                                    : `Votre cœur a ${diff} an${diff > 1 ? 's' : ''} de plus que vous et agit sur votre score de santé globale.`}
                                        </Text>
                                    );
                                })()}
                            </View>
                        </View>
                    )}

                    <View style={{ width: '100%', marginTop: 30 }}>
                        <Text style={styles.evolutionTitle}>Facteurs de risque identifiés</Text>
                        <View style={styles.factorsList}>
                            {(lastScoreDetails.facteurs_faibles || []).map((f: string, i: number) => (
                                <View key={i} style={styles.factorTag}>
                                    <View style={styles.factorDot} />
                                    <Text style={styles.factorText}>{f}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={{ width: '100%', marginTop: 30 }}>
                        <Text style={styles.evolutionTitle}>Détails de vos réponses</Text>
                        <View style={styles.answersContainer}>
                            {STEPS.filter(s => s.id !== 'start').map((step: any) => {
                                const stepAns = lastScoreDetails.answers?.[step.id];
                                if (!stepAns) return null;

                                return (
                                    <View key={step.id} style={styles.answerCategory}>
                                        <Text style={styles.answerCategoryTitle}>{step.title}</Text>
                                        {(step.questions || [{ id: step.id, question: step.question, type: step.type, options: step.options }]).map((q: any) => {
                                            const val = step.questions ? stepAns[q.id] : stepAns;
                                            if (!val || val === '' || (Array.isArray(val) && val.length === 0)) return null;

                                            let displayVal = val;
                                            if (q.type === 'single') {
                                                const opt = q.options?.find((o: any) => o.id === val);
                                                displayVal = opt ? opt.label : val;
                                            } else if (q.type === 'multiple') {
                                                displayVal = val.map((id: string) => {
                                                    const opt = q.options?.find((o: any) => o.id === id);
                                                    return opt ? opt.label : id;
                                                }).join(', ');
                                            }

                                            return (
                                                <View key={q.id} style={styles.answerRow}>
                                                    <Text style={styles.answerQuestion}>{q.question || step.question}</Text>
                                                    <Text style={styles.answerValue}>{displayVal}</Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                );
                            })}
                        </View>
                    </View>

                    <TouchableOpacity 
                        style={[styles.primaryButton, { marginTop: 40, backgroundColor: '#1E293B' }]}
                        onPress={() => setView('recommendations')}
                    >
                        <Text style={styles.primaryButtonText}>Voir mes recommandations</Text>
                        <Ionicons name="arrow-forward" size={20} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </ScrollView>
        );
    };

    const renderMenu = () => (
        <View style={styles.menuContainer}>
            <View style={styles.menuHeader}>
                <View style={[styles.menuScoreCircle, { borderColor: score > 70 ? '#10B981' : '#F59E0B' }]}>
                    <Text style={styles.menuScoreValue}>{score || '--'}</Text>
                    <Text style={styles.menuScoreLabel}>Score</Text>
                </View>
                <View style={styles.menuHeaderText}>
                    <Text style={styles.menuTitle}>Score de Santé Vitalia</Text>
                    <Text style={styles.menuSubtitle}>
                        Dernier score : {history.length > 0 && history[0].date_test ? new Date(history[0].date_test).toLocaleDateString() : 'Jamais'}
                    </Text>
                    <View style={styles.shareSection}>
                        <Text style={styles.shareText}>Protège les personnes autour de toi</Text>
                        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
                            <Ionicons name="share-social" size={14} color="#FFF" />
                            <Text style={styles.shareBtnText}>Partager</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {(() => {
                const lastHeartEntry = history.find(entry => entry.score_heart_age > 0);
                
                return (
                    <View style={styles.heartAgeCard}>
                        <View style={styles.heartAgeHeader}>
                            <View style={styles.heartAgeIconBox}>
                                <Ionicons name="heart" size={24} color="#E11D48" />
                            </View>
                            <View style={styles.heartAgeTextContent}>
                                <Text style={styles.heartAgeTitle}>Votre Âge Cardiaque</Text>
                                <Text style={styles.heartAgeValue}>
                                    {lastHeartEntry ? `${lastHeartEntry.score_heart_age} ans` : '--'}
                                </Text>
                            </View>
                        </View>
                        
                        <View style={styles.heartAgeVerdictContainer}>
                            {lastHeartEntry ? (() => {
                                const civil = parseInt(lastHeartEntry.answers?.heart_age?.civil) || 0;
                                const diff = lastHeartEntry.score_heart_age - civil;
                                const isYounger = diff < 0;
                                const absDiff = Math.abs(diff);

                                if (diff === 0) {
                                    return (
                                        <Text style={styles.heartAgeVerdict}>
                                            Votre cœur a exactement votre âge.
                                        </Text>
                                    );
                                }

                                return (
                                    <>
                                        <View style={[styles.verdictIndicator, { backgroundColor: isYounger ? '#10B981' : '#EF4444' }]} />
                                        <Text style={styles.heartAgeVerdict}>
                                            Votre cœur a <Text style={{ fontWeight: '800' }}>{absDiff} an{absDiff > 1 ? 's' : ''}</Text> {isYounger ? 'de moins que vous.' : `de plus que vous et agit sur votre score de santé globale.`}
                                        </Text>
                                    </>
                                );
                            })() : (
                                <Text style={styles.heartAgeVerdict}>
                                    Réalisez le test complet pour estimer votre âge cardiaque.
                                </Text>
                            )}
                        </View>
                    </View>
                );
            })()}

            <View style={styles.menuGrid}>
                {[
                    { id: 'test', title: 'Nouveau Test', desc: 'Évaluez votre forme', icon: 'speedometer', color: '#6366F1' },
                    { id: 'summary', title: 'Mes Résultats', desc: 'Détails du score', icon: 'analytics', color: '#10B981' },
                    { id: 'recommendations', title: 'Recommandations', desc: 'Plan d’action', icon: 'bulb', color: '#F59E0B', badge: activeRecommendations.length > 0 },
                    { id: 'evolution', title: 'Historiques', desc: 'Détails des tests', icon: 'trending-up', color: '#039790' }
                ].map((item) => (
                    <TouchableOpacity 
                        key={item.id} 
                        style={styles.menuItem}
                        onPress={() => {
                            if (item.id === 'test') { resetForm(); setView('test'); }
                            else if (item.id === 'summary' && !lastScoreDetails) { resetForm(); setView('test'); }
                            else setView(item.id as any);
                        }}
                    >
                        <View style={[styles.menuItemIcon, { backgroundColor: item.color + '15' }]}>
                            <Ionicons name={item.icon as any} size={24} color={item.color} />
                        </View>
                        <Text style={styles.menuItemTitle}>{item.id === 'test' && lastScoreDetails ? 'Refaire le test' : item.title}</Text>
                        <Text style={styles.menuItemDesc}>{item.desc}</Text>
                        {item.badge && <View style={styles.badge} />}
                    </TouchableOpacity>
                ))}
            </View>

            <TouchableOpacity style={styles.closeMenuBtn} onPress={onClose}>
                <Text style={styles.closeMenuBtnText}>Fermer</Text>
            </TouchableOpacity>
        </View>
    );

    const renderRecommendations = () => (
        <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>Recommandations</Text>
            <Text style={styles.sectionDesc}>Basé sur vos résultats, voici les actions prioritaires :</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.recommendationsScroll}>
                {activeRecommendations.length > 0 ? (
                    activeRecommendations.map((rec) => (
                        <View key={rec.id} style={styles.recCard}>
                            <View style={[styles.recCardIcon, { backgroundColor: rec.color + '15' }]}>
                                <Ionicons name={rec.icon as any} size={26} color={rec.color} />
                            </View>
                            <View style={styles.recCardContent}>
                                <Text style={styles.recCardTitle}>{rec.title}</Text>
                                <Text style={styles.recCardDesc}>{rec.desc}</Text>
                                <TouchableOpacity 
                                    style={styles.recCardAction}
                                    onPress={() => {
                                        if (rec.route) {
                                            onNavigate?.(rec.route);
                                        }
                                    }}
                                >
                                    <Text style={[styles.recCardActionText, { color: rec.color }]}>Démarrer</Text>
                                    <Ionicons name="chevron-forward" size={12} color={rec.color} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))
                ) : (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="checkmark-circle-outline" size={60} color="#10B981" />
                        <Text style={styles.emptyTitle}>Tout va bien !</Text>
                        <Text style={styles.emptyDesc}>Continuez vos bonnes habitudes pour maintenir votre score.</Text>
                    </View>
                )}
            </ScrollView>
            <TouchableOpacity style={styles.closeMenuBtn} onPress={() => setView('menu')}>
                <Text style={styles.closeMenuBtnText}>Retour au menu</Text>
            </TouchableOpacity>
        </View>
    );

    const renderAbout = () => (
        <ScrollView showsVerticalScrollIndicator={false} style={styles.menuContainer}>
            <View style={styles.aboutContent}>
                <Text style={styles.aboutMainTitle}>À propos du Score de Santé et de l’Âge Cardiaque</Text>
                
                <Text style={styles.aboutParagraph}>
                    Le Score de Santé est calculé à partir de vos réponses à différents questionnaires de santé. Ces informations sont analysées par des algorithmes médicaux basés sur des modèles scientifiques validés et des recommandations internationales.
                </Text>
                
                <Text style={styles.aboutParagraph}>
                    Ces outils permettent d’estimer certains risques pour votre santé et de vous proposer des conseils personnalisés de prévention, afin de mieux comprendre et suivre votre état de santé.
                </Text>

                <View style={styles.aboutSeparator} />

                <Text style={styles.aboutSectionTitle}>Votre Âge Cardiaque : une estimation scientifique</Text>
                
                <Text style={styles.aboutParagraph}>
                    Votre Âge Cardiaque n’est pas une estimation faite au hasard. Il repose sur l’un des modèles mathématiques les plus robustes de la médecine moderne : <Text style={{ fontWeight: '700' }}>Algorithme de D’Agostino</Text>, issu de la célèbre <Text style={{ fontStyle: 'italic' }}>Framingham Heart Study</Text>.
                </Text>

                <View style={styles.scientificHighlight}>
                    <Ionicons name="globe-outline" size={20} color="#039790" style={{ marginRight: 10 }} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.highlightTitle}>Une référence mondiale</Text>
                        <Text style={styles.highlightText}>
                            Cet algorithme est utilisé par les cardiologues du monde entier pour prédire le risque cardiovasculaire. Il a été validé sur plusieurs décennies de recherche clinique afin d’identifier les facteurs qui peuvent faire vieillir prématurément les artères.
                        </Text>
                    </View>
                </View>

                <Text style={styles.aboutSectionTitle}>L’innovation Vitalia : rendre la médecine compréhensible</Text>
                
                <Text style={styles.aboutParagraph}>
                    Traditionnellement, ce calcul nécessite des données cliniques précises (comme le taux de cholestérol HDL ou la pression artérielle mesurée).
                </Text>

                <Text style={styles.aboutParagraph}>
                    L’innovation de Vitalia est d’avoir simplifié ces variables en questions accessibles du quotidien (silhouette, essoufflement, habitudes de vie, activité physique, etc.).
                </Text>

                <View style={styles.infoBox}>
                    <Text style={styles.infoBoxText}>
                        <Text style={{ fontWeight: '700' }}>Précision :</Text> certaines données sont estimées à l’aide de valeurs de substitution basées sur les moyennes épidémiologiques, afin d’alimenter les modèles de calcul.
                    </Text>
                </View>

                <Text style={styles.aboutParagraph}>
                    <Text style={{ fontWeight: '700' }}>Objectif :</Text> vous offrir une prise de conscience rapide de votre santé cardiovasculaire, sans attendre des examens médicaux.
                </Text>

                <TouchableOpacity 
                    style={styles.fullTestLink}
                    onPress={() => {
                        onNavigate?.('PreventionHome');
                    }}
                >
                    <Text style={styles.fullTestIcon}>🔎</Text>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.fullTestTitle}>Test de risque cardiovasculaire plus complet</Text>
                        <Text style={styles.fullTestDesc}>
                            Le test basé sur le modèle D’Agostino / Framingham peut également être réalisé de manière plus détaillée dans :
                        </Text>
                        <Text style={styles.fullTestPath}>🛡️ Bouclier Santé → Parcours Hypertension Artérielle (HTA)</Text>
                    </View>
                </TouchableOpacity>

                <View style={styles.aboutSeparator} />

                <View style={styles.disclaimerBox}>
                    <Text style={styles.disclaimerTitle}>⚠️ Important :</Text>
                    <Text style={styles.disclaimerText}>
                        Le Score de Santé et l’Âge Cardiaque sont des outils de prévention et de sensibilisation. Ils ne remplacent pas l’avis ni le diagnostic d’un professionnel de santé.
                    </Text>
                </View>

                <TouchableOpacity style={[styles.closeMenuBtn, { marginTop: 20 }]} onPress={() => setView('menu')}>
                    <Text style={styles.closeMenuBtnText}>Retour au menu</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );

    const renderEvolution = () => (
        <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>Votre Progression</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.evolutionScroll}>
                <View style={styles.evolutionHighlight}>
                    <View style={styles.evolutionMainValue}>
                        <Text style={styles.evolutionLabel}>Score actuel</Text>
                        <Text style={styles.evolutionScore}>{score}</Text>
                    </View>
                    {history.length > 1 && (
                        <View style={styles.evolutionDiffContainer}>
                            <Ionicons 
                                name={score >= history[1].score_global ? 'trending-up' : 'trending-down'} 
                                size={24} 
                                color={score >= history[1].score_global ? '#10B981' : '#EF4444'} 
                            />
                            <Text style={[styles.evolutionDiffText, { color: score >= history[1].score_global ? '#10B981' : '#EF4444' }]}>
                                {score >= history[1].score_global ? '+' : ''}{score - history[1].score_global} pts
                            </Text>
                            <Text style={styles.evolutionDiffSub}>Depuis le dernier test</Text>
                        </View>
                    )}
                </View>

                <Text style={styles.evolutionTitle}>Historique des tests</Text>
                <View style={styles.historyList}>
                    {history.map((item, index) => (
                        <View key={index} style={styles.historyItem}>
                            <View style={styles.historyDateBox}>
                                <Text style={styles.historyDate}>{new Date(item.date_test).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</Text>
                            </View>
                            <View style={styles.historyScoreBox}>
                                <Text style={[styles.historyScore, { color: item.score_global > 70 ? '#10B981' : '#F59E0B' }]}>{item.score_global}</Text>
                            </View>
                            <View style={styles.historyBarContainer}>
                                <View style={[styles.historyBar, { width: `${item.score_global}%`, backgroundColor: item.score_global > 70 ? '#10B981' : '#F59E0B' }]} />
                            </View>
                        </View>
                    ))}
                    {history.length === 0 && (
                        <Text style={styles.emptyDesc}>Aucun historique disponible.</Text>
                    )}
                </View>
            </ScrollView>
            <TouchableOpacity style={styles.closeMenuBtn} onPress={() => setView('menu')}>
                <Text style={styles.closeMenuBtnText}>Retour au menu</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <Pressable style={styles.dimmer} onPress={onClose} />
                <View style={styles.sheet}>
                    <View style={styles.handle} />
                    
                    <View style={styles.header}>
                        {view === 'test' && currentStep > 0 && !isFinished ? (
                            <TouchableOpacity style={styles.backBtn} onPress={prevStep}>
                                <Ionicons name="chevron-back" size={24} color="#0F172A" />
                            </TouchableOpacity>
                        ) : view === 'menu' ? (
                            <TouchableOpacity style={styles.backBtn} onPress={onClose}>
                                <Ionicons name="close" size={26} color="#0F172A" />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.backBtn} onPress={() => setView('menu')}>
                                <Ionicons name="close" size={24} color="#0F172A" />
                            </TouchableOpacity>
                        )}

                        {view === 'test' && !isFinished ? (
                            <View style={styles.progressContainer}>
                                <View style={styles.progressBarBg}>
                                    <Animated.View style={[styles.progressBarFill, { width: progressAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />
                                </View>
                                <Text style={styles.progressText}>{currentStep + 1}/{STEPS.length}</Text>
                            </View>
                        ) : (
                            <View style={{ alignItems: 'center' }}>
                                <Text style={styles.headerTitle}>
                                    {view === 'menu' ? 'Score de Santé Vitalia' : view === 'summary' ? 'Mes Résultats' : view === 'recommendations' ? 'Recommandations' : view === 'about' ? 'À Propos' : 'Historiques'}
                                </Text>
                                {view === 'menu' && (
                                    <TouchableOpacity 
                                        style={styles.infoNoteBtn}
                                        onPress={() => setView('about')}
                                    >
                                        <Ionicons name="information-circle-outline" size={14} color="#039790" />
                                        <Text style={styles.infoNoteText}>Note importante : à propos de ce score</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}

                        <View style={{ width: 40 }} />
                    </View>

                    <View style={styles.content}>
                        {view === 'menu' && renderMenu()}
                        {view === 'test' && renderStepContent()}
                        {view === 'summary' && renderSummary()}
                        {view === 'recommendations' && renderRecommendations()}
                        {view === 'evolution' && renderEvolution()}
                        {view === 'about' && renderAbout()}
                    </View>

                    {view === 'test' && !isFinished && STEPS[currentStep].id !== 'start' && (
                        <View style={styles.footer}>
                            <TouchableOpacity 
                                style={[styles.nextBtn, !isStepValid() && { backgroundColor: '#CBD5E1' }]} 
                                onPress={nextStep}
                                disabled={!isStepValid()}
                            >
                                <Text style={styles.nextBtnText}>
                                    {currentStep === STEPS.length - 1 ? 'Terminer' : 'Suivant'}
                                </Text>
                                <Ionicons name="arrow-forward" size={16} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    dimmer: {
        ...StyleSheet.absoluteFillObject,
    },
    sheet: {
        height: '92%',
        backgroundColor: '#F8FAFC',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
    },
    handle: {
        width: 40,
        height: 5,
        backgroundColor: '#CBD5E1',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        backgroundColor: '#FFF',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    backBtn: {
        padding: 5,
    },
    closeBtn: {
        padding: 5,
    },
    progressContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 15,
    },
    progressBarBg: {
        flex: 1,
        height: 8,
        backgroundColor: '#E2E8F0',
        borderRadius: 4,
        overflow: 'hidden',
        marginRight: 10,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#039790',
        borderRadius: 4,
    },
    progressText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
        width: 35,
    },
    content: {
        flex: 1,
    },
    menuContainer: {
        flex: 1,
        padding: 20,
    },
    menuHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 30,
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    menuScoreCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        borderWidth: 4,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 20,
    },
    menuScoreValue: {
        fontSize: 24,
        fontWeight: '800',
        color: '#0F172A',
    },
    menuScoreLabel: {
        fontSize: 10,
        color: '#64748B',
        fontWeight: '600',
    },
    menuHeaderText: {
        flex: 1,
        alignItems: 'center',
    },
    menuTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 4,
    },
    menuSubtitle: {
        fontSize: 13,
        color: '#64748B',
        marginBottom: 8,
    },
    shareSection: {
        alignItems: 'center',
        backgroundColor: '#F0FDFA',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 12,
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#CCFBF1',
        width: '100%',
    },
    shareText: {
        fontSize: 11,
        color: '#134E4A',
        fontWeight: '600',
        marginBottom: 8,
        textAlign: 'center',
    },
    shareBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#039790',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        gap: 4,
    },
    shareBtnText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '700',
    },
    menuGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    menuItem: {
        width: '48%',
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 20,
        marginBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    menuItemIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    menuItemTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 4,
    },
    menuItemDesc: {
        fontSize: 12,
        color: '#64748B',
        lineHeight: 16,
    },
    badge: {
        position: 'absolute',
        top: 15,
        right: 15,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#EF4444',
        borderWidth: 2,
        borderColor: '#FFF',
    },
    closeMenuBtn: {
        marginTop: 10,
        padding: 16,
        alignItems: 'center',
    },
    closeMenuBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#64748B',
    },
    startContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 30,
    },
    startIconBox: {
        marginBottom: 30,
    },
    startIconGradient: {
        width: 100,
        height: 100,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 8,
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
    },
    startTitle: {
        fontSize: 26,
        fontWeight: '800',
        color: '#0F172A',
        textAlign: 'center',
        marginBottom: 10,
    },
    startSubtitle: {
        fontSize: 16,
        color: '#039790',
        fontWeight: '600',
        marginBottom: 20,
        textAlign: 'center',
    },
    startDescription: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 40,
    },
    primaryButton: {
        flexDirection: 'row',
        backgroundColor: '#039790',
        paddingHorizontal: 30,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },
    primaryButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
        marginRight: 10,
    },
    stepScroll: {
        padding: 20,
    },
    stepHeaderIntro: {
        alignItems: 'center',
        marginBottom: 30,
    },
    stepHeaderIcon: {
        width: 64,
        height: 64,
        borderRadius: 20,
        marginBottom: 15,
        overflow: 'hidden',
    },
    stepIconGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0F172A',
        textAlign: 'center',
        marginBottom: 8,
    },
    stepSubtitle: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
    },
    stepDescription: {
        fontSize: 13,
        color: '#94A3B8',
        textAlign: 'center',
        marginTop: 5,
    },
    questionBlock: {
        marginBottom: 25,
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 20,
    },
    questionText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 15,
    },
    optionsGrid: {
        gap: 12,
    },
    optionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
    },
    optionButtonSelected: {
        backgroundColor: '#F0FDFA',
        borderColor: '#039790',
    },
    optionRadio: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: '#CBD5E1',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    optionRadioSelected: {
        backgroundColor: '#039790',
        borderColor: '#039790',
    },
    optionIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    optionIconBoxSelected: {
        backgroundColor: '#F0FDFA',
    },
    optionImage: {
        width: 32,
        height: 32,
    },
    optionLabel: {
        fontSize: 15,
        color: '#475569',
        fontWeight: '500',
        flex: 1,
    },
    optionLabelSelected: {
        color: '#134E4A',
        fontWeight: '700',
    },
    numericInputContainer: {
        marginTop: 5,
    },
    numericInput: {
        backgroundColor: '#F8FAFC',
        borderWidth: 2,
        borderColor: '#E2E8F0',
        borderRadius: 14,
        padding: 16,
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
    },
    conditionalBlock: {
        marginTop: 20,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    footer: {
        flexDirection: 'row',
        padding: 20,
        backgroundColor: '#FFF',
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    skipBtn: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        marginRight: 10,
    },
    skipBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#94A3B8',
    },
    nextBtn: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#039790',
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nextBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
        marginRight: 8,
    },
    resultContent: {
        alignItems: 'center',
        paddingBottom: 40,
    },
    scoreCircleContainer: {
        width: 200,
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 30,
    },
    scoreOuterRing: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 100,
        borderWidth: 10,
    },
    scoreCircle: {
        width: 170,
        height: 170,
        borderRadius: 85,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    scoreValue: {
        fontSize: 60,
        fontWeight: '900',
        color: '#FFF',
    },
    scoreLabel: {
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 1,
        marginTop: -5,
    },
    scoreTotal: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '600',
        marginTop: 2,
    },

    factorsList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 15,
    },
    factorTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    factorDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#EF4444',
        marginRight: 10,
    },
    factorText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#475569',
    },
    recommendationsScroll: {
        paddingTop: 10,
        paddingBottom: 20,
    },
    recCard: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        padding: 16,
        borderRadius: 20,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    recCardIcon: {
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    recCardContent: {
        flex: 1,
        justifyContent: 'center',
    },
    recCardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 4,
    },
    recCardDesc: {
        fontSize: 13,
        color: '#64748B',
        lineHeight: 18,
        marginBottom: 8,
    },
    recCardAction: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    recCardActionText: {
        fontSize: 13,
        fontWeight: '700',
        marginRight: 4,
    },
    evolutionScroll: {
        paddingBottom: 30,
    },
    evolutionHighlight: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        padding: 24,
        borderRadius: 24,
        marginBottom: 30,
        alignItems: 'center',
        justifyContent: 'space-between',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    evolutionMainValue: {
        flex: 1,
    },
    evolutionLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 5,
    },
    evolutionScore: {
        fontSize: 48,
        fontWeight: '900',
        color: '#0F172A',
    },
    evolutionDiffContainer: {
        alignItems: 'flex-end',
    },
    evolutionDiffText: {
        fontSize: 20,
        fontWeight: '800',
        marginBottom: 2,
    },
    evolutionDiffSub: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '600',
    },
    evolutionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 15,
    },
    sectionDesc: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 20,
    },
    historyList: {
        backgroundColor: '#FFF',
        borderRadius: 24,
        padding: 10,
    },
    historyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    historyDateBox: {
        width: 60,
    },
    historyDate: {
        fontSize: 13,
        fontWeight: '700',
        color: '#94A3B8',
        textTransform: 'uppercase',
    },
    historyScoreBox: {
        width: 45,
        alignItems: 'center',
    },
    historyScore: {
        fontSize: 18,
        fontWeight: '800',
    },
    historyBarContainer: {
        flex: 1,
        height: 6,
        backgroundColor: '#F1F5F9',
        borderRadius: 3,
        marginLeft: 15,
        overflow: 'hidden',
    },
    historyBar: {
        height: '100%',
        borderRadius: 3,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 50,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
        marginTop: 15,
        marginBottom: 8,
    },
    emptyDesc: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 20,
    },
    autoSummaryContainer: {
        backgroundColor: '#F1F5F9',
        padding: 18,
        borderRadius: 20,
        marginTop: 15,
        borderWidth: 1.5,
        borderColor: '#CBD5E1',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    autoSummaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        flexWrap: 'wrap',
    },
    autoSummaryLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
    },
    autoSummaryValue: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '700',
        flex: 1,
        flexWrap: 'wrap',
    },
    discreteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 5,
    },
    discreteInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    discreteText: {
        fontSize: 16,
        color: '#64748B',
    },
    modifyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDFA',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        gap: 6,
    },
    modifyBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#039790',
    },
    heartAgeCard: {
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 24,
        marginBottom: 20,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    heartAgeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    heartAgeIconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#FFF1F2',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    heartAgeTextContent: {
        flex: 1,
    },
    heartAgeTitle: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 2,
    },
    heartAgeValue: {
        fontSize: 24,
        fontWeight: '800',
        color: '#0F172A',
    },
    heartAgeVerdictContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    verdictIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 10,
    },
    heartAgeVerdict: {
        fontSize: 14,
        color: '#475569',
        flex: 1,
        lineHeight: 20,
    },
    cardCTA: {
        backgroundColor: '#F0FDFA',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#039790',
    },
    cardCTAText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#039790',
    },
    infoNoteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 6,
    },
    infoNoteText: {
        fontSize: 13,
        color: '#039790',
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
    aboutContent: {
        paddingBottom: 40,
    },
    aboutMainTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 20,
        lineHeight: 28,
    },
    aboutSectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
        marginTop: 25,
        marginBottom: 12,
    },
    aboutParagraph: {
        fontSize: 15,
        color: '#475569',
        lineHeight: 22,
        marginBottom: 15,
    },
    aboutSeparator: {
        height: 1,
        backgroundColor: '#E2E8F0',
        marginVertical: 25,
    },
    scientificHighlight: {
        flexDirection: 'row',
        backgroundColor: '#F0FDFA',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#CCFBF1',
        marginVertical: 15,
    },
    highlightTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#134E4A',
        marginBottom: 4,
    },
    highlightText: {
        fontSize: 13,
        color: '#134E4A',
        lineHeight: 18,
    },
    infoBox: {
        backgroundColor: '#F8FAFC',
        padding: 15,
        borderRadius: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#039790',
        marginVertical: 15,
    },
    infoBoxText: {
        fontSize: 14,
        color: '#475569',
        lineHeight: 20,
    },
    fullTestLink: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        padding: 18,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    fullTestIcon: {
        fontSize: 24,
        marginRight: 15,
    },
    fullTestTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 4,
    },
    fullTestDesc: {
        fontSize: 12,
        color: '#64748B',
        lineHeight: 16,
        marginBottom: 8,
    },
    fullTestPath: {
        fontSize: 12,
        fontWeight: '700',
        color: '#039790',
    },
    disclaimerBox: {
        backgroundColor: '#FFF1F2',
        padding: 18,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#FECDD3',
        marginTop: 10,
    },
    disclaimerTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#BE123C',
        marginBottom: 6,
    },
    disclaimerText: {
        fontSize: 13,
        color: '#9F1239',
        lineHeight: 18,
        fontWeight: '500',
    },
    answersContainer: {
        marginTop: 15,
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 5,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    answerCategory: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    answerCategoryTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#039790',
        marginBottom: 10,
        textTransform: 'uppercase',
    },
    answerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
        gap: 20,
    },
    answerQuestion: {
        fontSize: 13,
        color: '#64748B',
        flex: 1,
    },
    answerValue: {
        fontSize: 13,
        color: '#0F172A',
        fontWeight: '700',
        textAlign: 'right',
        flex: 1,
    },
});
