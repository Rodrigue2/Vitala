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


type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const { width } = Dimensions.get('window');

const Home1Screen = ({ navigation }: Props) => {
    const { aiService, isAIReady, isAIInitialized, getAIStatus, hasUnreadAIResponse } = useAI();
    const [userInfo, setUserInfo] = useState<any>({ isComplete: false, nom: '', prenom: '' });
    const [greeting, setGreeting] = useState('Bonjour');
    const [isEmergencyVisible, setIsEmergencyVisible] = useState(false);
    const [isHealthScoreVisible, setIsHealthScoreVisible] = useState(false);
    const [currentHealthScore, setCurrentHealthScore] = useState(0);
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

    // Animation states
    const alertPulse = useRef(new Animated.Value(1)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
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

    const MENU_ITEMS = [
        { id: 'consultation', label: 'Consultation', sub: 'Médecin en ligne & RDV', icon: 'chatbubbles', color: '#0F766E', route: 'Consultation' },
        { id: 'ordonnance', label: 'Ordonnance et Traitement', sub: 'Suivi medical', icon: 'document-text', color: '#3B82F6', route: 'Ordonnance' },
        { id: 'grossesse', label: 'Grossesse et Cycle', sub: 'Suivi de grossesse & cycle', icon: 'woman', color: '#EC4899', route: 'Grossesse' },
        { id: 'vaccin', label: 'Vitalia Kid', sub: 'Suivi enfant & carnet de santé', icon: 'happy', color: '#8B5CF6', route: 'Vaccin' },
        { id: 'traitement', label: 'Bilan & Vaccins', sub: 'Vaccin & suivi', icon: 'clipboard', color: '#039790', route: 'Traitement' },
        { id: 'antecedent', label: 'Antécédent', sub: 'Suivi des antécédents', icon: 'clipboard', color: '#F59E0B', route: 'Antecedent' },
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
            const dbProfile = await getPatientProfile();
            if (dbProfile) {
                setUserInfo((prev: any) => ({ ...prev, ...dbProfile }));
                await AsyncStorage.setItem('user_profile_local', JSON.stringify(dbProfile));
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
            } else if (dbProfile && dbProfile.healthScore) {
                setCurrentHealthScore(dbProfile.healthScore);
                await AsyncStorage.setItem('health_score', String(dbProfile.healthScore));
            }
            
            // Re-vérifier les anomalies avec les données fraîches
            if (dbProfile) {
                checkHealthAnomalies(dbProfile);
            }
        } catch (e) {
            console.error('Error reloading profile silently:', e);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            loadUnreadCount();
            reloadProfileSilently();
        }, [])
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
            if (savedScore) {
                setCurrentHealthScore(parseInt(savedScore));
            } else if (data.healthScore) {
                setCurrentHealthScore(data.healthScore);
                await AsyncStorage.setItem('health_score', String(data.healthScore));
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

        // 2. Déterminer la première question ou le rappel hebdomadaire
        if (!data || !data.nom) {
            addMessage("Bienvenue sur Vitalia. Je suis Dr. Esdras. Quel est votre nom ?", true);
        } else if (!data.prenom) {
            addMessage(`Enchanté ${data.nom}. Quel est votre prénom ?`, true);
        } else if (!data.groupeSanguin || data.groupeSanguin === 'Non renseigné') {
            addMessage(`Bonjour ${data.prenom}, ravi de vous revoir ! Une petite précision pour votre dossier : quel est votre groupe sanguin ?`, true);
        } else if (!data.poids || data.poids === 0) {
            addMessage(`Bonjour ${data.prenom}. Pourriez-vous me dire votre poids actuel en kg ?`, true);
        } else if (!data.glycemie) {
            addMessage(`Bienvenue ${data.prenom}. Pour votre suivi, quelle est votre dernière mesure de glycémie ?`, true);
        } else if (!data.contact_ice_nom) {
            addMessage(`Bonjour ${data.prenom}. Je m'assure de votre sécurité : pourriez-vous me donner le nom d'un proche à contacter en cas d'urgence ?`, true);
        } else {
            // Vérification du délai hebdomadaire pour le score de santé
            const now = new Date();
            let lastTestDate = data.dateLastHealthScore ? new Date(data.dateLastHealthScore) : null;

            // Si pas de date en base, on peut utiliser date_creation comme référence initiale
            if (!lastTestDate && data.date_creation) lastTestDate = new Date(data.date_creation);

            const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
            if (lastTestDate && (now.getTime() - lastTestDate.getTime() > sevenDaysInMs)) {
                setIsProposingWeeklyTest(true);
                addMessage(`Bonjour ${data.prenom} ! Cela fait une semaine que nous n'avons pas mis à jour votre score de santé. Souhaitez-vous refaire un point rapide aujourd'hui ?`, true);
            } else {
                console.log("✅ Profil complet et score récent, Dr Esdras reste en attente.");
            }
        }
        
        // --- NEW: Proactive Health Anomaly Check ---
        checkHealthAnomalies(data);
    };

    const checkHealthAnomalies = async (pdata: any) => {
        if (!pdata) return;

        // 1. Check IMC
        const currentImc = (pdata.poids && pdata.taille) ? pdata.poids / ((pdata.taille / 100) ** 2) : 0;
        if (currentImc >= 25) {
            setProactiveMetric({ 
                type: 'IMC', 
                label: currentImc >= 30 ? 'obésité' : 'surpoids', 
                value: currentImc.toFixed(1),
                severity: 'warning'
            });
            return;
        }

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

        // Determine if we should handle info collection or redirect to chat
        const needsMoreInfo = !userInfo.nom || !userInfo.prenom || !userInfo.groupeSanguin || userInfo.groupeSanguin === 'Non renseigné' || !userInfo.poids || !userInfo.glycemie || !userInfo.contact_ice_nom || !userInfo.contact_ice_tel;

        if (needsMoreInfo) {
            handleOnboardingStep(val);
        } else {
            // Normal chat redirect
            navigation.navigate('Conversation');
        }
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
                            <View>
                                <Text style={styles.greeting}>{greeting},</Text>
                                <Text style={styles.userName}>{userInfo.prenom || 'Invité'}</Text>
                            </View>
                            <View style={styles.headerRight}>
                                <TouchableOpacity style={styles.headerIconButton} onPress={handleShare}>
                                    <Ionicons name="share-social-outline" size={22} color="#1E293B" />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.headerIconButton} onPress={() => navigation.navigate('Notification')}>
                                    <Ionicons name="notifications-outline" size={22} color="#1E293B" />
                                    {unreadNotifications > 0 && <View style={styles.headerBadge} />}
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.headerIconButton} onPress={() => navigation.navigate('Settings')}>
                                    <Ionicons name="settings-outline" size={22} color="#1E293B" />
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
                                    onPress={() => navigation.navigate('Plan')}
                                    style={[styles.quickAction, { backgroundColor: '#F0FDFA' }]}
                                >
                                    <Ionicons name="ribbon" size={18} color="#039790" />
                                    <Text style={[styles.quickActionText, { color: '#03665E' }]}>Activation</Text>
                                </TouchableOpacity>
                            </ScrollView>
                        </Animated.View>



                        {/* Stats Scroll */}
                        <Animated.View style={{ opacity: animValues[6], transform: [{ translateX: animValues[6].interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }] }}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionHeading}>MES CONSTANTES</Text>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll} contentContainerStyle={{ paddingRight: 20 }}>
                                <TouchableOpacity activeOpacity={0.9} onPress={() => setIsBloodGroupModalVisible(true)}>
                                    <StatCard
                                        label="Groupe"
                                        value={userInfo.groupeSanguin && userInfo.groupeSanguin !== 'Non renseigné' ? userInfo.groupeSanguin : '--'}
                                        icon="water"
                                        color="#EF4444"
                                        bgColor="#FFFFFF"
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity activeOpacity={0.9} onPress={handleOpenBmiModal}>
                                    <StatCard
                                        label="IMC"
                                        value={imc > 0 ? imc.toFixed(1) : '--'}
                                        icon="fitness"
                                        color={getImcColor()}
                                        hasProgress
                                        progressValue={imc}
                                        progressMax={40}
                                        contextText={getImcLabel()}
                                        bgColor="#FFFFFF"
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity activeOpacity={0.9} onPress={() => setIsHealthScoreVisible(true)}>
                                    <StatCard
                                        label="Score Santé"
                                        value={`${currentHealthScore || 0}%`}
                                        icon="pulse"
                                        color="#8B5CF6"
                                        hasProgress
                                        progressValue={currentHealthScore || 0}
                                        progressMax={100}
                                        contextText="Global"
                                        bgColor="#FFFFFF"
                                    />
                                </TouchableOpacity>
                            </ScrollView>
                        </Animated.View>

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
                                                : "Connaissez-vous votre score de santé Vitalia et l'âge de votre cœur ? Faites le test dès maintenant pour protéger votre santé.",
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
                                        <Text style={styles.aiSubtitle}>Intelligence Artificielle Santé</Text>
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
                                                            onPress={() => navigation.navigate('Consultation')}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>Consultation</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            ) : defaultMsgIndex === 1 ? (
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
                                                            onPress={() => navigation.navigate('Conversation', {
                                                                initialQuestion: "Voulez-vous faire le test de compatibilité afin d'éviter la drépanocytose ?",
                                                                initialResponse: "En savoir plus sur la drépanocytose."
                                                            })}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>En savoir plus</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            ) : (
                                                <>
                                                    <Text style={styles.aiMessage}>
                                                        Connaissez-vous votre score de santé Vitalia et l'âge de votre cœur ? Faites le test dès maintenant pour protéger votre santé.
                                                    </Text>
                                                    <View style={styles.proactiveActions}>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnYes]}
                                                            onPress={() => setIsHealthScoreVisible(true)}
                                                        >
                                                            <Text style={styles.proactiveBtnTextYes}>Faire le test</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity 
                                                            style={[styles.proactiveBtn, styles.proactiveBtnNo]}
                                                            onPress={() => navigation.navigate('Conversation', {
                                                                initialQuestion: "Connaissez-vous votre score de santé Vitalia et l'âge de votre cœur ? Faites le test dès maintenant pour protéger votre santé.",
                                                                initialResponse: "Comment est calculé l'âge du cœur ?"
                                                            })}
                                                        >
                                                            <Text style={styles.proactiveBtnTextNo}>En savoir plus</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </>
                                            )}
                                        </View>
                                    )}
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Bouclier Santé Standalone Card */}
                        <Animated.View style={{ opacity: animValues[5], transform: [{ translateY: animValues[5].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
                            <TouchableOpacity
                                style={[styles.gridItem, { width: '100%', height: 110, marginBottom: 5, shadowColor: PROTECTION_ITEM.color }]}
                                onPress={() => navigation.navigate(PROTECTION_ITEM.route as any)}
                            >
                                <LinearGradient
                                    colors={Platform.OS === 'ios' ? ['#059669', '#064E3B'] : ['#0F766E', '#064E3B']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={StyleSheet.absoluteFillObject}
                                />
                                <Ionicons
                                    name={PROTECTION_ITEM.icon as any}
                                    size={120}
                                    color="#FFFFFF"
                                    style={[styles.gridWatermark, {
                                        right: -20,
                                        bottom: -30,
                                        opacity: Platform.OS === 'android' ? 0.2 : 0.12,
                                        transform: Platform.OS === 'ios' ? [{ rotate: '-15deg' }] : [{ rotate: '-10deg' }]
                                    }]}
                                />
                                <View style={[styles.gridContent, { flexDirection: 'row', alignItems: 'center' }]}>
                                    <View style={[styles.gridIconCircle, { backgroundColor: 'rgba(255,255,255,0.2)', width: 56, height: 56, borderRadius: 20 }]}>
                                        <Ionicons name={PROTECTION_ITEM.icon as any} size={28} color="#FFFFFF" />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 16 }}>
                                        <Text style={[styles.gridTitleText, { fontSize: Platform.OS === 'ios' ? 22 : 20, marginBottom: 4, color: '#FFFFFF', letterSpacing: -0.5, fontWeight: '800' }]}>{PROTECTION_ITEM.label}</Text>
                                        <Text style={[styles.gridSubtitleText, { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '700' }]}>{PROTECTION_ITEM.sub}</Text>
                                    </View>
                                    <View style={{
                                        shadowColor: '#EAB308',
                                        shadowOffset: { width: 0, height: 4 },
                                        shadowOpacity: 0.8,
                                        shadowRadius: 8,
                                        elevation: 8,
                                        borderRadius: 22,
                                        padding: 2,
                                        backgroundColor: 'rgba(234, 179, 8, 0.3)'
                                    }}>
                                        <LinearGradient
                                            colors={['#FEF08A', '#EAB308', '#A16207']}
                                            start={{ x: 0.2, y: 0.1 }}
                                            end={{ x: 0.8, y: 0.9 }}
                                            style={{
                                                width: 44,
                                                height: 44,
                                                borderRadius: 22,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                borderWidth: 1.5,
                                                borderColor: '#FEF08A',
                                            }}
                                        >
                                            <Ionicons
                                                name="chevron-forward"
                                                size={24}
                                                color="#FFFFFF"
                                                style={{
                                                    marginLeft: 2,
                                                    textShadowColor: 'rgba(0,0,0,0.4)',
                                                    textShadowOffset: { width: 0, height: 1.5 },
                                                    textShadowRadius: 3
                                                }}
                                            />
                                        </LinearGradient>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        </Animated.View>



                        {/* Dossier Médical Grid */}
                        <Animated.View style={{ opacity: animValues[5], transform: [{ translateY: animValues[5].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
                            <View style={styles.sectionTitleRow}>
                                <View style={[styles.sectionTitleAccent, Platform.OS === 'ios' && { backgroundColor: '#0EA5E9', width: 4, height: 18 }]} />
                                <Text style={[styles.sectionTitle, Platform.OS === 'ios' && { color: '#1E293B', fontSize: 14, fontWeight: '900' }]}>
                                    {Platform.OS === 'ios' ? 'DOSSIER MÉDICAL' : 'Dossier médical'}
                                </Text>
                            </View>
                            <View style={styles.grid}>
                                {MENU_ITEMS.map((item, index) => (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[
                                            styles.gridItem,
                                            Platform.OS === 'ios' ? {
                                                backgroundColor: '#FFFFFF',
                                                shadowColor: '#94A3B8',
                                                shadowOpacity: 0.1,
                                                shadowRadius: 15,
                                                shadowOffset: { width: 0, height: 8 },
                                                borderWidth: 1,
                                                borderColor: item.color + '30',
                                                borderRadius: 28,
                                                height: 155,
                                                width: (width - 52) / 2
                                            } : { shadowColor: item.color }
                                        ]}
                                        onPress={() => item.route && navigation.navigate(item.route as any)}
                                    >
                                        <LinearGradient
                                            colors={['#FFFFFF', Platform.OS === 'ios' ? '#FFFFFF' : `${item.color}06`]}
                                            style={StyleSheet.absoluteFillObject}
                                        />
                                        <Ionicons
                                            name={item.icon as any}
                                            size={Platform.OS === 'ios' ? 95 : 85}
                                            color={item.color}
                                            style={[
                                                styles.gridWatermark,
                                                Platform.OS === 'ios' && {
                                                    right: -15,
                                                    bottom: 5,
                                                    opacity: 0.16,
                                                    transform: [{ rotate: '-15deg' }]
                                                }
                                            ]}
                                        />
                                        <View style={[styles.gridContent, Platform.OS === 'ios' && { padding: 18 }]}>
                                            <View style={[
                                                styles.gridIconCircle,
                                                { backgroundColor: item.color + (Platform.OS === 'ios' ? '18' : '15') },
                                                Platform.OS === 'ios' && {
                                                    width: 40, height: 40, borderRadius: 12,
                                                    borderWidth: 1, borderColor: item.color + '40'
                                                }
                                            ]}>
                                                <Ionicons name={item.icon as any} size={Platform.OS === 'ios' ? 20 : 22} color={item.color} />
                                            </View>
                                            <View>
                                                <Text style={[
                                                    styles.gridTitleText,
                                                    Platform.OS === 'ios' && { fontSize: 16, fontWeight: '900', color: '#0F172A', marginBottom: 2 }
                                                ]} numberOfLines={2}>{item.label}</Text>
                                                <Text style={[
                                                    styles.gridSubtitleText,
                                                    Platform.OS === 'ios' && { fontSize: 11, color: '#64748B', fontWeight: '700' }
                                                ]} numberOfLines={1}>{item.sub}</Text>
                                            </View>
                                        </View>
                                        <Ionicons
                                            name="chevron-forward"
                                            size={Platform.OS === 'ios' ? 14 : 16}
                                            color="#CBD5E1"
                                            style={[styles.gridChevronRight, Platform.OS === 'ios' && { top: 18, right: 18 }]}
                                        />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </Animated.View>









                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>

            {!isKeyboardVisible && (
                <View style={styles.bottomNav}>
                    <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
                        <View style={[styles.navIconContainer, { backgroundColor: '#F0FDFA' }]}>
                            <Ionicons name="home" size={22} color="#039790" />
                        </View>
                        <Text style={[styles.navLabel, { color: '#039790', fontWeight: '800' }]}>Accueil</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Plan')}>
                        <View style={styles.navIconContainer}>
                            <Ionicons name="ribbon-outline" size={22} color="#64748B" />
                        </View>
                        <Text style={styles.navLabel}>Plan</Text>
                    </TouchableOpacity>

                    <View style={styles.navFabContainer}>
                        <View style={styles.navFabShadow}>
                            <TouchableOpacity
                                style={styles.navFab}
                                onPress={() => navigation.navigate('Conversation' as any)}
                            >
                                <Animated.View style={[
                                    StyleSheet.absoluteFillObject,
                                    {
                                        borderWidth: 6,
                                        borderRadius: 36,
                                        borderColor: goldPulseAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: ['#FFFFFF', '#FFD700']
                                        })
                                    }
                                ]} />
                                <LinearGradient
                                    colors={['#039790', '#028A84']}
                                    style={StyleSheet.absoluteFillObject}
                                />
                                <Ionicons name="chatbubbles" size={32} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Pharmacie')}>
                        <View style={styles.navIconContainer}>
                            <Ionicons name="medkit-outline" size={22} color="#64748B" />
                        </View>
                        <Text style={styles.navLabel}>Pharma</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Pass')}>
                        <View style={styles.navIconContainer}>
                            <Ionicons name="qr-code-outline" size={22} color="#64748B" />
                        </View>
                        <Text style={styles.navLabel}>Pass</Text>
                    </TouchableOpacity>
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
                onClose={() => setIsHealthScoreVisible(false)}
                onComplete={async (score) => {
                    setCurrentHealthScore(score);
                    await AsyncStorage.setItem('health_score', score.toString());
                    await updateHealthScore(score);
                }}
                onNavigate={(route: any) => {
                    setIsHealthScoreVisible(false);
                    navigation.navigate(route);
                }}
            />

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

    bottomNav: { position: 'absolute', bottom: 20, left: 16, right: 16, height: 75, backgroundColor: '#FFFFFF', borderRadius: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 10, borderWidth: 1, borderColor: '#F1F5F9', paddingHorizontal: 10 },
    navItem: { alignItems: 'center', justifyContent: 'center', width: 50 },
    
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

    // IMC Styles
    imcCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, marginTop: 20, marginBottom: 10, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10, elevation: 3 },
    imcHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
    imcLabel: { color: '#64748B', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
    imcValue: { fontSize: 32, fontWeight: '800' },
    imcBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    imcBadgeText: { fontSize: 12, fontWeight: '700' },
    gaugeContainer: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', width: '100%' },
    gaugeCursor: { position: 'absolute', top: -4, bottom: -4, width: 4, borderRadius: 2, backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#fff' },
    gaugeLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    gaugeText: { fontSize: 10, color: '#9CA3AF' },
    imcFeedback: { fontSize: 13, color: '#64748B', marginTop: 8, lineHeight: 20, fontStyle: 'italic' },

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
        borderRadius: 14,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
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
});

export default Home1Screen;
