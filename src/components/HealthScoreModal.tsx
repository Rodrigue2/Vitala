import React, { useState, useRef, useEffect, useMemo } from 'react';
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
    TextInput,
    Image,
    Share,
    Alert,
    Vibration,
    Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Pedometer } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveHealthScoreHistory, getHealthScoreHistory, getPatientProfile, updateMedicalProfile } from '../services/database';
import ActivityBlock from './ActivityBlock';
import { VitaliaSummaryCard } from './VitaliaSummaryCard';

const { width, height } = Dimensions.get('window');

import { computeScore, ProfileV2, generateMissionMatrix, META } from '../utils/HealthScoreV2';

const buildProfileV2 = (answers: any, profileWeight: any, profileHeight: any, profileAge: any, profileSex: any): ProfileV2 => {
    const wt = parseFloat(answers?.biometry?.weight || '0') || parseFloat(profileWeight?.toString() || '0') || 70;
    const ht = parseFloat(answers?.biometry?.height || '0') || parseFloat(profileHeight?.toString() || '0') || 170;
    
    const birthYear = answers?.biometry?.birthYear;
    let ageVal = parseInt(answers?.heart_age?.civil) || parseInt(profileAge?.toString()) || 30;
    if (!answers?.heart_age?.civil && birthYear) {
        ageVal = new Date().getFullYear() - parseInt(birthYear.toString());
    }
    ageVal = isNaN(ageVal) ? 30 : ageVal;

    const sexRaw = (answers?.biometry?.gender || answers?.heart_age?.sex || profileSex || '').toString().toUpperCase();
    const sexe = (sexRaw === 'F' || sexRaw === 'FEMME' || sexRaw === 'FEMININ' || sexRaw === 'FEMALE') ? 'femme' : 'homme';


    const qualityMap: Record<string, string> = { bad: 'mauvaise', average: 'moyenne', good: 'bonne' };
    const stressMap: Record<string, string> = { low: 'faible', moderate: 'modere', high: 'eleve', very_high: 'tres_eleve' };
    const checkMap: Record<string, string> = { '<1y': '<1an', '1-3y': '1-3ans', '>3y': '>3ans', never: 'jamais' };
    const examMap: Record<string, string> = { bp: 'tension', sugar: 'glycemie', chol: 'cholesterol' };
    const maladieMap: Record<string, string> = { htn: 'hypertension', diabetes: 'diabete', heart: 'cardiaque', asthma: 'asthme', chronic: 'autre' };
    const antecMap: Record<string, string> = { diabetes: 'diabete', htn: 'hypertension', heart: 'cardiaque', cancer: 'cancer' };
    const morphoMap: Record<string, string> = { athletic: 'athletique', rectilinear: 'rectiligne', pear: 'poire', apple: 'pomme' };
    const feelingMap: Record<string, string> = { fatigue: 'fatigue', anxiety: 'anxiete', lack_of_mo: 'demotivation' };
    const tabacMap: Record<string, string> = { never: 'jamais', former: 'ancien', occasional: 'occasionnel', regular: 'regulier' };
    const alcoolMap: Record<string, string> = { never: 'jamais', occasional: 'occasionnel', regular: 'regulier', excessive: 'regulier' };
    const fruitsMap: Record<string, string> = { rarely: 'rarement', '1-2': '1-2x', '3-5': '3-5x', daily: 'quotidien' };
    const sucreMap: Record<string, string> = { rarely: 'rarement', occasional: 'occasionnellement', often: 'souvent' };
    const selMap: Record<string, string> = { low: 'faible', moderate: 'modere', high: 'eleve' };
    const actTypeMap: Record<string, string> = { walk: 'marche', moderate: 'sport_modere', intense: 'sport_intense', none: 'aucune' };
    const suiviProMap: Record<string, any> = { regular: 'oui_regulierement', sometimes: 'parfois', no: 'non' };

    return {
        age: ageVal,
        poids: wt,
        taille: ht,
        sexe,
        maladie_perso: (answers?.current_health || []).filter((m: string) => m !== 'none').map((m: string) => maladieMap[m] || m),
        antecedents: (answers?.family_history || []).filter((a: string) => a !== 'none').map((a: string) => antecMap[a] || a),
        activite_jours: parseInt(answers?.activity?.days || '0'),
        activite_type: actTypeMap[answers?.activity?.type] || 'marche',
        temps_assis: answers?.activity?.sitting || '3-5h',
        fruits: fruitsMap[answers?.diet?.fruits] || '3-5x',
        sucre: sucreMap[answers?.diet?.junk] || 'occasionnellement',
        sel: selMap[answers?.diet?.salt] || 'modere',
        tabac: tabacMap[answers?.risks?.tobacco] || 'jamais',
        alcool: alcoolMap[answers?.risks?.alcohol] || 'jamais',
        sommeil_duree: answers?.sleep?.duration || '7-8h',
        sommeil_qualite: qualityMap[answers?.sleep?.quality] || 'bonne',
        stress: stressMap[answers?.wellbeing?.stress] || 'modere',
        symptomes: (answers?.wellbeing?.feeling || []).filter((f: string) => f !== 'none').map((f: string) => feelingMap[f] || f),
        consultation: checkMap[answers?.prevention?.last_check] || '1-3ans',
        examens: (answers?.prevention?.exams || []).filter((e: string) => e !== 'none').map((e: string) => examMap[e] || e),
        essoufflement: (answers?.heart_age?.breathing === 'smoke' || answers?.resistance === 'weak') ? 'difficile' : 'normal',
        morphologie: morphoMap[answers?.heart_age?.avatar ?? answers?.avatar ?? 'rectilinear'] ?? 'rectiligne',
        recuperation: (answers?.heart_age?.resistance === 'fit' || answers?.resistance === 'fit') ? 'facile' : 'difficile',
        suivi_pro: suiviProMap[answers?.current_health_cond] || undefined,
    };
};

const itemHeight = 60;
const visibleItems = 3;
const labelAreaHeight = 30;
const yearsRange = (() => {
    const cy = new Date().getFullYear();
    const res: number[] = [];
    for (let y = cy; y >= 1930; y--) res.push(y);
    return res;
})();
const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

function daysInMonth(year: number, monthIndex0: number) {
    return new Date(year, monthIndex0 + 1, 0).getDate();
}

function calculateAge(d: number, m: number, y: number) {
    const today = new Date();
    let age = today.getFullYear() - y;
    const mDiff = today.getMonth() + 1 - m;
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) {
        age--;
    }
    return age;
}

type WheelProps = {
    data: string[];
    selectedIndex: number;
    onIndexChange: (index: number) => void;
    width?: number;
    label?: string;
};

const Wheel = React.memo(React.forwardRef<ScrollView, WheelProps>(({
    data,
    selectedIndex,
    onIndexChange,
    width = 80,
    label
}, ref) => {
    const scrollY = useRef(new Animated.Value(selectedIndex * itemHeight)).current;
    const isDraggingRef = useRef(false);
    const internalRef = useRef<ScrollView>(null);
    const scrollRef = (ref as React.RefObject<ScrollView>) || internalRef;

    useEffect(() => {
        if (!isDraggingRef.current) {
            scrollRef.current?.scrollTo({ y: selectedIndex * itemHeight, animated: true });
        }
    }, [selectedIndex]);

    return (
        <View style={{ width, height: itemHeight * visibleItems + labelAreaHeight, alignItems: 'center' }}>
            <View style={{ height: labelAreaHeight, justifyContent: 'center', alignItems: 'center' }}>
                {!!label && <Text style={styles.proPickerLabel}>{label}</Text>}
            </View>
            <View style={{ height: itemHeight * visibleItems, width: '100%', position: 'relative' }}>
                <View style={[styles.proPickerHighlight, { top: itemHeight, height: itemHeight }]} pointerEvents="none" />
                <Animated.ScrollView
                    ref={scrollRef}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={itemHeight}
                    scrollEventThrottle={16}
                    onScrollBeginDrag={() => { isDraggingRef.current = true; }}
                    onMomentumScrollEnd={(e) => {
                        isDraggingRef.current = false;
                        const y = e.nativeEvent.contentOffset.y;
                        const idx = Math.round(y / itemHeight);
                        onIndexChange(Math.max(0, Math.min(idx, data.length - 1)));
                    }}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    nestedScrollEnabled={true}
                    contentContainerStyle={{
                        paddingVertical: itemHeight,
                    }}
                >
                    {data.map((item, index) => {
                        const inputRange = [
                            (index - 2) * itemHeight,
                            (index - 1) * itemHeight,
                            index * itemHeight,
                            (index + 1) * itemHeight,
                            (index + 2) * itemHeight,
                        ];

                        const scale = scrollY.interpolate({
                            inputRange,
                            outputRange: [0.8, 0.9, 1.1, 0.9, 0.8],
                            extrapolate: 'clamp',
                        });

                        const opacity = scrollY.interpolate({
                            inputRange,
                            outputRange: [0.3, 0.6, 1, 0.6, 0.3],
                            extrapolate: 'clamp',
                        });

                        return (
                            <Animated.View
                                key={index}
                                style={[
                                    styles.proWheelItem,
                                    {
                                        opacity,
                                        transform: [{ scale }],
                                    },
                                ]}
                            >
                                <Text style={styles.proWheelText}>{item}</Text>
                            </Animated.View>
                        );
                    })}
                </Animated.ScrollView>
            </View>
        </View>
    );
}));


const STEPS = [
    {
        id: 'start',
        title: 'Score de Santé',
        subtitle: 'Évaluez votre santé en 60 secondes.',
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
        id: 'identity',
        title: 'Votre Identité',
        questions: [
            {
                id: 'full_name',
                question: 'Quel est votre nom et prénom ?',
                type: 'text',
                placeholder: 'Ex: Jean Dupont'
            }
        ]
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
                    { id: 'M', label: 'Homme', value: 0 },
                    { id: 'F', label: 'Femme', value: 0 }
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
                question: "2. choisissez l'icône qui va le plus avec votre forme",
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

export interface HealthScoreModalProps {
    visible: boolean;
    onClose: () => void;
    onComplete?: (data: { score: number; color: string; label: string; week?: any }) => void;
    onNavigate?: (screen: string, params?: any) => void;
    initialStep?: number;
    initialView?: 'menu' | 'test' | 'summary' | 'recommendations' | 'evolution' | 'about';
    autoStart?: boolean;
    initialMissionId?: string | null;
}

export const HealthScoreModal = ({ 
    visible, 
    onClose, 
    onComplete, 
    onNavigate, 
    initialStep = 0, 
    initialView = 'menu', 
    autoStart = false,
    initialMissionId = null
}: HealthScoreModalProps) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [answers, setAnswers] = useState<any>({});
    const [score, setScore] = useState(0);
    const [isFinished, setIsFinished] = useState(false);
    const [view, setView] = useState<'menu' | 'test' | 'summary' | 'recommendations' | 'evolution' | 'about' | 'analyzing'>(initialView || 'menu');
    const [hasSeenRecs, setHasSeenRecs] = useState(false);
    const analysisProgress = useRef(new Animated.Value(0)).current;
    const [analysisText, setAnalysisText] = useState("Initialisation de l'analyse...");
    
    const [birthDay, setBirthDay] = useState(new Date().getDate());
    const [birthMonth, setBirthMonth] = useState(new Date().getMonth() + 1);
    const [birthYear, setBirthYear] = useState(new Date().getFullYear() - 30);
    const [history, setHistory] = useState<any[]>([]);
    const [activeRecommendations, setActiveRecommendations] = useState<any[]>([]);
    const [lastScoreDetails, setLastScoreDetails] = useState<any>(null);
    const [profileAge, setProfileAge] = useState<string>("");
    const [profileSex, setProfileSex] = useState<string>("");
    const [profileWeight, setProfileWeight] = useState<number | null>(null);
    const [profileHeight, setProfileHeight] = useState<number | null>(null);
    const [pedometerAvailable, setPedometerAvailable] = useState('checking');
    const [didDismissDay3Interstitial, setDidDismissDay3Interstitial] = useState(false);
    const [completedMissions, setCompletedMissions] = useState<string[]>([]);
    const [recDay, setRecDay] = useState(0);
    const [recTab, setRecTab] = useState<'risques' | 'missions' | 'dimensions'>('risques');

    const [timerSeconds, setTimerSeconds] = useState(0);
    const [isTimerVisible, setIsTimerVisible] = useState(false);
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [timerMissionLabel, setTimerMissionLabel] = useState("");
    const [currentSteps, setCurrentSteps] = useState(0);
    const [showIdentity, setShowIdentity] = useState(false);

    // ── Score V2 calculé en direct (même source que Recommandations) ──────────
    const liveComputedScore = useMemo(() => {
        try {
            const p = buildProfileV2(answers, profileWeight, profileHeight, profileAge, profileSex);
            const R = computeScore(p);
            return R.score > 0 ? R.score : 0;
        } catch {
            return 0;
        }
    }, [answers, profileWeight, profileHeight, profileAge, profileSex]);

    const handleMissionAction = async (missionId: string) => {
        const isCompleted = completedMissions.includes(missionId);
        let newCompleted;
        if (isCompleted) {
            newCompleted = completedMissions.filter(id => id !== missionId);
        } else {
            newCompleted = [...completedMissions, missionId];
        }
        setCompletedMissions(newCompleted);
        await AsyncStorage.setItem('vitalia_v2_completed_missions', JSON.stringify(newCompleted));
        if (Platform.OS !== 'web') Vibration.vibrate(50);
    };

    // Use effect to trigger mission action once data is ready
    useEffect(() => {
        if (visible && initialMissionId && view === 'recommendations' && lastScoreDetails) {
            const week = lastScoreDetails?.v2_week;
            if (week) {
                const today = week[recDay];
                const slots = today?.slot1 ? [today.slot1, today.slot2, today.slot3] : (Array.isArray(today) ? today : []);
                const targetSlot = slots.find((s: any) => (s.mission?.id === initialMissionId) || (s.id === initialMissionId));
                if (targetSlot) {
                    handleMissionAction(initialMissionId);
                }
            }
        }
    }, [visible, initialMissionId, view, lastScoreDetails]);



    const dayRef = useRef<ScrollView>(null);
    const monthRef = useRef<ScrollView>(null);
    const yearRef = useRef<ScrollView>(null);
    const maxDay = daysInMonth(birthYear, birthMonth - 1);

    const progressAnim = useRef(new Animated.Value(0)).current;
    const lastVisible = useRef(visible);
    useEffect(() => {
        if (visible && !lastVisible.current) {
            loadInitialData();
            if (autoStart) {
                setView('test');
                setCurrentStep(initialStep);
            } else if (initialView) {
                setView(initialView);
                setCurrentStep(initialStep);
                if (initialMissionId) {
                    setRecTab('missions');
                }
            } else {
                setView('menu');
            }
        } else if (!visible && lastVisible.current) {
            // Reset only when actually closing
            setView('menu');
            setCurrentStep(0);
            setIsFinished(false);
        }
        lastVisible.current = visible;
    }, [visible, autoStart, initialView, initialStep, initialMissionId]);
    const recsFlashAnim = useRef(new Animated.Value(1)).current;
    const scrollRef = useRef<ScrollView>(null);

    useEffect(() => {
    }, [visible]);

    useEffect(() => {
        const progress = (currentStep / STEPS.length) * 100;
        Animated.timing(progressAnim, {
            toValue: progress,
            duration: 300,
            useNativeDriver: false
        }).start();
    }, [currentStep]);

    useEffect(() => {
        const shouldFlash = (view === 'menu' && activeRecommendations.length > 0 && !hasSeenRecs) || 
                           (view === 'recommendations' && !hasSeenRecs);
        
        if (shouldFlash) {
            const animation = Animated.loop(
                Animated.sequence([
                    Animated.timing(recsFlashAnim, { toValue: 0.2, duration: 1000, useNativeDriver: false }),
                    Animated.timing(recsFlashAnim, { toValue: 1, duration: 1000, useNativeDriver: false }),
                ])
            );
            animation.start();
            return () => {
                animation.stop();
                recsFlashAnim.setValue(1);
            };
        } else {
            recsFlashAnim.setValue(1);
        }
    }, [view, activeRecommendations, hasSeenRecs]);

    // Timer Countdown Effect
    useEffect(() => {
        let interval: any;
        if (isTimerRunning && timerSeconds > 0) {
            interval = setInterval(() => {
                setTimerSeconds(s => s - 1);
            }, 1000);
        } else if (timerSeconds === 0 && isTimerRunning) {
            setIsTimerRunning(false);
            if (Platform.OS !== 'web') {
                Vibration.vibrate([0, 500, 200, 500]);
            }
            Alert.alert("Bravo !", `Votre mission "${timerMissionLabel}" est terminée !`);
        }
        return () => clearInterval(interval);
    }, [isTimerRunning, timerSeconds, timerMissionLabel]);

    // Persistence Effect for Completed Missions
    useEffect(() => {
        const loadCompleted = async () => {
            try {
                const stored = await AsyncStorage.getItem('vitalia_v2_completed_missions');
                if (stored) setCompletedMissions(JSON.parse(stored));
            } catch (e) { console.error('Failed to load completed missions', e); }
        };
        if (visible) loadCompleted();
    }, [visible]);

    useEffect(() => {
        const saveCompleted = async () => {
            try {
                await AsyncStorage.setItem('vitalia_v2_completed_missions', JSON.stringify(completedMissions));
            } catch (e) { console.error('Failed to save completed missions', e); }
        };
        if (completedMissions.length > 0) saveCompleted();
    }, [completedMissions]);

    // Pedometer Logic
    useEffect(() => {
        let subscription: any;
        const getTodayKey = () => `vitalia_steps_${new Date().toLocaleDateString('sv')}`;

        const initPedometer = async () => {
            try {
                const { status } = await Pedometer.requestPermissionsAsync();
                if (status !== 'granted') {
                    setPedometerAvailable('denied');
                    return;
                }

                const isAvail = await Pedometer.isAvailableAsync();
                setPedometerAvailable(String(isAvail));

                const todayKey = getTodayKey();
                const stored = await AsyncStorage.getItem(todayKey);
                setCurrentSteps(stored ? parseInt(stored) : 0);

                if (isAvail) {
                    let lastSeenSessionSteps = 0;
                    subscription = Pedometer.watchStepCount(result => {
                        const delta = result.steps - lastSeenSessionSteps;
                        lastSeenSessionSteps = result.steps;
                        
                        setCurrentSteps(prev => {
                            const next = prev + delta;
                            const currentKey = getTodayKey();
                            AsyncStorage.setItem(currentKey, String(next));
                            return next;
                        });
                    });
                }
            } catch (e) {
                console.error('Pedometer error:', e);
                setPedometerAvailable('error');
            }
        };

        if (visible) {
            initPedometer();
        }

        return () => {
            if (subscription) subscription.remove();
        };
    }, [visible]);

    // Auto-complete mission if steps goal reached
    useEffect(() => {
        if (currentSteps >= 5000 && !completedMissions.includes('ACT-08')) {
            setCompletedMissions(prev => [...prev, 'ACT-08']);
            if (Platform.OS !== 'web') Vibration.vibrate([0, 500, 100, 500]);
        }
    }, [currentSteps]);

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

    const getRiskFactors = (S1: number, S2: number, S3: number, S4: number) => {
        const factors = [];
        if (S1 < 0.6) factors.push('Mode de vie à améliorer');
        if (S2 < 0.6) factors.push('Risques médicaux identifiés');
        if (S3 < 0.6) factors.push('Niveau de stress élevé');
        if (S4 < 0.6) factors.push('Suivi préventif insuffisant');
        return factors;
    };

    const getRecommendations = (score: number, factors: string[], subScores: any, heartAge?: number, civilAge?: number) => {
        let recs = [];
        const { S1, S2, S3, S4 } = subScores;
        
        // Robust gender detection
        const rawGender = (answers.heart_age?.sex || profileSex || "").toString().toUpperCase();
        const isMale = rawGender === 'M' || rawGender === 'MASCULIN' || rawGender === 'HOMME';
        const isFemale = rawGender === 'F' || rawGender === 'FEMININ' || rawGender === 'FEMME';
        
        // Robust age detection
        const rawAge = civilAge || (typeof profileAge === 'number' ? profileAge : parseInt(profileAge)) || 0;
        const age = Number(rawAge);

        // --- 1. Risk Factor Detection ---
        const weight = parseFloat(answers.biometry?.weight) || profileWeight;
        const height = parseFloat(answers.biometry?.height) || profileHeight;
        const bmi = (weight && height) ? weight / ((height / 100) * (height / 100)) : 0;
        
        const isObese = bmi >= 30;
        const isSedentary = answers.activity?.days === '0' || answers.activity?.days === '1-2';
        const isStressed = S3 < 0.6;
        const usesTobacco = answers.risks?.tobacco && answers.risks?.tobacco !== 'never';
        const usesAlcohol = answers.risks?.alcohol && answers.risks?.alcohol !== 'never' && answers.risks?.alcohol !== 'occasional';
        const hasFamilyDiabetes = answers.family_history?.includes('diabetes');
        const hasFamilyHTN = answers.family_history?.includes('htn');
        const poorDiet = answers.diet?.junk === 'often' || answers.diet?.fruits === 'rarely';
        const highSalt = answers.diet?.salt === 'high';
        const poorSleep = answers.sleep?.quality === 'bad' || answers.sleep?.duration === '<5h';

        // --- 2. Mandatory Journeys based on Profiles ---
        
        // A. DIABETES PATH (DiabetePrevention)
        // Factors: Surpoids, Alimentation (sucre/fibres), Sédentarité, Antécédents, Âge > 40, Stress, Sommeil, Tabac
        const diabetesRiskScore = 
            (isObese ? 1 : 0) + 
            (poorDiet ? 1 : 0) + 
            (isSedentary ? 1 : 0) + 
            (hasFamilyDiabetes ? 1 : 0) + 
            (age > 40 ? 1 : 0) +
            (isStressed ? 1 : 0) +
            (poorSleep ? 1 : 0) +
            (usesTobacco ? 1 : 0);

        if (diabetesRiskScore >= 2) {
            recs.push({ 
                id: 'diabete_path', 
                title: 'Parcours Diabète', 
                desc: 'Facteurs : IMC, Alimentation, Sédentarité, Antécédents, Âge > 40, Stress, Sommeil, Tabac.', 
                icon: 'water', 
                color: '#039790',
                route: 'DiabetePrevention'
            });
        }

        // B. HTA PATH (HTAPrevention)
        // Factors: Sel, Surpoids, Sédentarité, Stress, Alcool/Tabac, Âge > 45, Génétique
        const htaRiskScore = 
            (highSalt ? 1 : 0) + 
            (isObese ? 1 : 0) + 
            (isSedentary ? 1 : 0) + 
            (isStressed ? 1 : 0) + 
            (usesAlcohol || usesTobacco ? 1 : 0) + 
            (age > 45 ? 1 : 0) +
            (hasFamilyHTN ? 1 : 0);

        if (htaRiskScore >= 2) {
            recs.push({ 
                id: 'hta_path', 
                title: 'Bouclier Santé : HTA', 
                desc: 'Facteurs : Sel, IMC, Sédentarité, Stress, Alcool/Tabac, Âge > 45, Génétique.', 
                icon: 'heart', 
                color: '#EF4444',
                route: 'HTAPrevention'
            });
        }

        // C. Prostate / Breast Cancer
        if (isMale && age >= 40) {
            recs.push({ id: 'prostate', title: 'Parcours Prostate', desc: 'Dépistage et suivi préventif pour la santé de la prostate.', icon: 'male', color: '#0369A1', route: 'ProstatePrevention' });
        } else if (isFemale) {
            recs.push({ id: 'breast_cancer', title: 'Cancer du Sein', desc: 'Suivi et prévention pour le dépistage précoce du cancer du sein.', icon: 'woman', color: '#DB2777', route: 'CancerPrevention' });
        }

        // --- 3. Fillers & specific actions if needed ---
        if (isObese && !recs.find(r => r.id === 'diabete_path' || r.id === 'hta_path')) {
            recs.push({ id: 'imc', title: 'Gestion du poids', desc: 'Objectif : -5% de poids en 3 mois via une nutrition adaptée.', icon: 'scale', color: '#F59E0B' });
        }

        if (isStressed && !recs.find(r => r.id === 'diabete_path' || r.id === 'hta_path')) {
            recs.push({ id: 'mental', title: 'Gestion du stress', desc: 'Pratiquez 5 min de respiration par jour.', icon: 'brain', color: '#EC4899' });
        }

        const fillers = [
            ...(isObese ? [{ id: 'activity_home', title: 'Objectif Sport', desc: '15 min de marche après le repas réduit votre glycémie. 30 min de sport chaque 2 jours réduit les maladies cardiovasculaires.', icon: 'fitness', color: '#039790', isInformational: true }] : []),
            { id: 'prevention_tips', title: 'Bouclier Santé', desc: 'Découvrez tous nos conseils et parcours de prévention personnalisés.', icon: 'shield-checkmark', color: '#6366F1', route: 'PreventionHome' },
            { id: 'sleep_hygiene', title: 'Sommeil Vital', desc: 'Optimisez vos nuits pour une meilleure récupération physique et mentale.', icon: 'moon', color: '#8B5CF6' },
            { id: 'hydration_vital', title: 'Hydratation', desc: 'Buvez au moins 1.5L d’eau par jour pour maintenir vos fonctions vitales.', icon: 'water-outline', color: '#3B82F6' },
            { id: 'nutrition_tips', title: 'Équilibre Assiette', desc: 'Privilégiez les fibres et réduisez les produits ultra-transformés.', icon: 'restaurant-outline', color: '#10B981' }
        ];

        let finalRecs = [...recs];
        for (const filler of fillers) {
            if (finalRecs.length >= 4) break;
            if (!finalRecs.find(r => r.id === filler.id)) {
                finalRecs.push(filler);
            }
        }

        return finalRecs.slice(0, 4);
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
            
            // Clean slate for new registrations or if explicitly requested
            if (autoStart || hist.length === 0) {
                console.log('✨ Fresh start: cleaning health data');
                setScore(0);
                setLastScoreDetails(null);
                setActiveRecommendations([]);
                
                // Reset birth info to default (30 years ago)
                const d = new Date();
                setBirthDay(1);
                setBirthMonth(1);
                setBirthYear(d.getFullYear() - 30);
                setShowIdentity(true);
                
                // Reset answers but keep profile basics if available (age/sex)
                setAnswers((prev: any) => ({
                    heart_age: {
                        civil: prev?.heart_age?.civil || "",
                        sex: prev?.heart_age?.sex || ""
                    },
                    biometry: {
                        weight: "",
                        height: ""
                    }
                }));

                if (autoStart) {
                    setView('test');
                    setCurrentStep(1); // Skip the "start" screen
                }
            } else if (hist.length > 0) {
                setLastScoreDetails(hist[0]);
                // Prioritise AsyncStorage V2 score (written by calculateScore)
                // as it is always the freshest computed value
                const asyncV2 = await AsyncStorage.getItem('health_score');
                const v2Score = asyncV2 ? parseInt(asyncV2) : hist[0].score_global;
                setScore(v2Score > 0 ? v2Score : hist[0].score_global);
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
                // Fallback: AsyncStorage V2 score first (most reliable),
                // then dossier_medical.health_score, then 0
                const asyncV2 = await AsyncStorage.getItem('health_score');
                if (asyncV2 && parseInt(asyncV2) > 0) {
                    setScore(parseInt(asyncV2));
                } else {
                    const profile = await getPatientProfile();
                    if (profile && profile.healthScore > 0) {
                        setScore(profile.healthScore);
                    } else {
                        setScore(0);
                    }
                }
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

                if (profile.date_de_naissance) {
                    try {
                        const dob = new Date(profile.date_de_naissance);
                        if (!isNaN(dob.getTime())) {
                            setBirthDay(dob.getDate());
                            setBirthMonth(dob.getMonth() + 1);
                            setBirthYear(dob.getFullYear());
                        }
                    } catch (e) { console.warn('Date parsing failed', e); }
                }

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

            // Load Day 3 check-in status
            const dismissed = await AsyncStorage.getItem('vitalia_day3_checkin_handled');
            if (dismissed === 'true') setDidDismissDay3Interstitial(true);

            if (initialView) {
                setView(initialView);
                if (initialStep !== undefined) setCurrentStep(initialStep);
            } else {
                setView('menu');
            }
        } catch (error) {
            console.error('❌ [HealthScore] loadInitialData failed:', error);
            setView('menu');
        }
    };

    const resetForm = () => {
        setIsFinished(false);
        setCurrentStep(0);
        setBirthYear(new Date().getFullYear() - 30);
        setBirthMonth(1);
        setBirthDay(1);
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
                    const isExclusive = ((q as any)?.options?.find((o: any) => o.id === value))?.exclusive;
                    
                    if (isExclusive) {
                        next[stepId][subId] = [value];
                    } else {
                        const filtered = current.filter((i: any) => {
                            const opt = (q as any)?.options?.find((o: any) => o.id === i);
                            return !opt?.exclusive;
                        });
                        next[stepId][subId] = filtered.includes(value)
                            ? filtered.filter((i: any) => i !== value)
                            : [...filtered, value];
                    }
                } else {
                    next[stepId][subId] = value;
                    // Immediate gender sync
                    if (stepId === 'heart_age' && subId === 'sex') {
                        const gender = value === 'M' ? 'Homme' : (value === 'F' ? 'Femme' : value);
                        updateMedicalProfile('sexe', gender);
                        console.log('⚡ [HealthScore] Immediate gender sync:', gender);
                    }
                }
            } else {
                if (multi) {
                    const current = next[stepId] || [];
                    const step = STEPS.find(s => s.id === stepId);
                    const isExclusive = ((step as any)?.options?.find((o: any) => o.id === value))?.exclusive;
                    
                    if (isExclusive) {
                        next[stepId] = [value];
                    } else {
                        const filtered = current.filter((i: any) => {
                            const opt = (step as any)?.options?.find((o: any) => o.id === i);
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
    
    const syncDataToProfile = async () => {
        try {
            // 1. Identity
            const fullName = answers.identity?.full_name || "";
            if (fullName.trim()) {
                const names = fullName.trim().split(/\s+/);
                const prenom = names[0];
                const nom = names.slice(1).join(' ') || prenom;
                await updateMedicalProfile('prenom', prenom);
                await updateMedicalProfile('nom', nom);
            }

            // 2. Sex
            const sexe = answers.heart_age?.sex;
            if (sexe) await updateMedicalProfile('sexe', sexe === 'M' ? 'Homme' : (sexe === 'F' ? 'Femme' : sexe));

            // 3. Birth Date & Age
            const dob = `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`;
            const age = calculateAge(birthDay, birthMonth, birthYear);
            await updateMedicalProfile('date_de_naissance', dob);
            await updateMedicalProfile('age', age);

            // 4. Biometry (Height & Weight)
            const weight = parseFloat(answers.biometry?.weight);
            const height = parseFloat(answers.biometry?.height);
            if (!isNaN(weight) && weight > 0) await updateMedicalProfile('poids', weight);
            if (!isNaN(height) && height > 0) await updateMedicalProfile('taille', height);

            console.log('✅ [HealthScore] Data synced to patient profile');
        } catch (e) {
            console.error('❌ [HealthScore] Failed to sync data to profile:', e);
        }
    };

    const calculateScore = async () => {
        const p = buildProfileV2(answers, profileWeight, profileHeight, profileAge, profileSex);

        const R = computeScore(p);
        const { week, pillarScores, signaux } = generateMissionMatrix(R, p);

        const details = {
            score_global: R.score,
            score_heart_age: R.age_coeur,
            date_test: new Date().toISOString(),
            facteurs_faibles: R.modules.map(m => m.label),
            answers: answers,
            s_mode_vie: Math.round(R.blocs.A.score * 100),
            s_risques: Math.round(R.blocs.B.score * 100),
            s_mental: Math.round(R.blocs.D.score * 100),
            s_prevention: Math.round(R.blocs.E.score * 100),
            v2_results: R,
            v2_week: week,
            v2_pillarScores: pillarScores,
            v2_signaux: signaux
        };

        // Sauvegardes persistantes
        await saveHealthScoreHistory(details);
        await AsyncStorage.setItem('vitalia_v2_week', JSON.stringify(week));
        await AsyncStorage.setItem('vitalia_v2_signaux', JSON.stringify(signaux));
        await AsyncStorage.setItem('vitalia_v2_statut', R.statut);
        await AsyncStorage.setItem('vitalia_v2_statut_color', R.statut_color);
        await AsyncStorage.setItem('vitalia_v2_profile', JSON.stringify(p));
        await AsyncStorage.setItem('vitalia_v2_results', JSON.stringify(R));
        await AsyncStorage.setItem('health_score', String(R.score));
        await AsyncStorage.setItem('health_score_color', R.statut_color);
        await AsyncStorage.setItem('health_score_label', R.statut);
        await AsyncStorage.setItem('vitalia_test_date', new Date().toISOString());
        
        setScore(R.score);
        setLastScoreDetails(details);
        setHistory(prev => [details, ...prev]);
        setHasSeenRecs(false);
        syncDataToProfile();
        onComplete?.({
            score: R.score,
            color: R.statut_color,
            label: R.statut,
            week: week
        });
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
        let nextIdx = currentStep + 1;
        
        // Skip identity step if not needed
        if (nextIdx === 2 && !showIdentity) {
            nextIdx = 3;
        }

        if (nextIdx < STEPS.length) {
            setCurrentStep(nextIdx);
            scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
        } else {
            calculateScore();
            startAnalyzingSequence();
        }
    };

    const startAnalyzingSequence = () => {
        setView('analyzing');
        analysisProgress.setValue(0);
        
        Animated.timing(analysisProgress, {
            toValue: 100,
            duration: 5000,
            useNativeDriver: false
        }).start();

        const texts = [
            "Analyse de ton sommeil...",
            "Évaluation de ton niveau de stress...",
            "Calcul de ton âge cardiaque...",
            "Vérification des facteurs de risque...",
            "Génération de ton score Vitalia..."
        ];

        let i = 0;
        const interval = setInterval(() => {
            i++;
            if (i < texts.length) {
                setAnalysisText(texts[i]);
            }
        }, 1000);

        setTimeout(() => {
            clearInterval(interval);
            setIsFinished(true);
            setView('menu');
            scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
        }, 5000);
    };

    const prevStep = () => {
        let prevIdx = currentStep - 1;
        
        // Skip identity step if not needed
        if (prevIdx === 2 && !showIdentity) {
            prevIdx = 1;
        }

        if (prevIdx >= 0) {
            setCurrentStep(prevIdx);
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
            <ScrollView 
                ref={scrollRef} 
                showsVerticalScrollIndicator={false} 
                style={styles.stepScroll}
                keyboardShouldPersistTaps="handled"
            >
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
                                                {answers[step.id]?.[qBlock.id] === 'F' ? 'Femme' : 'Homme'}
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
                            ) : qBlock.id === 'civil' ? (
                                <View style={styles.datePickerContainer}>
                                    <View style={styles.ageBadge}>
                                        <Text style={styles.ageBadgeText}>
                                            {calculateAge(birthDay, birthMonth, birthYear)} ans
                                        </Text>
                                    </View>
                                    <View style={styles.proPickerGlass}>
                                        <Wheel
                                            ref={dayRef}
                                            data={Array.from({ length: maxDay }, (_, i) => (i + 1).toString().padStart(2, '0'))}
                                            selectedIndex={Math.min(birthDay, maxDay) - 1}
                                            onIndexChange={(idx) => {
                                                const d = idx + 1;
                                                setBirthDay(d);
                                                handleAnswer(step.id, calculateAge(d, birthMonth, birthYear).toString(), false, qBlock.id);
                                            }}
                                            width={60}
                                            label="Jour"
                                        />
                                        <View style={styles.proPickerDivider} />
                                        <Wheel
                                            ref={monthRef}
                                            data={months.map(m => m.substring(0, 3).toUpperCase())}
                                            selectedIndex={birthMonth - 1}
                                            onIndexChange={(idx) => {
                                                const m = idx + 1;
                                                setBirthMonth(m);
                                                handleAnswer(step.id, calculateAge(birthDay, m, birthYear).toString(), false, qBlock.id);
                                            }}
                                            width={85}
                                            label="Mois"
                                        />
                                        <View style={styles.proPickerDivider} />
                                        <Wheel
                                            ref={yearRef}
                                            data={yearsRange.map(String)}
                                            selectedIndex={yearsRange.indexOf(birthYear)}
                                            onIndexChange={(idx) => {
                                                const y = yearsRange[idx];
                                                setBirthYear(y);
                                                handleAnswer(step.id, calculateAge(birthDay, birthMonth, y).toString(), false, qBlock.id);
                                            }}
                                            width={75}
                                            label="Année"
                                        />
                                    </View>
                                </View>
                            ) : qBlock.type === 'numeric' || qBlock.type === 'text' ? (
                                <View style={styles.numericInputContainer}>
                                    <TextInput
                                        style={styles.numericInput}
                                        placeholder={qBlock.placeholder}
                                        keyboardType={qBlock.type === 'numeric' ? "numeric" : "default"}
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

                            {qBlock.type !== 'numeric' && qBlock.type !== 'text' && qBlock.id !== 'sex' && (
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

    const renderMenu = () => {
        return (
        <ScrollView style={styles.menuContainer} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
            <View style={styles.menuHeader}>
                <View style={[styles.menuScoreCircle, { borderColor: (lastScoreDetails?.score_global || liveComputedScore || score) > 70 ? '#10B981' : '#F59E0B' }]}>
                    <Text style={styles.menuScoreValue}>{lastScoreDetails?.score_global || liveComputedScore || score || '--'}</Text>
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
                    { id: 'summary', title: 'Profil', desc: 'Vos informations', icon: 'analytics', color: '#10B981' },
                    { id: 'recommendations', title: 'Détails du score', desc: 'Analyse et conseils', icon: 'bulb', color: '#F59E0B', badge: activeRecommendations.length > 0 },
                    { id: 'evolution', title: 'Historiques', desc: 'Détails des tests', icon: 'trending-up', color: '#039790' }
                ].map((item) => {
                    const isRec = item.id === 'recommendations';
                    const flashStyle = {}; // Disabled flashing as per user request

                    return (
                        <TouchableOpacity 
                            key={item.id} 
                            activeOpacity={0.7}
                            onPress={() => {
                                if (item.id === 'test') { 
                                    resetForm(); 
                                    if (lastScoreDetails) {
                                        setShowIdentity(false); // Refaire le test
                                    } else {
                                        setShowIdentity(true); // Nouveau test
                                    }
                                    setView('test'); 
                                }
                                else if (item.id === 'summary' && !lastScoreDetails) { 
                                    resetForm(); 
                                    setShowIdentity(true);
                                    setView('test'); 
                                }
                                else {
                                    if (item.id === 'recommendations') {
                                        setHasSeenRecs(true);
                                    }
                                    setView(item.id as any);
                                }
                            }}
                            style={{ width: '48%', marginBottom: 16 }}
                        >
                            <Animated.View style={[styles.menuItem, { width: '100%', marginBottom: 0 }, flashStyle]}>
                                <View style={[styles.menuItemIcon, { backgroundColor: item.color + '15' }]}>
                                    <Ionicons name={item.icon as any} size={24} color={item.color} />
                                </View>
                                <Text style={styles.menuItemTitle}>{item.id === 'test' && lastScoreDetails ? 'Refaire le test' : item.title}</Text>
                                <Text style={styles.menuItemDesc}>{item.desc}</Text>
                                {item.badge && <View style={styles.badge} />}
                            </Animated.View>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <TouchableOpacity style={styles.closeMenuBtn} onPress={onClose}>
                <Text style={styles.closeMenuBtnText}>Fermer le menu</Text>
            </TouchableOpacity>
        </ScrollView>
        );
    };

    const renderAnalyzing = () => {
        return (
        <View style={styles.analyzingContainer}>
            <LinearGradient
                colors={['#039790', '#02665E']}
                style={StyleSheet.absoluteFillObject}
            />
            <View style={styles.analyzingContent}>
                <View style={styles.analyzingOrb}>
                    <Animated.View style={[styles.analyzingPulse, {
                        transform: [{
                            scale: analysisProgress.interpolate({
                                inputRange: [0, 50, 100],
                                outputRange: [1, 1.2, 1]
                            })
                        }]
                    }]} />
                    <Ionicons name="medical" size={60} color="#FFF" />
                </View>
                
                <Text style={styles.analyzingTitle}>Analyse en cours</Text>
                <Text style={styles.analyzingSubtitle}>{analysisText}</Text>
                
                <View style={styles.analyzingProgressBg}>
                    <Animated.View style={[styles.analyzingProgressFill, {
                        width: analysisProgress.interpolate({
                            inputRange: [0, 100],
                            outputRange: ['0%', '100%']
                        })
                    }]} />
                </View>
                <Animated.Text style={styles.analyzingPercent}>
                    {analysisProgress.interpolate({
                        inputRange: [0, 100],
                        outputRange: ['0%', '100%']
                    })}
                </Animated.Text>
            </View>
        </View>
        );
    };

    const renderTimerPopup = () => {
        if (!isTimerVisible) return null;
        
        const formatTime = (seconds: number) => {
            const m = Math.floor(seconds / 60);
            const s = seconds % 60;
            return `${m}:${s < 10 ? '0' : ''}${s}`;
        };

        return (
            <Modal transparent visible={isTimerVisible} animationType="fade">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <BlurView intensity={20} style={StyleSheet.absoluteFill} tint="dark" />
                    <View style={{ 
                        width: '100%', 
                        maxWidth: 340,
                        backgroundColor: '#FFF', 
                        borderRadius: 32, 
                        padding: 30, 
                        alignItems: 'center',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 10 },
                        shadowOpacity: 0.3,
                        shadowRadius: 20,
                        elevation: 10
                    }}>
                        <TouchableOpacity 
                            onPress={() => { setIsTimerVisible(false); setIsTimerRunning(false); }}
                            style={{ position: 'absolute', top: 20, right: 20, zIndex: 10 }}
                        >
                            <Ionicons name="close-circle" size={32} color="#CBD5E1" />
                        </TouchableOpacity>

                        <View style={{ 
                            width: 80, 
                            height: 80, 
                            borderRadius: 40, 
                            backgroundColor: '#F0FDFA', 
                            justifyContent: 'center', 
                            alignItems: 'center',
                            marginBottom: 20
                        }}>
                            <Ionicons name="fitness" size={40} color="#039790" />
                        </View>

                        <Text style={{ fontSize: 18, fontWeight: '900', color: '#0F172A', textAlign: 'center', marginBottom: 8 }}>
                            {timerMissionLabel}
                        </Text>
                        <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 30 }}>
                            Réalisez cet exercice maintenant pour améliorer votre score.
                        </Text>

                        <View style={{ 
                            width: 180, 
                            height: 180, 
                            borderRadius: 90, 
                            borderWidth: 8, 
                            borderColor: '#F1F5F9',
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginBottom: 40
                        }}>
                            <Text style={{ fontSize: 48, fontWeight: '900', color: '#0F172A', fontVariant: ['tabular-nums'] }}>
                                {formatTime(timerSeconds)}
                            </Text>
                            <Text style={{ fontSize: 12, fontWeight: '700', color: '#94A3B8', marginTop: -5 }}>RESTANT</Text>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 15, width: '100%' }}>
                            <TouchableOpacity 
                                onPress={() => setIsTimerRunning(!isTimerRunning)}
                                style={{ 
                                    flex: 1,
                                    height: 60, 
                                    backgroundColor: isTimerRunning ? '#FACC15' : '#039790', 
                                    borderRadius: 20, 
                                    justifyContent: 'center', 
                                    alignItems: 'center',
                                    flexDirection: 'row',
                                    gap: 10
                                }}
                            >
                                <Ionicons name={isTimerRunning ? "pause" : "play"} size={24} color="#FFF" />
                                <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900' }}>
                                    {isTimerRunning ? "Pause" : "Démarrer"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        );
    };

    const renderRecommendations = () => {
        const p = buildProfileV2(answers, profileWeight, profileHeight, profileAge, profileSex);

        // ── Score verrouillé sur le dernier test validé ────────────────────────
        // On ne recalcule en direct que si aucun test validé n'existe
        let score_final: number;
        let nColor: string;
        let nLabel: string;
        let R: any;

        if (lastScoreDetails && lastScoreDetails.score_global > 0) {
            score_final = lastScoreDetails.score_global;
            nColor = lastScoreDetails.statut_color ?? '#039790';
            nLabel = lastScoreDetails.statut ?? 'Score';
            // Compute R only for week/signaux generation if needed
            R = computeScore(p);
        } else {
            // Pas de test validé : calcul en direct
            R = computeScore(p);
            score_final = R.score;
            nColor = R.statut_color;
            nLabel = R.statut;
        }

        let week = lastScoreDetails?.v2_week;
        let signaux = lastScoreDetails?.v2_signaux || lastScoreDetails?.v2_results?.signaux;
        
        if (!week || !signaux) {
            const matrix = generateMissionMatrix(R, p);
            week = matrix.week;
            signaux = matrix.signaux;
        }

        const today = week[recDay];
        const todayObj = today && today.slot1 ? today : (Array.isArray(today) ? {
            slot1: { mission: today[0], pilier: today[0]?.pillar || 'activite' },
            slot2: { mission: today[1], pilier: today[1]?.pillar || 'nutrition' },
            slot3: { mission: today[2], pilier: today[2]?.pillar || 'stress_sommeil' }
        } : today);

        return (
            <View style={{ flex: 1, backgroundColor: '#F4F7F9' }}>
                <View style={{ flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingHorizontal: 16 }}>
                    {(['risques', 'missions', 'dimensions'] as const).map(t => (
                        <TouchableOpacity key={t} onPress={() => setRecTab(t)} style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderBottomWidth: 2.5, borderBottomColor: recTab === t ? '#039790' : 'transparent' }}>
                            <Text style={{ fontSize: 11, fontWeight: recTab === t ? '800' : '500', color: recTab === t ? '#039790' : '#9CA3AF' }}>
                                {t === 'risques' ? '⚠️ Risques' : t === 'missions' ? '📅 Missions' : '📊 Piliers'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 14, paddingBottom: 88 }}>
                    {recTab === 'risques' && (
                        <View style={{ gap: 20 }}>
                            {/* New Visual Score Card */}
                            <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9', elevation: 4, shadowColor: nColor, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16 }}>
                                <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 5, borderColor: nColor, alignItems: 'center', justifyContent: 'center', backgroundColor: nColor + '10', marginRight: 18 }}>
                                    <Text style={{ fontSize: 22, fontWeight: '900', color: nColor }}>{score_final}</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 }}>Score de santé Vitalia V2</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: nColor, marginRight: 8 }} />
                                        <Text style={{ fontSize: 20, fontWeight: '900', color: '#1E293B' }}>{nLabel}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Heart Age Card */}
                            <View style={styles.heartAgeCard}>
                                <View style={{ position: 'absolute', top: 15, right: 15, backgroundColor: '#FEF3C7', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 }}>
                                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#D97706' }}>
                                        {R.age_delta > 5 ? 'Élevé' : R.age_delta > 0 ? 'Modéré' : 'Optimal'}
                                    </Text>
                                </View>
                                <View style={styles.heartAgeHeader}>
                                    <View style={styles.heartAgeIconBox}>
                                        <Ionicons name="heart" size={28} color="#EF4444" />
                                    </View>
                                    <View style={styles.heartAgeTextContent}>
                                        <Text style={styles.heartAgeTitle}>Âge cardiaque</Text>
                                        <Text style={[styles.heartAgeValue, { color: '#EF4444' }]}>{Math.round(R.age_coeur || 0)} ans</Text>
                                        <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                                            Âge réel : {p.age} ans · <Text style={{ color: '#EF4444', fontWeight: '700' }}>Delta : +{Math.round(R.age_delta || 0)} ans</Text>
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {/* Malus Box */}
                            {R.malus > 0 && (
                                <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 18, borderWidth: 1, borderColor: '#FEE2E2', borderLeftWidth: 4, borderLeftColor: '#EF4444' }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                        <Text style={{ fontSize: 18, marginRight: 8 }}>⚠️</Text>
                                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#B91C1C' }}>Malus appliqués ({R.malus} pts)</Text>
                                    </View>
                                    <View style={{ gap: 8 }}>
                                        {R.malus_detail?.map((m: any, idx: number) => (
                                            <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <Text style={{ fontSize: 13, color: '#475569', flex: 1 }}>{m.label}</Text>
                                                <Text style={{ fontSize: 13, fontWeight: '800', color: '#EF4444', marginLeft: 10 }}>-{m.pts} pts</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}

                            {/* Risk list with dots */}
                            <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#F1F5F9' }}>
                                <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 20 }}>Facteurs de risque identifiés</Text>
                                <View style={{ gap: 16 }}>
                                    {Object.entries(signaux || {}).flatMap(([pillar, tags]: [string, any]) => 
                                        tags.map((tag: string, idx: number) => {
                                            const meta = (META as any)[pillar] || { label: 'Risques' };
                                            return (
                                                <View key={`${pillar}-${idx}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F97316', marginRight: 15 }} />
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E293B' }}>{tag.replace(/_/g, ' ')}</Text>
                                                        <Text style={{ fontSize: 12, color: '#94A3B8' }}>{meta.label}</Text>
                                                    </View>
                                                    <View style={{ backgroundColor: '#FEF9C3', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                                                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#D97706' }}>important</Text>
                                                    </View>
                                                </View>
                                            );
                                        })
                                    )}
                                    {(!signaux || Object.values(signaux).flat().length === 0) && (
                                        <Text style={{ fontSize: 13, color: '#94A3B8', fontStyle: 'italic', textAlign: 'center' }}>Aucun facteur de risque critique identifié.</Text>
                                    )}
                                </View>
                            </View>
                        </View>
                    )}

                    {recTab === 'missions' && (
                        <>
                            <View style={{ flexDirection: 'row', gap: 4, marginBottom: 12 }}>
                                {['J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7'].map((j, i) => (
                                    <TouchableOpacity key={i} onPress={() => setRecDay(i)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', borderWidth: 1.5, borderColor: recDay === i ? '#039790' : '#E5E7EB', backgroundColor: recDay === i ? '#E6F7F5' : '#fff' }}>
                                        <Text style={{ fontSize: 10, fontWeight: recDay === i ? '800' : '400', color: recDay === i ? '#039790' : '#9CA3AF' }}>{j}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <VitaliaSummaryCard
                                score={score_final}
                                label={nLabel}
                                color={nColor}
                                signaux={signaux}
                                recDay={recDay}
                                todayObj={todayObj}
                                currentSteps={currentSteps}
                                completedMissions={completedMissions}
                                didDismissCheckin={didDismissDay3Interstitial}
                                onMissionPress={handleMissionAction}
                                onNewTest={() => {
                                    setView('test');
                                    setCurrentStep(0);
                                }}
                                onBilanAction={async () => {
                                    await AsyncStorage.setItem('vitalia_day3_checkin_handled', 'true');
                                    setDidDismissDay3Interstitial(true);
                                    onClose();
                                    onNavigate?.('EquilibreDashboard');
                                }}
                                onBilanDismiss={async () => {
                                    await AsyncStorage.setItem('vitalia_day3_checkin_handled', 'true');
                                    setDidDismissDay3Interstitial(true);
                                }}
                            />

                            <View style={{ height: 20 }} />

                            {['slot1', 'slot2', 'slot3'].map((slotKey, idx) => {
                                const slot = todayObj[slotKey];
                                if (!slot?.mission) return null;
                                const isDone = completedMissions.includes(slot.mission.id);
                                const pillarKey = slot.pilier;
                                const meta = (META as any)[pillarKey] || { emoji: '🎯', color: '#64748B', label: 'Action', bg: '#F1F5F9' };
                                
                                let pillarScore = 0;
                                if (pillarKey === 'cardio') pillarScore = R.blocs.B?.score || 0;
                                else if (pillarKey === 'metabolique') pillarScore = R.blocs.C?.score || 0;
                                else if (pillarKey === 'stress_sommeil') pillarScore = R.blocs.D?.score || 0;
                                else if (pillarKey === 'activite') pillarScore = R.blocs.A?.detail?.act || 0;
                                else if (pillarKey === 'alimentation') pillarScore = R.blocs.A?.detail?.ali || 0;
                                
                                const sectionLabels = ['URGENCE DU JOUR', 'RISQUE SECONDAIRE', 'ÉQUILIBRE SEMAINE'];
                                const sectionColors = ['#FEE2E2', '#FFEDD5', '#E0F2FE'];
                                const sectionTextColors = ['#991B1B', '#92400E', '#075985'];

                                return (
                                    <View key={slotKey} style={{ marginBottom: 24 }}>
                                        {/* Numbered Header */}
                                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: sectionTextColors[idx], alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                                                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>{idx + 1}</Text>
                                                </View>
                                                <Text style={{ fontSize: 13, fontWeight: '900', color: sectionTextColors[idx] }}>{sectionLabels[idx]}</Text>
                                            </View>
                                            <Text style={{ fontSize: 11, color: '#94A3B8', fontWeight: '600' }}>via {meta.label}</Text>
                                        </View>

                                        {/* Pillar Score Card */}
                                        <View style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: '#F1F5F9', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: meta.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                                                    <Text style={{ fontSize: 24 }}>{meta.emoji}</Text>
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B' }}>{meta.label} · {Math.round(pillarScore * 100)}/100</Text>
                                                    <View style={{ height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, marginTop: 8, overflow: 'hidden' }}>
                                                        <View style={{ height: '100%', width: `${pillarScore * 100}%`, backgroundColor: meta.color }} />
                                                    </View>
                                                </View>
                                                <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 4, borderColor: meta.color, alignItems: 'center', justifyContent: 'center', marginLeft: 15 }}>
                                                    <Text style={{ fontSize: 13, fontWeight: '900', color: meta.color }}>{Math.round(pillarScore * 100)}</Text>
                                                </View>
                                            </View>
                                        </View>

                                        {/* Detailed Mission Box */}
                                        <TouchableOpacity 
                                            style={{ backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: isDone ? '#10B981' : '#F1F5F9', elevation: 2 }}
                                            onPress={() => !isDone && handleMissionAction(slot.mission.id)}
                                        >
                                            <Text style={{ fontSize: 11, color: '#94A3B8', fontWeight: '700', marginBottom: 6 }}>{slot.mission.id || 'ACT-01'}</Text>
                                            <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 12 }}>{slot.mission.label}</Text>
                                            
                                            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
                                                {(signaux[pillarKey] || []).slice(0, 2).map((s: string, i: number) => (
                                                    <View key={i} style={{ backgroundColor: meta.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                                                        <Text style={{ fontSize: 11, color: meta.color, fontWeight: '700' }}>{s.replace(/_/g, ' ')}</Text>
                                                    </View>
                                                ))}
                                                <View style={{ flex: 1 }} />
                                                <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                                                    <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700' }}>diff.{slot.mission.difficulty || 1} <Text style={{ color: meta.color }}>+{slot.mission.xp || 5}pts</Text></Text>
                                                </View>
                                            </View>

                                            <View style={{ height: 1, backgroundColor: '#F1F5F9', marginBottom: 12 }} />
                                            
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={{ fontSize: 16, marginRight: 8 }}>🎯</Text>
                                                <Text style={{ fontSize: 12, color: '#64748B', flex: 1 }}>Signaux actifs : {(signaux[pillarKey] || []).join(' · ') || 'Suivi préventif'}</Text>
                                                {isDone && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
                                            </View>
                                        </TouchableOpacity>
                                    </View>
                                );
                            })}
                        </>
                    )}

                    {recTab === 'dimensions' && (
                        <View style={{ gap: 10 }}>
                            {Object.entries(R.blocs as any).map(([key, bloc]: [string, any]) => {
                                const pct = Math.round(bloc.score * 100);
                                const col = bloc.score >= 0.75 ? "#16a34a" : bloc.score >= 0.50 ? "#d97706" : "#dc2626";
                                return (
                                    <View key={key} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E5E7EB' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                            <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: col + '18', alignItems: 'center', justifyContent: 'center', marginRight: 12, flexShrink: 0 }}>
                                                <Text style={{ fontSize: 22 }}>{bloc.icon}</Text>
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 13, fontWeight: '700', color: '#111827' }}>Bloc {key}: {bloc.label}</Text>
                                                <Text style={{ fontSize: 10, color: '#9CA3AF' }}>Poids : {bloc.poids} · Réf : {bloc.ref}</Text>
                                            </View>
                                            <View style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 5, borderColor: col, alignItems: 'center', justifyContent: 'center' }}>
                                                <Text style={{ fontSize: 13, fontWeight: '900', color: col }}>{pct}</Text>
                                            </View>
                                        </View>
                                        <View style={{ height: 6, backgroundColor: '#F3F4F6', borderRadius: 3, overflow: 'hidden' }}>
                                            <View style={{ height: '100%', width: `${pct}%` as any, backgroundColor: col, borderRadius: 3 }} />
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </ScrollView>
                <TouchableOpacity style={[styles.closeMenuBtn, { position: 'absolute', bottom: 12, left: 14, right: 14 }]} onPress={() => setView('menu')}>
                    <Text style={styles.closeMenuBtnText}>Retour au menu</Text>
                </TouchableOpacity>
            </View>
        );
    };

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
                <TouchableOpacity 
                    style={styles.fullTestLink}
                    onPress={() => onNavigate?.('PreventionHome')}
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
                    
                    {view === 'analyzing' ? (
                        renderAnalyzing()
                    ) : (
                        <>
                            <View style={styles.header}>
                                {view === 'test' && currentStep > 0 && !isFinished ? (
                                    <TouchableOpacity style={styles.backBtn} onPress={prevStep}>
                                        <Ionicons name="chevron-back" size={24} color="#0F172A" />
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity style={styles.backBtn} onPress={() => setView('menu')}>
                                        <Ionicons name="close" size={24} color="#0F172A" />
                                    </TouchableOpacity>
                                )}

                                <View style={{ alignItems: 'center' }}>
                                    <Text style={styles.headerTitle}>
                                        {view === 'menu' ? 'Score de Santé Vitalia' : view === 'summary' ? 'Profil' : view === 'recommendations' ? 'Détails du score' : view === 'about' ? 'À Propos' : 'Historiques'}
                                    </Text>
                                </View>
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

                            {view === 'test' && !isFinished && currentStep > 0 && (
                                <View style={styles.footer}>
                                    <TouchableOpacity 
                                        style={[styles.nextBtn, !isStepValid() && { opacity: 0.5 }]} 
                                        onPress={nextStep}
                                        disabled={!isStepValid()}
                                    >
                                        <Text style={styles.nextBtnText}>
                                            {currentStep === STEPS.length - 1 ? 'Terminer' : 'Suivant'}
                                        </Text>
                                        <Ionicons 
                                            name={currentStep === STEPS.length - 1 ? 'checkmark-circle' : 'arrow-forward'} 
                                            size={20} 
                                            color="#FFF" 
                                        />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </>
                    )}
                    {renderTimerPopup()}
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
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#039790',
        borderRadius: 4,
    },
    progressText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748B',
        marginLeft: 10,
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
        alignItems: 'flex-start',
        backgroundColor: '#F0FDFA',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        marginTop: 4,
    },
    shareText: {
        fontSize: 10,
        color: '#134E4A',
        fontWeight: '600',
        marginBottom: 4,
    },
    shareBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#039790',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        gap: 4,
    },
    shareBtnText: {
        color: '#FFF',
        fontSize: 10,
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
        padding: 18,
        borderRadius: 20,
        marginBottom: 16,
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
    // Wheel Picker Styles
    proPickerLabel: {
        fontSize: 11,
        fontWeight: '900',
        color: '#94A3B8',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    },
    proPickerHighlight: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: 'rgba(3, 151, 144, 0.08)',
        borderRadius: 10,
    },
    proPickerGlass: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        paddingHorizontal: 5,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignSelf: 'center',
    },
    proPickerDivider: {
        width: 1,
        height: '40%',
        backgroundColor: 'rgba(0,0,0,0.05)',
        alignSelf: 'center'
    },
    proWheelItem: {
        height: itemHeight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    proWheelText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1E293B',
    },
    datePickerContainer: {
        alignItems: 'center',
        marginVertical: 10,
    },
    ageBadge: {
        backgroundColor: '#F0FDFA',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 10,
        marginBottom: 10,
    },
    ageBadgeText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#039790',
    },
    // Question & Input Styles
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
    // Analyzing Screen Styles
    analyzingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    analyzingContent: {
        alignItems: 'center',
        width: '80%',
    },
    analyzingOrb: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
    },
    analyzingPulse: {
        position: 'absolute',
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: 'rgba(255,255,255,0.3)',
    },
    analyzingTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#FFF',
        marginBottom: 10,
    },
    analyzingSubtitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
        marginBottom: 40,
        height: 50,
    },
    analyzingProgressBg: {
        width: '100%',
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 4,
        overflow: 'hidden',
    },
    analyzingProgressFill: {
        height: '100%',
        backgroundColor: '#FFF',
    },
    analyzingPercent: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFF',
        marginTop: 10,
    },
    // Results Styles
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
        width: '100%',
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
    // History & Evolution Styles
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
        marginTop: 20,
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
    // Recommendation Styles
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
    // About Styles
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
    // Modal & Content Styles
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
    // Missing Start Screen Styles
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
    },
    primaryButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
        marginRight: 10,
    },
    // Missing Results/Summary Styles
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
    scoreOuterRing: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 100,
        borderWidth: 10,
    },
    aboutContent: {
        paddingBottom: 40,
    },
});
