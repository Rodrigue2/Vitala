// src/screens/Home1Screen.tsx

import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Dimensions,
    ImageBackground,
    Image,
    Platform,
    Animated,
    Pressable,
    Modal,
    Linking,
    Share,
    KeyboardAvoidingView,
    TouchableWithoutFeedback,
    Keyboard
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useAI } from '../context/AIContext';
import { createFullPatientProfile, updateHealthScore, updateMedicalProfile, getPatientProfile, getNotifications, saveEmergencyAlert, getActivitesPhysiques, saveDailyPregnancyLog, getDailyPregnancyLogs, saveWeightHistory } from '../services/database';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import ActivityBlock from '../components/ActivityBlock';
import { HealthScoreModal } from '../components/HealthScoreModal';
import { loadOrGenerateDailyMissions, completeMission, DailyMission } from '../services/MissionService';
import { VitaliaSummaryCard } from '../components/VitaliaSummaryCard';
import { computeScore, generateMissionMatrix } from '../utils/HealthScoreV2';
import { Pedometer } from 'expo-sensors';
import { J3MessageModal } from '../components/J3MessageModal';
import { HealthEngineService } from '../services/HealthEngineService';


type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const { width } = Dimensions.get('window');

const Home1Screen = ({ navigation, route }: Props) => {
    const { aiService, isAIReady, isAIInitialized, getAIStatus, hasUnreadAIResponse } = useAI();
    const [userInfo, setUserInfo] = useState<any>({ isComplete: false, nom: '', prenom: '' });
    const [greeting, setGreeting] = useState('Bonjour');
    const [isEmergencyVisible, setIsEmergencyVisible] = useState(false);
    const [isHealthScoreVisible, setIsHealthScoreVisible] = useState(false);
    const [isRegistrationPopupVisible, setIsRegistrationPopupVisible] = useState(false);
    const [healthTestInitialStep, setHealthTestInitialStep] = useState(0);
    const [healthTestInitialView, setHealthTestInitialView] = useState<'menu' | 'test' | 'recommendations' | 'summary'>('menu');
    const [currentHealthScore, setCurrentHealthScore] = useState(0);
    const [healthScoreColor, setHealthScoreColor] = useState('#F59E0B');
    const [healthScoreLabel, setHealthScoreLabel] = useState('À évaluer');
    const [healthSignaux, setHealthSignaux] = useState<string[]>([]);
    const [initialMissionId, setInitialMissionId] = useState<string | null>(null);
    const [activeAlert, setActiveAlert] = useState<null | 'pompier' | 'medecin' | 'pompier_sent' | 'medecin_sent'>(null);
    const [isProposingWeeklyTest, setIsProposingWeeklyTest] = useState(false);
    const [unreadNotifications, setUnreadNotifications] = useState(0);
    const [activityStats, setActivityStats] = useState({ steps: 0, distance: 0, calories: 0 });
    const [countdown, setCountdown] = useState<number | null>(null);
    const countdownTimer = useRef<NodeJS.Timeout | null>(null);
    const [isBmiModalVisible, setIsBmiModalVisible] = useState(false);
    const [editWeight, setEditWeight] = useState('');
    const [editHeight, setEditHeight] = useState('');
    const [isAvcModalVisible, setIsAvcModalVisible] = useState(false);
    const [avcResult, setAvcResult] = useState<'early' | 'late' | null>(null);
    const [isBloodGroupModalVisible, setIsBloodGroupModalVisible] = useState(false);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const [proactiveMetric, setProactiveMetric] = useState<{ type: string, label: string, value: string, severity: 'warning' | 'info' } | null>(null);
    const [hasDeclinedProactive, setHasDeclinedProactive] = useState(false);
    const [defaultMsgIndex, setDefaultMsgIndex] = useState(0);
    const [isActivated, setIsActivated] = useState(false);
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
    const [dailyMissions, setDailyMissions] = useState<DailyMission[]>([]);
    const [v2Missions, setV2Missions] = useState<any[]>([]);
    const [v2DayNumber, setV2DayNumber] = useState<number>(1);
    const [cardioRisk, setCardioRisk] = useState<string | null>(null);
    const [completedMissions, setCompletedMissions] = useState<string[]>([]);
    const [didDismissDay3Interstitial, setDidDismissDay3Interstitial] = useState(false);
    const [healthScoreSummary, setHealthScoreSummary] = useState({ score: 0, label: 'À évaluer', color: '#94A3B8' });

    // Mission locking states
    const [isMissionsLocked, setIsMissionsLocked] = useState(false);
    const [allMissionsCompleteTime, setAllMissionsCompleteTime] = useState<number | null>(null);
    const [missionsLockTime, setMissionsLockTime] = useState<number | null>(null);

    // Dr Esdras Day 1 Follow-up Message States
    const [isJ3MessageVisible, setIsJ3MessageVisible] = useState(false);
    const [j3Profile, setJ3Profile] = useState<any>(null);
    const [j3Results, setJ3Results] = useState<any>(null);
    const [hasSeenJ1Message, setHasSeenJ1Message] = useState(false);
    const [sportStateConfirmed, setSportStateConfirmed] = useState(false);
    const [fatigue, setFatigue] = useState(false);
    const [activePsychology, setActivePsychology] = useState<{ id: string, label: string, currentDay: number, totalDays: number } | null>(null);
    const [isCompleted, setIsCompleted] = useState(false);

    // Animation states
    const alertPulse = useRef(new Animated.Value(1)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const navPulse = useRef(new Animated.Value(0)).current;
    const orbPulse = useRef(new Animated.Value(1)).current;
    const goldPulseAnim = useRef(new Animated.Value(0)).current;

    // Staggered animations values
    const animValues = useRef([
        new Animated.Value(0), // Header
        new Animated.Value(0), // Search
        new Animated.Value(0), // QuickActions
        new Animated.Value(0), // Reminder
        new Animated.Value(0), // AICard
        new Animated.Value(0), // Grid
        new Animated.Value(0), // Stats
        new Animated.Value(0), // Activity
        new Animated.Value(0), // Discover
    ]).current;

    const startAnimations = () => {
        // Start background orb breathing
        Animated.loop(
            Animated.sequence([
                Animated.timing(orbPulse, { toValue: 1.1, duration: 3000, useNativeDriver: true }),
                Animated.timing(orbPulse, { toValue: 1, duration: 3000, useNativeDriver: true }),
            ])
        ).start();

        // Start AI pulse
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.2, duration: 1000, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
            ])
        ).start();

        // Staggered entrance
        const animations = animValues.map((val, i) =>
            Animated.timing(val, {
                toValue: 1,
                duration: 600,
                delay: i * 150,
                useNativeDriver: true
            })
        );
        Animated.loop(
            Animated.timing(navPulse, {
                toValue: 1,
                duration: 2400,
                useNativeDriver: true,
            })
        ).start();

        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
            ...animations
        ]).start();
    };

    // AI Chat / Onboarding Logic (Simplified for Redesign)
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [inputValue, setInputValue] = useState('');
    const [messages, setMessages] = useState<any[]>([]);
    const [isTyping, setIsTyping] = useState(false);

    // Constants
    const PROTECTION_ITEM = { id: 'prevention', label: 'Bouclier Santé', sub: 'Évaluer mes risques et me protéger', icon: 'shield-checkmark', color: '#0F766E', route: 'PreventionHome' };
    const MEDICAL_FILE_ITEM = { id: 'medical_file', label: 'Dossier médical', sub: 'Mes antécédents, constantes et documents', icon: 'folder-open', color: '#4F46E5', route: 'MedicalFolderHub' };
    const VITALIA_PROGRAMS_ITEM = (activePsychology && isActivated)
        ? {
            id: 'vitalia_programs',
            label: '2 Programmes actifs',
            name: 'Équilibre & Mental',
            sub: `Progression combinée`,
            icon: 'sparkles',
            color: '#10B981',
            route: 'VitaliaPrograms'
          }
        : activePsychology 
            ? {
                id: 'vitalia_programs',
                label: 'Programme actif',
                name: activePsychology.label,
                sub: `Progression : ${activePsychology.currentDay} / ${activePsychology.totalDays} Jours`,
                icon: 'sparkles',
                color: '#8B5CF6',
                route: 'VitaliaPrograms'
              }
            : { 
                id: 'vitalia_programs', 
                label: isActivated ? 'Programme actif' : 'Aucun programme actif', 
                name: selectedPlanId === 'equilibre' || isActivated ? 'Programme Équilibre' : selectedPlanId === 'psycho' ? 'Programme Psychologie' : 'Santé & Équilibre',
                sub: isActivated ? `Progression : ${v2DayNumber} / ${selectedPlanId === 'equilibre' || selectedPlanId === 'basic' || isActivated ? '90' : '7'} Jours` : 'Mes parcours Bien-être & Équilibre', 
                icon: 'sparkles', 
                color: isActivated ? '#10B981' : '#6366F1', 
                route: 'VitaliaPrograms' 
            };
    useEffect(() => {
        let subscription: Pedometer.Subscription | null = null;
        const startPedometer = async () => {
            if (!v2Missions) return;
            const has5000StepsMission = v2Missions.some(m => m.id === 'ACT-08' || m.label?.toLowerCase().includes('5000 pas'));
            
            if (has5000StepsMission) {
                const isAvailable = await Pedometer.isAvailableAsync();
                if (isAvailable) {
                    const todayStart = new Date();
                    todayStart.setHours(0, 0, 0, 0);
                    let pastSteps = 0;
                    try {
                        const result = await Pedometer.getStepCountAsync(todayStart, new Date());
                        pastSteps = result.steps;
                    } catch (e) {
                         // Fallback just start from 0 if history is unavailable
                    }
                    setActivityStats(prev => ({ ...prev, steps: pastSteps }));
                    subscription = Pedometer.watchStepCount(result => {
                        setActivityStats(prev => ({ ...prev, steps: pastSteps + result.steps }));
                    });
                }
            }
        };
        startPedometer();
        return () => {
            if (subscription) subscription.remove();
        };
    }, [v2Missions]);

    useEffect(() => {
        if (isHealthScoreVisible && isJ3MessageVisible) {
            setIsJ3MessageVisible(false);
        }
    }, [isHealthScoreVisible, isJ3MessageVisible]);

    useEffect(() => {
        const interval = setInterval(async () => {
            const today = new Date().toISOString().split('T')[0];
            const now = Date.now();

            if (isMissionsLocked && missionsLockTime) {
                if (now - missionsLockTime >= 5 * 60 * 1000) {
                    const testDateRaw = await AsyncStorage.getItem('vitalia_test_date');
                    if (testDateRaw) {
                        const td = new Date(testDateRaw);
                        td.setDate(td.getDate() - 1);
                        await AsyncStorage.setItem('vitalia_test_date', td.toISOString());
                    }
                    setIsMissionsLocked(false);
                    setMissionsLockTime(null);
                    setAllMissionsCompleteTime(null);
                    setCompletedMissions([]);
                    await AsyncStorage.removeItem(`vitalia_v2_locked_time_${v2DayNumber}`);
                    await AsyncStorage.removeItem(`vitalia_v2_all_complete_time_day_${v2DayNumber}`);
                    await AsyncStorage.removeItem(`vitalia_v2_completed_missions_day_${v2DayNumber}`);
                    reloadProfileSilently();
                }
            } else if (allMissionsCompleteTime && completedMissions.length >= 3) {
                if (selectedPlanId !== 'equilibre' && !isActivated && !isJ3MessageVisible && !isHealthScoreVisible && !isRegistrationPopupVisible && !hasSeenJ1Message && now - allMissionsCompleteTime >= 4000) {
                     const profileRaw = await AsyncStorage.getItem('vitalia_v2_profile');
                     const resultsRaw = await AsyncStorage.getItem('vitalia_v2_results');
                     if (profileRaw && resultsRaw) {
                         setJ3Profile(JSON.parse(profileRaw));
                         setJ3Results(JSON.parse(resultsRaw));
                         setIsJ3MessageVisible(true);
                     }
                }
                if (now - allMissionsCompleteTime >= 2 * 60 * 1000) {
                    setIsMissionsLocked(true);
                    setMissionsLockTime(now);
                    await AsyncStorage.setItem(`vitalia_v2_locked_time_${v2DayNumber}`, now.toString());
                }
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [isMissionsLocked, missionsLockTime, allMissionsCompleteTime, completedMissions, v2DayNumber, isJ3MessageVisible, hasSeenJ1Message, isActivated, selectedPlanId]);



    // Dynamic menu items based on gender
    const isMale = userInfo.sexe?.toLowerCase() === 'homme' || userInfo.sexe?.toLowerCase() === 'masculin' || userInfo.sexe === 'M';
    const menuItems = [
        { id: 'consultation', label: 'Consultation', sub: 'Médecin en ligne & RDV', icon: 'chatbubbles', color: '#0F766E', route: 'BodyPartSelection' },
        { id: 'ordonnance', label: 'Pharmacie et ordonnance', sub: 'Suivi médical', icon: 'medkit', color: '#2563EB', route: 'Ordonnance' },
        isMale 
            ? { id: 'alpha', label: 'Vitalité-Alpha', sub: 'Virilité & Performance', icon: 'flash-outline', color: '#0284C7', route: 'AlphaVitality' }
            : { id: 'grossesse', label: 'Grossesse et Cycle', sub: 'Suivi de grossesse & cycle', icon: 'woman', color: '#EC4899', route: 'Grossesse' },
        { id: 'antecedent', label: 'Antécédent', sub: 'Suivi des antécédents', icon: 'clipboard', color: '#F59E0B', route: 'Antecedent' },
        { id: 'vaccin', label: 'Vitalia Kid', sub: 'Suivi enfant & carnet de santé', icon: 'happy', color: '#8B5CF6', route: 'Vaccin' },
        { id: 'traitement', label: 'Bilan & Vaccins', sub: 'Vaccin & suivi', icon: 'clipboard', color: '#039790', route: 'Traitement' },
    ];

    useEffect(() => {
        checkProfile();
        startAnimations();

        const hour = new Date().getHours();
        if (hour < 12) {
            setGreeting('Bonjour');
        } else if (hour < 18) {
            setGreeting('Bon après-midi');
        } else {
            setGreeting('Bonsoir');
        }

        // Keyboard listeners to hide bottomNav
        const keyboardDidShowListener = Keyboard.addListener(
            Platform.OS === 'android' ? 'keyboardDidShow' : 'keyboardWillShow',
            () => setIsKeyboardVisible(true)
        );
        const keyboardDidHideListener = Keyboard.addListener(
            Platform.OS === 'android' ? 'keyboardDidHide' : 'keyboardWillHide',
            () => setIsKeyboardVisible(false)
        );

        // Alternance des messages Dr. Esdras (4 messages: 0, 1, 2, 3)
        const msgInterval = setInterval(() => {
            setDefaultMsgIndex(prev => (prev + 1) % 4);
        }, 8000);

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
            clearInterval(msgInterval);
        };
    }, []);

    // Golden Pulse for AI FAB
    useEffect(() => {
        if (hasUnreadAIResponse) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(goldPulseAnim, { toValue: 1, duration: 800, useNativeDriver: false }),
                    Animated.timing(goldPulseAnim, { toValue: 0, duration: 800, useNativeDriver: false }),
                ])
            ).start();
        } else {
            goldPulseAnim.stopAnimation();
            goldPulseAnim.setValue(0);
        }
    }, [hasUnreadAIResponse]);

    const loadUnreadCount = async () => {
        try {
            const list = await getNotifications();
            const unread = list.filter(n => !n.est_lu).length;
            setUnreadNotifications(unread);
        } catch (e) { }
    };

    const reloadProfileSilently = async () => {
        try {
            const activated = await AsyncStorage.getItem('vitala_plan_activated');
            const equilibreStarted = await AsyncStorage.getItem('@equilibre_program_started');
            const actuallyActivated = activated === 'true' || equilibreStarted === 'true';
            setIsActivated(actuallyActivated);

            let planId = await AsyncStorage.getItem('vitala_selected_plan');
            if (equilibreStarted === 'true' && !planId) {
                planId = 'equilibre';
            }
            setSelectedPlanId(planId);

            const dbProfile = await getPatientProfile();
            if (dbProfile) {
                // Merge data and ensure sexe is correctly updated
                setUserInfo((prev: any) => ({ ...prev, ...dbProfile }));
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(dbProfile));
                console.log('✅ Local profile updated from DB on focus (Sexe:', dbProfile.sexe, ')');
            } else {
                let savedProfile = await AsyncStorage.getItem('user_profile_local');
                if (savedProfile) {
                    setUserInfo((prev: any) => ({ ...prev, ...JSON.parse(savedProfile) }));
                }
            }

            // Recharger le score de santé silencieusement
            const savedScore = await AsyncStorage.getItem('health_score');
            if (savedScore) {
                setCurrentHealthScore(parseInt(savedScore));
                const savedColor = await AsyncStorage.getItem('health_score_color');
                const savedLabel = await AsyncStorage.getItem('health_score_label');
                if (savedColor) setHealthScoreColor(savedColor);
                if (savedLabel) setHealthScoreLabel(savedLabel);
            } else if (dbProfile && dbProfile.healthScore) {
                setCurrentHealthScore(dbProfile.healthScore);
                await AsyncStorage.setItem('health_score', String(dbProfile.healthScore));
            }

            // Charger les missions V2 et signaux
            const savedSignaux = await AsyncStorage.getItem('vitalia_v2_signaux');
            if (savedSignaux) {
                try {
                    const parsed = JSON.parse(savedSignaux);
                    const flat = Array.from(new Set(Object.values(parsed).flat())).filter(s => !!s) as string[];
                    setHealthSignaux(flat);
                } catch (e) {}
            }

            const v2WeekRaw = await AsyncStorage.getItem('vitalia_v2_week');
            const testDateRaw = await AsyncStorage.getItem('vitalia_test_date');
            const engineStartRaw = await AsyncStorage.getItem('@health_engine_start_date');
            
            // Logic for day calculation (prefer engine if equilibre)
            let proposedDay = 1;
            if (planId === 'equilibre') {
                proposedDay = await HealthEngineService.getCurrentDay();
            } else if (testDateRaw) {
                const testDate = new Date(testDateRaw);
                const now = new Date();
                const start = new Date(testDate.getFullYear(), testDate.getMonth(), testDate.getDate());
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const diffTime = today.getTime() - start.getTime();
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                proposedDay = Math.max(1, diffDays + 1);
            }

            const highestValidatedStr = await AsyncStorage.getItem('vitalia_v2_highest_validated_day');
            const highestValidated = highestValidatedStr ? parseInt(highestValidatedStr, 10) : 0;
            const currentDay = Math.min(proposedDay, highestValidated + 1);

            setV2DayNumber(currentDay);

            if (v2WeekRaw) {
                const week = JSON.parse(v2WeekRaw);
                const dayData = week[currentDay - 1];
                const missionArray = dayData && dayData.slot1 
                    ? [
                        { ...dayData.slot1.mission, pillar: dayData.slot1.pilier, id: dayData.slot1.mission?.id || dayData.slot1.id },
                        { ...dayData.slot2.mission, pillar: dayData.slot2.pilier, id: dayData.slot2.mission?.id || dayData.slot2.id },
                        { ...dayData.slot3.mission, pillar: dayData.slot3.pilier, id: dayData.slot3.mission?.id || dayData.slot3.id }
                      ] 
                    : (Array.isArray(dayData) ? dayData : []);
                setV2Missions(missionArray);

                // Seen Popup logic for the correct day
                const seenKey = `vitalia_seen_dr_esdras_day_${currentDay}`;
                const savedPopupSeen = await AsyncStorage.getItem(seenKey);
                setHasSeenJ1Message(savedPopupSeen === 'true');
            }

            // Charger les missions complétées pour le jour ACTUEL (pas forcément la date)
            const completedKey = `vitalia_v2_completed_missions_day_${currentDay}`;
            const savedCompleted = await AsyncStorage.getItem(completedKey);
            if (savedCompleted) {
                const parsed = JSON.parse(savedCompleted);
                setCompletedMissions(parsed);
                if (parsed.length >= 3) {
                    const allTimeStr = await AsyncStorage.getItem(`vitalia_v2_all_complete_time_day_${currentDay}`);
                    setAllMissionsCompleteTime(allTimeStr ? parseInt(allTimeStr, 10) : null);
                } else {
                    setAllMissionsCompleteTime(null);
                }
            } else {
                setCompletedMissions([]);
                setAllMissionsCompleteTime(null);
            }

            const todayStr = new Date().toISOString().split('T')[0];
            const lockTimeStr = await AsyncStorage.getItem(`vitalia_v2_locked_time_${currentDay}`);
            if (lockTimeStr) {
                setIsMissionsLocked(true);
                setMissionsLockTime(parseInt(lockTimeStr, 10));
            } else {
                setIsMissionsLocked(false);
                setMissionsLockTime(null);
            }

            // --- Sport State & Fatigue ---
            const confirmedDay = await AsyncStorage.getItem(`@equilibre_sport_confirmed_v2_day_${v2DayNumber}`);
            setSportStateConfirmed(confirmedDay === 'true');
            const fatigueRaw = await AsyncStorage.getItem('@health_engine_fatigue');
            setFatigue(fatigueRaw === 'true');

            const savedBilanHandled = await AsyncStorage.getItem('vitalia_day3_checkin_handled');
            setDidDismissDay3Interstitial(savedBilanHandled === 'true');

            // Force score recalculation for summary card consistency
            const savedScoreDetails = await AsyncStorage.getItem('health_score_details');
            if (savedScoreDetails) {
                const details = JSON.parse(savedScoreDetails);
                setHealthScoreSummary({
                    score: details.score_global || 0,
                    label: details.status || 'À évaluer',
                    color: details.status_color || '#94A3B8'
                });
            }
            
            // Re-vérifier les anomalies avec les données fraîches
            if (dbProfile) {
                checkHealthAnomalies(dbProfile);
            }

            // Check psychology programs
            const res7 = await AsyncStorage.getItem('@psychology_7day_completed');
            const res14 = await AsyncStorage.getItem('@psychology_14day_completed');
            const res30 = await AsyncStorage.getItem('@psychology_30day_completed');

            const psych7 = res7 ? JSON.parse(res7) : [];
            const psych14 = res14 ? JSON.parse(res14) : [];
            const psych30 = res30 ? JSON.parse(res30) : [];

            // Check if any was ever finished
            const finished7 = await AsyncStorage.getItem('@psychology_7day_finished');
            const finished14 = await AsyncStorage.getItem('@psychology_14day_finished');
            const finished30 = await AsyncStorage.getItem('@psychology_30day_finished');
            const isAnyFinished = finished7 === 'true' || finished14 === 'true' || finished30 === 'true';

            if (psych30.some((d: boolean) => d)) {
                const count = psych30.filter((d: boolean) => d).length;
                if (count === 30) {
                    setActivePsychology(null);
                    setIsCompleted(true);
                } else {
                    setActivePsychology({ id: 'psych_30', label: 'Mental 30 jrs', currentDay: count + 1, totalDays: 30 });
                    setIsCompleted(false);
                }
            } else if (psych14.some((d: boolean) => d)) {
                const count = psych14.filter((d: boolean) => d).length;
                if (count === 14) {
                    setActivePsychology(null);
                    setIsCompleted(true);
                } else {
                    setActivePsychology({ id: 'psych_14', label: 'Mental 14 jrs', currentDay: count + 1, totalDays: 14 });
                    setIsCompleted(false);
                }
            } else if (psych7.some((d: boolean) => d)) {
                const count = psych7.filter((d: boolean) => d).length;
                if (count === 7) {
                    setActivePsychology(null);
                    setIsCompleted(true);
                } else {
                    setActivePsychology({ id: 'psych_7', label: 'Mental 7 jrs', currentDay: count + 1, totalDays: 7 });
                    setIsCompleted(false);
                }
            } else {
                setActivePsychology(null);
                // Si l'équilibre est fini (90j) OU si un programme psycho a été fini
                if ((actuallyActivated && v2DayNumber >= 90) || isAnyFinished) {
                    setIsCompleted(true);
                } else {
                    setIsCompleted(false);
                }
            }

        } catch (e) {
            console.error('Error reloading profile silently:', e);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            loadUnreadCount();
            reloadProfileSilently();

            if (route.params?.triggerHealthTest) {
                setHealthTestInitialStep(1);
                setHealthTestInitialView('test');
                setIsHealthScoreVisible(true);
                // Clean up params to prevent re-opening on next focus
                navigation.setParams({ triggerHealthTest: undefined });
            }
        }, [route.params])
    );

    // IMC Logic
    const imc = (userInfo?.poids && userInfo?.taille) ? userInfo.poids / ((userInfo.taille / 100) ** 2) : 0;

    const getImcColor = () => {
        if (imc === 0) return '#9CA3AF';
        if (imc < 18.5) return '#3B82F6'; // Underweight
        if (imc < 25) return '#10B981';   // Normal
        if (imc < 30) return '#F59E0B';   // Overweight
        return '#EF4444';                 // Obese
    };

    const getImcLabel = () => {
        if (imc === 0) return '--';
        if (imc < 18.5) return 'Maigreur';
        if (imc < 25) return 'Normal';
        if (imc < 30) return 'Surpoids';
        return 'Obésité';
    };

    const getHealthScoreColor = () => {
        if (currentHealthScore === 0) return '#9CA3AF';
        if (currentHealthScore < 40) return '#EF4444'; // Rouge
        if (currentHealthScore < 70) return '#F59E0B'; // Orange
        return '#10B981';                             // Vert
    };



    const handleOpenBmiModal = () => {
        setEditWeight(userInfo.poids?.toString() || '');
        setEditHeight(userInfo.taille?.toString() || '');
        setIsBmiModalVisible(true);
    };

    const handleSaveBmi = async () => {
        // Robustesse Android : remplace la virgule par un point pour parseFloat
        const p = parseFloat(editWeight.replace(',', '.'));
        const t = parseFloat(editHeight.replace(',', '.'));

        if (isNaN(p) || isNaN(t) || p <= 0 || t <= 0) {
            alert("Veuillez entrer des valeurs valides pour le poids et la taille.");
            return;
        }

        try {
            // 1. Enregistre dans dossier_medical et suivi_poids via une fonction unifiée
            await saveWeightHistory(p, 'home_imc');

            // 2. Met à jour la taille
            await updateMedicalProfile('taille', t);
            await AsyncStorage.setItem('userTaille', t.toString());

            const updatedInfo = { ...userInfo, poids: p, taille: t };
            setUserInfo(updatedInfo);
            
            // Appeler checkHealthAnomalies pour mettre à jour Dr Esdras immédiatement
            checkHealthAnomalies(updatedInfo);

            setIsBmiModalVisible(false);
        } catch (e) {
            console.error("Error saving IMC:", e);
        }
    };

    const handleMissionAction = async (missionId: string) => {
        if (isMissionsLocked) {
            alert("Les actions sont verrouillées et ne peuvent plus être modifiées.");
            return;
        }

        const isCompleted = completedMissions.includes(missionId);
        let newCompleted;
        if (isCompleted) {
            newCompleted = completedMissions.filter(id => id !== missionId);
        } else {
            newCompleted = [...completedMissions, missionId];
        }
        
        const completedKey = `vitalia_v2_completed_missions_day_${v2DayNumber}`;
        setCompletedMissions(newCompleted);
        await AsyncStorage.setItem(completedKey, JSON.stringify(newCompleted));

        // Unlock next day if required missions are done (excluding ACT-08 and "5000 pas")
        const requiredMissions = v2Missions.filter(m => 
            m.id !== 'ACT-08' && !m.label?.toLowerCase().includes('5000 pas')
        );
        const requiredCompletedCount = requiredMissions.filter(m => newCompleted.includes(m.id)).length;

        if (requiredCompletedCount >= requiredMissions.length && requiredMissions.length > 0) {
            const highestValidatedStr = await AsyncStorage.getItem('vitalia_v2_highest_validated_day');
            const highestValidated = highestValidatedStr ? parseInt(highestValidatedStr, 10) : 0;
            if (v2DayNumber > highestValidated) {
                await AsyncStorage.setItem('vitalia_v2_highest_validated_day', String(v2DayNumber));
            }
        }

        if (newCompleted.length >= 3) {
            const now = Date.now();
            setAllMissionsCompleteTime(now);
            await AsyncStorage.setItem(`vitalia_v2_all_complete_time_day_${v2DayNumber}`, now.toString());
        } else {
            setAllMissionsCompleteTime(null);
            await AsyncStorage.removeItem(`vitalia_v2_all_complete_time_day_${v2DayNumber}`);
        }

        if (Platform.OS !== 'web') {
            const { Vibration } = require('react-native');
            Vibration.vibrate(50);
        }
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: "Découvrez Vitalia, votre assistant de santé intelligent ! Téléchargez l'application pour un suivi médical personnalisé.",
                title: 'Vitalia App'
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    const checkProfile = async () => {
        // 1. Charger systématiquement ce qui existe localement ou en base
        let savedProfile = await AsyncStorage.getItem('user_profile_local');
        let data: any = null;

        if (savedProfile) {
            data = JSON.parse(savedProfile);
        } else {
            // Si pas de profil local, on tente de récupérer depuis SQLite
            const dbProfile = await getPatientProfile();
            if (dbProfile) {
                data = dbProfile;
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(dbProfile));
            }
        }

        if (data) {
            setUserInfo({ ...data }); // On peuple le state avec ce qu'on a

            // Charger le score de santé si disponible
            const savedScore = await AsyncStorage.getItem('health_score');
            const numericScore = savedScore ? parseInt(savedScore) : (data.healthScore || 0);
            if (numericScore > 0) {
                setCurrentHealthScore(numericScore);
                if (!savedScore) await AsyncStorage.setItem('health_score', String(numericScore));

                // Synchroniser healthScoreSummary pour la carte gauche
                const savedScoreDetails = await AsyncStorage.getItem('health_score_details');
                if (savedScoreDetails) {
                    const details = JSON.parse(savedScoreDetails);
                    setHealthScoreSummary({
                        score: details.score_global || numericScore,
                        label: details.status || 'En cours',
                        color: details.status_color || '#039790'
                    });
                } else {
                    // Fallback : construire un résumé depuis le score brut
                    const lbl = numericScore >= 75 ? 'Bon état' : numericScore >= 55 ? 'À surveiller' : 'À risque';
                    const clr = numericScore >= 75 ? '#10B981' : numericScore >= 55 ? '#F59E0B' : '#EF4444';
                    setHealthScoreSummary({ score: numericScore, label: lbl, color: clr });
                }
            }

            // Charger les activités physiques
            try {
                const activities = await getActivitesPhysiques();
                if (activities && activities.length > 0) {
                    const last = activities[0];
                    const stepsPerKm = 1400;
                    setActivityStats({
                        steps: Math.round(last.distance * stepsPerKm),
                        distance: last.distance,
                        calories: last.calories
                    });
                }
            } catch (e) {
                console.error('Error loading activities:', e);
            }
        }

        // --- OVERRIDE POIDS SI MODE GROSSESSE ACTIF ---
        try {
            const savedMode = await AsyncStorage.getItem('vitala_grossesse_mode');
            if (savedMode === 'pregnancy') {
                const logs = await getDailyPregnancyLogs();
                if (logs && logs.length > 0) {
                    // Trier pour avoir le log le plus récent en premier
                    const sortedLogs = logs.sort((a, b) => new Date(b.date_jour).getTime() - new Date(a.date_jour).getTime());
                    const latestLog = sortedLogs[0];
                    if (latestLog && latestLog.poids) {
                        setUserInfo((prev: any) => ({ ...prev, poids: latestLog.poids }));
                    }
                }
            }
        } catch (e) {
            console.error('Error loading pregnancy weight:', e);
        }


        const isComplete = await AsyncStorage.getItem('user_profile_complete');

        // Vérification du délai hebdomadaire pour le score de santé
        if (data) {
            const now = new Date();
            let lastTestDate = data.dateLastHealthScore ? new Date(data.dateLastHealthScore) : null;

            // Si pas de date en base, on peut utiliser date_creation comme référence initiale
            if (!lastTestDate && data.date_creation) lastTestDate = new Date(data.date_creation);

            const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
            if (lastTestDate && (now.getTime() - lastTestDate.getTime() > sevenDaysInMs)) {
                setIsProposingWeeklyTest(true);
                addMessage(`Bonjour ${data.prenom || ''} ! Cela fait une semaine que nous n'avons pas mis à jour votre score de santé. Souhaitez-vous refaire un point rapide aujourd'hui ?`, true);
            } else {
                console.log("✅ Profil complet et score récent, Dr Esdras reste en attente.");
            }
        }

        
        // --- NEW: Proactive Health Anomaly Check ---
        checkHealthAnomalies(data);

        // --- NEW: Registration Success Popup ---
        const showPopup = await AsyncStorage.getItem('show_health_test_popup');
        if (showPopup === 'true') {
            setTimeout(() => {
                setIsRegistrationPopupVisible(true);
            }, 2000);
            await AsyncStorage.removeItem('show_health_test_popup');
        }

        // --- Charger le risque cardio ---
        try {
            const { getHTAProfil } = await import('../services/database');
            const htaProfil = await getHTAProfil();
            if (htaProfil && htaProfil.category) {
                setCardioRisk(htaProfil.category);
            }
        } catch (e) {
            console.error('Error fetching HTA profil for missions:', e);
        }

        // --- Générer les missions quotidiennes ---
        try {
            const savedScore = await AsyncStorage.getItem('health_score');
            const score = savedScore ? parseInt(savedScore) : 0;
            const cardioRiskVal = await AsyncStorage.getItem('last_cardio_risk');
            const missions = await loadOrGenerateDailyMissions(data || {}, score, cardioRiskVal);
            setDailyMissions(missions);
        } catch (e) {
            console.error('Error loading daily missions:', e);
        }
    };

    const checkHealthAnomalies = async (pdata: any) => {
        if (!pdata) return;

        // 1. Removed IMC check as requested

        // 2. Check Health Score
        if (currentHealthScore > 0 && currentHealthScore < 50) {
            setProactiveMetric({ 
                type: 'score de santé', 
                label: 'score de santé faible', 
                value: `${currentHealthScore}%`,
                severity: 'warning'
            });
            return;
        }

        // 3. Check Risks (Remaining: Cancer)
        try {
            // Cancer (Breast Score)
            const cancerRaw = await AsyncStorage.getItem('breastCancerRiskResult');
            if (cancerRaw) {
                const cr = JSON.parse(cancerRaw);
                if (cr.riskLevel === 'eleve') {
                    setProactiveMetric({
                        type: 'risque de cancer',
                        label: 'élevé',
                        value: 'Élevé',
                        severity: 'warning'
                    });
                    return;
                }
            }
        } catch (e) {
            console.error('Error checking risks in anomalies:', e);
        }

        setProactiveMetric(null);
    };

    const addMessage = (text: string, isAI: boolean) => {
        setMessages(prev => [...prev, { id: Date.now(), text, isAI }]);
    };

    const handleInputSubmit = async () => {
        if (!inputValue.trim()) return;
        const val = inputValue;
        setInputValue('');
        addMessage(val, false);

        if (isProposingWeeklyTest) {
            const lowerVal = val.toLowerCase();
            if (lowerVal.includes('oui') || lowerVal.includes('ok') || lowerVal.includes('d\'accord') || lowerVal.includes('test')) {
                addMessage("Parfait ! C'est parti pour la mise à jour de votre profil.", true);
                setIsProposingWeeklyTest(false);
                setTimeout(async () => {
                    // Indiquer à HomeScreen qu'on veut refaire le test
                    await AsyncStorage.removeItem('user_profile_complete');
                    await AsyncStorage.setItem('force_retest', 'true');
                    navigation.navigate('Home');
                }, 1500);
            } else if (lowerVal.includes('non') || lowerVal.includes('plus tard')) {
                addMessage("Pas de souci, nous ferons cela une autre fois. Comment puis-je vous aider ?", true);
                setIsProposingWeeklyTest(false);
            } else {
                addMessage("Je n'ai pas bien compris. Souhaitez-vous mettre à jour votre score de santé ? (Oui/Non)", true);
            }
            return;
        }

        // Normal chat redirect
        navigation.navigate('Conversation', { initialQuestion: val });
    };

    const handleConfirmSportState = async (isFatigued: boolean) => {
        setFatigue(isFatigued);
        await AsyncStorage.setItem('@health_engine_fatigue', isFatigued.toString());
        await AsyncStorage.setItem(`@equilibre_sport_confirmed_v2_day_${v2DayNumber}`, 'true');
        setSportStateConfirmed(true);
        reloadProfileSilently();
    };

    const handleOnboardingStep = async (val: string) => {
        setIsTyping(true);
        setTimeout(async () => {
            setIsTyping(false);

            // Scenario 1: Onboarding or missing info collection
            if (!userInfo.nom) {
                const updated = { ...userInfo, nom: val };
                setUserInfo(updated);
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`Enchanté ${val}. Et votre prénom ?`, true);
            } else if (!userInfo.prenom) {
                const updated = { ...userInfo, prenom: val };
                setUserInfo(updated);
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`Merci ${val}. Quel est votre groupe sanguin ?`, true);
            } else if (!userInfo.groupeSanguin || userInfo.groupeSanguin === 'Non renseigné') {
                const updated = { ...userInfo, groupeSanguin: val };
                setUserInfo(updated);
                await updateMedicalProfile('groupeSanguin', val);
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`C'est noté. Quel est votre poids actuel en kg ?`, true);
            } else if (!userInfo.poids || userInfo.poids === 0) {
                const updated = { ...userInfo, poids: parseFloat(val) };
                setUserInfo(updated);
                await updateMedicalProfile('poids', parseFloat(val));
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`Merci. Enfin, quel est votre taux de glycémie habituel ?`, true);
            } else if (!userInfo.glycemie) {
                const updated = { ...userInfo, glycemie: val };
                setUserInfo(updated);
                await updateMedicalProfile('glycemie', val);
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`C'est noté. Pour votre sécurité, quel est le nom de votre contact d'urgence (proche) ?`, true);
            } else if (!userInfo.contact_ice_nom) {
                const updated = { ...userInfo, contact_ice_nom: val };
                setUserInfo(updated);
                await updateMedicalProfile('contact_ice_nom', val);
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`Et quel est le numéro de téléphone de ${val} ?`, true);
            } else if (!userInfo.contact_ice_tel) {
                const updated = { ...userInfo, contact_ice_tel: val, isComplete: true };
                setUserInfo(updated);
                await updateMedicalProfile('contact_ice_tel', val);
                await AsyncStorage.setItem('user_profile_complete', 'true');
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
                addMessage(`Parfait, tout est prêt ! Votre profil Vitalia est complet et sécurisé. Je peux vous aider avec vos questions de santé.`, true);
            } else {
                // If everything is already there, just chat (should not happen in handleOnboardingStep normally)
                addMessage("Je connais déjà votre profil. Comment puis-je vous aider ?", true);
            }
        }, 1000);
    };

    const triggerAlert = async (type: 'pompier' | 'medecin') => {
        if (activeAlert) return;

        setActiveAlert(type);
        setCountdown(5);

        // Start breathing color animation
        alertPulse.setValue(0);
        const breathing = Animated.loop(
            Animated.sequence([
                Animated.timing(alertPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
                Animated.timing(alertPulse, { toValue: 0, duration: 800, useNativeDriver: true }),
            ])
        );
        breathing.start();

        // Compte à rebours de 5 secondes
        let timeLeft = 5;
        countdownTimer.current = setInterval(() => {
            timeLeft -= 1;
            setCountdown(timeLeft);
            if (timeLeft <= 0) {
                if (countdownTimer.current) clearInterval(countdownTimer.current);
                finishAlert(type, breathing);
            }
        }, 1000);
    };

    const finishAlert = async (type: 'pompier' | 'medecin', breathing: any) => {
        setCountdown(null);

        // Capture GPS
        let location = null;
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                location = await Location.getCurrentPositionAsync({});
            }
        } catch (e) {
            console.warn('Erreur localisation:', e);
        }

        breathing.stop();
        Animated.timing(alertPulse, { toValue: 0, duration: 300, useNativeDriver: true }).start();

        // Enregistrer en base de données
        await saveEmergencyAlert(
            type,
            location?.coords?.latitude,
            location?.coords?.longitude
        );

        setActiveAlert(`${type}_sent` as any);

        // Reset après 3 secondes
        setTimeout(() => {
            setActiveAlert(null);
        }, 3000);
    };

    const handleSelectBloodGroup = async (group: string) => {
        const updated = { ...userInfo, groupeSanguin: group };
        setUserInfo(updated);
        try {
            await updateMedicalProfile('groupeSanguin', group);
            await AsyncStorage.setItem('user_profile_local', JSON.stringify(updated));
        } catch (error) {
            console.error('Error saving blood group:', error);
        }
        setIsBloodGroupModalVisible(false);
    };

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />

            {/* Background Gradient - Warmer & More Dynamic */}
            <LinearGradient
                colors={['#FFFFFF', '#FDF2F8', '#F0FDFA', '#F8FAFC']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Abstract Orbs - Animated Breathing */}
            <Animated.View style={[styles.orb, { top: -40, right: -60, backgroundColor: '#03979020', width: 250, height: 250, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { top: 200, left: -80, backgroundColor: '#EC489915', width: 300, height: 300, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { bottom: 150, right: -40, backgroundColor: '#F59E0B10', width: 220, height: 220, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { bottom: -50, left: 20, backgroundColor: '#3B82F615', width: 280, height: 280, transform: [{ scale: orbPulse }] }]} />

            <SafeAreaView style={{ flex: 1 }}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{ flex: 1 }}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >

                        {/* Header */}
                        <Animated.View style={[styles.header, { opacity: animValues[0], transform: [{ translateY: animValues[0].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <TouchableOpacity style={[styles.headerIconButton, { marginLeft: 0 }]} onPress={() => navigation.navigate('Profile')}>
                                    <Text style={{ fontSize: 22 }}>👤</Text>
                                </TouchableOpacity>
                                <View style={{ marginLeft: 12 }}>
                                    <Text style={styles.greeting}>{greeting},</Text>
                                    <Text style={styles.userName}>{userInfo.prenom || 'Invité'}</Text>
                                </View>
                            </View>

                            <View style={styles.headerRight}>
                                <TouchableOpacity style={styles.headerIconButton} onPress={handleShare}>
                                    <Text style={{ fontSize: 22 }}>✈️</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.headerIconButton} onPress={() => navigation.navigate('Notification')}>
                                    <Text style={{ fontSize: 22 }}>🔔</Text>
                                    {unreadNotifications > 0 && <View style={styles.headerBadge} />}
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.headerIconButton} onPress={() => navigation.navigate('Settings')}>
                                    <Text style={{ fontSize: 22 }}>⚙️</Text>
                                </TouchableOpacity>
                            </View>
                        </Animated.View>



                        {/* Quick Actions Bar */}
                        <Animated.View style={{ opacity: animValues[2], transform: [{ translateX: animValues[2].interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }], marginBottom: 16 }}>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickActionsScroll}>
                                <TouchableOpacity
                                    onPress={() => setIsEmergencyVisible(true)}
                                    style={[styles.quickAction, { backgroundColor: '#FEE2E2' }]}
                                >
                                    <Ionicons name="call" size={18} color="#EF4444" />
                                    <Text style={[styles.quickActionText, { color: '#B91C1C' }]}>Urgence</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => navigation.navigate('HistoriqueRendezVous', { items: [] })}
                                    style={[styles.quickAction, { backgroundColor: '#DCFCE7' }]}
                                >
                                    <Ionicons name="calendar" size={18} color="#10B981" />
                                    <Text style={[styles.quickActionText, { color: '#14532D' }]}>Mes Rdv</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => navigation.navigate('Destress')}
                                    style={[styles.quickAction, { backgroundColor: '#8B5CF6', shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6, borderWidth: 0 }]}
                                >
                                    <View>
                                        <Text style={[styles.quickActionText, { marginTop: 0, color: '#FFFFFF', fontWeight: '800' }]}>Se calmer en 3min</Text>
                                    </View>
                                </TouchableOpacity>
                            </ScrollView>
                        </Animated.View>



                        {/* Stats Scroll */}


                        <View style={{ marginBottom: 20 }}>

                                <VitaliaSummaryCard
                                    score={healthScoreSummary.score}
                                    label={healthScoreSummary.label}
                                    color={healthScoreSummary.color}
                                    signaux={healthSignaux}
                                    recDay={Math.max(0, v2DayNumber - 1)}
                                    todayObj={{
                                        slot1: { mission: v2Missions[0], pilier: v2Missions[0]?.pillar || 'activite' },
                                        slot2: { mission: v2Missions[1], pilier: v2Missions[1]?.pillar || 'nutrition' },
                                        slot3: { mission: v2Missions[2], pilier: v2Missions[2]?.pillar || 'stress_sommeil' }
                                    }}
                                    currentSteps={activityStats.steps}
                                    completedMissions={completedMissions}
                                    didDismissCheckin={didDismissDay3Interstitial}
                                    onMissionPress={handleMissionAction}
                                    navigation={navigation}
                                    sportStateConfirmed={sportStateConfirmed}
                                    fatigue={fatigue}
                                    onConfirmSportState={handleConfirmSportState}
                                    onNewTest={() => {
                                        setHealthTestInitialView('menu');
                                        setHealthTestInitialStep(0);
                                        setIsHealthScoreVisible(true);
                                    }}
                                    onBilanAction={async () => {
                                        await AsyncStorage.setItem('vitalia_day3_checkin_handled', 'true');
                                        setDidDismissDay3Interstitial(true);
                                        navigation.navigate('EquilibreDashboard');
                                    }}
                                    onBilanDismiss={async () => {
                                        await AsyncStorage.setItem('vitalia_day3_checkin_handled', 'true');
                                        setDidDismissDay3Interstitial(true);
                                    }}
                                />
                            </View>


                        <TouchableOpacity 
                            activeOpacity={0.9} 
                            onPress={() => navigation.navigate('Conversation', {
                                initialQuestion: proactiveMetric && !hasDeclinedProactive 
                                    ? `Bonjour ${userInfo.prenom}, j'ai remarqué que votre ${proactiveMetric.type} (${proactiveMetric.value}) est ${proactiveMetric.label}. Voulez-vous qu'on en parle ?`
                                    : hasDeclinedProactive 
                                        ? `Pas de problème ! Je reste à votre disposition pour vous aider à normaliser votre ${proactiveMetric?.type || 'santé'} quand vous le souhaiterez.`
                                        : defaultMsgIndex === 0 
                                            ? "Comment puis-je vous aider aujourd'hui avec votre santé ?"
                                            : defaultMsgIndex === 1
                                                ? "Voulez-vous faire le test de compatibilité afin d'éviter la drépanocytose ?"
                                                : (currentHealthScore > 0 
                                                    ? "Voir les conseils de Dr Esdras liés à votre score de santé global."
                                                    : "Je suis Dr. Esdras, votre assistant de santé. Comment puis-je vous aider aujourd'hui ?"),
                                initialResponse: "J'aimerais en discuter."
                            })}
                            style={styles.aiCard}
                        >
                            <LinearGradient colors={['#FFFFFF', '#F0FDFA']} style={styles.aiCardGradient}>
                                <Image 
                                    source={require('../../assets/caducee.png')}
                                    style={{
                                        position: 'absolute',
                                        alignSelf: 'center',
                                        top: '15%',
                                        width: 140,
                                        height: 140,
                                        opacity: Platform.OS === 'ios' ? 0.12 : 0.08
                                    }}
                                    resizeMode="contain"
                                />
                                <View style={styles.aiHeader}>
                                    <View style={styles.aiAvatarContainer}>
                                        <View style={styles.aiAvatarPulse} />
                                        <View style={styles.aiAvatar}>
                                            <Ionicons name="sparkles" size={16} color="#FFF" />
                                        </View>
                                    </View>
                                    <View style={{ marginLeft: 12, flex: 1 }}>
                                        <Text style={styles.aiTitle}>Dr. Esdras</Text>
                                        <Text style={styles.aiSubtitle}>Votre assistant médical</Text>
                                    </View>
                                    <View style={styles.aiStatus}>
                                        <View style={styles.statusDot} />
                                        <Text style={styles.statusText}>En ligne</Text>
                                    </View>
                                </View>

                                <View style={styles.aiBody}>
                                    {proactiveMetric && !hasDeclinedProactive ? (
                                        <View style={{ paddingVertical: 5 }}>
                                            <Text style={styles.aiMessage}>
                                                Bonjour {userInfo.prenom}, j'ai remarqué que {
                                                    proactiveMetric.type === 'IMC' ? (
                                                        <Text>votre IMC (<Text style={{ fontWeight: '900', color: '#039790' }}>{proactiveMetric.value}</Text>) indique {proactiveMetric.label === 'obésité' ? 'une' : 'un'} <Text style={{ fontWeight: '900', color: '#EF4444' }}>{proactiveMetric.label}</Text></Text>
                                                    ) : proactiveMetric.type.startsWith('risque') ? (
                                                        <Text>votre <Text style={{ fontWeight: '900', color: '#1E40AF' }}>{proactiveMetric.type}</Text> est <Text style={{ fontWeight: '900', color: '#EF4444' }}>{proactiveMetric.label}</Text></Text>
                                                    ) : proactiveMetric.type === 'tension' ? (
                                                        <Text>votre tension de <Text style={{ fontWeight: '900', color: '#039790' }}>{proactiveMetric.value}</Text> est <Text style={{ fontWeight: '900', color: '#EF4444' }}>élevée</Text></Text>
                                                    ) : proactiveMetric.type === 'glycémie' ? (
                                                        <Text>votre glycémie est <Text style={{ fontWeight: '900', color: '#EF4444' }}>{proactiveMetric.label}</Text> (<Text style={{ fontWeight: '900', color: '#039790' }}>{proactiveMetric.value}</Text>)</Text>
                                                    ) : proactiveMetric.type === 'score de santé' ? (
                                                        <Text>votre score de santé est de <Text style={{ fontWeight: '900', color: '#EF4444' }}>{proactiveMetric.value}</Text> (faible)</Text>
                                                    ) : (
                                                        <Text>votre {proactiveMetric.type} ({proactiveMetric.value}) est {proactiveMetric.label}</Text>
                                                    )
                                                }. Voulez-vous qu'on en parle ?
                                            </Text>
                                            <View style={styles.proactiveActions}>
                                                <TouchableOpacity 
                                                    style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                    onPress={() => navigation.navigate('Conversation', {
                                                        initialQuestion: `Bonjour ${userInfo.prenom}, j'ai remarqué que ${
                                                            proactiveMetric.type === 'IMC' ? `votre IMC (${proactiveMetric.value}) indique ${proactiveMetric.label === 'obésité' ? 'une' : 'un'} ${proactiveMetric.label}` :
                                                            proactiveMetric.type.startsWith('risque') ? `votre ${proactiveMetric.type} est ${proactiveMetric.label}` :
                                                            proactiveMetric.type === 'tension' ? `votre tension de ${proactiveMetric.value} est élevée` :
                                                            proactiveMetric.type === 'glycémie' ? `votre glycémie est ${proactiveMetric.label} (${proactiveMetric.value})` :
                                                            proactiveMetric.type === 'score de santé' ? `votre score de santé est de ${proactiveMetric.value} (faible)` :
                                                            `votre ${proactiveMetric.type} (${proactiveMetric.value}) est ${proactiveMetric.label}`
                                                        }. Voulez-vous qu'on en parle ?`,
                                                        initialResponse: "Oui, je veux bien"
                                                    })}
                                                >
                                                    <Text style={styles.proactiveBtnTextYes}>Oui, je veux bien</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity 
                                                    style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                    onPress={(e) => {
                                                        e.stopPropagation();
                                                        setHasDeclinedProactive(true);
                                                    }}
                                                >
                                                    <Text style={styles.proactiveBtnTextNo}>Non, plus tard</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ) : hasDeclinedProactive ? (
                                        <View style={{ paddingVertical: 5 }}>
                                            <Text style={styles.aiMessage}>
                                                Pas de problème ! Je reste à votre disposition pour vous aider à normaliser votre {proactiveMetric?.type || 'santé'} quand vous le souhaiterez.
                                            </Text>
                                            <View style={styles.proactiveActions}>
                                                <TouchableOpacity 
                                                    style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                    onPress={(e) => {
                                                        e.stopPropagation();
                                                        setHasDeclinedProactive(false);
                                                        setProactiveMetric(null);
                                                    }}
                                                >
                                                    <Text style={styles.proactiveBtnTextYes}>D'accord</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity 
                                                    style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                    onPress={() => navigation.navigate('Conversation', {
                                                        initialQuestion: `Pas de problème ! Je reste à votre disposition pour vous aider à normaliser votre ${proactiveMetric?.type || 'santé'} quand vous le souhaiterez.`,
                                                        initialResponse: "J'aimerais en discuter finalement."
                                                    })}
                                                >
                                                    <Text style={styles.proactiveBtnTextNo}>Discuter</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ) : (messages.length > 0 && (!userInfo.nom || !userInfo.prenom || !userInfo.groupeSanguin || userInfo.groupeSanguin === 'Non renseigné' || !userInfo.poids || !userInfo.glycemie || !userInfo.contact_ice_nom)) ? (
                                        <View style={{ paddingVertical: 5 }}>
                                            <Text style={styles.aiMessage} numberOfLines={2}>
                                                {messages[messages.length - 1].text}
                                            </Text>
                                            <View style={styles.proactiveActions}>
                                                <TouchableOpacity 
                                                    style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                    onPress={() => navigation.navigate('Conversation', {
                                                        initialQuestion: messages[messages.length - 1].text,
                                                        initialResponse: "Je souhaite vous répondre."
                                                    })}
                                                >
                                                    <Text style={styles.proactiveBtnTextYes}>Répondre</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity 
                                                    style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                    onPress={(e) => {
                                                        e.stopPropagation();
                                                        navigation.navigate('Conversation', {
                                                            initialQuestion: messages[messages.length - 1].text,
                                                            initialResponse: "On en parlera plus tard, mais j'ai une autre question."
                                                        });
                                                    }}
                                                >
                                                    <Text style={styles.proactiveBtnTextNo}>Plus tard</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ) : (
                                        <View style={{ paddingVertical: 5 }}>
                                            {defaultMsgIndex === 0 ? (
                                                <>
                                                    <Text style={styles.aiMessage}>
                                                        Comment puis-je vous aider aujourd'hui avec votre santé ?
                                                    </Text>
                                                    <View style={styles.proactiveActions}>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                            onPress={() => navigation.navigate('Conversation', {
                                                                initialQuestion: "Comment puis-je vous aider aujourd'hui avec votre santé ?",
                                                                initialResponse: "J'aimerais discuter avec vous."
                                                            })}
                                                        >
                                                            <Text style={styles.proactiveBtnTextYes}>Discuter</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                            onPress={() => navigation.navigate('BodyPartSelection')}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>Consultation</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            ) : defaultMsgIndex === 1 ? (
                                                <>
                                                    <Text style={styles.aiMessage}>
                                                        Connais-tu ton risque de développer un AVC ou le diabète ?
                                                    </Text>
                                                    <View style={styles.proactiveActions}>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                            onPress={() => navigation.navigate('DiseaseRisk')}
                                                        >
                                                            <Text style={styles.proactiveBtnTextYes}>Calculer mon risque</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                            onPress={() => {
                                                                setDefaultMsgIndex(prev => (prev + 1) % 4);
                                                            }}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>Plus tard</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            ) : defaultMsgIndex === 2 ? (
                                                <>
                                                    <Text style={styles.aiMessage}>
                                                        Voulez-vous faire le test de compatibilité afin d'éviter la drépanocytose ?
                                                    </Text>
                                                    <View style={styles.proactiveActions}>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                            onPress={() => navigation.navigate('Pass')}
                                                        >
                                                            <Text style={styles.proactiveBtnTextYes}>Faire le test</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                            onPress={() => {
                                                                setDefaultMsgIndex(prev => (prev + 1) % 4);
                                                            }}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>Plus tard</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            ) : (
                                                <>
                                                    <Text style={styles.aiMessage}>
                                                        {currentHealthScore > 0 
                                                            ? "Voir les conseils de Dr Esdras liés à votre score de santé global."
                                                            : "Comment puis-je vous aider à optimiser votre santé aujourd'hui ?"
                                                        }
                                                    </Text>
                                                    <View style={styles.proactiveActions}>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                            onPress={async () => {
                                                                if (currentHealthScore > 0) {
                                                                    const profileRaw = await AsyncStorage.getItem('vitalia_v2_profile');
                                                                    const resultsRaw = await AsyncStorage.getItem('vitalia_v2_results');
                                                                    if (profileRaw && resultsRaw) {
                                                                        setJ3Profile(JSON.parse(profileRaw));
                                                                        setJ3Results(JSON.parse(resultsRaw));
                                                                        setIsJ3MessageVisible(true);
                                                                    }
                                                                } else {
                                                                    navigation.navigate('Consultation' as any);
                                                                }
                                                            }}
                                                        >
                                                            <Text style={styles.proactiveBtnTextYes}>{currentHealthScore > 0 ? "Voir" : "Discuter"}</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                            onPress={(e) => {
                                                                e.stopPropagation();
                                                                setDefaultMsgIndex(prev => (prev + 1) % 4);
                                                            }}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>Plus tard</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            )}
                                        </View>
                                    )}
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Programme Vitalia - Restored & Dynamic */}
                        <Animated.View style={{ opacity: animValues[5], transform: [{ translateY: animValues[5].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
                            <TouchableOpacity
                                style={[styles.gridItem, { 
                                    width: '100%', 
                                    minHeight: 120, 
                                    marginBottom: 15, 
                                    shadowColor: VITALIA_PROGRAMS_ITEM.color,
                                    shadowOpacity: 0.25,
                                    shadowRadius: 20,
                                    shadowOffset: { width: 0, height: 10 },
                                    elevation: 8,
                                    padding: 0 // Handle padding in content
                                }]}
                                onPress={() => navigation.navigate(VITALIA_PROGRAMS_ITEM.route as any)}
                            >
                                <LinearGradient
                                    colors={Platform.OS === 'ios' ? [VITALIA_PROGRAMS_ITEM.color, '#0F172A'] : [VITALIA_PROGRAMS_ITEM.color, '#1E293B']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={StyleSheet.absoluteFillObject}
                                />
                                <Ionicons
                                    name={VITALIA_PROGRAMS_ITEM.icon as any}
                                    size={100}
                                    color="#FFFFFF"
                                    style={[styles.gridWatermark, {
                                        right: -10,
                                        bottom: -20,
                                        opacity: 0.1,
                                        transform: [{ rotate: '-15deg' }]
                                    }]}
                                />
                                <View style={{ padding: 16 }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <View>
                                            <Text style={{ fontSize: 13, fontWeight: '800', color: 'rgba(255,255,255,0.7)', letterSpacing: 0.5 }}>
                                                {VITALIA_PROGRAMS_ITEM.label.toUpperCase()}
                                            </Text>
                                            <Text style={{ fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginTop: 4 }}>
                                        {isCompleted ? 'Félicitations ! 🎉' : VITALIA_PROGRAMS_ITEM.name}
                                            </Text>
                                        </View>
                                        { (isActivated || activePsychology) && !isCompleted && (
                                            <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                                                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                                                    { (activePsychology && isActivated)
                                                        ? "Voir détails"
                                                        : activePsychology 
                                                            ? `${activePsychology.currentDay} / ${activePsychology.totalDays} Jours`
                                                            : `${v2DayNumber} / 90 Jours`
                                                    }
                                                </Text>
                                            </View>
                                        )}
                                        {isCompleted && (
                                            <View style={{ backgroundColor: '#10B981', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: '#fff' }}>
                                                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 10 }}>PROGRAMME ACHEVÉ</Text>
                                            </View>
                                        )}
                                    </View>

                                    {(isActivated || activePsychology) && !isCompleted ? (
                                        <TouchableOpacity 
                                            style={{ 
                                                backgroundColor: '#FFFFFF', 
                                                borderRadius: 12, 
                                                marginTop: 16, 
                                                paddingVertical: 10, 
                                                flexDirection: 'row', 
                                                alignItems: 'center', 
                                                justifyContent: 'center',
                                                gap: 8,
                                                shadowColor: '#000',
                                                shadowOpacity: 0.1,
                                                shadowRadius: 4,
                                                elevation: 2
                                            }}
                                            onPress={() => navigation.navigate(VITALIA_PROGRAMS_ITEM.route as any)}
                                        >
                                            <Ionicons name="play-circle" size={18} color={VITALIA_PROGRAMS_ITEM.color} />
                                            <Text style={{ color: VITALIA_PROGRAMS_ITEM.color, fontWeight: '800', fontSize: 14 }}>
                                                Continuer mon programme
                                            </Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                                            <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', flex: 1, paddingRight: 12, lineHeight: 18 }}>
                                                {isCompleted ? "Vous avez terminé votre parcours. Prêt pour un nouveau défi ?" : "Démarrez un parcours pour transformer votre santé."}
                                            </Text>
                                            <Animated.View 
                                                style={{ 
                                                    backgroundColor: '#FFFFFF', 
                                                    borderRadius: 20, 
                                                    paddingHorizontal: 16, 
                                                    paddingVertical: 8, 
                                                    flexDirection: 'row', 
                                                    alignItems: 'center',
                                                    shadowColor: '#000',
                                                    shadowOffset: { width: 0, height: 4 },
                                                    shadowOpacity: 0.15,
                                                    shadowRadius: 5,
                                                    elevation: 3,
                                                    transform: [{ scale: pulseAnim.interpolate({ inputRange: [1, 1.2], outputRange: [1, 1.05] }) }]
                                                }}
                                            >
                                                <Text style={{ color: VITALIA_PROGRAMS_ITEM.color, fontWeight: '900', fontSize: 13, marginRight: 4 }}>
                                                    Cliquez ici
                                                </Text>
                                                <Ionicons name="arrow-forward-circle" size={18} color={VITALIA_PROGRAMS_ITEM.color} />
                                            </Animated.View>
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        </Animated.View>

                        <Animated.View style={{ opacity: animValues[5], transform: [{ translateY: animValues[5].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
                            <View style={styles.sectionTitleRow}>
                                <View style={[styles.sectionTitleAccent, { backgroundColor: '#0F766E', width: 4, height: 18 }]} />
                                <Text style={styles.sectionTitle}>Services prioritaires</Text>
                            </View>
                            <View style={styles.grid}>
                                {[
                                    { id: 'consultation', label: 'Consultation', sub: 'RDV & Ligne', icon: 'chatbubbles', color: '#0F766E', route: 'BodyPartSelection' },
                                    { id: 'ordonnance', label: 'Pharmacie', sub: 'Ordonnance', icon: 'medkit', color: '#2563EB', route: 'Ordonnance' },
                                    { id: 'risque', label: 'Risque', sub: 'Maladies', icon: 'alert-circle', color: '#DC2626', route: 'DiseaseRisk' },
                                ].map((item) => (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[
                                            styles.gridItem,
                                            {
                                                backgroundColor: '#FFFFFF',
                                                shadowColor: '#94A3B8',
                                                shadowOpacity: 0.1,
                                                shadowRadius: 15,
                                                shadowOffset: { width: 0, height: 8 },
                                                borderWidth: 1,
                                                borderColor: item.color + '30',
                                                borderRadius: 24,
                                                height: 140,
                                                width: (width - 64) / 3,
                                                elevation: 4
                                            }
                                        ]}
                                        onPress={() => item.route && navigation.navigate(item.route as any)}
                                    >
                                        <LinearGradient
                                            colors={['#FFFFFF', `${item.color}06`]}
                                            style={StyleSheet.absoluteFillObject}
                                        />
                                        <Ionicons
                                            name={item.icon as any}
                                            size={70}
                                            color={item.color}
                                            style={[
                                                styles.gridWatermark,
                                                {
                                                    right: -10,
                                                    bottom: 0,
                                                    opacity: 0.12,
                                                    transform: [{ rotate: '-15deg' }]
                                                }
                                            ]}
                                        />
                                        <View style={[styles.gridContent, { padding: 12 }]}>
                                            <View style={[
                                                styles.gridIconCircle,
                                                { backgroundColor: item.color + '18' }
                                            ]}>
                                                <Ionicons name={item.icon as any} size={20} color={item.color} />
                                            </View>
                                            <View>
                                                <Text style={styles.gridTitleText} numberOfLines={2}>{item.label}</Text>
                                                <Text style={styles.gridSubtitleText} numberOfLines={1}>{item.sub}</Text>
                                            </View>
                                        </View>
                                        <Ionicons
                                            name="chevron-forward"
                                            size={14}
                                            color="#CBD5E1"
                                            style={styles.gridChevronRight}
                                        />
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <TouchableOpacity 
                                style={styles.otherServicesBtn}
                                onPress={() => navigation.navigate('AllServicesHub')}
                            >
                                <View style={styles.otherServicesContent}>
                                    <View style={styles.otherServicesIcon}>
                                        <Ionicons name="grid-outline" size={18} color="#039790" />
                                    </View>
                                    <Text style={styles.otherServicesText}>Autres services</Text>
                                    <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                                </View>
                            </TouchableOpacity>
                        </Animated.View>













                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>

            {!isKeyboardVisible && (
                <View style={styles.navWrapper}>
                    <View style={styles.centerBtnGroup}>
                        <Animated.View style={[
                            styles.pulseRing, 
                            { 
                                transform: [{ scale: navPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
                                opacity: navPulse.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.7, 0.3, 0] })
                            }
                        ]} />
                        <Animated.View style={[
                            styles.pulseRing, 
                            { 
                                transform: [{ scale: navPulse.interpolate({ inputRange: [0, 0.33, 1], outputRange: [1, 1, 1.8], extrapolate: 'clamp' }) }],
                                opacity: navPulse.interpolate({ inputRange: [0, 0.33, 1], outputRange: [0, 0.7, 0], extrapolate: 'clamp' })
                            }
                        ]} />
                        <TouchableOpacity 
                            style={styles.centerCircle}
                            onPress={() => navigation.navigate('Conversation' as any)}
                        >
                            <Text style={styles.line1}>Dr</Text>
                            <Text style={styles.line2}>Esdras</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.navBar}>
                        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
                            <Text style={styles.navIcon}>🏠</Text>
                            <Text style={[styles.navLabelVitalia, styles.activeLabel]}>Accueil</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Plan')}>
                            <Text style={styles.navIcon}>🎯</Text>
                            <Text style={styles.navLabelVitalia}>Forfaits</Text>
                        </TouchableOpacity>

                        <View style={styles.navSpacer} />

                        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Ordonnance')}>
                            <Text style={styles.navIcon}>💊</Text>
                            <Text style={styles.navLabelVitalia}>Pharmacie</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('BodyPartSelection')}>
                            <Text style={styles.navIcon}>🩺</Text>
                            <Text style={styles.navLabelVitalia}>Consulter</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
            {/* Emergency Bottom Sheet */}
            <Modal
                visible={isEmergencyVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsEmergencyVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <Pressable style={styles.modalBlur} onPress={() => setIsEmergencyVisible(false)}>
                        <BlurView intensity={20} style={StyleSheet.absoluteFill} />
                    </Pressable>
                    <Animated.View style={styles.emergencySheet}>
                        <View style={styles.sheetHandle} />

                        <View style={styles.sheetHeader}>
                            <View style={styles.emergencyIconBox}>
                                <Ionicons name="alert-circle" size={28} color="#EF4444" />
                            </View>
                            <View style={{ marginLeft: 12 }}>
                                <Text style={styles.sheetTitle}>Urgences Vitales</Text>
                                <Text style={styles.sheetSubtitle}>Appel immédiat des services de secours</Text>
                            </View>
                            <TouchableOpacity onPress={() => setIsEmergencyVisible(false)} style={styles.closeSheet}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.emergencyList}>
                            <EmergencyItem
                                icon="medical"
                                label="SAMU"
                                sub="Service d'aide médicale"
                                number="185"
                                color="#3B82F6"
                            />
                            <EmergencyItem
                                icon="pulse"
                                label="SOS AVC"
                                sub="Suspicion d'AVC récent"
                                color="#EF4444"
                                onPress={() => {
                                    setIsEmergencyVisible(false);
                                    setTimeout(() => setIsAvcModalVisible(true), 500);
                                }}
                                isAvc={true}
                            />
                            <EmergencyItem
                                icon="shield"
                                label="Police Secours"
                                sub="Sécurité et assistance"
                                number="110"
                                subNumbers="111 / 170"
                                color="#1E293B"
                            />
                        </View>

                        <View style={styles.alertActionsRow}>
                            <TouchableOpacity
                                onPress={() => triggerAlert('pompier')}
                                disabled={activeAlert !== null}
                                style={[
                                    styles.alertBlock,
                                    { backgroundColor: '#FEE2E2', overflow: 'hidden' },
                                    activeAlert === 'pompier_sent' && { backgroundColor: '#FCA5A5' }
                                ]}
                            >
                                {/* Breathing Overlay */}
                                {activeAlert === 'pompier' && (
                                    <Animated.View
                                        style={[
                                            StyleSheet.absoluteFill,
                                            { backgroundColor: '#EF4444', opacity: alertPulse.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.4] }) }
                                        ]}
                                    />
                                )}

                                <View style={[styles.alertIconCircle, { backgroundColor: '#EF4444' }]}>
                                    <Ionicons
                                        name={activeAlert === 'pompier_sent' ? "checkmark-circle" : "megaphone"}
                                        size={20}
                                        color="#FFF"
                                    />
                                </View>
                                <Text style={[styles.alertBlockTitle, { color: '#B91C1C' }]}>
                                    {activeAlert === 'pompier' ? `Alerte (${countdown}s)` : activeAlert === 'pompier_sent' ? 'Envoyée !' : 'Alerte Pompier'}
                                </Text>
                                <Text style={styles.alertBlockSub}>
                                    {activeAlert === 'pompier' ? 'Lancer secours' : 'Signalement'}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => triggerAlert('medecin')}
                                disabled={activeAlert !== null}
                                style={[
                                    styles.alertBlock,
                                    { backgroundColor: '#DBEAFE', overflow: 'hidden' },
                                    activeAlert === 'medecin_sent' && { backgroundColor: '#93C5FD' }
                                ]}
                            >
                                {/* Breathing Overlay */}
                                {activeAlert === 'medecin' && (
                                    <Animated.View
                                        style={[
                                            StyleSheet.absoluteFill,
                                            { backgroundColor: '#3B82F6', opacity: alertPulse.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.4] }) }
                                        ]}
                                    />
                                )}

                                <View style={[styles.alertIconCircle, { backgroundColor: '#3B82F6' }]}>
                                    <Ionicons
                                        name={activeAlert === 'medecin_sent' ? "checkmark-circle" : "pulse"}
                                        size={20}
                                        color="#FFF"
                                    />
                                </View>
                                <Text style={[styles.alertBlockTitle, { color: '#1E40AF' }]}>
                                    {activeAlert === 'medecin' ? `Alerte (${countdown}s)` : activeAlert === 'medecin_sent' ? 'Envoyée !' : 'Alerte Médecin'}
                                </Text>
                                <Text style={styles.alertBlockSub}>
                                    {activeAlert === 'medecin' ? 'Prévenir médecin' : 'Besoin urgent'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </View>
            </Modal>

            {/* BMI Edit Modal */}
            <Modal
                visible={isBmiModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setIsBmiModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{ flex: 1 }}
                >
                    <View style={styles.modalOverlay}>
                        <Pressable style={styles.modalBlur} onPress={() => setIsBmiModalVisible(false)}>
                            <BlurView intensity={20} tint="light" style={StyleSheet.absoluteFill} />
                        </Pressable>
                        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                            <View style={styles.bmiModalContainer}>
                                <View style={styles.sheetHandle} />
                                <Text style={styles.bmiModalTitle}>Mettre à jour vos mesures</Text>
                                <Text style={styles.bmiModalSubtitle}>Ces données servent à calculer votre IMC</Text>

                                <View style={styles.bmiInputGroup}>
                                    <Text style={styles.bmiInputLabel}>Poids (kg)</Text>
                                    <TextInput
                                        style={styles.bmiInput}
                                        value={editWeight}
                                        onChangeText={setEditWeight}
                                        keyboardType="decimal-pad"
                                        placeholder="ex: 70"
                                        returnKeyType="done"
                                        onSubmitEditing={Keyboard.dismiss}
                                    />
                                </View>

                                <View style={styles.bmiInputGroup}>
                                    <Text style={styles.bmiInputLabel}>Taille (cm)</Text>
                                    <TextInput
                                        style={styles.bmiInput}
                                        value={editHeight}
                                        onChangeText={setEditHeight}
                                        keyboardType="number-pad"
                                        placeholder="ex: 175"
                                        returnKeyType="done"
                                        onSubmitEditing={Keyboard.dismiss}
                                    />
                                </View>

                                <TouchableOpacity style={styles.bmiSaveButton} onPress={handleSaveBmi}>
                                    <Text style={styles.bmiSaveButtonText}>Enregistrer</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <HealthScoreModal
                visible={isHealthScoreVisible}
                initialStep={healthTestInitialStep}
                initialView={healthTestInitialView}
                initialMissionId={initialMissionId}
                onClose={() => {
                    setIsHealthScoreVisible(false);
                    setInitialMissionId(null);
                    setHealthTestInitialStep(0);
                    setHealthTestInitialView('menu');
                    reloadProfileSilently(); // Refresh dashboard on close
                }}
                onNavigate={(screen, params) => {
                    setIsHealthScoreVisible(false);
                    navigation.navigate(screen as any, params);
                }}
                onComplete={async (data) => {
                    const score = typeof data === 'number' ? data : data.score;
                    setCurrentHealthScore(score);
                    
                    if (typeof data === 'object') {
                        const summaryColor = data.color || '#039790';
                        const summaryLabel = data.label || 'En cours';

                        setHealthScoreColor(summaryColor);
                        setHealthScoreLabel(summaryLabel);

                        // ── Mise à jour immédiate du résumé (partie gauche colorée) ──
                        setHealthScoreSummary({
                            score: score,
                            label: summaryLabel,
                            color: summaryColor
                        });

                        // ── Mise à jour immédiate des signaux / facteurs de risque ──
                        const freshSignaux = await AsyncStorage.getItem('vitalia_v2_signaux');
                        if (freshSignaux) {
                            try {
                                const parsed = JSON.parse(freshSignaux);
                                const flat = Array.from(new Set(Object.values(parsed).flat())).filter(s => !!s) as string[];
                                setHealthSignaux(flat);
                            } catch (e) {}
                        }

                        if (data.week) {
                            // On définit automatiquement le jour 1 après un test
                            const dayData = data.week[0];
                            const missionArray = dayData && dayData.slot1 
                                ? [
                                    { ...dayData.slot1.mission, pillar: dayData.slot1.pilier }, 
                                    { ...dayData.slot2.mission, pillar: dayData.slot2.pilier }, 
                                    { ...dayData.slot3.mission, pillar: dayData.slot3.pilier }
                                  ] 
                                : (Array.isArray(dayData) ? dayData : []);
                            setV2Missions(missionArray);
                            setV2DayNumber(1);
                        }
                    }
                    
                    await AsyncStorage.setItem('health_score', score.toString());
                    await updateHealthScore(score);
                    await reloadProfileSilently(); 
                }}

            />

            <J3MessageModal
                visible={isJ3MessageVisible}
                onClose={() => {
                    setIsJ3MessageVisible(false);
                    setHasSeenJ1Message(true);
                    AsyncStorage.setItem(`vitalia_seen_dr_esdras_day_${v2DayNumber}`, 'true');
                }}
                onAction={(mesures: string[]) => {
                    setIsJ3MessageVisible(false);
                    setHasSeenJ1Message(true);
                    AsyncStorage.setItem(`vitalia_seen_dr_esdras_day_${v2DayNumber}`, 'true');
                    navigation.navigate('EquilibreDashboard'); 
                }}
                profile={j3Profile}
                score={j3Results?.score || 0}
                age_delta={j3Results?.age_delta || 0}
                findrisc={j3Results?.modules?.find((m: any) => m.label.includes('FINDRISC'))?.label ? parseInt(j3Results.modules.find((m: any) => m.label.includes('FINDRISC')).label.split(' ')[2]) || 0 : 0}
            />

            {/* Registration Success Popup */}
            <Modal
                visible={isRegistrationPopupVisible}
                transparent
                animationType="fade"
            >
                <BlurView intensity={30} style={StyleSheet.absoluteFill}>
                    <Pressable 
                        style={styles.modalOverlay} 
                        onPress={() => setIsRegistrationPopupVisible(false)}
                    >
                        <TouchableWithoutFeedback>
                            <View style={styles.regPopupContainer}>
                                <LinearGradient
                                    colors={['#039790', '#02665E']}
                                    style={styles.regPopupHeader}
                                >
                                    <Ionicons name="sparkles" size={40} color="#FFF" />
                                </LinearGradient>

                                <View style={styles.regPopupBody}>
                                    <View style={styles.sheetHandle} />
                                    <Text style={styles.regPopupTitle}>Bienvenue sur Vitalia !</Text>
                                    <Text style={styles.regPopupText}>
                                        Votre compte est prêt. Pour vous offrir un accompagnement personnalisé, nous vous suggérons de réaliser votre premier bilan de santé global (60 secondes).{"\n\n"}
                                        <Text style={{ fontWeight: 'bold', color: '#039790' }}>La plupart de nos utilisateurs commencent par ce test</Text>
                                    </Text>
                                    
                                    <TouchableOpacity 
                                        style={styles.regPopupCta}
                                        onPress={() => {
                                            setIsRegistrationPopupVisible(false);
                                            setHealthTestInitialStep(1);
                                            setHealthTestInitialView('test');
                                            setTimeout(() => setIsHealthScoreVisible(true), 500);
                                        }}
                                    >
                                        <LinearGradient
                                            colors={['#039790', '#02665E']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={styles.regPopupCtaGradient}
                                        >
                                            <Text style={styles.regPopupCtaText}>Faire le test maintenant</Text>
                                            <Ionicons name="arrow-forward" size={18} color="#FFF" />
                                        </LinearGradient>
                                    </TouchableOpacity>

                                    <TouchableOpacity 
                                        style={styles.regPopupLater}
                                        onPress={() => setIsRegistrationPopupVisible(false)}
                                    >
                                        <Text style={styles.regPopupLaterText}>Plus tard</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </TouchableWithoutFeedback>
                    </Pressable>
                </BlurView>
            </Modal>

            {/* AVC Triage Modal */}
            <Modal
                visible={isAvcModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setIsAvcModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <Pressable style={styles.modalBlur} onPress={() => { setIsAvcModalVisible(false); setAvcResult(null); }}>
                        <BlurView intensity={20} style={StyleSheet.absoluteFill} />
                    </Pressable>
                    <View style={styles.avcModalContainer}>
                        <View style={styles.sheetHandle} />
                        <Text style={styles.avcModalTitle}>Alerte SOS AVC</Text>

                        {!avcResult ? (
                            <>
                                <Text style={styles.avcModalSubtitle}>
                                    L'AVC est-il survenu il y a moins de 04h30 ?
                                </Text>
                                <View style={styles.avcActions}>
                                    <TouchableOpacity
                                        style={[styles.avcBtn, { backgroundColor: '#EF4444' }]}
                                        onPress={() => setAvcResult('early')}
                                    >
                                        <Text style={styles.avcBtnText}>Oui</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.avcBtn, { backgroundColor: '#64748B' }]}
                                        onPress={() => setAvcResult('late')}
                                    >
                                        <Text style={styles.avcBtnText}>Non</Text>
                                    </TouchableOpacity>
                                </View>
                            </>
                        ) : avcResult === 'early' ? (
                            <>
                                <View style={styles.avcAlertBox}>
                                    <Ionicons name="call" size={32} color="#EF4444" />
                                    <Text style={styles.avcResultText}>
                                        Appelez immédiatement l'unité de neuro-vasculaire :
                                    </Text>
                                    <Text style={styles.avcNumber}>07 19 68 80 37</Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.avcPrimaryBtn}
                                    onPress={() => {
                                        Linking.openURL('tel:0719688037');
                                        setIsAvcModalVisible(false);
                                        setAvcResult(null);
                                    }}
                                >
                                    <Text style={styles.avcPrimaryBtnText}>Lancer l'appel</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <View style={styles.avcAlertBox}>
                                    <Ionicons name="business" size={32} color="#F59E0B" />
                                    <Text style={styles.avcResultText}>
                                        Veuillez vous rendre de toute urgence dans la clinique la plus proche de chez vous.
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={[styles.avcPrimaryBtn, { backgroundColor: '#1E293B' }]}
                                    onPress={() => {
                                        setIsAvcModalVisible(false);
                                        setAvcResult(null);
                                    }}
                                >
                                    <Text style={styles.avcPrimaryBtnText}>Compris</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Blood Group Selection Modal */}
            <Modal
                visible={isBloodGroupModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsBloodGroupModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <Pressable style={styles.modalBlur} onPress={() => setIsBloodGroupModalVisible(false)}>
                        <BlurView intensity={20} style={StyleSheet.absoluteFill} />
                    </Pressable>
                    <View style={styles.bmiModalContainer}>
                        <View style={styles.sheetHandle} />
                        <Text style={styles.bmiModalTitle}>Groupe Sanguin</Text>
                        <Text style={styles.bmiModalSubtitle}>Sélectionnez votre groupe sanguin</Text>

                        <View style={styles.bloodGroupGrid}>
                            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                                <TouchableOpacity
                                    key={group}
                                    style={[
                                        styles.bloodGroupItem,
                                        userInfo.groupeSanguin === group && styles.bloodGroupItemSelected
                                    ]}
                                    onPress={() => handleSelectBloodGroup(group)}
                                >
                                    <Text style={[
                                        styles.bloodGroupText,
                                        userInfo.groupeSanguin === group && styles.bloodGroupTextSelected
                                    ]}>{group}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={[styles.bmiSaveButton, { backgroundColor: '#64748B', marginTop: 20 }]}
                            onPress={() => setIsBloodGroupModalVisible(false)}
                        >
                            <Text style={styles.bmiSaveButtonText}>Annuler</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View >
    );
};

const EmergencyItem = ({ icon, label, sub, number, subNumbers, color, onPress, isAvc }: any) => (
    <TouchableOpacity
        style={styles.emergencyItem}
        onPress={onPress ? onPress : () => Linking.openURL(`tel:${number}`)}
    >
        <View style={[styles.emergencyItemIcon, { backgroundColor: color + '15' }]}>
            <Ionicons name={icon} size={24} color={color} />
        </View>
        <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={styles.emergencyLabel}>{label}</Text>
            <Text style={styles.emergencySub}>{sub}</Text>
        </View>
        {!isAvc && (
            <View style={styles.numberBadge}>
                <Text style={[styles.numberText, { color }]}>{number}</Text>
                {subNumbers && <Text style={styles.subNumbersText}>{subNumbers}</Text>}
            </View>
        )}
        <Ionicons name={isAvc ? "chevron-forward" : "call"} size={20} color="#CBD5E1" style={{ marginLeft: 12 }} />
    </TouchableOpacity>
);

const StatCard = ({ label, value, icon, color, hasProgress, progressValue, progressMax, contextText, bgColor }: any) => (
    <View style={[styles.statCard, { shadowColor: color }, Platform.OS === 'ios' && { borderColor: color + '30' }]}>
        <LinearGradient
            colors={[bgColor || '#FFFFFF', bgColor || `${color}${Platform.OS === 'android' ? '08' : '02'}`]}
            style={StyleSheet.absoluteFillObject}
        />
        <Ionicons
            name={icon}
            size={60}
            color={color}
            style={styles.gridWatermark}
        />
        <View style={styles.statContent}>
            <View style={[styles.gridIconCircle, {
                backgroundColor: color + (Platform.OS === 'android' ? '20' : (Platform.OS === 'ios' ? '18' : '06')),
                marginBottom: 4,
                width: 32,
                height: 32,
                borderWidth: Platform.OS === 'ios' ? 1 : 0,
                borderColor: color + '40'
            }]}>
                <Ionicons name={icon} size={16} color={color} />
            </View>
            <View>
                <Text style={styles.statValue}>{value}</Text>
                <Text style={styles.statLabel}>{label}</Text>

                {hasProgress && (
                    <View style={styles.miniProgressBar}>
                        <View
                            style={[
                                styles.miniProgressFill,
                                {
                                    backgroundColor: color,
                                    width: `${Math.min((progressValue / progressMax) * 100, 100)}%`
                                }
                            ]}
                        />
                    </View>
                )}

                {contextText && (
                    <Text style={styles.statContextText}>{contextText}</Text>
                )}
            </View>
        </View>
    </View>
);

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    scrollContent: { padding: 20, paddingBottom: 100 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    greeting: { fontSize: 13, color: '#64748B', fontWeight: '500' },
    userName: { fontSize: 24, color: '#1E293B', fontWeight: '800' },
    morningBrief: { fontSize: 13, color: '#039790', fontWeight: '600', marginTop: 4, fontStyle: 'italic' },
    bellButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5 },
    badge: { minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#EF4444', position: 'absolute', top: 8, right: 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#FFF' },
    badgeText: { color: '#FFF', fontSize: 8, fontWeight: '800' },

    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 20, paddingHorizontal: 15, height: 50, marginBottom: 20, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 10 },
    searchInput: { flex: 1, marginLeft: 10, fontSize: 13, color: '#1E293B', fontWeight: '500' },
    filterBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },

    orb: { width: 250, height: 250, borderRadius: 125, position: 'absolute', opacity: 0.4, filter: 'blur(60px)' as any },

    quickActionsScroll: { flexDirection: 'row', overflow: 'visible' },
    quickAction: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, marginRight: 12 },
    quickActionText: { fontSize: 13, fontWeight: '700', marginLeft: 8 },

    reminderSpark: { marginBottom: 16, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(3, 151, 144, 0.15)' },
    reminderGradient: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
    reminderText: { flex: 1, fontSize: 12, color: '#03665E', marginHorizontal: 10 },

    sectionTitleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, marginTop: 10 },
    sectionTitleAccent: { width: 4, height: 16, backgroundColor: '#039790', borderRadius: 2, marginRight: 8 },
    sectionTitle: { color: '#475569', fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },

    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
    gridItem: { width: (width - 50) / 2, marginBottom: 15, height: 140, backgroundColor: '#FFFFFF', borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: '#F8FAFC', shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 5 },
    gridWatermark: {
        position: 'absolute',
        right: -15,
        bottom: -10,
        opacity: Platform.OS === 'android' ? 0.15 : 0.14,
        transform: [{ rotate: '-10deg' }]
    },
    gridContent: { flex: 1, padding: 16, justifyContent: 'space-between', zIndex: 1 },
    gridIconCircle: { width: 44, height: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    gridTitleText: { color: '#0F172A', fontWeight: '900', fontSize: 15, lineHeight: 20, marginBottom: 4 },
    gridSubtitleText: { color: '#64748B', fontSize: 11, fontWeight: '700' },
    gridChevronRight: { position: 'absolute', right: 14, top: 16, zIndex: 1, opacity: 0.6 },

    arrowGoldCircle: {
        shadowColor: '#EAB308',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.8,
        shadowRadius: 8,
        elevation: 8,
        borderRadius: 22,
        padding: 2,
        backgroundColor: 'rgba(234, 179, 8, 0.3)'
    },
    arrowGoldGradient: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#FEF08A',
    },
    arrowGoldIcon: {
        marginLeft: 2,
        textShadowColor: 'rgba(0,0,0,0.4)',
        textShadowOffset: { width: 0, height: 1.5 },
        textShadowRadius: 3
    },


    statsScroll: { flexDirection: 'row', overflow: 'visible', paddingBottom: 25 },
    statCard: { width: (width - 64) / 3, height: 135, backgroundColor: '#FFFFFF', borderRadius: 20, marginRight: 12, overflow: 'hidden', shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4, borderWidth: 1, borderColor: '#F8FAFC' },
    statContent: { flex: 1, padding: 12, justifyContent: 'space-between', zIndex: 1 },
    statWatermark: {
        position: 'absolute',
        right: -10,
        bottom: 10,
        opacity: Platform.OS === 'android' ? 0.15 : 0.14,
        transform: [{ rotate: '10deg' }]
    },

    discoverScroll: { paddingBottom: 10 },
    discoverCard: { width: 180, height: 140, marginRight: 15, borderRadius: 24, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 },
    discoverGradient: { flex: 1, padding: 20, justifyContent: 'flex-end' },
    discoverTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', marginTop: 10 },
    discoverSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '500', marginTop: 4 },

    navWrapper: {
        position: 'absolute',
        bottom: 32,
        left: 20,
        right: 20,
        zIndex: 1000,
    },
    centerBtnGroup: {
        position: 'absolute',
        top: -40,
        left: '50%',
        marginLeft: -40, // half of 80
        width: 80,
        height: 80,
        zIndex: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pulseRing: {
        position: 'absolute',
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(42, 157, 143, 0.4)',
    },
    centerCircle: {
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: '#2a9d8f',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#2a9d8f',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
    },
    line1: { color: 'white', fontSize: 13, fontWeight: '700', lineHeight: 15 },
    line2: { color: 'white', fontSize: 14, fontWeight: '800', lineHeight: 16 },
    navBar: {
        backgroundColor: 'white',
        borderRadius: 32,
        paddingVertical: 12,
        paddingHorizontal: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
        elevation: 8,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
    },
    navSpacer: {
        width: 80,
    },
    navIcon: {
        fontSize: 24,
        marginBottom: 4,
    },
    navLabelVitalia: {
        fontSize: 10,
        fontWeight: '600',
        color: '#8a9bb0',
        textAlign: 'center',
    },
    activeLabel: {
        color: '#2a9d8f',
        fontWeight: '800',
    },
    
    // Dr. Esdras Card Styles
    aiBody: { paddingVertical: 5 },
    aiMessage: { fontSize: 14, color: '#1E293B', fontWeight: '600', lineHeight: 20 },
    
    // Proactive AI
    proactiveActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 12,
    },
    proactiveBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
    },
    proactiveBtnYes: {
        backgroundColor: '#039790',
        borderColor: '#039790',
    },
    proactiveBtnNo: {
        backgroundColor: '#F8FAFC',
        borderColor: '#E2E8F0',
    },
    proactiveBtnTextYes: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
    },
    proactiveBtnTextNo: {
        color: '#64748B',
        fontSize: 12,
        fontWeight: '700',
    },
    
    navLabel: { fontSize: 10, marginTop: 4, color: '#64748B', fontWeight: '500' },
    navFabContainer: { top: -25 },
    navFabShadow: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 12,
        borderRadius: 36,
        backgroundColor: '#FFFFFF',
    },
    navFab: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#039790',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 0, // Border is handled by animated view inside
        borderColor: '#FFFFFF',
        overflow: 'hidden'
    },

    // New Styles for All Services Button
    otherServicesBtn: {
        marginTop: 5,
        marginBottom: 25,
        borderRadius: 20,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 14,
    },
    otherServicesContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    otherServicesIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#03979010',
        alignItems: 'center',
        justifyContent: 'center',
    },
    otherServicesText: {
        flex: 1,
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },

    // Dashboard Styles

    // Emergency Sheet Styles
    modalOverlay: { flex: 1, justifyContent: 'flex-end' },
    modalBlur: { ...StyleSheet.absoluteFillObject },
    emergencySheet: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 20,
    },
    sheetHandle: {
        width: 40,
        height: 5,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        alignSelf: 'center',
        marginBottom: 20,
    },
    sheetHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
    emergencyIconBox: { width: 50, height: 50, borderRadius: 18, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center' },
    sheetTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    sheetSubtitle: { fontSize: 13, color: '#64748B', fontWeight: '500' },
    closeSheet: { position: 'absolute', right: 0, top: 0, padding: 4 },

    emergencyList: { gap: 12, marginBottom: 24 },
    emergencyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    emergencyItemIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
    emergencyLabel: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    emergencySub: { fontSize: 11, color: '#64748B', fontWeight: '500', marginTop: 2 },
    numberBadge: { alignItems: 'flex-end' },
    numberText: { fontSize: 20, fontWeight: '900' },
    subNumbersText: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },

    alertActionsRow: { flexDirection: 'row', gap: 12 },
    alertBlock: {
        flex: 1,
        height: 120,
        padding: 16,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    alertIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    alertBlockTitle: { fontSize: 14, fontWeight: '800' },
    alertBlockSub: { fontSize: 10, color: '#64748B', fontWeight: '500', marginTop: 2 },

    // BMI Modal Styles
    bmiModalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 20,
    },
    bmiModalTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
    bmiModalSubtitle: { fontSize: 14, color: '#64748B', marginBottom: 24, fontWeight: '500' },
    bmiInputGroup: { marginBottom: 20 },
    bmiInputLabel: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginBottom: 8 },
    bmiInput: {
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 16,
        fontSize: 16,
        color: '#0F172A',
        fontWeight: '600',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    bmiSaveButton: {
        backgroundColor: '#039790',
        borderRadius: 16,
        padding: 18,
        alignItems: 'center',
        marginTop: 12,
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    bmiSaveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },

    // AVC Modal Styles
    avcModalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        alignItems: 'center',
    },
    avcModalTitle: { fontSize: 24, fontWeight: '900', color: '#EF4444', marginBottom: 16 },
    avcModalSubtitle: { fontSize: 16, color: '#1E293B', textAlign: 'center', marginBottom: 24, fontWeight: '700', lineHeight: 22 },
    avcActions: { flexDirection: 'row', gap: 16, width: '100%' },
    avcBtn: { flex: 1, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    avcBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
    avcAlertBox: { alignItems: 'center', padding: 20, backgroundColor: '#F8FAFC', borderRadius: 24, width: '100%', marginBottom: 24 },
    avcResultText: { fontSize: 15, color: '#475569', textAlign: 'center', marginTop: 12, fontWeight: '600', lineHeight: 20 },
    avcNumber: { fontSize: 28, fontWeight: '900', color: '#EF4444', marginTop: 10 },
    avcPrimaryBtn: { backgroundColor: '#EF4444', borderRadius: 16, padding: 18, alignItems: 'center', width: '100%' },
    avcPrimaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },

    // New Styles for Home1Screen Optimization
    headerRight: {
        flexDirection: 'row',
        gap: 10,
    },
    headerIconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    headerBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#EF4444',
        borderWidth: 1.5,
        borderColor: '#F8FAFC',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        marginTop: 10,
    },
    sectionHeading: {
        fontSize: 13,
        fontWeight: '800',
        color: '#64748B',
        letterSpacing: 1.5,
        textTransform: 'uppercase',
    },
    // Health Stats
    statContextText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#94A3B8',
        marginTop: 4,
        textTransform: 'uppercase',
    },
    // Health Stats
    statIconBox: {
        width: 40,
        height: 40,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    statLabel: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '600',
    },
    miniProgressBar: {
        width: '100%',
        height: 6,
        backgroundColor: '#F1F5F9',
        borderRadius: 3,
        marginTop: 8,
        overflow: 'hidden',
    },
    miniProgressFill: {
        height: '100%',
        borderRadius: 3,
    },

    aiCard: { borderRadius: 28, overflow: 'hidden', marginBottom: 15, borderWidth: 1, borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: '#FFF', shadowColor: '#039790', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 6 },
    aiCardGradient: { padding: 12 },
    aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    aiAvatarContainer: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    aiAvatarPulse: { position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: '#03979020' },
    aiAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#039790', justifyContent: 'center', alignItems: 'center' },
    aiTitle: { color: '#0F172A', fontSize: 13, fontWeight: '800' },
    aiSubtitle: { color: '#64748B', fontSize: 10, fontWeight: '500' },
    aiStatus: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDFA', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
    statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#039790', marginRight: 5 },
    statusText: { color: '#039790', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },

    typingText: { color: '#039790', fontSize: 16, fontWeight: '900', letterSpacing: 2 },

    bloodGroupGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'center',
    },
    bloodGroupItem: {
        width: (width - 80) / 4,
        aspectRatio: 1,
        borderRadius: 16,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    bloodGroupItemSelected: {
        backgroundColor: '#EF4444',
        borderColor: '#EF4444',
    },
    bloodGroupText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    bloodGroupTextSelected: {
        color: '#FFFFFF',
    },

    navIconContainer: {
        width: 42,
        height: 42,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    // Registration Popup Styles
    regPopupContainer: {
        width: width * 0.85,
        backgroundColor: '#FFFFFF',
        borderRadius: 32,
        overflow: 'hidden',
        alignSelf: 'center',
        marginTop: 'auto',
        marginBottom: 'auto',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    regPopupHeader: {
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    regPopupBody: {
        padding: 24,
        alignItems: 'center',
    },
    regPopupTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 12,
        textAlign: 'center',
    },
    regPopupText: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
        fontWeight: '500',
    },
    regPopupCta: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 16,
    },
    regPopupCtaGradient: {
        padding: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    regPopupCtaText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
    regPopupLater: {
        padding: 8,
    },
    regPopupLaterText: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '700',
        textDecorationLine: 'underline',
    },
});

export default Home1Screen;
