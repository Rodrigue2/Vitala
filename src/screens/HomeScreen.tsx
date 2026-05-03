// src/screens/HomeScreen.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TouchableOpacity,
  Animated,
  TextInput,
  Image,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

// AI Imports
import { useAI } from '../context/AIContext';
import { MedicalContext, AIResponse } from '../services/ai/MedicalAIService';
import { createFullPatientProfile, updateMedicalProfile, getPatientProfile, getHTAProfil } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';




type Props = NativeStackScreenProps<RootStackParamList, 'InteractiveOnboarding'>;

const HomeScreen = ({ navigation }: Props) => {
  // Context IA
  const { aiService, isAIReady, isAIInitialized, getAIStatus } = useAI();

  // États pour l'animation d'écriture de l'IA
  const [isTyping, setIsTyping] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(true);
  const [aiResponse, setAiResponse] = useState<AIResponse | null>(null);

  // État pour le risque Framingham (HTA)
  const [cardioRisk, setCardioRisk] = useState<string | null>(null);

  // États pour l'onboarding IA
  const [userInfo, setUserInfo] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    sexe: '',
    age: '',
    poids: '',
    taille: '',
    groupeSanguin: '',
    glycemie: '',
    suiviRegles: '',
    aEncoreRegles: '',
    joursDernieresRegles: '',
    tempsDepuisDernieresRegles: '',
    vuMedecinGrossesse: '',
    faitTestGrossesse: '',
    resultatTest: '',
    confirmeGrossesse: '',
    semainesGrossesse: '',
    isComplete: false
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [displayedText, setDisplayedText] = useState('');
  const [displayedName, setDisplayedName] = useState('Vitalia');
  const [isNameAnimating, setIsNameAnimating] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Liste des questions dans l'ordre
  const questions = [
    { key: 'nom', message: "Bonjour et bienvenue ! Je suis Dr Esdras. Quel est votre nom ?" },
    { key: 'prenom', message: (userInfo: any) => `Enchanté ${userInfo.nom} ! Et votre prénom ?` },
    { key: 'sexe', message: "Parfait ! Êtes-vous un homme ou une femme ?" },
    { key: 'age', message: "Merci ! Quel âge avez-vous ?" },
    { key: 'poids', message: "Pouvez-vous me dire votre poids en kg ?", optional: true },
    { key: 'taille', message: "Et votre taille en cm ?", optional: true },
    { key: 'groupeSanguin', message: "Pour finir votre profil médical, quel est votre groupe sanguin ? (A+, O-, etc.)", optional: true },
    { key: 'glycemie', message: "Dernière chose, quel est votre taux de glycémie habituel ?", optional: true },
    { key: 'suiviRegles', message: "Souhaitez-vous que je vous aide à suivre votre cycle menstruel ?", onlyForWomen: true },
    { key: 'aEncoreRegles', message: "Avez-vous toujours vos règles actuellement ?", onlyForWomen: true, onlyIfTrackingCycle: true },
    { key: 'joursDernieresRegles', message: "Il y a combien de jours avez-vous eu vos dernières règles ?", onlyForWomen: true, onlyIfTrackingCycle: true, onlyIfHasRegles: true },
    { key: 'tempsDepuisDernieresRegles', message: "Cela fait combien de temps que vous n'avez plus eu vos règles ? (en semaines)", onlyForWomen: true, onlyIfTrackingCycle: true, onlyIfNoRegles: true },
    { key: 'vuMedecinGrossesse', message: "Avez-vous consulté un médecin récemment ?", onlyForWomen: true, onlyIfPossiblePregnancy: true },
    { key: 'faitTestGrossesse', message: "Avez-vous fait un test de grossesse ?", onlyForWomen: true, onlyIfPossiblePregnancy: true },
    { key: 'resultatTest', message: "Quel était le résultat du test ?", onlyForWomen: true, onlyIfDidPregnancyTest: true },
    { key: 'confirmeGrossesse', message: "Êtes-vous enceinte ?", onlyForWomen: true, onlyIfPossiblePregnancy: true, onlyIfNoTest: true },
    { key: 'semainesGrossesse', message: "À combien de semaines de grossesse êtes-vous ?", onlyForWomen: true, onlyIfPregnant: true },
    { key: 'complete', message: (userInfo: any) => `Parfait ${userInfo.prenom} ! Votre profil est maintenant complet. Je peux vous aider avec vos questions de santé.` }
  ];

  // Animation de respiration pour l'icône IA
  const breathingAnimation = useRef(new Animated.Value(1)).current;

  // Animations pour le bloc de cycle menstruel
  const cycleCardAnimation = useRef(new Animated.Value(0)).current;
  const cyclePhaseAnimation = useRef(new Animated.Value(1)).current;
  const cycleStatsAnimation = useRef(new Animated.Value(0)).current;
  const cycleButtonsAnimation = useRef(new Animated.Value(0)).current;
  const ovulationDayAnimation = useRef(new Animated.Value(1)).current;

  // Calculs dynamiques basés sur les données utilisateur
  const poidsKg = userInfo.poids && userInfo.poids !== 'Non renseigné' ? parseFloat(userInfo.poids) : null;
  const tailleCm = userInfo.taille && userInfo.taille !== 'Non renseigné' ? parseInt(userInfo.taille) : null;
  const tailleM = tailleCm ? tailleCm / 100 : null;
  const imc = (poidsKg && tailleM) ? poidsKg / (tailleM * tailleM) : 0;


  useEffect(() => {
    startBreathingAnimation();
  }, []); // Seulement au montage du composant

  const findFirstUnansweredQuestionIndex = (info: any): number => {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (q.key === 'complete') continue;

      // Check if question is valid for this user
      if (q.onlyForWomen && info.sexe === 'Homme') continue;
      // ... logic from findNextValidQuestionIndex could be partially reused or we just check if it's empty

      const val = info[q.key];
      if (!val || val === '' || (q.key === 'poids' && val === '0') || (q.key === 'taille' && val === '0')) {
        return i;
      }
    }
    return questions.findIndex(q => q.key === 'complete');
  };

  function getCurrentMessage(): string {
    if (currentQuestionIndex >= questions.length) {
      const lastQuestion = questions[questions.length - 1];
      if (typeof lastQuestion.message === 'function') {
        return lastQuestion.message(userInfo);
      }
      return lastQuestion.message as string;
    }

    const question = questions[currentQuestionIndex];

    if (typeof question.message === 'function') {
      return question.message(userInfo);
    }
    return question.message as string;
  }

  function typeMessage(message: string, index: number) {
    if (index < message.length) {
      setDisplayedText(message.substring(0, index + 1));
      setTimeout(() => {
        typeMessage(message, index + 1);
      }, 50);
    } else {
      setIsTyping(false);
    }
  }

  const startOnboardingFlow = useCallback(() => {
    if (isTyping) return; // Éviter les doublons si déjà en train de taper
    setIsTyping(true);
    const message = getCurrentMessage();
    typeMessage(message, 0);
  }, [isTyping, currentQuestionIndex, userInfo]);


  const checkExistingProfile = useCallback(async () => {
    try {
      let savedProfile = await AsyncStorage.getItem('user_profile_local');
      let data: any = null;

      if (savedProfile) {
        data = JSON.parse(savedProfile);
      } else {
        // Fallback SQLite
        const dbProfile = await getPatientProfile();
        if (dbProfile) {
          data = dbProfile;
          await AsyncStorage.setItem('user_profile_local', JSON.stringify(dbProfile));
        }
      }

      // Fetch Cardiovascular risk profile
      try {
        const htaProfil = await getHTAProfil();
        if (htaProfil && htaProfil.category) {
          setCardioRisk(htaProfil.category);
        }
      } catch (e) {
        console.error('Error fetching HTA profil:', e);
      }

      if (data) {
        const updatedInfo = {
          ...userInfo,
          ...data,
          age: data.age ? String(data.age) : '',
          poids: data.poids ? String(data.poids) : '',
          taille: data.taille ? String(data.taille) : '',
        };
        setUserInfo(updatedInfo);
        setDisplayedName(data.prenom || 'Utilisateur');

        const isComplete = await AsyncStorage.getItem('user_profile_complete');
        const isForceRetest = await AsyncStorage.getItem('force_retest');

        if (isForceRetest === 'true') {
          // Si on force le retest, on vide les champs médicaux volatils pour déclencher les questions
          const retestInfo = {
            ...updatedInfo,
            poids: '',
            glycemie: '',
            isComplete: false,
          };
          setUserInfo(retestInfo);
          // On commence directement à la question du poids (index 4)
          setCurrentQuestionIndex(questions.findIndex(q => q.key === 'poids'));
          await AsyncStorage.removeItem('force_retest'); // On consomme le flag
        } else if (isComplete === 'true') {
          setCurrentQuestionIndex(questions.findIndex(q => q.key === 'complete'));
        } else {
          // Reprendre à la première question vide
          const nextIndex = findFirstUnansweredQuestionIndex(updatedInfo);
          setCurrentQuestionIndex(nextIndex);
        }
      } else {
        startOnboardingFlow();
      }
    } catch (e) {
      console.error('Error checking profile:', e);
      startOnboardingFlow();
    }
  }, [userInfo, startOnboardingFlow]);

  useFocusEffect(
    useCallback(() => {
      checkExistingProfile();
      return () => {};
    }, [checkExistingProfile])
  );

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'android' ? 'keyboardDidShow' : 'keyboardWillShow',
      () => setIsKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === 'android' ? 'keyboardDidHide' : 'keyboardWillHide',
      () => setIsKeyboardVisible(false)
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // Déclencher automatiquement la prochaine question quand l'index change
  useEffect(() => {
    // Only auto-advance if NOT complete yet, or if we are just starting fresh
    if (currentQuestionIndex > 0 && !userInfo.isComplete) {
      setTimeout(() => {
        startOnboardingFlow();
      }, 500);
    } else if (userInfo.isComplete) {
      // If complete, ensure we show the final message
      setIsTyping(true);
      typeMessage(getCurrentMessage(), 0);
    }
  }, [currentQuestionIndex]);

  // Fonction pour trouver la prochaine question valide
  const findNextValidQuestionIndex = (startIndex: number, info = userInfo): number => {
    // Si le profil est complet, sauter directement à la fin
    if (info.isComplete) {
      const completeIndex = questions.findIndex(q => q.key === 'complete');
      if (completeIndex !== -1 && startIndex <= completeIndex) {
        return completeIndex;
      }
    }

    for (let i = startIndex; i < questions.length; i++) {
      const question = questions[i];

      // Passer la question des règles si c'est un homme
      if (question.onlyForWomen && info.sexe === 'Homme') {
        continue;
      }

      // Passer la question des jours de règles si elle ne veut pas faire le suivi
      if (question.onlyIfTrackingCycle && info.suiviRegles === 'Non') {
        continue;
      }

      // Passer la question des jours de règles si elle n'a plus ses règles
      if (question.onlyIfHasRegles && info.aEncoreRegles === 'Non') {
        continue;
      }

      // Passer la question du temps sans règles si elle a encore ses règles
      if (question.onlyIfNoRegles && info.aEncoreRegles === 'Oui') {
        continue;
      }

      // Passer les questions de grossesse si pas de possibilité de grossesse
      // Note: isPossiblePregnancy uses state userInfo, we should ideally refactor it or check logic inline
      // For simplicity, let's replicate checks or assume checks are simple enough
      const isPossiblePreg = (info.aEncoreRegles === 'Non' && info.tempsDepuisDernieresRegles && parseInt(info.tempsDepuisDernieresRegles) >= 2);
      if (question.onlyIfPossiblePregnancy && !isPossiblePreg) {
        continue;
      }

      // Passer la question du résultat si pas de test fait
      if (question.onlyIfDidPregnancyTest && info.faitTestGrossesse === 'Non') {
        continue;
      }

      // Passer la question de confirmation si un test a été fait
      if (question.onlyIfNoTest && info.faitTestGrossesse === 'Oui') {
        continue;
      }

      // Passer la question des semaines si pas enceinte
      const isPreg = (info.resultatTest === 'Positif' || info.confirmeGrossesse === 'Oui');
      if (question.onlyIfPregnant && !isPreg) {
        continue;
      }

      // Cette question est valide
      return i;
    }

    // Aucune question valide trouvée, terminer l'onboarding
    return questions.length;
  };

  // Messages d'onboarding basés sur l'index de question


  // Nouvelle fonction IA intelligente
  const handleAIConversation = async (userMessage: string) => {
    if (!aiService || !isAIInitialized) {
      console.log('⚠️ IA non disponible, utilisation du mode classique');
      startOnboardingFlow();
      return;
    }

    try {
      console.log('🤖 Traitement IA du message:', userMessage);
      setIsTyping(true);

      // Construire le contexte médical
      const medicalContext: MedicalContext = {
        age: userInfo.age ? parseInt(userInfo.age) : undefined,
        gender: userInfo.sexe as 'Homme' | 'Femme',
        symptoms: [], // À enrichir selon les réponses
        medicalHistory: [],
        currentMedications: [],
        allergies: []
      };

      // Appeler l'IA
      const response = await aiService.analyzeMedicalQuery(userMessage, medicalContext);
      setAiResponse(response);

      console.log('✅ Réponse IA reçue:', {
        message: response.message.substring(0, 50) + '...',
        confidence: response.confidence,
        urgencyDetected: response.urgencyDetected,
        riskLevel: response.riskLevel
      });

      // Animer la réponse IA
      typeMessage(response.message, 0);

      // Actions selon le niveau de risque
      if (response.urgencyDetected || response.riskLevel === 'high') {
        setTimeout(() => {
          setDisplayedText(prev => prev + '\n\n🚨 Je recommande une consultation immédiate.');
          setTimeout(() => {
            navigation.navigate('Consultation' as any);
          }, 2000);
        }, 3000);
      }

    } catch (error) {
      console.error('❌ Erreur IA:', error);
      // Fallback vers mode classique
      startOnboardingFlow();
    }
  };




  const handleInputSubmit = useCallback(async (value: string) => {
    if (!value.trim() || currentQuestionIndex >= questions.length) return;

    const currentQuestion = questions[currentQuestionIndex];
    console.log('handleInputSubmit - value:', value);

    let shouldAnimateName = false;

    // Calculer le nouvel état LOCALEMENT pour l'utiliser immédiatement
    const calculateNewInfo = async (prevInfo: typeof userInfo) => {
      const newUserInfo = { ...prevInfo };

      switch (currentQuestion.key) {
        case 'nom': newUserInfo.nom = value; break;
        case 'prenom':
          newUserInfo.prenom = value;
          shouldAnimateName = true;
          break;
        case 'telephone': newUserInfo.telephone = value; break; // Added phone support
        case 'contact': newUserInfo.telephone = value; break; // Alias if renamed
        case 'sexe': newUserInfo.sexe = value; break;
        case 'age':
          const age = parseInt(value);
          if (age > 0 && age < 120) newUserInfo.age = value;
          else { alert('Veuillez entrer un âge valide'); throw new Error('Invalid input'); }
          break;
        case 'poids':
          const poids = parseFloat(value);
          if (poids > 0 && poids < 300) newUserInfo.poids = value;
          else { alert('Veuillez entrer un poids valide'); throw new Error('Invalid input'); }
          break;
        case 'taille':
          const taille = parseInt(value);
          if (taille > 0 && taille < 250) newUserInfo.taille = value;
          else { alert('Veuillez entrer une taille valide'); throw new Error('Invalid input'); }
          break;
        case 'groupeSanguin':
          newUserInfo.groupeSanguin = value;
          break;
        case 'glycemie':
          newUserInfo.glycemie = value;
          // Si c'est un homme, on considère que le profil est complet après après les constantes
          if (newUserInfo.sexe === 'Homme') {
            newUserInfo.isComplete = true;
          }
          break;
        case 'suiviRegles':
          newUserInfo.suiviRegles = value;
          if (value === 'Non') newUserInfo.isComplete = true; // Stop here if no tracking
          break;
        case 'aEncoreRegles': newUserInfo.aEncoreRegles = value; break;
        case 'joursDernieresRegles':
          const jours = parseInt(value);
          if (jours >= 0 && jours <= 60) {
            newUserInfo.joursDernieresRegles = value;
            newUserInfo.isComplete = true; // <--- TRIGGER COMPLETE
          } else { alert('Veuillez entrer un nombre de jours valide (0-60)'); throw new Error('Invalid input'); }
          break;
        case 'tempsDepuisDernieresRegles':
          const semaines = parseInt(value);
          if (semaines >= 0 && semaines <= 50) {
            newUserInfo.tempsDepuisDernieresRegles = value;
            if (semaines < 2) newUserInfo.isComplete = true;
          } else { alert('Veuillez entrer un nombre de semaines valide (0-50)'); throw new Error('Invalid input'); }
          break;
        case 'vuMedecinGrossesse': newUserInfo.vuMedecinGrossesse = value; break;
        case 'faitTestGrossesse': newUserInfo.faitTestGrossesse = value; break;
        case 'resultatTest':
          newUserInfo.resultatTest = value;
          if (value === 'Négatif') newUserInfo.isComplete = true;
          break;
        case 'confirmeGrossesse':
          newUserInfo.confirmeGrossesse = value;
          if (value === 'Non' || value === 'Peut-être') newUserInfo.isComplete = true;
          break;
        case 'semainesGrossesse':
          const semainesGross = parseInt(value);
          if (semainesGross >= 0 && semainesGross <= 42) {
            newUserInfo.semainesGrossesse = value;
            newUserInfo.isComplete = true;
          } else { alert('Veuillez entrer un nombre de semaines valide (0-42)'); throw new Error('Invalid input'); }
          break;
      }

      // SAUVEGARDE INCRÉMENTALE EN BASE DE DONNÉES
      // On ne sauvegarde en DB que les champs médicaux qui ont des colonnes dédiées
      const medicalFields = ['groupeSanguin', 'glycemie', 'poids', 'taille', 'sexe'];
      if (medicalFields.includes(currentQuestion.key)) {
        await updateMedicalProfile(currentQuestion.key as any, value);
      }

      return newUserInfo;
    };

    try {
      const newUserInfo = await calculateNewInfo(userInfo);

      // Mettre à jour le state
      setUserInfo(newUserInfo);

      // SAUVEGARDE EN BASE DE DONNÉES SI COMPLET
      if (newUserInfo.isComplete && !userInfo.isComplete) {
        console.log('🎉 Profil complet ! Sauvegarde en cours...');
        const profileData = {
          nom: newUserInfo.nom,
          prenom: newUserInfo.prenom,
          telephone: newUserInfo.telephone,
          sexe: newUserInfo.sexe,
          age: parseInt(newUserInfo.age || '0'),
          poids: parseFloat(newUserInfo.poids || '0'),
          taille: parseFloat(newUserInfo.taille || '0'),
          groupeSanguin: newUserInfo.groupeSanguin,
          glycemie: newUserInfo.glycemie
        };

        await createFullPatientProfile(profileData);
        await AsyncStorage.setItem('user_profile_complete', 'true');
        // Optionnel : Sauvegarder localement pour rehydratation future
        await AsyncStorage.setItem('user_profile_local', JSON.stringify(profileData));
      }

      // Déclencher l'animation du nom si nécessaire
      if (shouldAnimateName) {
        setTimeout(() => animateNameChange(value), 1000);
      }

      // Utiliser le NOUVEL objet userInfo pour déterminer la prochaine question
      const nextValidIndex = findNextValidQuestionIndex(currentQuestionIndex + 1, newUserInfo);

      console.log('Computing next index. current:', currentQuestionIndex, 'next:', nextValidIndex, 'isComplete:', newUserInfo.isComplete);

      setCurrentQuestionIndex(nextValidIndex);
      setInputValue('');
    } catch (e) {
      // Validation err, do nothing
      console.error(e);
    }
  }, [userInfo, currentQuestionIndex, questions]);

  const handleSkipQuestion = () => {
    if (currentQuestionIndex >= questions.length) return;

    const currentQuestion = questions[currentQuestionIndex];

    // Marquer la question comme "Non renseigné" seulement si c'est optionnel
    if (currentQuestion.optional) {
      setUserInfo(prevInfo => {
        const newUserInfo = { ...prevInfo };

        switch (currentQuestion.key) {
          case 'poids':
            newUserInfo.poids = 'Non renseigné';
            break;
          case 'taille':
            newUserInfo.taille = 'Non renseigné';
            break;
          case 'groupeSanguin':
            newUserInfo.groupeSanguin = 'Non renseigné';
            if (newUserInfo.sexe === 'Homme') {
              newUserInfo.isComplete = true;
            }
            break;
        }

        return newUserInfo;
      });
    }

    // Passer à la prochaine question valide
    const nextValidIndex = findNextValidQuestionIndex(currentQuestionIndex + 1);
    setCurrentQuestionIndex(nextValidIndex);
    setInputValue('');
  };

  // Déterminer si le bouton "Passer" doit être affiché (questions optionnelles uniquement)
  const shouldShowSkipButton = () => {
    if (currentQuestionIndex >= questions.length) return false;
    return questions[currentQuestionIndex].optional === true;
  };

  // Vérifier si une grossesse est possible
  const isPossiblePregnancy = () => {
    if (userInfo.aEncoreRegles === 'Non' && userInfo.tempsDepuisDernieresRegles) {
      const semaines = parseInt(userInfo.tempsDepuisDernieresRegles);
      return semaines >= 2; // Possibilité de grossesse après 2 semaines d'absence
    }
    return false;
  };

  // Vérifier si l'utilisatrice est enceinte
  const isPregnant = () => {
    if (userInfo.resultatTest === 'Positif') return true;
    if (userInfo.confirmeGrossesse === 'Oui') return true;
    return false;
  };

  // Calculer les informations de grossesse
  const getPregnancyInfo = () => {
    if (!isPregnant()) return null;

    let semaines = 0;
    if (userInfo.semainesGrossesse) {
      semaines = parseInt(userInfo.semainesGrossesse);
    } else if (userInfo.tempsDepuisDernieresRegles) {
      semaines = parseInt(userInfo.tempsDepuisDernieresRegles);
    }

    const jours = semaines * 7;
    const moisApprox = Math.floor(semaines / 4);
    const trimestre = semaines <= 12 ? 1 : semaines <= 28 ? 2 : 3;
    const joursRestants = Math.max(0, (40 * 7) - jours); // 40 semaines de grossesse
    const semainesRestantes = Math.floor(joursRestants / 7);

    return {
      semaines,
      jours,
      moisApprox,
      trimestre,
      joursRestants,
      semainesRestantes,
      pourcentage: Math.min(100, (semaines / 40) * 100)
    };
  };

  // Calculer les informations du cycle menstruel
  const getCycleInfo = () => {
    let joursDernieresRegles = 0;

    if (userInfo.joursDernieresRegles) {
      joursDernieresRegles = parseInt(userInfo.joursDernieresRegles);
    } else if (userInfo.tempsDepuisDernieresRegles) {
      // Convertir les semaines en jours (approximatif)
      // Si "temps depuis" = 2 semaines (14 jours), alors "joursDernieresRegles" (temps écoulé) = 14
      joursDernieresRegles = parseInt(userInfo.tempsDepuisDernieresRegles) * 7;
    } else {
      return null;
    }

    const cycleMoyen = 28; // Durée moyenne d'un cycle
    const dureeRegles = 5; // Durée moyenne des règles
    const jourOvulation = 14; // Jour d'ovulation dans un cycle de 28 jours

    // Calculer les jours depuis la fin des règles
    const joursDepuisFinRegles = Math.max(0, joursDernieresRegles - dureeRegles);

    // Calculer la période fertile (ovulation ± 3 jours)
    const debutPeriodeFertile = jourOvulation - 3; // Jour 11 après la fin des règles
    const finPeriodeFertile = jourOvulation + 3;   // Jour 17 après la fin des règles

    const estEnPeriodeFertile = joursDepuisFinRegles >= debutPeriodeFertile &&
      joursDepuisFinRegles <= finPeriodeFertile;

    // Calculer les jours jusqu'à/dans la période fertile
    let joursPeriodeFertile = 0;
    let textePeriodeFertile = '';

    if (joursDepuisFinRegles < debutPeriodeFertile) {
      joursPeriodeFertile = debutPeriodeFertile - joursDepuisFinRegles;
      textePeriodeFertile = joursPeriodeFertile === 1 ? 'Demain' : `Dans ${joursPeriodeFertile} jours`;
    } else if (estEnPeriodeFertile) {
      joursPeriodeFertile = finPeriodeFertile - joursDepuisFinRegles;
      textePeriodeFertile = joursPeriodeFertile === 0 ? 'Dernier jour' :
        joursPeriodeFertile === 1 ? 'Encore 1 jour' :
          `Encore ${joursPeriodeFertile} jours`;
    }

    // Calculer la phase actuelle du cycle
    let phaseActuelle = '';
    let couleurPhase = '#EC4899';
    let estEnPeriodeRegles = false;
    let joursReglesRestants = 0;

    if (joursDernieresRegles <= dureeRegles) {
      phaseActuelle = 'Règles';
      couleurPhase = '#DC2626'; // Rouge
      estEnPeriodeRegles = true;
      joursReglesRestants = Math.max(0, dureeRegles - joursDernieresRegles);
    } else if (estEnPeriodeFertile) {
      phaseActuelle = 'Période Fertile';
      couleurPhase = '#D97706'; // Orange
    } else if (joursDernieresRegles <= jourOvulation - 3) {
      phaseActuelle = 'Folliculaire';
      couleurPhase = '#059669'; // Vert
    } else {
      phaseActuelle = 'Lutéale';
      couleurPhase = '#7C3AED'; // Violet
    }

    // Calculer les jours restants avant les prochaines règles
    const joursRestants = Math.max(0, cycleMoyen - joursDernieresRegles);

    // Calculer le jour du cycle actuel
    const jourCycle = joursDernieresRegles + 1;

    // Calculer les prochaines règles
    const today = new Date();
    const prochainesRegles = new Date(today);
    prochainesRegles.setDate(today.getDate() + joursRestants);
    const prochainesReglesText = joursRestants === 0 ? 'Aujourd\'hui' :
      joursRestants === 1 ? 'Demain' :
        `Dans ${joursRestants} jours`;

    // Générer la liste des jours de la période fertile
    const joursPeriodeFertileArray = [];
    for (let i = debutPeriodeFertile; i <= finPeriodeFertile; i++) {
      joursPeriodeFertileArray.push(i);
    }

    // Jour d'ovulation (pic de fertilité)
    const jourOvulationExact = jourOvulation; // Jour 14

    return {
      jourCycle,
      cycleMoyen,
      joursRestants,
      dureeRegles,
      phaseActuelle,
      couleurPhase,
      joursDernieresRegles,
      estEnPeriodeRegles,
      joursReglesRestants,
      prochainesReglesText,
      estEnPeriodeFertile,
      textePeriodeFertile,
      joursDepuisFinRegles,
      debutPeriodeFertile,
      finPeriodeFertile,
      joursPeriodeFertileArray,
      jourOvulationExact
    };
  };

  // Animation pour remplacer le nom dans l'en-tête
  const animateNameChange = (newName: string) => {
    if (isNameAnimating) return;

    setIsNameAnimating(true);

    // Phase 1: Effacement du nom actuel
    const currentName = displayedName;
    const eraseCurrentName = (text: string) => {
      if (text.length > 0) {
        const newText = text.substring(0, text.length - 1);
        setDisplayedName(newText);
        setTimeout(() => eraseCurrentName(newText), 50);
      } else {
        // Phase 2: Écriture du nouveau nom
        setTimeout(() => writeNewName(newName, 0), 200);
      }
    };

    const writeNewName = (name: string, index: number) => {
      if (index < name.length) {
        setDisplayedName(name.substring(0, index + 1));
        setTimeout(() => writeNewName(name, index + 1), 100);
      } else {
        setIsNameAnimating(false);
      }
    };

    eraseCurrentName(currentName);
  };

  // Animation du curseur clignotant
  useEffect(() => {
    if (isTyping) {
      const cursorInterval = setInterval(() => {
        setCursorVisible(prev => !prev);
      }, 500);
      return () => clearInterval(cursorInterval);
    } else {
      setCursorVisible(false);
    }
  }, [isTyping]);

  // Animation de respiration de l'icône IA
  const startBreathingAnimation = () => {
    const breathingLoop = () => {
      Animated.sequence([
        Animated.timing(breathingAnimation, {
          toValue: 1.2,
          duration: 2000,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(breathingAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start(() => breathingLoop());
    };
    breathingLoop();
  };

  // Animations pour le bloc de cycle menstruel
  const startCycleAnimations = () => {
    // Animation d'apparition de la carte
    Animated.timing(cycleCardAnimation, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Animation de pulsation pour la phase
    const phaseLoop = () => {
      Animated.sequence([
        Animated.timing(cyclePhaseAnimation, {
          toValue: 1.1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(cyclePhaseAnimation, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]).start(() => phaseLoop());
    };
    phaseLoop();

    // Animation séquentielle des statistiques
    setTimeout(() => {
      Animated.timing(cycleStatsAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }, 400);

    // Animation des boutons d'action
    setTimeout(() => {
      Animated.timing(cycleButtonsAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }, 800);

    // Animation pulsante pour le jour d'ovulation
    const ovulationPulse = () => {
      Animated.sequence([
        Animated.timing(ovulationDayAnimation, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(ovulationDayAnimation, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setTimeout(() => ovulationPulse(), 1000);
      });
    };
    ovulationPulse();
  };

  // Déclencher les animations de cycle quand les données sont disponibles
  useEffect(() => {
    if (userInfo.sexe === 'Femme' && userInfo.suiviRegles === 'Oui' && (userInfo.joursDernieresRegles || userInfo.tempsDepuisDernieresRegles)) {
      setTimeout(() => {
        startCycleAnimations();
      }, 500);
    }
  }, [userInfo.sexe, userInfo.suiviRegles, userInfo.joursDernieresRegles, userInfo.tempsDepuisDernieresRegles]);








  const getImcColor = () => {
    if (imc < 18.5) return '#F59E0B';
    if (imc < 25) return '#10B981';
    if (imc < 30) return '#F97316';
    return '#EF4444';
  };

  const getImcLabel = () => {
    if (imc < 18.5) return 'Underweight';
    if (imc < 25) return 'Normal';
    if (imc < 30) return 'Overweight';
    return 'Obese';
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none"><BackgroundOrbs /></View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >


          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{displayedName}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  style={styles.subscriptionButton}
                  onPress={() => navigation.navigate('Plan')}
                >
                  <Ionicons name="ribbon-outline" size={16} color="#F97316" />
                  <Text style={styles.subtitle}>Standard</Text>
                  <Ionicons name="chevron-forward" size={14} color="#000000ff" style={{ marginLeft: 8 }} />
                </Pressable>

                {getAIStatus().isReady && (
                  <View style={styles.aiBadge}>
                    <Ionicons name="sparkles" size={12} color="#fff" />
                    <Text style={styles.aiBadgeText}>IA Avancée</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity style={styles.headerIconButton}>
                <Ionicons name="notifications-outline" size={24} color="#1E293B" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
                <Ionicons name="person-outline" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>

          {/* MES CONSTANTES */}
          <View style={{ marginBottom: 12 }}>
            <Text style={styles.sectionHeading}>MES CONSTANTES</Text>
          </View>

          <View style={styles.quickStats}>
            {/* Groupe Sanguin */}
            <LinearGradient
              colors={['#EF4444', '#DC2626']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.metricCard}
            >
              <Ionicons name="water" size={18} color="#fff" style={{ position: 'absolute', top: 12, right: 12, opacity: 0.3 }} />
              <Text style={[styles.metricValue, { color: '#fff' }]}>
                {userInfo.groupeSanguin && userInfo.groupeSanguin !== 'Non renseigné' ? userInfo.groupeSanguin : 'A+'}
              </Text>
              <Text style={[styles.metricLabel, { color: '#fff' }]}>GROUPE</Text>
            </LinearGradient>

            {/* IMC Enrichi */}
            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>
                {imc > 0 ? imc.toFixed(1) : '--'}
              </Text>
              <Text style={styles.metricLabel}>IMC</Text>
              {/* IMC Context Bar */}
              <View style={styles.miniProgressBar}>
                <View style={[styles.miniProgressFill, {
                  width: '100%',
                  backgroundColor: imc === 0 ? '#E2E8F0' : getImcColor(),
                  opacity: 0.3
                }]} />
                <View style={[styles.miniProgressIndicator, {
                  left: `${Math.min(100, (imc / 40) * 100)}%`,
                  backgroundColor: getImcColor()
                }]} />
              </View>
            </View>

            {/* Prévention Score */}
            <TouchableOpacity
              style={styles.metricCard}
              onPress={() => navigation.navigate('PreventionHome')}
            >
              <Text style={[styles.metricValue, { color: '#039790' }]}>
                78%
              </Text>
              <Text style={styles.metricLabel}>SCORE SANTÉ</Text>
              <View style={styles.miniProgressBar}>
                <View style={[styles.miniProgressFill, { width: '78%', backgroundColor: '#039790' }]} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Missions du jour */}
          <View style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 24,
            marginBottom: 24,
            flexDirection: 'row',
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: '#F1F5F9',
            ...Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
              },
              android: {
                elevation: 2,
              },
              default: {
                // @ts-ignore
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
              }
            })
          }}>
            {/* Left side: Gauge & Label */}
            <View style={{
              backgroundColor: '#FEF3C7',
              width: 140,
              paddingVertical: 20,
              paddingHorizontal: 10,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {/* Fake circular progress (arc) */}
              <View style={{
                position: 'relative',
                width: 90,
                height: 90,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}>
                {/* Arc background */}
                <View style={{
                  position: 'absolute',
                  width: 90,
                  height: 90,
                  borderRadius: 45,
                  borderWidth: 8,
                  borderColor: '#E5E7EB',
                  borderBottomColor: 'transparent',
                  transform: [{ rotate: '-45deg' }]
                }} />
                {/* Arc progress */}
                <View style={{
                  position: 'absolute',
                  width: 90,
                  height: 90,
                  borderRadius: 45,
                  borderWidth: 8,
                  borderColor: '#F59E0B',
                  borderBottomColor: 'transparent',
                  borderRightColor: 'transparent',
                  transform: [{ rotate: '-45deg' }]
                }} />
                
                <View style={{ alignItems: 'center', marginTop: -5 }}>
                  <Text style={{ fontSize: 32, fontWeight: '900', color: '#F59E0B' }}>75</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#9CA3AF', marginTop: -4 }}>/ 100</Text>
                </View>
              </View>

              <View style={{
                backgroundColor: '#FEF9C3',
                borderRadius: 20,
                paddingVertical: 8,
                paddingHorizontal: 16,
                marginTop: 8,
                borderWidth: 1,
                borderColor: '#FEF08A'
              }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#D97706', textAlign: 'center' }}>Stress ·{'\n'}Surpoids</Text>
              </View>
            </View>

            {/* Right side: Missions list */}
            <View style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              padding: 16,
              justifyContent: 'center'
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A' }}>Missions du jour</Text>
                <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#64748B' }}>0/3</Text>
                </View>
              </View>

              <View style={{ gap: 10 }}>
                {/* Item 1 */}
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  ...Platform.select({
                    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.02, shadowRadius: 2 },
                    android: { elevation: 1 },
                  })
                }}>
                  <Text style={{ fontSize: 18, marginRight: 12 }}>🫁</Text>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: '#475569' }}>3 min de respiration</Text>
                  <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#059669' }}>+3</Text>
                  </View>
                </View>

                {/* Item 2 */}
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  ...Platform.select({
                    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.02, shadowRadius: 2 },
                    android: { elevation: 1 },
                  })
                }}>
                  <Text style={{ fontSize: 18, marginRight: 12 }}>🚶</Text>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: '#475569' }}>10 min de marche</Text>
                  <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#059669' }}>+4</Text>
                  </View>
                </View>

                {/* Item 3 */}
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  ...Platform.select({
                    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.02, shadowRadius: 2 },
                    android: { elevation: 1 },
                  })
                }}>
                  <Text style={{ fontSize: 18, marginRight: 12 }}>🥗</Text>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: '#475569' }}>Éviter le sucre ce soir</Text>
                  <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#059669' }}>+2</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Premium Wallet Card */}
          <Pressable onPress={() => navigation.navigate('Deposit')}>
            <LinearGradient
              colors={['#0F766E', '#115E59', '#134E4A']} // Teal-700 to Teal-900
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 20,
                padding: 24,
                marginBottom: 24,
                minHeight: 160,
                justifyContent: 'space-between',
                position: 'relative',
                overflow: 'hidden',
                ...Platform.select({
                  ios: {
                    shadowColor: '#134E4A',
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.2,
                    shadowRadius: 16,
                  },
                  android: {
                    elevation: 8,
                  },
                  default: {
                    // @ts-ignore
                    boxShadow: '0 8px 16px rgba(19, 78, 74, 0.2)'
                  }
                })
              }}
            >
              {/* Background Decor */}
              <View style={{ position: 'absolute', right: -20, top: -20, width: 150, height: 150, borderRadius: 75, backgroundColor: '#ffffff10' }} />
              <View style={{ position: 'absolute', right: 40, bottom: -40, width: 100, height: 100, borderRadius: 50, backgroundColor: '#ffffff05' }} />

              {/* Header */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View>
                  <Text style={{ color: '#CCFBF1', fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' }}>
                    Crédit Santé
                  </Text>
                  <Text style={{ color: '#fff', fontSize: 10, opacity: 0.8, marginTop: 2 }}>Vitalia Wallet</Text>
                </View>
                {/* Chip Icon Simulation */}
                <View style={{ opacity: 0.9 }}>
                  <Ionicons name="hardware-chip" size={36} color="#fbbf24" />
                </View>
              </View>

              {/* Balance */}
              <View>
                <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -1 }}>
                  <Text>1 800 </Text><Text style={{ fontSize: 16, fontWeight: '600', color: '#CCFBF1' }}>XOF</Text>
                </Text>
              </View>

              {/* Footer / Action */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ color: '#CCFBF1', fontSize: 12, fontFamily: 'monospace' }}>**** 8842</Text>
                </View>

                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    navigation.navigate('Deposit');
                  }}
                  style={({ pressed }) => ({
                    backgroundColor: '#ffffff20',
                    paddingVertical: 8,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#ffffff30',
                    opacity: pressed ? 0.8 : 1
                  })}
                >
                  <Ionicons name="add" size={16} color="#fff" style={{ marginRight: 4 }} />
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>Recharger</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </Pressable>

          {/* AI Assistant Block - Modernized Conversational Style */}
          <View style={styles.aiCard}>
            <Image
              source={require('../../assets/caducee.png')}
              style={{
                position: 'absolute',
                alignSelf: 'center',
                top: '12%',
                width: 140,
                height: 140,
                opacity: Platform.OS === 'ios' ? 0.12 : 0.08
              }}
              resizeMode="contain"
            />
            <View style={styles.aiContent}>
              <View style={styles.aiTextSection}>
                <View style={styles.aiHeader}>
                  <Animated.View
                    style={[
                      styles.aiIconContainer,
                      {
                        transform: [{ scale: breathingAnimation }],
                      },
                    ]}
                  >
                    <Ionicons name="sparkles" size={20} color="#8B5CF6" />
                  </Animated.View>
                  <View style={styles.aiTitleContainer}>
                    <Text style={styles.aiTitle}>Dr. Esdras</Text>
                    <View style={styles.aiStatusBadge}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff', marginRight: 4 }} />
                      <Text style={styles.aiStatusText}>En ligne</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.aiMessageBubble}>
                  <Text style={styles.aiDescription}>
                    {displayedText}
                    {isTyping && (
                      <Text style={[styles.cursor, { opacity: cursorVisible ? 1 : 0 }]}>|</Text>
                    )}
                  </Text>
                </View>

                {!isTyping && currentQuestionIndex < questions.length && (
                  <View style={styles.aiInteractions}>
                    {/* Suggestion Chips */}
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.chipsScroll}
                      contentContainerStyle={styles.chipsContainer}
                    >
                      <TouchableOpacity style={styles.chip} onPress={() => setInputValue("Prochain RDV ?")}>
                        <Text style={styles.chipText}>Prochain RDV ?</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.chip} onPress={() => setInputValue("Mon IMC ?")}>
                        <Text style={styles.chipText}>Mon IMC ?</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.chip} onPress={() => setInputValue("Conseils santé")}>
                        <Text style={styles.chipText}>Conseils</Text>
                      </TouchableOpacity>
                    </ScrollView>

                    {/* Bubble Style Input */}
                    <View style={styles.bubbleInputWrapper}>
                      {questions[currentQuestionIndex]?.key === 'groupeSanguin' ? (
                        <View style={styles.bloodTypeContainer}>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => (
                            <Pressable
                              key={type}
                              style={[
                                styles.bloodTypeButton,
                                inputValue === type && styles.bloodTypeButtonSelected
                              ]}
                              onPress={() => handleInputSubmit(type)}
                            >
                              <Text style={[
                                styles.bloodTypeText,
                                inputValue === type && styles.bloodTypeTextSelected
                              ]}>
                                {type}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : (
                        <View style={styles.bubbleInputContainer}>
                          <TextInput
                            style={[styles.textInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
                            value={inputValue}
                            onChangeText={setInputValue}
                            placeholder="Répondez ici..."
                            placeholderTextColor="#94A3B8"
                            onSubmitEditing={() => handleInputSubmit(inputValue)}
                          />
                          <TouchableOpacity
                            style={styles.bubbleSendButton}
                            onPress={() => handleInputSubmit(inputValue)}
                          >
                            <LinearGradient
                              colors={['#8B5CF6', '#7C3AED']}
                              style={styles.sendIconGradient}
                            >
                              <Ionicons name="arrow-up" size={20} color="#fff" />
                            </LinearGradient>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </View>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={styles.aiChatButton}
              onPress={() => navigation.navigate('Consultation' as any)}
            >
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.aiChatGradient}
              >
                <Ionicons name="chatbubbles" size={18} color="#fff" />
                <Text style={styles.aiChatButtonText}>Discuter avec Dr. Esdras</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Bloc de suivi de grossesse pour les femmes enceintes */}
          {
            userInfo.sexe === 'Femme' && isPregnant() && (() => {
              const pregnancyInfo = getPregnancyInfo();
              return (
                <View style={styles.pregnancyTrackingCard}>
                  <View style={styles.pregnancyHeader}>
                    <View style={styles.pregnancyIconContainer}>
                      <Ionicons name="heart" size={24} color="#F97316" />
                    </View>
                    <View style={styles.pregnancyTitleContainer}>
                      <Text style={styles.pregnancyTitle}>Suivi de Grossesse</Text>
                      <Text style={styles.pregnancySubtitle}>
                        {pregnancyInfo ? `${pregnancyInfo.trimestre}e trimestre • ${pregnancyInfo.semaines} semaines` : 'Félicitations pour votre grossesse !'}
                      </Text>
                    </View>
                    <View style={styles.pregnancyWeeks}>
                      <Text style={styles.pregnancyWeeksNumber}>{pregnancyInfo?.semaines || 0}</Text>
                      <Text style={styles.pregnancyWeeksLabel}>semaines</Text>
                    </View>
                  </View>

                  {pregnancyInfo && (
                    <View style={styles.pregnancyContent}>
                      {/* Barre de progression */}
                      <View style={styles.pregnancyProgressContainer}>
                        <View style={styles.pregnancyProgressBar}>
                          <View
                            style={[
                              styles.pregnancyProgressFill,
                              { width: `${pregnancyInfo.pourcentage}%` }
                            ]}
                          />
                        </View>
                        <Text style={styles.pregnancyProgressText}>
                          {Math.round(pregnancyInfo.pourcentage)}% accompli
                        </Text>
                      </View>

                      {/* Statistiques */}
                      <View style={styles.pregnancyStats}>
                        <View style={styles.pregnancyStat}>
                          <Text style={styles.pregnancyStatNumber}>{pregnancyInfo.jours}</Text>
                          <Text style={styles.pregnancyStatLabel}>Jours écoulés</Text>
                        </View>
                        <View style={styles.pregnancyStat}>
                          <Text style={styles.pregnancyStatNumber}>{pregnancyInfo.semainesRestantes}</Text>
                          <Text style={styles.pregnancyStatLabel}>Semaines restantes</Text>
                        </View>
                        <View style={styles.pregnancyStat}>
                          <Text style={styles.pregnancyStatNumber}>{pregnancyInfo.moisApprox}</Text>
                          <Text style={styles.pregnancyStatLabel}>Mois environ</Text>
                        </View>
                      </View>

                      {/* Actions rapides */}
                      <View style={styles.pregnancyActions}>
                        <Pressable style={styles.pregnancyButton}>
                          <Ionicons name="calendar-outline" size={20} color="#F97316" />
                          <Text style={styles.pregnancyButtonText}>Prochaine visite</Text>
                        </Pressable>
                        <Pressable style={styles.pregnancyButton}>
                          <Ionicons name="fitness-outline" size={20} color="#F97316" />
                          <Text style={styles.pregnancyButtonText}>Symptômes</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              );
            })()
          }

          {/* Bloc de suivi des règles pour les femmes */}
          {
            userInfo.sexe === 'Femme' && userInfo.suiviRegles === 'Oui' && userInfo.isComplete && (() => {
              const cycleInfo = getCycleInfo();
              return (
                <Animated.View
                  style={[
                    styles.cycleTrackingCard,
                    {
                      opacity: cycleCardAnimation,
                      transform: [
                        {
                          translateY: cycleCardAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [50, 0],
                          }),
                        },
                        {
                          scale: cycleCardAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.9, 1],
                          }),
                        },
                      ],
                    }
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.cycleHeader,
                      {
                        opacity: cycleCardAnimation,
                        transform: [
                          {
                            translateX: cycleCardAnimation.interpolate({
                              inputRange: [0, 1],
                              outputRange: [-30, 0],
                            }),
                          },
                        ],
                      }
                    ]}
                  >
                    <Animated.View
                      style={[
                        styles.cycleIconContainer,
                        {
                          backgroundColor: cycleInfo?.couleurPhase + '20' || '#FCE7F3',
                          transform: [{
                            rotate: cycleCardAnimation.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '360deg'],
                            })
                          }]
                        }
                      ]}
                    >
                      <Ionicons name="calendar-outline" size={24} color={cycleInfo?.couleurPhase || "#EC4899"} />
                    </Animated.View>
                    <View style={styles.cycleTitleContainer}>
                      <Text style={styles.cycleTitle}>Suivi du Cycle Menstruel</Text>
                      <Text style={styles.cycleSubtitle}>
                        {cycleInfo ? `Phase: ${cycleInfo.phaseActuelle}` : 'Gardez une trace de votre cycle'}
                      </Text>
                    </View>
                  </Animated.View>

                  <View style={styles.cycleContent}>
                    {cycleInfo && (
                      <>
                        <Animated.View
                          style={[
                            styles.cyclePhase,
                            {
                              transform: [{ scale: cyclePhaseAnimation }],
                            }
                          ]}
                        >
                          <Animated.Text
                            style={[
                              styles.cyclePhaseText,
                              {
                                backgroundColor: cycleInfo.couleurPhase,
                                opacity: cycleCardAnimation,
                              }
                            ]}
                          >
                            {cycleInfo.phaseActuelle}
                          </Animated.Text>
                          <Animated.Text
                            style={[
                              styles.cyclePhaseDetail,
                              {
                                opacity: cycleCardAnimation,
                              }
                            ]}
                          >
                            Jour {cycleInfo.jourCycle} de votre cycle
                          </Animated.Text>
                          {cycleInfo.estEnPeriodeRegles && (
                            <Animated.Text
                              style={[
                                styles.cyclePeriodAlert,
                                {
                                  opacity: cycleCardAnimation,
                                }
                              ]}
                            >
                              {cycleInfo.joursReglesRestants > 0
                                ? `Encore ${cycleInfo.joursReglesRestants} jour${cycleInfo.joursReglesRestants > 1 ? 's' : ''} de règles`
                                : 'Dernier jour de règles'
                              }
                            </Animated.Text>
                          )}
                        </Animated.View>

                        <Animated.View
                          style={[
                            styles.cycleStats,
                            {
                              opacity: cycleStatsAnimation,
                              transform: [
                                {
                                  translateY: cycleStatsAnimation.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [30, 0],
                                  }),
                                },
                              ],
                            }
                          ]}
                        >
                          {[
                            { number: cycleInfo.cycleMoyen, label: 'Jours de cycle' },
                            { number: cycleInfo.joursRestants, label: 'Jours restants' },
                            { number: cycleInfo.dureeRegles, label: 'Jours de règles' },
                          ].map((stat, index) => (
                            <Animated.View
                              key={index}
                              style={[
                                styles.cycleStat,
                                {
                                  opacity: cycleStatsAnimation,
                                  transform: [
                                    {
                                      translateY: cycleStatsAnimation.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [20, 0],
                                      }),
                                    },
                                  ],
                                }
                              ]}
                            >
                              <Animated.Text
                                style={[
                                  styles.cycleStatNumber,
                                  {
                                    transform: [
                                      {
                                        scale: cycleStatsAnimation.interpolate({
                                          inputRange: [0, 1],
                                          outputRange: [0.5, 1],
                                        }),
                                      },
                                    ],
                                  }
                                ]}
                              >
                                {stat.number}
                              </Animated.Text>
                              <Text style={styles.cycleStatLabel}>{stat.label}</Text>
                            </Animated.View>
                          ))}
                        </Animated.View>

                        {/* Timeline de la période fertile */}
                        {cycleInfo && (
                          <Animated.View
                            style={[
                              styles.fertilePeriodTimeline,
                              {
                                opacity: cycleStatsAnimation,
                                transform: [
                                  {
                                    translateY: cycleStatsAnimation.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [20, 0],
                                    }),
                                  },
                                ],
                              }
                            ]}
                          >


                            <View style={styles.fertileDaysContainer}>
                              {cycleInfo.joursPeriodeFertileArray.map((jour) => {
                                const isOvulationDay = jour === cycleInfo.jourOvulationExact;
                                const isCurrentDay = cycleInfo.joursDepuisFinRegles === jour;
                                const isPassed = cycleInfo.joursDepuisFinRegles > jour;
                                const isFuture = cycleInfo.joursDepuisFinRegles < jour;

                                return (
                                  <View key={jour} style={styles.fertileDayItem}>
                                    <Animated.View
                                      style={[
                                        styles.fertileDayPill,
                                        isPassed && styles.fertileDayPillPassed,
                                        isCurrentDay && styles.fertileDayPillActive,
                                        isFuture && styles.fertileDayPillFuture,
                                        isOvulationDay && styles.ovulationDayPill,
                                        isOvulationDay && {
                                          transform: [{ scale: ovulationDayAnimation }]
                                        }
                                      ]}
                                    >
                                      <Text style={[
                                        styles.fertileDayText,
                                        isPassed && styles.fertileDayTextPassed,
                                        isCurrentDay && styles.fertileDayTextActive,
                                        isFuture && styles.fertileDayTextFuture,
                                        isOvulationDay && styles.ovulationDayText
                                      ]}>
                                        {jour}
                                      </Text>
                                    </Animated.View>
                                    {isOvulationDay && (
                                      <Text style={styles.ovulationLabel}>Ovulation</Text>
                                    )}
                                  </View>
                                );
                              })}
                            </View>

                          </Animated.View>
                        )}
                      </>
                    )}

                    <Animated.View
                      style={[
                        styles.cycleActions,
                        {
                          opacity: cycleButtonsAnimation,
                          transform: [
                            {
                              translateY: cycleButtonsAnimation.interpolate({
                                inputRange: [0, 1],
                                outputRange: [40, 0],
                              }),
                            },
                          ],
                        }
                      ]}
                    >
                      <Pressable
                        style={({ pressed }) => [
                          styles.cycleButton,
                          {
                            transform: [{ scale: pressed ? 0.95 : 1 }],
                          }
                        ]}
                      >
                        <Ionicons name="add-circle-outline" size={20} color="#EC4899" />
                        <Text style={styles.cycleButtonText}>Marquer les règles</Text>
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [
                          styles.cycleButton,
                          {
                            transform: [{ scale: pressed ? 0.95 : 1 }],
                          }
                        ]}
                      >
                        <Ionicons name="heart-outline" size={20} color="#EC4899" />
                        <Text style={styles.cycleButtonText}>Symptômes</Text>
                      </Pressable>
                    </Animated.View>
                  </View>
                </Animated.View>
              );
            })()
          }

          {/* Bloc Vitalité-Alpha pour les hommes */}
          {
            userInfo.sexe === 'Homme' && (
              <View style={styles.alphaVitalityCard}>
                <View style={styles.alphaHeader}>
                  <View style={styles.alphaIconContainer}>
                    <Ionicons name="flash-outline" size={24} color="#0284C7" />
                  </View>
                  <View style={styles.alphaTitleContainer}>
                    <Text style={styles.alphaTitle}>Vitalité-Alpha</Text>
                    <Text style={styles.alphaSubtitle}>Optimisez votre performance et votre santé</Text>
                  </View>
                  <View style={[styles.aiStatusBadge, { backgroundColor: '#0284C7' }]}>
                    <Text style={[styles.aiStatusText, { marginLeft: 0 }]}>ALPHA</Text>
                  </View>
                </View>

                <View style={styles.alphaContent}>
                  <View style={styles.alphaStats}>
                    <View style={styles.alphaStat}>
                      <Text style={styles.alphaStatNumber}>{cardioRisk || 'Faible'}</Text>
                      <Text style={styles.alphaStatLabel}>RISQUE CARDIO</Text>
                    </View>
                    <View style={styles.alphaStat}>
                      <Text style={styles.alphaStatNumber}>78%</Text>
                      <Text style={styles.alphaStatLabel}>SCORE VITALITÉ</Text>
                    </View>
                    <View style={styles.alphaStat}>
                      <Text style={styles.alphaStatNumber}>24</Text>
                      <Text style={styles.alphaStatLabel}>ÂGE CARDIAQUE</Text>
                    </View>
                  </View>

                  <View style={styles.alphaActions}>
                    <Pressable
                      style={styles.alphaButton}
                      onPress={() => navigation.navigate('PreventionHome')}
                    >
                      <Ionicons name="fitness-outline" size={20} color="#0369A1" />
                      <Text style={styles.alphaButtonText}>Entraînement</Text>
                    </Pressable>
                    <Pressable
                      style={styles.alphaButton}
                      onPress={() => navigation.navigate('Consultation' as any)}
                    >
                      <Ionicons name="bar-chart-outline" size={20} color="#0369A1" />
                      <Text style={styles.alphaButtonText}>Analyses</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )
          }

          {/* IMC Pro Card */}
          <View style={styles.imcCard}>
            <View style={styles.imcHeader}>
              <View>
                <Text style={styles.imcLabel}>IMC (Indice de Masse Corporelle)</Text>
                <Text style={[styles.imcValue, { color: getImcColor() }]}>
                  {imc > 0 ? imc.toFixed(1) : '--.-'}
                </Text>
              </View>
              <View style={[styles.imcBadge, { backgroundColor: getImcColor() + '20' }]}>
                <Text style={[styles.imcBadgeText, { color: getImcColor() }]}>{getImcLabel()}</Text>
              </View>
            </View>

            {/* Jauge Visuelle */}
            <View style={{ marginTop: 8, marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', width: '100%' }}>
                <View style={{ flex: 18.5, backgroundColor: '#3B82F6', marginRight: 1 }} />
                <View style={{ flex: 6.5, backgroundColor: '#10B981', marginRight: 1 }} />
                <View style={{ flex: 5, backgroundColor: '#F59E0B', marginRight: 1 }} />
                <View style={{ flex: 10, backgroundColor: '#EF4444' }} />
              </View>
              {/* Curseur */}
              {imc > 0 && (
                <View style={{
                  position: 'absolute',
                  left: `${Math.min(98, Math.max(0, (imc / 40) * 100))}%`, // 40 as max scale
                  top: -4,
                  bottom: -4,
                  width: 4,
                  borderRadius: 2,
                  backgroundColor: '#1F2937',
                  borderWidth: 1,
                  borderColor: '#fff'
                }} />
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <Text style={{ fontSize: 10, color: '#9CA3AF' }}>0</Text>
                <Text style={{ fontSize: 10, color: '#9CA3AF', paddingRight: '15%' }}>25</Text>
                <Text style={{ fontSize: 10, color: '#9CA3AF' }}>40+</Text>
              </View>
            </View>

            <Text style={{ fontSize: 13, color: '#6B7280', marginTop: 8, lineHeight: 20 }}>
              {getImcLabel() === 'Normal'
                ? "Excellent ! Votre poids est adapté à votre taille."
                : getImcLabel() === 'Underweight'
                  ? "Votre poids est un peu faible par rapport à votre taille."
                  : "Un suivi régulier de votre poids est recommandé."}
            </Text>
          </View>

          {/* Consultation */}
          <Pressable
            style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
            onPress={() => navigation.navigate('BodyPartSelection')}
          >
            <LinearGradient
              colors={['#238f89ff', '#034b42ff']} // De la couleur principale à une teinte plus foncée
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.startButton, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
            >
              <View>
                <Text style={styles.startText}>
                  <Ionicons name="chatbubbles-outline" size={24} color="#fff" /> Consultation et RDV
                </Text>
                <Text style={styles.startSubText}>
                  Consultation avec un médecin en ligne
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={24} color="#fff" />
            </LinearGradient>
          </Pressable>

          {/* Vitalia Light Unlock Button */}
          <Pressable
            style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
            onPress={() => navigation.navigate('Constantes')}
          >
            <LinearGradient
              colors={['#8B5CF6', '#7C3AED']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.startButton, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }]}
            >
              <View>
                <Text style={styles.startText}>
                  <Ionicons name="lock-open-outline" size={24} color="#fff" /> Vitalia Light
                </Text>
                <Text style={styles.startSubText}>
                  Débloquer le suivi Vitalia Light
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={24} color="#fff" />
            </LinearGradient>
          </Pressable>

          {/* Menu Section */}
          <View style={styles.learningSection}>
            <Text style={styles.learningTitle}>Dossier médical</Text>

            {/* Cardiovascular Risk Block */}
            {cardioRisk && (
              <View style={{ backgroundColor: cardioRisk === 'high' ? '#FEF2F2' : cardioRisk === 'moderate' ? '#FFFBEB' : '#F0FDF4', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: cardioRisk === 'high' ? '#FEE2E2' : cardioRisk === 'moderate' ? '#FEF3C7' : '#DCFCE7', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: cardioRisk === 'high' ? '#991B1B' : cardioRisk === 'moderate' ? '#92400E' : '#166534' }}>Risque Cardio :</Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: cardioRisk === 'high' ? '#EF4444' : cardioRisk === 'moderate' ? '#F59E0B' : '#10B981' }}>
                  {cardioRisk === 'high' ? 'Élevé' : cardioRisk === 'moderate' ? 'Modéré' : 'Faible'}
                </Text>
              </View>
            )}

            <View style={styles.learningGrid}>
              {([
                {
                  icon: 'shield-checkmark-outline',
                  title: 'Protection',
                  desc: 'Dépistage & Symptômes',
                  route: 'PreventionHome' as keyof RootStackParamList,
                },
                {
                  icon: 'document-text-outline',
                  title: 'Ordonnance',
                  desc: 'Suivi des ordonnances',
                  route: 'Ordonnance' as keyof RootStackParamList,
                },
                {
                  icon: 'woman-outline',
                  title: 'Grossesse et Cycle',
                  desc: 'Suivi de grossesse & cycle',
                  route: 'Grossesse' as keyof RootStackParamList,
                },
                {
                  icon: 'medkit-outline',
                  title: 'Traitement',
                  desc: 'Suivi des traitements',
                  route: 'Traitement' as keyof RootStackParamList,
                },
                {
                  icon: 'clipboard-outline',
                  title: 'Antécédents',
                  desc: 'Suivi des antécédents',
                  route: 'Antecedent' as keyof RootStackParamList,
                },
                {
                  icon: 'medical-outline',
                  title: 'Carnet médical',
                  desc: 'Carnet de santé',
                  route: 'Vaccin' as keyof RootStackParamList,
                },
              ] as Array<{ icon: any; title: string; desc: string; route?: keyof RootStackParamList }>).map((item, index) => (
                <TouchableOpacity key={index} style={styles.learningCard} activeOpacity={0.9} onPress={() => item.route && navigation.navigate(item.route as any)}>
                  <LinearGradient
                    colors={["#51ada9ff", "#065c52ff"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.learningCardGradient}
                  >
                    <Ionicons name={item.icon as any} size={32} color="#fff" />
                    <Text style={styles.learningCardTitle}>{item.title}</Text>
                    <Text style={styles.learningCardSubtitle}>{item.desc}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView >
      </KeyboardAvoidingView>
      {/* Bottom Nav - Refined & Premium */}
      {
        !isKeyboardVisible && (
          <View style={styles.bottomNav}>
            <Pressable
              onPress={() => navigation.navigate('Home')}
              style={styles.navButton}
            >
              <View style={[styles.navIconContainer, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="home" size={20} color="#059669" />
              </View>
              <Text style={[styles.navItem, { color: '#059669', fontWeight: '700' }]}>
                Accueil
              </Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Plan')}
              style={styles.navButton}
            >
              <Ionicons name="calendar-outline" size={22} color="#64748B" />
              <Text style={styles.navItem}>Suivi</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Pharmacie')}
              style={styles.navButton}
            >
              <Ionicons name="medical-outline" size={22} color="#64748B" />
              <Text style={styles.navItem}>Pharma</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Deposit')}
              style={styles.navButton}
            >
              <Ionicons name="wallet-outline" size={22} color="#64748B" />
              <Text style={styles.navItem}>Compte</Text>
            </Pressable>
          </View>
        )
      }
    </SafeAreaView >
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
    marginTop: 10,
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    color: '#F97316',
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
  },
  subscriptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#F1F3F4',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  metricLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  walletCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F1F3F4',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  walletLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletTitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  walletAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 4,
  },
  walletAction: {
    backgroundColor: '#039790',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  walletActionText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  imcCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
      }
    }),
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  imcHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  imcLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  imcValue: {
    fontSize: 32,
    fontWeight: '800',
    includeFontPadding: false,
  },
  imcDetails: {
    fontSize: 14,
    color: '#374151',
  },
  imcBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  imcBadgeText: {
    fontWeight: '700',
    fontSize: 12,
  },
  imcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  startButton: {
    backgroundColor: '#039790',
    padding: 20,
    borderRadius: 20,
    marginBottom: 30,
  },
  startText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  startSubText: {
    color: '#dfe1e6ff',
    marginTop: 4,
  },
  learningSection: {
    marginTop: 10,
  },
  learningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#111',
  },
  learningGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  learningCard: {
    width: '47%',
    backgroundColor: '#039790',
    borderRadius: 16,
    alignItems: 'stretch',
    marginBottom: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  learningCardGradient: {
    width: '100%',
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  learningCardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 8,
    color: '#FFF',
  },
  learningCardSubtitle: {
    fontSize: 12,
    color: '#E5E7EB',
    textAlign: 'center',
    marginTop: 4,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    height: 75,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 30,
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItem: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  streakCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 30,
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
    elevation: 2,
  },
  streakHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  streakTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  streakSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  streakDays: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F97316',
    marginLeft: 4,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dayItem: {
    alignItems: 'center',
    flex: 1,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  dayLabel: {
    fontSize: 12,
    color: '#374151',
  },
  walletActionGradient: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiCard: {
    backgroundColor: '#F8FAFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  aiContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiTextSection: {
    flex: 1,
    marginRight: 12,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  aiIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#5B21B6',
    marginLeft: 6,
  },
  aiTextContainer: {
    minHeight: 18,
  },
  aiDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  cursor: {
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
    opacity: 1,
    marginLeft: 2,
  },
  aiButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  aiButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  aiButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  aiTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  aiStatusBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiStatusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },
  inputContainer: {
    marginTop: 15,
  },
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 5,
    // @ts-ignore - Force la suppression de tous les contours sur le conteneur aussi
    // Ces propriétés ne sont pas supportées par React Native Web
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    paddingVertical: 12,
    // @ts-ignore
    outlineWidth: 0,
    borderWidth: 0,
  },
  submitButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    padding: 8,
    marginLeft: 10,
  },
  bloodTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bloodTypeButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bloodTypeButtonSelected: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  bloodTypeText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  bloodTypeTextSelected: {
    color: '#fff',
  },
  skipButton: {
    backgroundColor: '#6B7280',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  skipButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  // Styles pour le bloc de suivi des règles
  cycleTrackingCard: {
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 16,
    marginBottom: 30,
  },
  cycleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  cycleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FCE7F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cycleTitleContainer: {
    flex: 1,
  },
  cycleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  cycleSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  cycleContent: {
    gap: 20,
  },
  cyclePhase: {
    alignItems: 'center',
    marginBottom: 10,
  },
  cyclePhaseText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
  },
  cyclePhaseDetail: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  cycleStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  cycleStat: {
    alignItems: 'center',
    flex: 1,
  },
  cycleStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#EC4899',
    marginBottom: 4,
  },
  cycleStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  cycleActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cycleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCE7F3',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  cycleButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#EC4899',
  },
  cyclePeriodAlert: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center',
  },

  fertilePeriodTimeline: {
    marginTop: 12,
    marginBottom: 8,
  },
  fertilePeriodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    gap: 4,
  },
  fertilePeriodTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D97706',
  },
  fertileDaysContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
    paddingHorizontal: 2,
  },
  fertileDayItem: {
    alignItems: 'center',
    marginHorizontal: 3,
  },
  fertileDayPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  fertileDayPillPassed: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  fertileDayPillActive: {
    backgroundColor: '#FEF3E2',
    borderColor: '#F59E0B',
    borderWidth: 2,
  },
  fertileDayPillFuture: {
    backgroundColor: '#F9FAFB',
    borderColor: '#D1D5DB',
  },
  ovulationDayPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
    borderWidth: 2,
    ...Platform.select({
      ios: {
        shadowColor: '#EA580C',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 2px 3px rgba(234, 88, 12, 0.2)',
      }
    }),
  },
  fertileDayText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#374151',
  },
  fertileDayTextPassed: {
    color: '#10B981',
  },
  fertileDayTextActive: {
    color: '#F59E0B',
  },
  fertileDayTextFuture: {
    color: '#9CA3AF',
  },
  ovulationDayText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ovulationLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#EA580C',
    marginTop: 6,
    textAlign: 'center',
  },


  // Styles pour le bloc de suivi de grossesse
  pregnancyTrackingCard: {
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 16,
    marginBottom: 30,
  },
  pregnancyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  pregnancyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  pregnancyTitleContainer: {
    flex: 1,
  },
  pregnancyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  pregnancySubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  pregnancyWeeks: {
    alignItems: 'center',
    backgroundColor: '#F97316',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pregnancyWeeksNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  pregnancyWeeksLabel: {
    fontSize: 10,
    color: '#fff',
    opacity: 0.9,
  },
  pregnancyContent: {
    gap: 20,
  },
  pregnancyProgressContainer: {
    alignItems: 'center',
  },
  pregnancyProgressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  pregnancyProgressFill: {
    height: '100%',
    backgroundColor: '#F97316',
    borderRadius: 4,
  },
  pregnancyProgressText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  pregnancyStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  pregnancyStat: {
    alignItems: 'center',
    flex: 1,
  },
  pregnancyStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F97316',
    marginBottom: 4,
  },
  pregnancyStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  pregnancyActions: {
    flexDirection: 'row',
    gap: 12,
  },
  pregnancyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3E2',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  pregnancyButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F97316',
  },
  // Styles pour le bloc Vitalité-Alpha (Hommes)
  alphaVitalityCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  alphaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  alphaIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alphaTitleContainer: {
    flex: 1,
  },
  alphaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 2,
  },
  alphaSubtitle: {
    fontSize: 14,
    color: '#64748B',
  },
  alphaContent: {
    gap: 20,
  },
  alphaStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 16,
  },
  alphaStat: {
    alignItems: 'center',
    flex: 1,
  },
  alphaStatNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0284C7',
    marginBottom: 4,
  },
  alphaStatLabel: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
  },
  alphaActions: {
    flexDirection: 'row',
    gap: 12,
  },
  alphaButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0F2FE',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  alphaButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369A1',
  },
  aiBadge: {
    backgroundColor: '#0D9488',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  miniProgressBar: {
    width: '100%',
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    marginTop: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  miniProgressIndicator: {
    position: 'absolute',
    width: 4,
    height: '100%',
    borderRadius: 2,
    top: 0,
  },
  aiMessageBubble: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 2 },
    }),
  },
  aiInteractions: {
    marginTop: 16,
  },
  chipsScroll: {
    marginBottom: 12,
  },
  chipsContainer: {
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  bubbleInputWrapper: {
    marginTop: 8,
  },
  bubbleInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    paddingLeft: 20,
    paddingRight: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bubbleSendButton: {
    marginLeft: 8,
  },
  sendIconGradient: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiChatButton: {
    marginTop: 16,
    borderRadius: 14,
    overflow: 'hidden',
  },
  aiChatGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  aiChatButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  navIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  skipLink: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipLinkText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },
  aiBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
});
