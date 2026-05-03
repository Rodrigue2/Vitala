import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Platform,
  ActivityIndicator,
  TextInput,
  Alert,
  Animated,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useOverlay } from '../context/OverlayContext';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import {
  getVaccines,
  getHealthRecords,
  saveVaccine,
  saveVaccineDose,
  saveHealthRecord,
  VaccineRecord,
  HealthRecordItem,
  getEnfants,
  saveEnfant,
  deleteEnfant,
  EnfantRecord,
  PediatrieScore,
  PediatrieAlerte,
  getEnfantScore,
  getPediatrieAlertes,
  getPediatrieVisites,
  savePediatrieVisite,
  getEnfantByCode,
  PediatrieVisite,
} from '../services/database';
import { scheduleGrowthAlertNotification } from '../services/NotificationService';
import { CALENDRIER_PEV_IVOIRIEN, PEVItem } from '../data/pev_data';
import { EXAMENS_PEDIATRIQUES, PediatrieMilestone } from '../data/pediatrie_data';
import {
  PHYSICAL_EXAM_CONFIGS, DEVELOPMENT_EXAM_CONFIGS, NUTRITION_EXAM_CONFIGS, ClinicalExamConfig, ClinicalExamField
} from '../data/clinical_exam_data';
import {
  calculateIMC, calculateZScore, calculateTargetHeight, calculateAdultProjection,
  calculateGrowthVelocity, detectCassure, interpretGrowth, calculateGlobalGrowthScore, calculateGrowthScore
} from '../utils/growthMath';
import { calculateSGDV, interpreteSGDV } from '../utils/developmentScore';
import { computePhysicalScore, estimateTAPercentile } from '../utils/physicalHealthScore';
import { computeNutritionScore } from '../utils/nutritionScore';

const formatDate = (dateStr: string) => {
  if (!dateStr) return 'N/A';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) {
    return dateStr;
  }
};

type Props = NativeStackScreenProps<RootStackParamList, 'Vaccin'> & { isEmbedded?: boolean };

const VaccinScreen = ({ navigation, isEmbedded = false }: any) => {
  const { showQuickNav } = useOverlay();
  const [selectedTab, setSelectedTab] = useState<'completed' | 'upcoming'>('completed');
  const [medicalMode, setMedicalMode] = useState<'vaccin' | 'sante'>('vaccin');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedVaccine, setSelectedVaccine] = useState<VaccineRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [vaccines, setVaccines] = useState<VaccineRecord[]>([]);
  const [healthRecords, setHealthRecords] = useState<HealthRecordItem[]>([]);

  // Form States - Vaccin
  const [vName, setVName] = useState('');
  const [vDesc, setVDesc] = useState('');
  const [vImportance, setVImportance] = useState<'high' | 'medium' | 'low'>('medium');
  const [includeInitialDose, setIncludeInitialDose] = useState(false);

  // Form States - Sante
  const [hType, setHType] = useState<'consultation' | 'examen' | 'hopital'>('consultation');
  const [hTitle, setHTitle] = useState('');
  const [hMedecin, setHMedecin] = useState('');
  const [hDate, setHDate] = useState(new Date().toISOString().split('T')[0]);
  const [hNote, setHNote] = useState('');
  const [hLieu, setHLieu] = useState('');

  // Form States - Dose
  const [dDate, setDDate] = useState(new Date().toISOString().split('T')[0]);
  const [dLieu, setDLieu] = useState('');
  const [dMedecin, setDMedecin] = useState('');
  const [dLot, setDLot] = useState('');
  const [dReaction, setDReaction] = useState('');
  const [showAddDoseModal, setShowAddDoseModal] = useState(false);
  const [targetVaccineId, setTargetVaccineId] = useState<number | null>(null);

  // Enfants
  const [enfants, setEnfants] = useState<EnfantRecord[]>([]);
  const [selectedEnfant, setSelectedEnfant] = useState<EnfantRecord | null>(null);
  const [showAddEnfantModal, setShowAddEnfantModal] = useState(false);
  const [showPhysicalExamModal, setShowPhysicalExamModal] = useState(false);
  const [showDevelopmentExamModal, setShowDevelopmentExamModal] = useState(false);

  // Clinical Exam State
  const [currentPhysicalExam, setCurrentPhysicalExam] = useState<Record<string, any>>({});
  const [currentDevelopmentExam, setCurrentDevelopmentExam] = useState<Record<string, any>>({});
  const [currentPhysicalAdvice, setCurrentPhysicalAdvice] = useState<string[]>([]);
  const [currentDevelopmentAdvice, setCurrentDevelopmentAdvice] = useState<string[]>([]);

  const [showVitalSignsModal, setShowVitalSignsModal] = useState(false);
  const [showVitalHistoryModal, setShowVitalHistoryModal] = useState(false);
  const [vitalTemp, setVitalTemp] = useState('');
  const [vitalFreq, setVitalFreq] = useState('');
  const [vitalTA, setVitalTA] = useState('');
  const [vitalGly, setVitalGly] = useState('');

  const [showNutritionExamModal, setShowNutritionExamModal] = useState(false);
  const [currentNutritionExam, setCurrentNutritionExam] = useState<Record<string, any>>({});
  const [currentNutritionAdvice, setCurrentNutritionAdvice] = useState<string[]>([]);
  const [enfantName, setEnfantName] = useState('');
  const [enfantDob, setEnfantDob] = useState('');
  const [enfantSexe, setEnfantSexe] = useState<'Garçon' | 'Fille'>('Garçon');
  const [enfantPoids, setEnfantPoids] = useState('');
  const [childScore, setChildScore] = useState<PediatrieScore | null>(null);
  const [childAlertes, setChildAlertes] = useState<PediatrieAlerte[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedAntecedents, setSelectedAntecedents] = useState<string[]>([]);
  const [childSection, setChildSection] = useState<null | 'vaccins' | 'examens_pediatriques' | 'croissance' | 'sante_physique' | 'developpement' | 'nutrition' | 'bilan_synthese'>(null);
  const [isEditingEnfant, setIsEditingEnfant] = useState(false);
  const [scoreAnimation] = useState(new Animated.Value(0));
  const [editingEnfantId, setEditingEnfantId] = useState<number | null>(null);
  const [enfantSearchCode, setEnfantSearchCode] = useState('');
  const [lastMedicalInfo, setLastMedicalInfo] = useState<PediatrieVisite | null>(null);
  const [selectedPEVItem, setSelectedPEVItem] = useState<{ id: string; nom: string; description: string } | null>(null);
  const [showPEVModal, setShowPEVModal] = useState(false);
  const [showVaccineList, setShowVaccineList] = useState(false);
  const [pevDate, setPevDate] = useState(new Date().toISOString().split('T')[0]);
  const [pevLieu, setPevLieu] = useState('');
  const [pevMedecin, setPevMedecin] = useState('');


  // Premium Croissance
  const [showCroissanceModal, setShowCroissanceModal] = useState(false);
  const [croissanceDate, setCroissanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [croissancePoids, setCroissancePoids] = useState('');
  const [croissanceTaille, setCroissanceTaille] = useState('');
  const [croissancePC, setCroissancePC] = useState('');
  const [croissanceTanner, setCroissanceTanner] = useState('');
  const [croissanceTerme, setCroissanceTerme] = useState('');
  const [croissanceTaillePere, setCroissanceTaillePere] = useState('');
  const [croissanceTailleMere, setCroissanceTailleMere] = useState('');
  const [allVisites, setAllVisites] = useState<PediatrieVisite[]>([]);
  const [isChronicDisease, setIsChronicDisease] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  useEffect(() => {
    if (!isEmbedded) {
      loadEnfants();
    }
  }, []);

  useEffect(() => {
    if (isEmbedded || selectedEnfant) loadData();
    if (selectedEnfant) {
      loadMedicalHistory();
      loadLastFormSettings();
      // Animation du score
      scoreAnimation.setValue(0);
      const targetValue = (childScore?.global_score || 0);
      Animated.spring(scoreAnimation, {
        toValue: targetValue,
        useNativeDriver: false,
        tension: 20,
        friction: 7,
      }).start();
    }
  }, [medicalMode, selectedEnfant, isEmbedded]);

  const loadMedicalHistory = async () => {
    if (!selectedEnfant?.id) return;
    try {
      const visites = await getPediatrieVisites(selectedEnfant.id);
      if (visites && visites.length > 0) {
        const sorted = [...visites].sort((a, b) => {
          const dateA = new Date(a.date_visite).getTime();
          const dateB = new Date(b.date_visite).getTime();
          if (dateA !== dateB) return dateB - dateA;
          return (b.id || 0) - (a.id || 0);
        });
        setLastMedicalInfo(sorted[0]);
        setAllVisites(sorted);
      } else {
        setLastMedicalInfo(null);
        setAllVisites([]);
      }
    } catch (e) {
      console.error('Error loading medical history:', e);
    }
  };

  const loadLastFormSettings = async () => {
    if (!selectedEnfant?.id) return;
    try {
      const saved = await AsyncStorage.getItem(`lastMedicalInfo_${selectedEnfant.id}`);
      if (saved) {
        const { lieu, medecin } = JSON.parse(saved);
        setDLieu(lieu || '');
        setDMedecin(medecin || '');
      }
    } catch (e) { }
  };

  const saveLastFormSettings = async (lieu: string, medecin: string) => {
    if (!selectedEnfant?.id) return;
    try {
      await AsyncStorage.setItem(`lastMedicalInfo_${selectedEnfant.id}`, JSON.stringify({ lieu, medecin }));
    } catch (e) { }
  };

  const loadEnfants = async () => {
    const data = await getEnfants();
    setEnfants(data);
  };

  const handleRecoverEnfant = async () => {
    if (!enfantSearchCode.trim()) return Alert.alert('Attention', "Veuillez saisir l'identifiant du programme.");
    const cleanCode = enfantSearchCode.trim().toUpperCase();
    console.log(`🔍 Tentative de récupération avec le code: "${cleanCode}"`);

    setLoading(true);
    try {
      const existing = await getEnfantByCode(cleanCode);
      console.log(`📦 Résultat de la recherche pour "${cleanCode}":`, existing);

      if (existing) {
        // Vérifier la limite
        if (enfants.length >= 5) {
          setLoading(false);
          return Alert.alert('Limite atteinte', 'Vous ne pouvez pas ajouter plus de 5 enfants.');
        }

        const id = await saveEnfant({
          nom: existing.nom!,
          sexe: existing.sexe as any,
          date_naissance: existing.date_naissance,
          poids_naissance: existing.poids_naissance,
          antecedents: existing.antecedents,
          code_enfant: existing.code_enfant
        });

        if (id) {
          Alert.alert('Succès', `Programme de ${existing.nom} récupéré avec succès !`);
          setShowAddEnfantModal(false);
          setEnfantSearchCode('');
          loadEnfants();
        }
      } else {
        Alert.alert('Erreur', 'Aucun programme trouvé avec cet identifiant.');
      }
    } catch (e) {
      console.error('Error recovering enfant:', e);
      Alert.alert('Erreur', "Une erreur est survenue lors de la récupération.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddEnfant = async () => {
    if (!enfantName.trim()) return Alert.alert('Attention', 'Le nom est requis');
    if (!enfantDob.trim()) return Alert.alert('Attention', 'La date de naissance est requise');
    if (enfants.length >= 5 && !isEditingEnfant) return Alert.alert('Limite atteinte', 'Vous ne pouvez pas ajouter plus de 5 enfants.');

    const id = await saveEnfant({
      id: isEditingEnfant ? editingEnfantId! : undefined,
      nom: enfantName.trim(),
      sexe: enfantSexe,
      date_naissance: enfantDob,
      poids_naissance: parseFloat(enfantPoids) || 0,
      antecedents: selectedAntecedents.join(', '),
      code_enfant: isEditingEnfant ? selectedEnfant?.code_enfant : undefined
    });

    if (id) {
      setShowAddEnfantModal(false);
      setEnfantName('');
      setEnfantDob('');
      setEnfantPoids('');
      setEnfantSearchCode('');
      setSelectedAntecedents([]);
      setIsEditingEnfant(false);
      setEditingEnfantId(null);
      loadEnfants();
    } else {
      Alert.alert('Erreur', "Impossible d'enregistrer les modifications.");
    }
  };

  const handleEditEnfant = (enfant: EnfantRecord) => {
    setIsEditingEnfant(true);
    setEditingEnfantId(enfant.id || null);
    setEnfantName(enfant.nom);
    setEnfantDob(enfant.date_naissance || '');
    setEnfantSexe(enfant.sexe as 'Garçon' | 'Fille');
    setEnfantPoids(enfant.poids_naissance?.toString() || '');
    setSelectedAntecedents(enfant.antecedents ? enfant.antecedents.split(', ') : []);
    setShowAddEnfantModal(true);
  };

  const toggleAntecedent = (ant: string) => {
    if (ant === 'Aucun') {
      setSelectedAntecedents(['Aucun']);
      return;
    }
    let newAnts = selectedAntecedents.filter(a => a !== 'Aucun');
    if (newAnts.includes(ant)) {
      newAnts = newAnts.filter(a => a !== ant);
    } else {
      newAnts.push(ant);
    }
    setSelectedAntecedents(newAnts);
  };

  const calculateAge = (dob: string) => {
    if (!dob) return '';
    try {
      const birth = new Date(dob);
      const now = new Date();
      let years = now.getFullYear() - birth.getFullYear();
      let months = now.getMonth() - birth.getMonth();
      let days = now.getDate() - birth.getDate();

      if (days < 0) {
        months -= 1;
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }

      if (years > 0) return `${years} an${years > 1 ? 's' : ''}`;
      if (months > 0) return `${months} mois`;

      const diffTime = Math.abs(now.getTime() - birth.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return `${diffDays} jour${diffDays > 1 ? 's' : ''}`;
    } catch (e) {
      return '';
    }
  };

  const calculateAgeInDays = (dob: string): number => {
    if (!dob) return 0;
    try {
      const birth = new Date(dob);
      const now = new Date();
      const diffTime = now.getTime() - birth.getTime();
      return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    } catch (e) {
      return 0;
    }
  };

  const getMilestoneRange = (dob: string, days: number) => {
    if (!dob) return '';
    try {
      const targetDate = new Date(dob);
      targetDate.setDate(targetDate.getDate() + days);

      const startDate = new Date(targetDate);
      startDate.setDate(startDate.getDate() - 14);

      const endDate = new Date(targetDate);
      endDate.setDate(endDate.getDate() + 14);

      const format = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
      return `${format(startDate)} — ${format(endDate)}`;
    } catch (e) {
      return '';
    }
  };

  const getRecommandationsForAge = (ageInDays: number, sexe: string) => {
    return CALENDRIER_PEV_IVOIRIEN.filter(item => {
      // Filtre de base par âge (marge de 30 jours pour les examens passés, ou futur proche de 15 jours)
      const isRelevantAge = ageInDays >= item.age_requis_jours - 15;

      // Filtre spécifique filles pour HPV et Rubéole (simplifié ici par id)
      if ((item.id === 'hpv' || item.id === 'rubeole') && sexe !== 'Fille') {
        return false;
      }

      return isRelevantAge;
    });
  };

  const handleDeleteEnfant = (enfant: EnfantRecord) => {
    Alert.alert(
      `Supprimer ${enfant.nom} ?`,
      'Le programme de cet enfant sera supprimé.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive', onPress: async () => {
            await deleteEnfant(enfant.id);
            if (selectedEnfant?.id === enfant.id) { setSelectedEnfant(null); showQuickNav(); }
            loadEnfants();
          }
        }
      ]
    );
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const v = await getVaccines();
      const h = await getHealthRecords();
      setVaccines(v);
      setHealthRecords(h);

      if (selectedEnfant) {
        const ageDays = calculateAgeInDays(selectedEnfant.date_naissance || '');
        const allVaccins = CALENDRIER_PEV_IVOIRIEN.filter(item => item.type === 'vaccin');

        // Identifier les vaccins qui DEVRAIENT être faits (en retard de plus de 14 jours)
        const overdueVaccins = allVaccins.filter(item => ageDays > item.age_requis_jours + 14);

        // Vérifier lesquels ne sont pas encore faits (pas de dose avec lieu/medecin)
        const missingVaccinsCount = overdueVaccins.filter(target => {
          const recorded = v.find(rec => rec.nom.toLowerCase() === target.nom.toLowerCase());
          const hasDose = recorded?.doses?.some(d => d.lieu && d.medecin);
          return !hasDose;
        }).length;

        // Calcul du score vaccinal basé sur le même pourcentage PEV que l'affichage
        const isGirl = selectedEnfant.sexe === 'Fille';
        const allPEVVaccins = CALENDRIER_PEV_IVOIRIEN.filter(
          item => item.type === 'vaccin' && (item.id !== 'hpv' || isGirl)
        );
        const doneVaccineNames = new Set(
          v.flatMap(vacc => vacc.doses && vacc.doses.length > 0 ? [vacc.nom.toLowerCase()] : [])
        );
        const totalPEV = allPEVVaccins.length;
        const donePEV = allPEVVaccins.filter(vacc => doneVaccineNames.has(vacc.nom.toLowerCase())).length;
        const vaccScore = totalPEV > 0 ? Math.round((donePEV / totalPEV) * 100) : 0;

        // ──────────────────────────────────────────────────────────────
        // Fetch all pediatrie visites once (shared for all score calcs)
        // ──────────────────────────────────────────────────────────────
        let devScore = 100;
        let croissanceScore = vaccScore;
        let nutritionScore = 100;

        try {
          const allVisitesForScore = await getPediatrieVisites(selectedEnfant.id!);
          const sortedVisites = [...allVisitesForScore].sort((a, b) => (b.id || 0) - (a.id || 0));

          // ── A. Score de Développement (SGDV pondéré)
          const latestDevVisite = sortedVisites.find(vis => vis.examen_developpement);
          if (latestDevVisite?.examen_developpement) {
            const devExam = JSON.parse(latestDevVisite.examen_developpement);
            const ageMonths = (latestDevVisite.age_jours || 0) / 30.437;
            const sgdvResult = calculateSGDV(devExam.responses || {}, ageMonths);
            devScore = Math.min(100, sgdvResult.sgdvPondere);
          }

          // ── B. Score de Croissance composite (60% santé physique + 40% growth score)
          const sexeEnfant = selectedEnfant.sexe === 'Fille' ? 'Fille' : 'Garçon';
          const termeSA = selectedEnfant.terme_naissance || 40;
          const ageY = ageDays / 365.25;
          const ageM = ageDays / 30.437;

          // B1. Physical exam score (last physical exam)
          let physScore60 = 60; // défaut = moyen
          const latestPhysVisite = sortedVisites.find(vis => vis.examen_physique);
          if (latestPhysVisite?.examen_physique) {
            const physExam = JSON.parse(latestPhysVisite.examen_physique);
            const physAgeM = (latestPhysVisite.age_jours || 0) / 30.437;
            const imcPhys = (latestPhysVisite.poids > 0 && latestPhysVisite.taille > 0)
              ? calculateIMC(latestPhysVisite.poids, latestPhysVisite.taille) : 0;
            const imcZPhys = imcPhys > 0 ? calculateZScore(imcPhys, physAgeM, sexeEnfant, 'imc', termeSA) : 0;
            const taStr = physExam.responses?.ta || physExam.responses?.TA || '';
            const taPct = estimateTAPercentile(taStr, physAgeM);
            const physResult = computePhysicalScore({
              responses: physExam.responses || {},
              advice: physExam.advice || [],
              ageMonths: physAgeM,
              imcZ: imcZPhys,
              taPercentile: taPct,
              vaccinsAJour: true,
            });
            physScore60 = physResult.score;
          }

          // B2. Growth score (last growth visit)
          let growthScore40 = vaccScore; // fallback to vaccination score
          const latestTailleVisit = sortedVisites.find(vis => vis.taille > 0);
          const latestPoidsVisit = sortedVisites.find(vis => vis.poids > 0);
          if (latestTailleVisit && latestPoidsVisit) {
            const tTaille = latestTailleVisit.taille;
            const tPoids = latestPoidsVisit.poids;
            const tImc = calculateIMC(tPoids, tTaille);
            const zTaille = calculateZScore(tTaille, ageM, sexeEnfant, 'taille', termeSA);
            const zImc = tImc > 0 ? calculateZScore(tImc, ageM, sexeEnfant, 'imc', termeSA) : 0;

            // Need prev visit for deltaZ/velocity
            const prevTailleVisit = sortedVisites.filter(vis => vis.taille > 0)[1];
            let deltaZ = 0;
            let vitesse = 5;
            if (prevTailleVisit) {
              const zPrev = calculateZScore(prevTailleVisit.taille, (prevTailleVisit.age_jours || 0) / 30.437, sexeEnfant, 'taille', termeSA);
              deltaZ = zTaille - zPrev;
              const dtYears = (latestTailleVisit.age_jours - (prevTailleVisit.age_jours || 0)) / 365.25;
              vitesse = dtYears > 0 ? (tTaille - prevTailleVisit.taille) / dtYears : 5;
            }
            const targetH = calculateTargetHeight(selectedEnfant.taille_pere || 0, selectedEnfant.taille_mere || 0, sexeEnfant);
            const projAdult = calculateAdultProjection(zTaille, sexeEnfant);
            const gResult = calculateGrowthScore({ deltaZ, zTaille, vitesse, ageY, sex: sexeEnfant, projAdult, targetH, zImc });
            growthScore40 = gResult.score;
          }

          // B3. Composite croissance_score
          croissanceScore = Math.round(0.6 * physScore60 + 0.4 * growthScore40);

          // C. Score Nutrition : dernier examen nutrition
          const latestNutVisite = sortedVisites.find((vis: any) => vis.examen_nutrition);
          if (latestNutVisite?.examen_nutrition) {
            const nutExam = JSON.parse(latestNutVisite.examen_nutrition);
            const nutAgeM = (latestNutVisite.age_jours || 0) / 30.437;
            const growthVisitN = sortedVisites.find((v: any) => v.poids > 0 && v.taille > 0);
            const imcValN = growthVisitN ? calculateIMC(growthVisitN.poids, growthVisitN.taille) : 0;
            const imcZN = imcValN > 0 ? calculateZScore(imcValN, nutAgeM, sexeEnfant, 'imc', termeSA) : 0;
            const zPoidsN = growthVisitN ? calculateZScore(growthVisitN.poids, nutAgeM, sexeEnfant, 'poids', termeSA) : 0;
            const nutResult = computeNutritionScore({ responses: nutExam.responses || {}, ageMonths: nutAgeM, imcZ: imcZN, zPoids: zPoidsN });
            nutritionScore = nutResult.score;
          }

        } catch (err) {
          console.warn('Could not compute composite scores for dashboard:', err);
        }

        const scoreVal: any = {
          enfant_id: selectedEnfant.id!,
          croissance_score: croissanceScore,
          developpement_score: devScore,
          vaccination_score: vaccScore,
          nutrition_score: nutritionScore,
          clinique_score: 100,
          mental_score: 100,
          global_score: Math.round((vaccScore + croissanceScore + devScore + nutritionScore) / 4)
        };

        const alerts = await getPediatrieAlertes(selectedEnfant.id!);
        setChildScore(scoreVal);
        setChildAlertes(alerts);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const upcomingVaccines = vaccines.filter(v => (!v.doses || v.doses.length === 0) || v.doses.some(d => !d.is_completed || d.date_rappel));
  const completedVaccines = vaccines.filter(v => v.doses && v.doses.length > 0 && v.doses.every(d => d.is_completed));
  const activeList = selectedTab === 'completed' ? vaccines : upcomingVaccines;

  const handleAddVaccine = async () => {
    if (!vName) return Alert.alert('Attention', 'Le nom du vaccin est requis');
    if (!dLot.trim()) return Alert.alert('Attention', 'Le numéro de lot est obligatoire pour enregistrer un vaccin.');
    try {
      const newVaccineId = await saveVaccine({
        nom: vName,
        description: vDesc,
        importance: vImportance
      });

      if (newVaccineId) {
        await saveVaccineDose({
          id_vaccin: newVaccineId,
          date_administration: dDate,
          lieu: dLieu,
          medecin: dMedecin,
          lot: dLot,
          reaction: dReaction,
          is_completed: true
        });
        await saveLastFormSettings(dLieu, dMedecin);
      }

      setShowAddModal(false);
      setVName(''); setVDesc(''); setIncludeInitialDose(false);
      // On ne vide pas dLieu et dMedecin pour les garder au prochain clic si l'utilisateur veut les réutiliser immédiatement
      // mais on vide les autres champs spécifiques
      setDLot(''); setDReaction('');
      loadData();
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder le vaccin');
    }
  };

  const handleSavePEVVaccin = async () => {
    if (!selectedPEVItem) return;
    try {
      // Chercher si le vaccin existe déjà (par nom)
      const existing = vaccines.find(v => v.nom.toLowerCase() === selectedPEVItem.nom.toLowerCase());
      let vaccineId: number | null = existing?.id ?? null;

      if (!vaccineId) {
        // Créer le vaccin PEV
        vaccineId = await saveVaccine({
          nom: selectedPEVItem.nom,
          description: selectedPEVItem.description,
          importance: 'high',
        }) ?? null;
      }

      if (vaccineId) {
        await saveVaccineDose({
          id_vaccin: vaccineId,
          date_administration: pevDate,
          lieu: pevLieu,
          medecin: pevMedecin,
          lot: '',
          reaction: '',
          is_completed: true,
        });
        if (pevLieu || pevMedecin) await saveLastFormSettings(pevLieu, pevMedecin);
      }

      setShowPEVModal(false);
      setSelectedPEVItem(null);
      setPevDate(new Date().toISOString().split('T')[0]);
      setPevLieu('');
      setPevMedecin('');
      loadData();
      Alert.alert('✅ Vaccin enregistré', `${selectedPEVItem.nom} a été marqué comme effectué.`);
    } catch (e) {
      Alert.alert('Erreur', 'Impossible d\'enregistrer le vaccin.');
    }
  };

  const handleAddDose = async () => {
    if (!targetVaccineId) return;
    try {
      await saveVaccineDose({
        id_vaccin: targetVaccineId,
        date_administration: dDate,
        lieu: dLieu,
        medecin: dMedecin,
        lot: dLot,
        reaction: dReaction,
        is_completed: true
      });
      await saveLastFormSettings(dLieu, dMedecin);
      setShowAddDoseModal(false);
      // On garde également ici pour le prochain usage
      setDLot(''); setDReaction('');
      loadData();
      if (selectedVaccine && selectedVaccine.id === targetVaccineId) {
        const updated = await getVaccines();
        setSelectedVaccine(updated.find(v => v.id === targetVaccineId) || null);
      }
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder la dose');
    }
  };

  const handleAddHealthRecord = async () => {
    if (!hTitle) return Alert.alert('Attention', 'Le titre est requis');
    try {
      await saveHealthRecord({
        type: hType,
        titre: hTitle,
        medecin: hMedecin,
        date_evenement: hDate,
        note: hNote,
        lieu: hLieu
      });
      setShowAddModal(false);
      setHTitle(''); setHMedecin(''); setHNote(''); setHLieu('');
      loadData();
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'événement');
    }
  };

  const handleSaveCroissance = async () => {
    if (!selectedEnfant?.id) return;

    // Validate required
    if (!croissancePoids && !croissanceTaille) {
      Alert.alert("Information", "Veuillez renseigner au moins le poids ou la taille.");
      return;
    }

    // Save Fixed Data if modifying it
    const fixedDataToSave: any = {};
    if (croissanceTerme && Number(croissanceTerme) !== selectedEnfant.terme_naissance) {
      fixedDataToSave.terme_naissance = Number(croissanceTerme);
    }
    if (croissanceTaillePere && Number(croissanceTaillePere) !== selectedEnfant.taille_pere) {
      fixedDataToSave.taille_pere = Number(croissanceTaillePere);
    }
    if (croissanceTailleMere && Number(croissanceTailleMere) !== selectedEnfant.taille_mere) {
      fixedDataToSave.taille_mere = Number(croissanceTailleMere);
    }

    if (Object.keys(fixedDataToSave).length > 0) {
      await saveEnfant({ id: selectedEnfant.id, nom: selectedEnfant.nom, ...fixedDataToSave });
      setSelectedEnfant(prev => prev ? { ...prev, ...fixedDataToSave } : null);
    }

    // Save Visit
    const ageEnJours = calculateAgeInDays(selectedEnfant.date_naissance || new Date().toISOString());
    const newVisit: PediatrieVisite = {
      enfant_id: selectedEnfant.id,
      date_visite: croissanceDate,
      age_jours: ageEnJours,
      poids: Number(croissancePoids) || 0,
      taille: Number(croissanceTaille) || 0,
      pc: Number(croissancePC) || 0,
      stade_tanner: Number(croissanceTanner) || 0,
      raison_visite: "Mesure biométrique"
    };

    try {
      await savePediatrieVisite(newVisit);

      // Couche 5: Alertes via NotificationService
      const ageY = ageEnJours / 365.25;
      const sexe = selectedEnfant.sexe === 'Fille' ? 'Fille' : 'Garçon';
      const imc = calculateIMC(newVisit.poids, newVisit.taille);
      const zTaille = calculateZScore(newVisit.taille, ageEnJours / 30.437, sexe, 'taille');

      const interp = interpretGrowth(zTaille, null, null, 0, ageY, isChronicDisease); // zPrev/zOlder are null for this immediate check

      if (interp.alertMode) {
        await scheduleGrowthAlertNotification(
          "Alerte Croissance ⚠️",
          `Une anomalie de croissance a été détectée (${interp.interpretation}). Veuillez consulter un pédiatre.`
        );
      }

      setShowCroissanceModal(false);
      setCroissancePoids('');
      setCroissanceTaille('');
      setCroissancePC('');
      setCroissanceTanner('');
      loadMedicalHistory(); // Refresh to get the latest lastMedicalInfo
      Alert.alert('Succès', 'Mesure enregistrée.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder la mesure');
    }
  };

  const handleSavePhysicalExam = async () => {
    if (!selectedEnfant?.id) return;
    const ageDays = calculateAgeInDays(selectedEnfant.date_naissance || '');
    const data: PediatrieVisite = {
      enfant_id: selectedEnfant.id,
      date_visite: new Date().toISOString().split('T')[0],
      age_jours: ageDays,
      poids: lastMedicalInfo?.poids || 0,
      taille: lastMedicalInfo?.taille || 0,
      raison_visite: "Examen physique",
      examen_physique: JSON.stringify({
        responses: currentPhysicalExam,
        advice: currentPhysicalAdvice
      })
    };

    try {
      await savePediatrieVisite(data);
      setShowPhysicalExamModal(false);
      setCurrentPhysicalExam({});
      setCurrentPhysicalAdvice([]);
      loadMedicalHistory();
      loadData(); // rafraîchit le score Santé Physique dans le tableau de bord
      Alert.alert('Succès', 'Examen physique enregistré.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'examen.');
    }
  };

  const handleSaveDevelopmentExam = async () => {
    if (!selectedEnfant?.id) return;
    const ageDays = calculateAgeInDays(selectedEnfant.date_naissance || '');
    const data: PediatrieVisite = {
      enfant_id: selectedEnfant.id,
      date_visite: new Date().toISOString().split('T')[0],
      age_jours: ageDays,
      poids: lastMedicalInfo?.poids || 0,
      taille: lastMedicalInfo?.taille || 0,
      raison_visite: "Développement et santé mentale",
      examen_developpement: JSON.stringify({
        responses: currentDevelopmentExam,
        advice: currentDevelopmentAdvice
      })
    };

    try {
      await savePediatrieVisite(data);
      setShowDevelopmentExamModal(false);
      setCurrentDevelopmentExam({});
      setCurrentDevelopmentAdvice([]);
      loadMedicalHistory();
      loadData(); // rafraîchit le SGDV dans le tableau de bord
      Alert.alert('Succès', 'Examen de développement enregistré.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'examen.');
    }
  };

  const handleSaveVitalSigns = async () => {
    if (!selectedEnfant?.id) return;
    const ageDays = calculateAgeInDays(selectedEnfant.date_naissance || '');

    const tempVal = parseFloat(vitalTemp);
    const freqVal = parseInt(vitalFreq);

    const data: PediatrieVisite = {
      enfant_id: selectedEnfant.id,
      date_visite: new Date().toISOString().split('T')[0],
      age_jours: ageDays,
      poids: lastMedicalInfo?.poids || 0,
      taille: lastMedicalInfo?.taille || 0,
      temperature: isNaN(tempVal) ? undefined : tempVal,
      frequence_cardiaque: isNaN(freqVal) ? undefined : freqVal,
      tension_arterielle: vitalTA || undefined,
      glycemie: vitalGly || undefined,
      raison_visite: "Signes vitaux"
    };

    try {
      await savePediatrieVisite(data);
      setShowVitalSignsModal(false);
      setVitalTemp('');
      setVitalFreq('');
      setVitalTA('');
      setVitalGly('');
      loadMedicalHistory();
      Alert.alert('Succès', 'Signes vitaux enregistrés.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder les constantes.');
    }
  };

  const handleSaveNutritionExam = async () => {
    if (!selectedEnfant?.id) return;
    const ageDays = calculateAgeInDays(selectedEnfant.date_naissance || '');
    const data: PediatrieVisite = {
      enfant_id: selectedEnfant.id,
      date_visite: new Date().toISOString().split('T')[0],
      age_jours: ageDays,
      poids: lastMedicalInfo?.poids || 0,
      taille: lastMedicalInfo?.taille || 0,
      raison_visite: "Nutrition et hygiène",
      examen_nutrition: JSON.stringify({
        responses: currentNutritionExam,
        advice: currentNutritionAdvice
      })
    };

    try {
      await savePediatrieVisite(data);
      setShowNutritionExamModal(false);
      setCurrentNutritionExam({});
      setCurrentNutritionAdvice([]);
      loadMedicalHistory();
      loadData(); // rafraîchit le score Nutrition dans le tableau de bord
      Alert.alert('Succès', 'Données nutritionnelles enregistrées.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder les données.');
    }
  };

  const displayFormatDate = (dateStr: string | undefined) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch { return dateStr; }
  };

  const ContentWrapper = isEmbedded ? View : SafeAreaView;

  const renderEnfantsGrid = () => (
    <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <LinearGradient
        colors={['#8B5CF6', '#6D28D9']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ marginHorizontal: 20, marginTop: 16, marginBottom: 24, borderRadius: 24, padding: 24 }}
      >
        <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '900', marginBottom: 6 }}>Programme Enfant</Text>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 20 }}>
          Suivez les vaccinations et le carnet de santé de vos enfants. Ajoutez jusqu'à 5 programmes.
        </Text>
        <View style={{ flexDirection: 'row', marginTop: 16, backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: 16, padding: 14 }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ color: '#FFF', fontSize: 24, fontWeight: '900' }}>{enfants.length}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600' }}>ENFANTS</Text>
          </View>
          <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 16 }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ color: '#FFF', fontSize: 24, fontWeight: '900' }}>{5 - enfants.length}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600' }}>PLACES</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={{ paddingHorizontal: 20 }}>
        {enfants.map((enfant) => (
          <Pressable
            key={enfant.id}
            onPress={() => setSelectedEnfant(enfant)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#FFF',
              borderRadius: 24,
              padding: 16,
              marginBottom: 12,
              borderWidth: 2,
              borderColor: enfant.sexe === 'Fille' ? '#FCE7F3' : '#DBEAFE',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <View style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: enfant.sexe === 'Fille' ? '#FCE7F3' : '#DBEAFE',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
            }}>
              <Ionicons name={enfant.sexe === 'Fille' ? 'female' : 'male'} size={24} color={enfant.sexe === 'Fille' ? '#EC4899' : '#3B82F6'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }}>{enfant.nom}</Text>
              <Text style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>{calculateAge(enfant.date_naissance || '')}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{
                backgroundColor: enfant.sexe === 'Fille' ? '#FDF2F8' : '#EFF6FF',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10
              }}>
                <Text style={{
                  fontSize: 10,
                  fontWeight: '900',
                  color: enfant.sexe === 'Fille' ? '#EC4899' : '#3B82F6',
                  letterSpacing: 0.5
                }}>VOIR</Text>
              </View>
              <Pressable onPress={() => handleEditEnfant(enfant)} hitSlop={10}>
                <Ionicons name="pencil-outline" size={18} color="#94A3B8" />
              </Pressable>
              <Pressable onPress={() => handleDeleteEnfant(enfant)} hitSlop={10}>
                <Ionicons name="trash-outline" size={18} color="#CBD5E1" />
              </Pressable>
            </View>
          </Pressable>
        ))}

        {enfants.length < 5 && (
          <Pressable
            onPress={() => setShowAddEnfantModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F8FAFC',
              borderRadius: 20,
              padding: 18,
              marginBottom: 12,
              borderWidth: 2,
              borderColor: '#E2E8F0',
              borderStyle: 'dashed',
              gap: 10,
            }}
          >
            <Ionicons name="add-circle" size={24} color="#8B5CF6" />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#8B5CF6' }}>Ajouter un enfant</Text>
          </Pressable>
        )}

        {enfants.length === 0 && (
          <View style={{ alignItems: 'center', marginTop: 20, padding: 20 }}>
            <Ionicons name="people-outline" size={48} color="#CBD5E1" />
            <Text style={{ color: '#94A3B8', marginTop: 12, fontWeight: '600', textAlign: 'center' }}>Aucun programme enfant créé.{"\n"}Ajoutez votre premier enfant.</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderVaccinList = () => {
    const dob = selectedEnfant?.date_naissance ? new Date(selectedEnfant.date_naissance) : null;
    const isGirl = selectedEnfant?.sexe === 'Fille';
    const today = new Date();

    // Grouper le calendrier par étape
    const milestones = [
      { label: 'À la naissance', ageDays: 0 },
      { label: '6 semaines', ageDays: 42 },
      { label: '10 semaines', ageDays: 70 },
      { label: '14 semaines', ageDays: 98 },
      { label: '6 mois', ageDays: 180 },
      { label: '8 mois', ageDays: 240 },
      { label: '9 mois', ageDays: 274 },
      { label: '15 mois', ageDays: 456 },
      ...(isGirl ? [{ label: '9 ans (HPV)', ageDays: 3285 }] : []),
    ];

    // Vaccins complétés (stockés) par nom
    const doneVaccineNames = new Set(
      vaccines.flatMap(v => v.doses && v.doses.length > 0 ? [v.nom.toLowerCase()] : [])
    );

    const getDueDate = (ageDays: number): Date | null => {
      if (!dob) return null;
      const d = new Date(dob);
      d.setDate(d.getDate() + ageDays);
      return d;
    };

    const getStatus = (ageDays: number, vaccinId: string) => {
      const dueDate = getDueDate(ageDays);
      const pevItem = CALENDRIER_PEV_IVOIRIEN.find(p => p.id === vaccinId);
      const isDone = pevItem ? doneVaccineNames.has(pevItem.nom.toLowerCase()) : false;
      if (isDone) return 'done';
      if (!dueDate) return 'upcoming';
      if (today >= dueDate) return 'due';
      return 'upcoming';
    };

    const totalPEV = CALENDRIER_PEV_IVOIRIEN.filter(v => v.type === 'vaccin' && (v.id !== 'hpv' || isGirl)).length;
    const donePEV = CALENDRIER_PEV_IVOIRIEN.filter(v =>
      v.type === 'vaccin' && (v.id !== 'hpv' || isGirl) && doneVaccineNames.has(v.nom.toLowerCase())
    ).length;
    const percent = totalPEV > 0 ? Math.round((donePEV / totalPEV) * 100) : 0;

    const statusColor = percent >= 100 ? '#10B981' : percent > 50 ? '#F59E0B' : '#EF4444';
    const statusLabel = percent >= 100 ? 'Protégé(e)' : percent > 50 ? 'En cours' : 'À compléter';

    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>

          {/* Header carte statut */}
          <LinearGradient
            colors={['#1E293B', '#0F172A']}
            style={{ margin: 16, borderRadius: 28, padding: 24 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <View>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>PROGRAMME VACCINAL</Text>
                <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '900', marginTop: 4 }}>
                  {selectedEnfant?.nom}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 2 }}>
                  {isGirl ? 'Fille' : 'Garçon'} · {calculateAge(selectedEnfant?.date_naissance || '')}
                </Text>
              </View>
              <View style={{ alignItems: 'center', justifyContent: 'center', width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: statusColor }}>
                <Text style={{ color: '#FFF', fontSize: 20, fontWeight: '900' }}>{percent}%</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 14 }}>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: '#10B981', fontSize: 22, fontWeight: '900' }}>{donePEV}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '700', marginTop: 2 }}>EFFECTUÉS</Text>
              </View>
              <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: '#F59E0B', fontSize: 22, fontWeight: '900' }}>{totalPEV - donePEV}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '700', marginTop: 2 }}>RESTANTS</Text>
              </View>
              <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: statusColor, fontSize: 14, fontWeight: '900', textAlign: 'center' }}>{statusLabel}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '700', marginTop: 2 }}>STATUT</Text>
              </View>
            </View>
          </LinearGradient>

          <Text style={{ fontSize: 13, fontWeight: '800', color: '#64748B', marginHorizontal: 20, marginBottom: 12, letterSpacing: 1 }}>
            CALENDRIER VACCINAL PEV
          </Text>

          {/* Milestones */}
          {milestones.map((milestone, mIdx) => {
            const dueDate = getDueDate(milestone.ageDays);
            const vaccinsForAge = CALENDRIER_PEV_IVOIRIEN.filter(
              v => v.type === 'vaccin' && v.age_requis_jours === milestone.ageDays && (v.id !== 'hpv' || isGirl)
            );
            if (vaccinsForAge.length === 0) return null;

            const allDone = vaccinsForAge.every(v => doneVaccineNames.has(v.nom.toLowerCase()));
            const anyDue = vaccinsForAge.some(v => {
              const st = getStatus(milestone.ageDays, v.id);
              return st === 'due';
            });
            const milestoneColor = allDone ? '#10B981' : anyDue ? '#EF4444' : '#64748B';

            return (
              <View key={mIdx} style={{ marginHorizontal: 16, marginBottom: 16 }}>
                {/* Étiquette de l'âge */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: milestoneColor, marginRight: 10 }} />
                  <Text style={{ fontSize: 14, fontWeight: '900', color: '#0F172A' }}>{milestone.label}</Text>
                  {dueDate && (
                    <Text style={{ fontSize: 11, color: '#94A3B8', marginLeft: 8, fontWeight: '600' }}>
                      {dueDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                  )}
                  {allDone && (
                    <View style={{ marginLeft: 'auto', backgroundColor: '#F0FDF4', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 }}>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: '#10B981' }}>✓ COMPLÉTÉ</Text>
                    </View>
                  )}
                  {anyDue && !allDone && (
                    <View style={{ marginLeft: 'auto', backgroundColor: '#FEF2F2', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 }}>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: '#EF4444' }}>! EN RETARD</Text>
                    </View>
                  )}
                </View>

                {/* Carte vaccins */}
                <View style={{ backgroundColor: '#FFF', borderRadius: 20, overflow: 'hidden', borderWidth: 1.5, borderColor: allDone ? '#D1FAE5' : anyDue ? '#FEE2E2' : '#F1F5F9' }}>
                  {vaccinsForAge.map((vItem, vIdx) => {
                    const status = getStatus(milestone.ageDays, vItem.id);
                    const isDone = status === 'done';
                    const isDue = status === 'due';
                    const isSpecial = vItem.id === 'hpv';

                    return (
                      <Pressable
                        key={vItem.id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          padding: 14,
                          borderTopWidth: vIdx > 0 ? 1 : 0,
                          borderTopColor: '#F8FAFC',
                          opacity: isDone ? 0.7 : 1
                        }}
                        onPress={() => {
                          if (!isDone) {
                            setSelectedPEVItem(vItem);
                            setShowPEVModal(true);
                          }
                        }}
                      >
                        {/* Icône statut */}
                        <View style={{
                          width: 36, height: 36, borderRadius: 12,
                          backgroundColor: isDone ? '#F0FDF4' : isDue ? '#FEF2F2' : '#F8FAFC',
                          alignItems: 'center', justifyContent: 'center', marginRight: 12,
                        }}>
                          <Ionicons
                            name={isDone ? 'checkmark-circle' : isDue ? 'alert-circle' : 'time-outline'}
                            size={20}
                            color={isDone ? '#10B981' : isDue ? '#EF4444' : '#94A3B8'}
                          />
                        </View>

                        {/* Nom & description */}
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{ fontSize: 14, fontWeight: '800', color: isDone ? '#10B981' : '#0F172A' }}>
                              {vItem.nom}
                            </Text>
                            {isSpecial && (
                              <View style={{ marginLeft: 8, backgroundColor: '#FCE7F3', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 }}>
                                <Text style={{ fontSize: 9, fontWeight: '900', color: '#DB2777' }}>FILLES</Text>
                              </View>
                            )}
                          </View>
                          <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{vItem.description}</Text>
                        </View>

                        {/* Statut badge */}
                        {isDone ? (
                          <Text style={{ fontSize: 11, fontWeight: '800', color: '#10B981' }}>Fait ✓</Text>
                        ) : isDue ? (
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ fontSize: 11, fontWeight: '800', color: '#EF4444', marginBottom: 2 }}>En retard</Text>
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#8B5CF6' }}>ENREGISTRER</Text>
                          </View>
                        ) : (
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ fontSize: 11, fontWeight: '600', color: '#94A3B8', marginBottom: 2 }}>À venir</Text>
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#8B5CF6' }}>ENREGISTRER</Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* Note de bas de page */}
          <View style={{ margin: 16, backgroundColor: '#1E293B', borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="information-circle" size={22} color="#60A5FA" style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 18 }}>
              Ce programme suit le calendrier vaccinal officiel. Appuyez sur un vaccin non effectué pour l'enregistrer dans le carnet de santé.
            </Text>
          </View>

        </ScrollView>

        {/* Modal Enregistrement PEV */}
        <Modal visible={showPEVModal} animationType="slide" transparent={true} onRequestClose={() => setShowPEVModal(false)}>
          <View style={styles.pevModalOverlay}>
            <View style={styles.pevModalContent}>
              <View style={styles.pevModalHeader}>
                <View>
                  <Text style={styles.pevModalTitle}>Enregistrer un vaccin</Text>
                  <Text style={styles.pevModalSubtitle}>{selectedPEVItem?.nom}</Text>
                </View>
                <Pressable onPress={() => setShowPEVModal(false)} style={styles.pevCloseButton}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </Pressable>
              </View>
              <ScrollView>
                <View style={styles.pevFormGroup}>
                  <Text style={styles.label}>Date d'administration *</Text>
                  <Pressable style={styles.pevDatePickerButton} onPress={() => setShowDatePicker(true)}>
                    <Ionicons name="calendar-outline" size={20} color="#64748B" style={{ marginRight: 10 }} />
                    <Text style={styles.pevDatePickerText}>{displayFormatDate(pevDate)}</Text>
                  </Pressable>
                  {showDatePicker && (
                    <DateTimePicker
                      value={new Date(pevDate)}
                      mode="date"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) setPevDate(selectedDate.toISOString().split('T')[0]);
                      }}
                    />
                  )}
                </View>

                <View style={styles.pevFormGroup}>
                  <Text style={styles.label}>Lieu de vaccination</Text>
                  <TextInput
                    style={styles.input}
                    value={pevLieu}
                    onChangeText={setPevLieu}
                    placeholder="Ex: Centre de santé, Clinique..."
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={styles.pevFormGroup}>
                  <Text style={styles.label}>Médecin / Agent de santé</Text>
                  <TextInput
                    style={styles.input}
                    value={pevMedecin}
                    onChangeText={setPevMedecin}
                    placeholder="Nom du praticien"
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <Pressable style={styles.pevSubmitButton} onPress={handleSavePEVVaccin}>
                  <Text style={styles.pevSubmitButtonText}>Marquer comme effectué</Text>
                  <Ionicons name="checkmark-circle" size={20} color="#FFF" style={{ marginLeft: 8 }} />
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Bouton ajouter vaccin (vaccin hors PEV) */}
        <Pressable
          style={{ position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: '#8B5CF6', alignItems: 'center', justifyContent: 'center', zIndex: 100, shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 }}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={28} color="#FFF" />
        </Pressable>
      </View>
    );
  };

  const renderExamensPediatriques = () => (
    <View style={{ flex: 1, backgroundColor: '#FFF' }}>
      <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => { setChildSection(null); showQuickNav(); }}>
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </Pressable>
        <Text style={{ fontSize: 18, fontWeight: '800', marginLeft: 15, color: '#0F172A' }}>Examens Pédiatriques</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {EXAMENS_PEDIATRIQUES.map((e, idx) => (
          <View key={idx} style={{ backgroundColor: '#F8FAFC', padding: 15, borderRadius: 20, marginBottom: 12 }}>
            <Text style={{ fontWeight: '800', color: '#0F172A' }}>{e.label}</Text>
            <Text style={{ fontSize: 12, color: '#64748B' }}>Âge : {e.min_age_months} - {e.max_age_months} mois</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );

  const renderCroissance = () => {
    const ageM = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;
    const ageY = ageM / 12;
    const sexe = selectedEnfant?.sexe === 'Fille' ? 'Fille' : 'Garçon';

    const latestPoidsVisit = allVisites.find(v => v.poids > 0);
    const latestTailleVisit = allVisites.find(v => v.taille > 0);
    const latestIMCVisit = allVisites.find(v => v.poids > 0 && v.taille > 0);

    const tPoids = latestPoidsVisit?.poids || selectedEnfant?.poids_naissance || 0;
    const tTaille = latestTailleVisit?.taille || 0;
    const imc = (tPoids > 0 && tTaille > 0) ? calculateIMC(tPoids, tTaille) : 0;
    const termeSA = selectedEnfant?.terme_naissance || 40;

    // Calculs OMS basés sur l'âge à la mesure
    const zTaille = latestTailleVisit ? calculateZScore(tTaille, latestTailleVisit.age_jours / 30.437, sexe, 'taille', termeSA) : 0;
    const zPoids = latestPoidsVisit ? calculateZScore(tPoids, latestPoidsVisit.age_jours / 30.437, sexe, 'poids', termeSA) : (selectedEnfant?.poids_naissance ? calculateZScore(selectedEnfant.poids_naissance, 0, sexe, 'poids', termeSA) : 0);
    // Pour l'IMC Z-score, on utilise l'âge de la mesure la plus récente entre poids et taille
    const ageForIMC = Math.max(latestPoidsVisit?.age_jours || 0, latestTailleVisit?.age_jours || 0);
    const zImc = (imc > 0) ? calculateZScore(imc, ageForIMC / 30.437, sexe, 'imc', termeSA) : 0;

    // Historique pour vitesse et pente (basé sur les visites ayant une taille)
    const heightVisits = allVisites.filter(v => v.taille > 0);
    let zPrev: number | null = null;
    let zOlder: number | null = null;
    let vitesse = 0;

    if (heightVisits.length >= 2) {
      const vPrev = heightVisits[1];
      zPrev = calculateZScore(vPrev.taille, vPrev.age_jours / 30.437, sexe, 'taille', termeSA);
      vitesse = calculateGrowthVelocity(tTaille, vPrev.taille, latestTailleVisit!.age_jours / 30.437, vPrev.age_jours / 30.437);
    }
    if (heightVisits.length >= 3) {
      const vOlder = heightVisits[2];
      zOlder = calculateZScore(vOlder.taille, vOlder.age_jours / 30.437, sexe, 'taille', termeSA);
    }

    const targetH = calculateTargetHeight(selectedEnfant?.taille_pere || 0, selectedEnfant?.taille_mere || 0, sexe);
    const projAdult = calculateAdultProjection(zTaille, sexe);

    const interp = interpretGrowth(zTaille, zPrev, zOlder, vitesse, latestTailleVisit ? latestTailleVisit.age_jours / 365.25 : ageY, sexe === 'Fille', isChronicDisease);
    const gScoreData = calculateGrowthScore({
      deltaZ: interp.deltaZ,
      zTaille,
      vitesse,
      ageY: latestTailleVisit ? latestTailleVisit.age_jours / 365.25 : ageY,
      sex: sexe,
      projAdult,
      targetH,
      zImc
    });
    const gScore = gScoreData.score;

    const hasFixedInfo = !!(selectedEnfant?.terme_naissance && selectedEnfant?.taille_pere && selectedEnfant?.taille_mere);

    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <View style={{ padding: 20, backgroundColor: '#FFF', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 5 }}>
          <Pressable onPress={() => { setChildSection(null); showQuickNav(); }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
            <Text style={{ fontSize: 18, fontWeight: '900', marginLeft: 12, color: '#0F172A' }}>Croissance et biométrie</Text>
          </Pressable>

          <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={{ padding: 24, borderRadius: 28 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
              <View>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>Score de Croissance</Text>
                <Text style={{ color: '#DDD6FE', fontSize: 10 }}>{gScoreData.label}</Text>
              </View>
              <View style={{ backgroundColor: gScore >= 90 ? '#10B981' : gScore >= 75 ? '#F59E0B' : '#EF4444', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 }}>
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>{gScore}/100</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '900' }}>{tPoids ? `${tPoids} kg` : '--'}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>Poids (Z: {zPoids > 0 ? `+${zPoids}` : zPoids})</Text>
              </View>
              <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />
              <View>
                <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '900' }}>{tTaille ? `${tTaille} cm` : '--'}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>Taille (Z: {zTaille > 0 ? `+${zTaille}` : zTaille})</Text>
              </View>
              <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />
              <View>
                <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '900' }}>{imc ? imc : '--'}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>IMC (Z: {zImc > 0 ? `+${zImc}` : zImc})</Text>
              </View>
            </View>
            <Pressable
              onPress={() => setShowHistoryModal(true)}
              style={{ marginTop: 15, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center' }}
            >
              <Ionicons name="time-outline" size={16} color="#FFF" style={{ marginRight: 6 }} />
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>VOIR L'HISTORIQUE</Text>
            </Pressable>
          </LinearGradient>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
            <View style={{ flex: 1, backgroundColor: '#FFF', padding: 15, borderRadius: 20, alignItems: 'center' }}>
              <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>PENTE (Slope)</Text>
              <Text style={{ fontSize: 18, fontWeight: '900', color: interp.slope < 0 ? '#EF4444' : '#0F172A', marginTop: 4 }}>{interp.slope > 0 ? `+${interp.slope}` : interp.slope}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#FFF', padding: 15, borderRadius: 20, alignItems: 'center' }}>
              <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>v-croissance</Text>
              <Text style={{ fontSize: 18, fontWeight: '900', color: '#0F172A', marginTop: 4 }}>{vitesse} <Text style={{ fontSize: 10 }}>cm/an</Text></Text>
            </View>
          </View>

          <View style={{ backgroundColor: '#FFF', padding: 20, borderRadius: 24, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', textTransform: 'uppercase' }}>Interprétation OMS</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 10, color: '#64748B', marginRight: 6 }}>Chronique</Text>
                <Pressable onPress={() => setIsChronicDisease(!isChronicDisease)} style={{ width: 36, height: 20, borderRadius: 10, backgroundColor: isChronicDisease ? '#8B5CF6' : '#E2E8F0', padding: 2, justifyContent: 'center' }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFF', alignSelf: isChronicDisease ? 'flex-end' : 'flex-start' }} />
                </Pressable>
              </View>
            </View>

            <View style={{ backgroundColor: interp.alertMode ? '#FEF2F2' : '#F0FDF4', padding: 20, borderRadius: 20, borderLeftWidth: 5, borderLeftColor: interp.alertMode ? '#EF4444' : '#10B981' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Ionicons name={interp.alertMode ? 'warning' : 'checkmark-circle'} size={24} color={interp.alertMode ? '#EF4444' : '#10B981'} />
                <Text style={{ fontSize: 16, fontWeight: '800', color: interp.alertMode ? '#B91C1C' : '#065F46', marginLeft: 10 }}>{interp.interpretation}</Text>
              </View>
              <Text style={{ fontSize: 13, color: interp.alertMode ? '#EF4444' : '#059669', opacity: 0.8, lineHeight: 18 }}>{interp.detailMessage}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 12 }}>
            <View style={{ flex: 1, backgroundColor: '#FFF', padding: 20, borderRadius: 24, alignItems: 'center' }}>
              <Ionicons name="body" size={28} color="#8B5CF6" />
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#64748B', marginTop: 12, textAlign: 'center' }}>TAILLE CIBLE</Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A', marginTop: 4 }}>{targetH ? `${targetH.min} - ${targetH.max} cm` : '---'}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#FFF', padding: 20, borderRadius: 24, alignItems: 'center' }}>
              <Ionicons name="trending-up" size={28} color="#10B981" />
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#64748B', marginTop: 12, textAlign: 'center' }}>ΔZ (SCORE)</Text>
              <Text style={{ fontSize: 18, fontWeight: '900', color: interp.deltaZ < 0 ? '#EF4444' : '#10B981', marginTop: 4 }}>{interp.deltaZ > 0 ? `+${interp.deltaZ}` : interp.deltaZ}</Text>
            </View>
          </View>

          <View style={{ backgroundColor: '#0F172A', padding: 24, borderRadius: 28, marginBottom: 100 }}>
            <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '900', marginBottom: 15 }}>LOGIQUE COMBINÉE VITALIA</Text>
            {[
              { label: 'A – Cassure staturale', status: interp.deltaZ <= (ageY < 2 ? -1 : -0.67) ? 'Critique' : 'Stable', value: gScoreData.components?.A ?? '-' },
              { label: 'B – Vitesse insuffisante', status: vitesse < 4 && ageY > 4 ? 'Alerte' : 'Normale', value: gScoreData.components?.B ?? '-' },
              { label: 'C – Écart cible génétique', status: interp.slope < 0 ? 'Fléchissement' : 'Optimale', value: gScoreData.components?.C ?? '-' },
              { label: 'D – IMC anormal', status: Math.abs(zImc) > 2 ? 'Critique' : Math.abs(zImc) > 1 ? 'Attention' : 'Normal', value: gScoreData.components?.D ?? '-' },
              { label: 'Correction préma.', status: termeSA < 37 ? 'Appliquée' : 'N/A', value: null }
            ].map((item, idx) => (
              <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: idx < 4 ? 1 : 0, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, flex: 1 }}>{item.label}</Text>
                {item.value !== null && <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginRight: 8 }}>(-{item.value})</Text>}
                <Text style={{ color: item.status === 'Critique' || item.status === 'Alerte' || item.status === 'Fléchissement' ? '#FB7185' : item.status === 'Attention' ? '#FBBF24' : '#34D399', fontSize: 13, fontWeight: '800' }}>{item.status}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <Pressable
          onPress={() => setShowCroissanceModal(true)}
          style={{ position: 'absolute', bottom: 30, right: 24, backgroundColor: '#8B5CF6', width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 }}
        >
          <Ionicons name="add" size={32} color="#FFF" />
        </Pressable>
      </View>
    );
  };

  const renderSantePhysique = () => {
    const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;
    const config = PHYSICAL_EXAM_CONFIGS.find(c => ageMonths >= c.minAgeMonths && ageMonths < c.maxAgeMonths);
    const lastExam = lastMedicalInfo?.examen_physique ? JSON.parse(lastMedicalInfo.examen_physique) : null;

    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <View style={{ padding: 20, backgroundColor: '#FFF', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 }}>
          <Pressable onPress={() => { setChildSection(null); showQuickNav(); }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
            <Text style={{ fontSize: 18, fontWeight: '800', marginLeft: 12, color: '#0F172A' }}>Santé physique</Text>
          </Pressable>
          <View style={{ gap: 15 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, backgroundColor: '#FEF2F2', padding: 15, borderRadius: 20 }}>
                <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '800' }}>TEMPÉRATURE</Text>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A', marginTop: 5 }}>{lastMedicalInfo?.temperature || '--'}°C</Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#EFF6FF', padding: 15, borderRadius: 20 }}>
                <Text style={{ color: '#3B82F6', fontSize: 12, fontWeight: '800' }}>FRÉQUENCE C.</Text>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A', marginTop: 5 }}>{lastMedicalInfo?.frequence_cardiaque || '--'} bpm</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, backgroundColor: '#F0FDF4', padding: 15, borderRadius: 20 }}>
                <Text style={{ color: '#10B981', fontSize: 12, fontWeight: '800' }}>TENSION ART.</Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: '#0F172A', marginTop: 5 }}>{lastMedicalInfo?.tension_arterielle || '--'}</Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#FFFBEB', padding: 15, borderRadius: 20 }}>
                <Text style={{ color: '#F59E0B', fontSize: 12, fontWeight: '800' }}>GLYCÉMIE</Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: '#0F172A', marginTop: 5 }}>{lastMedicalInfo?.glycemie || '--'} g/L</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={() => setShowVitalSignsModal(true)}
                style={{ flex: 1, backgroundColor: '#1E293B', padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <Ionicons name="pulse" size={18} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>SIGNES VITAUX</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowVitalHistoryModal(true)}
                style={{ flex: 1, backgroundColor: '#64748B', padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <Ionicons name="time" size={18} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>HISTORIQUE</Text>
              </Pressable>
            </View>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>Examen Clinique</Text>
            <Pressable
              onPress={() => setShowPhysicalExamModal(true)}
              style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#8B5CF6', borderRadius: 12 }}
            >
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>NOUVEL EXAMEN</Text>
            </Pressable>
          </View>

          {(() => {
            const history = allVisites.filter(v => v.examen_physique).slice(0, 5);
            if (history.length === 0) {
              return (
                <View style={{ backgroundColor: '#FFF', padding: 30, borderRadius: 24, alignItems: 'center', marginBottom: 20 }}>
                  <Ionicons name="medical-outline" size={40} color="#CBD5E1" />
                  <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 10 }}>Aucun examen physique enregistré.</Text>
                </View>
              );
            }
            const sexe = selectedEnfant?.sexe === 'Fille' ? 'Fille' : 'Garçon';
            const termeSA = selectedEnfant?.terme_naissance || 40;
            const isGirl = sexe === 'Fille';
            return history.map((visite, idx) => {
              const exam = JSON.parse(visite.examen_physique!);
              const ageM = (visite.age_jours || 0) / 30.437;
              // IMC Z-score from visite weight/height
              const imcVal = (visite.poids > 0 && visite.taille > 0) ? calculateIMC(visite.poids, visite.taille) : 0;
              const imcZ = imcVal > 0 ? calculateZScore(imcVal, ageM, sexe, 'imc', termeSA) : 0;
              // TA percentile
              const taStr = exam.responses?.ta || exam.responses?.TA || '';
              const taPct = estimateTAPercentile(taStr, ageM);
              // Tanner
              const tannerRaw = exam.responses?.stade_tanner || exam.responses?.tanner || '';
              const tannerStage = parseInt(tannerRaw) || 0;
              const physScore = computePhysicalScore({
                responses: exam.responses || {},
                advice: exam.advice || [],
                ageMonths: ageM,
                imcZ,
                taPercentile: taPct,
                tannerStage,
                vaccinsAJour: true
              });
              return (
                <View key={visite.id || idx} style={{ backgroundColor: '#FFF', padding: 20, borderRadius: 24, marginBottom: 15, borderWidth: 1, borderColor: physScore.alertRouge ? '#FECACA' : '#F1F5F9' }}>
                  {/* Header */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#8B5CF6' }}>Examen du {displayFormatDate(visite.date_visite)}</Text>
                    <View style={{ backgroundColor: physScore.color, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                      <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '900' }}>{physScore.score}/100 • {physScore.label}</Text>
                    </View>
                  </View>

                  {/* Alert rouge */}
                  {physScore.alertRouge && (
                    <View style={{ backgroundColor: '#FEF2F2', borderRadius: 12, padding: 10, marginBottom: 10 }}>
                      <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '800' }}>🚨 Alerte clinique rouge — consultation urgente recommandée</Text>
                    </View>
                  )}

                  {/* Score details */}
                  {physScore.details.length > 0 && (
                    <View style={{ backgroundColor: '#FFF7ED', borderRadius: 14, padding: 12, marginBottom: 10 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#92400E', marginBottom: 6 }}>Pénalités détectées :</Text>
                      {physScore.details.map((d, i) => (
                        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                          <Text style={{ fontSize: 11, color: '#64748B', flex: 1 }}>{d.reason}</Text>
                          <Text style={{ fontSize: 11, color: '#EF4444', fontWeight: '800' }}>-{d.penalty}pts</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {exam.advice?.length > 0 && (
                    <View style={{ marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>Conseils :</Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>{exam.advice.join(', ')}</Text>
                    </View>
                  )}
                </View>
              );
            });
          })()}

          <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 15 }}>Alertes récentes</Text>
          {childAlertes.length === 0 ? (
            <View style={{ backgroundColor: '#FFF', padding: 30, borderRadius: 24, alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={50} color="#10B981" />
              <Text style={{ color: '#0F172A', fontWeight: '800', marginTop: 15 }}>Aucune alerte</Text>
              <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 5 }}>La santé physique de votre enfant est stable.</Text>
            </View>
          ) : (
            childAlertes.map((alerte) => (
              <View key={alerte.id} style={{ backgroundColor: '#FFF', padding: 15, borderRadius: 20, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: alerte.gravite === 'high' ? '#EF4444' : '#F59E0B', marginRight: 15 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: '#0F172A' }}>{alerte.type_alerte}</Text>
                  <Text style={{ color: '#64748B', fontSize: 12 }}>{alerte.message}</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  const renderDeveloppement = () => {
    const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;
    const config = DEVELOPMENT_EXAM_CONFIGS.find(c => ageMonths >= c.minAgeMonths && ageMonths < c.maxAgeMonths);
    const lastExam = lastMedicalInfo?.examen_developpement ? JSON.parse(lastMedicalInfo.examen_developpement) : null;

    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <View style={{ padding: 20, backgroundColor: '#FFF', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 }}>
          <Pressable onPress={() => { setChildSection(null); showQuickNav(); }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
            <Text style={{ fontSize: 18, fontWeight: '800', marginLeft: 12, color: '#0F172A' }}>Développement et santé mentale</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>Suivi du Développement</Text>
            <Pressable
              onPress={() => setShowDevelopmentExamModal(true)}
              style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#8B5CF6', borderRadius: 12 }}
            >
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>NOUVEL EXAMEN</Text>
            </Pressable>
          </View>

          {(() => {
            const devHistory = allVisites.filter(v => v.examen_developpement);
            const history = devHistory.slice(0, 5);
            if (history.length === 0) {
              return (
                <View style={{ backgroundColor: '#FFF', padding: 30, borderRadius: 24, alignItems: 'center', marginBottom: 24 }}>
                  <Ionicons name="fitness-outline" size={40} color="#CBD5E1" />
                  <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 10 }}>Aucun examen de développement enregistré.</Text>
                </View>
              );
            }
            return history.map((visite, idx) => {
              const exam = JSON.parse(visite.examen_developpement!);
              const ageM = (visite.age_jours || 0) / 30.437;
              const prevExam = devHistory[idx + 1] ? JSON.parse(devHistory[idx + 1].examen_developpement!) : undefined;
              const prevSGDV = prevExam ? calculateSGDV(prevExam.responses || {}, ageM).sgdv : undefined;
              const sgdv = calculateSGDV(exam.responses || {}, ageM, prevSGDV);
              const physC = interpreteSGDV(sgdv.physique);
              const cogC = interpreteSGDV(sgdv.cognitif);
              const menC = interpreteSGDV(sgdv.mental);
              const globC = interpreteSGDV(sgdv.sgdv);
              return (
                <View key={visite.id || idx} style={{ backgroundColor: '#FFF', padding: 20, borderRadius: 24, marginBottom: 15, borderWidth: 1, borderColor: '#F1F5F9' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#8B5CF6' }}>Examen du {displayFormatDate(visite.date_visite)}</Text>
                    <View style={{ backgroundColor: globC.color, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                      <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '900' }}>SGDV {sgdv.sgdv}%</Text>
                    </View>
                  </View>

                  {/* Domain score bars */}
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                    {[{ label: '🔵 Physique', val: sgdv.physique, color: physC.color },
                    { label: '🟢 Cognitif', val: sgdv.cognitif, color: cogC.color },
                    { label: '🟠 Mental', val: sgdv.mental, color: menC.color }].map(d => (
                      <View key={d.label} style={{ flex: 1, backgroundColor: '#F8FAFC', borderRadius: 14, padding: 10, alignItems: 'center' }}>
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '700', textAlign: 'center' }}>{d.label}</Text>
                        <Text style={{ fontSize: 18, fontWeight: '900', color: d.color, marginTop: 4 }}>{d.val}%</Text>
                      </View>
                    ))}
                  </View>

                  {/* Pondéré + interprétation */}
                  <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, color: '#64748B' }}>Score pondéré (×{sgdv.ageCoeff})</Text>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: globC.color }}>{Math.min(100, sgdv.sgdvPondere)}%</Text>
                    </View>
                    <Text style={{ fontSize: 12, color: '#0F172A', fontWeight: '700', marginTop: 4 }}>{sgdv.interpretation}</Text>
                    <Text style={{ fontSize: 11, color: '#64748B' }}>{sgdv.action}</Text>
                  </View>

                  {/* Alerts */}
                  {(sgdv.alertDomaine || sgdv.alertTSA || sgdv.alertRegression) && (
                    <View style={{ backgroundColor: '#FEF2F2', borderRadius: 14, padding: 12, gap: 4 }}>
                      {sgdv.alertDomaine && <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '800' }}>⚠️ Alerte domaine : 2+ items faibles détectés</Text>}
                      {sgdv.alertTSA && <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '800' }}>🔴 Alerte TSA : risque spectre autistique à évaluer</Text>}
                      {sgdv.alertRegression && <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '800' }}>📉 Régression développementale détectée (&gt;10%)</Text>}
                    </View>
                  )}

                  {exam.advice?.length > 0 && (
                    <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>Conseils :</Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>{exam.advice.join(', ')}</Text>
                    </View>
                  )}
                </View>
              );
            });
          })()}

          <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 15 }}>Jalons de développement</Text>
          {EXAMENS_PEDIATRIQUES.map((e, idx) => {
            const isRelevant = ageMonths >= e.min_age_months - 2 && ageMonths <= e.max_age_months + 2;
            if (!isRelevant) return null;

            return (
              <View key={idx} style={{ backgroundColor: '#FFF', padding: 15, borderRadius: 20, marginBottom: 12 }}>
                <Text style={{ fontWeight: '800', color: '#0F172A' }}>{e.label}</Text>
                <Text style={{ fontSize: 12, color: '#64748B' }}>Attendus : {e.examens.join(', ')}</Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  const renderNutrition = () => {
    const lastNutrition = lastMedicalInfo?.examen_nutrition ? JSON.parse(lastMedicalInfo.examen_nutrition) : null;

    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <View style={{ padding: 20, backgroundColor: '#FFF', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 }}>
          <Pressable onPress={() => { setChildSection(null); showQuickNav(); }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
            <Text style={{ fontSize: 18, fontWeight: '800', marginLeft: 12, color: '#0F172A' }}>Nutrition et hygiène</Text>
          </Pressable>
          <Pressable
            onPress={() => setShowNutritionExamModal(true)}
            style={{ backgroundColor: '#F59E0B', padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}
          >
            <Ionicons name="restaurant" size={20} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '800' }}>NOUVELLE ÉVALUATION</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>Historique Nutritionnel</Text>
          </View>

          {(() => {
            const history = allVisites.filter(v => v.examen_nutrition).slice(0, 5);
            if (history.length === 0) {
              return (
                <View style={{ backgroundColor: '#FFF', padding: 30, borderRadius: 24, alignItems: 'center' }}>
                  <Ionicons name="leaf-outline" size={40} color="#CBD5E1" />
                  <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 10 }}>Aucune évaluation nutritionnelle enregistrée.</Text>
                </View>
              );
            }
            const sexe = selectedEnfant?.sexe === 'Fille' ? 'Fille' : 'Garçon';
            const termeSA = selectedEnfant?.terme_naissance || 40;
            return history.map((visite, idx) => {
              const exam = JSON.parse(visite.examen_nutrition!);
              const ageM = (visite.age_jours || 0) / 30.437;
              // Fetch Z-scores from the closest growth visit
              const growthVisit = allVisites.find(v => v.poids > 0 && v.taille > 0);
              const imcVal = growthVisit ? calculateIMC(growthVisit.poids, growthVisit.taille) : 0;
              const imcZ = imcVal > 0 ? calculateZScore(imcVal, ageM, sexe, 'imc', termeSA) : 0;
              const zPoids = growthVisit ? calculateZScore(growthVisit.poids, ageM, sexe, 'poids', termeSA) : 0;
              const nutScore = computeNutritionScore({
                responses: exam.responses || {},
                ageMonths: ageM,
                imcZ,
                zPoids,
              });
              return (
                <View key={visite.id || idx} style={{ backgroundColor: '#FFF', padding: 20, borderRadius: 24, marginBottom: 15, borderWidth: 1, borderColor: '#F1F5F9' }}>

                  {/* Header */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#F59E0B' }}>Évaluation du {displayFormatDate(visite.date_visite)}</Text>
                    <View style={{ backgroundColor: nutScore.color, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                      <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '900' }}>{nutScore.score}/100</Text>
                    </View>
                  </View>

                  {/* Interprétation */}
                  <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginBottom: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: nutScore.color }}>{nutScore.label}</Text>
                    <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>ΔZ IMC : {imcZ.toFixed(2)} • Z Poids : {zPoids.toFixed(2)}</Text>
                  </View>

                  {/* Composantes */}
                  <View style={{ gap: 6, marginBottom: 10 }}>
                    {nutScore.components.map((c, i) => (
                      <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 11, color: '#64748B', flex: 1 }}>{c.label} ×{(c.weight * 100).toFixed(0)}%</Text>
                        <View style={{ width: 80, height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, marginRight: 8 }}>
                          <View style={{ width: `${c.value}%`, height: '100%', backgroundColor: c.value >= 85 ? '#10B981' : c.value >= 70 ? '#F59E0B' : '#EF4444', borderRadius: 3 }} />
                        </View>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#0F172A', minWidth: 30, textAlign: 'right' }}>{c.value}</Text>
                      </View>
                    ))}
                  </View>

                  {exam.advice?.length > 0 && (
                    <View style={{ marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>Check-list validée :</Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>{exam.advice.join(', ')}</Text>
                    </View>
                  )}
                </View>
              );
            });
          })()}

        </ScrollView>
      </View>
    );
  };

  const renderBilanSynthese = () => (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <View style={{ padding: 20, backgroundColor: '#FFF', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 }}>
        <Pressable onPress={() => { setChildSection(null); showQuickNav(); }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
          <Text style={{ fontSize: 18, fontWeight: '800', marginLeft: 12, color: '#0F172A' }}>Bilan du pédiatre</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ backgroundColor: '#FFF', padding: 20, borderRadius: 24, marginBottom: 20 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 10 }}>Dernière Observation</Text>
          <Text style={{ color: '#64748B', fontStyle: 'italic', lineHeight: 20 }}>
            "{lastMedicalInfo?.note_clinique || 'Aucune note disponible pour le moment.'}"
          </Text>
          <View style={{ marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>Diagnostic</Text>
            <Text style={{ color: '#1E293B', marginTop: 5 }}>{lastMedicalInfo?.diagnostic || 'Normal'}</Text>
          </View>
        </View>
        <Pressable style={{ backgroundColor: '#1E293B', padding: 18, borderRadius: 20, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' }}>
          <Ionicons name="download" size={20} color="#FFF" style={{ marginRight: 10 }} />
          <Text style={{ color: '#FFF', fontWeight: '800' }}>TÉLÉCHARGER LE BILAN COMPLET (PDF)</Text>
        </Pressable>
      </ScrollView>
    </View>
  );

  const renderEnfantDashboard = () => {
    if (!selectedEnfant) return null;
    if (childSection === 'vaccins') return renderVaccinList();
    if (childSection === 'examens_pediatriques') return renderExamensPediatriques();
    if (childSection === 'croissance') return renderCroissance();
    if (childSection === 'sante_physique') return renderSantePhysique();
    if (childSection === 'developpement') return renderDeveloppement();
    if (childSection === 'nutrition') return renderNutrition();
    if (childSection === 'bilan_synthese') return renderBilanSynthese();

    // Score IPE (Indice de Protection Enfant)
    const currentScore = childScore?.global_score || 0;
    const ageLabel = calculateAge(selectedEnfant.date_naissance || '');
    const isGirl = selectedEnfant.sexe === 'Fille';
    const secondaryColor = isGirl ? '#EC4899' : '#3B82F6';

    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={(isGirl ? ['#EC4899', '#BE185D'] : ['#3B82F6', '#1D4ED8']) as any} style={styles.childHero}>
          <View style={styles.childHeroTop}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={styles.childHeroName}>{selectedEnfant.nom}</Text>
                <Pressable onPress={() => handleEditEnfant(selectedEnfant)} hitSlop={10}>
                  <Ionicons name="pencil" size={20} color="#FFF" style={{ opacity: 0.8 }} />
                </Pressable>
              </View>
              <Text style={styles.childHeroAge}>{ageLabel} • {selectedEnfant.sexe}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <Ionicons name="key-outline" size={14} color="rgba(255, 255, 255, 0.8)" />
                <Text style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '800' }}>
                  ID Programme : {selectedEnfant.code_enfant || 'N/A'}
                </Text>
              </View>
            </View>
            <View style={[styles.scoreCircle, { backgroundColor: 'rgba(255, 255, 255, 0.25)' }]}>
              <Animated.Text style={styles.scoreVal}>
                {scoreAnimation.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0', '100'],
                })}
              </Animated.Text>
              <Text style={styles.scoreMax}>/100</Text>
            </View>
          </View>

          <View style={styles.ipeContainer}>
            <View style={styles.ipeHeader}>
              <Text style={styles.ipeLabel}>INDICE DE PROTECTION ENFANT (IPE)</Text>
              <Text style={styles.ipeStatus}>{currentScore > 80 ? 'EXCELLENT' : currentScore > 50 ? 'SURVEILLANCE' : 'RISQUE ÉLEVÉ'}</Text>
            </View>
            <View style={styles.ipeBarBg}>
              <Animated.View style={[styles.ipeBarFill, {
                width: scoreAnimation.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0%', '100%']
                }),
                backgroundColor: currentScore > 80 ? '#10B981' : currentScore > 50 ? '#F59E0B' : '#EF4444'
              }]} />
            </View>
          </View>
        </LinearGradient>

        <View style={styles.scoreGrid}>
          {[
            { label: 'Croissance', icon: 'trending-up', val: childScore?.croissance_score || 0, color: '#10B981' },
            { label: 'Vaccination', icon: 'shield-checkmark', val: childScore?.vaccination_score || 0, color: '#3B82F6' },
            { label: 'Développement', icon: 'pulse-outline', val: childScore?.developpement_score || 0, color: '#8B5CF6' },
            { label: 'Nutrition', icon: 'restaurant', val: childScore?.nutrition_score || 0, color: '#F59E0B' },
          ].map((item, idx) => (
            <View key={idx} style={styles.scoreCard}>
              <Ionicons name={item.icon as any} size={20} color={item.color} />
              <Text style={styles.scoreCardLabel}>{item.label}</Text>
              <Text style={[styles.scoreCardVal, { color: item.color }]}>{item.val}%</Text>
            </View>
          ))}
        </View>

        {childSection === 'vaccins' ? (
          // ... (Dossier Vaccinal)
          <View style={{ paddingHorizontal: 20 }}>
            {/* ... header ... */}
            <LinearGradient
              colors={['#F8FAFC', '#F1F5F9']}
              style={{ padding: 20, borderRadius: 24, marginBottom: 24, borderBottomWidth: 2, borderBottomColor: secondaryColor + '20' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Pressable onPress={() => { setChildSection(null); showQuickNav(); }} style={{ marginRight: 16 }}>
                  <Ionicons name="arrow-back-circle" size={40} color={secondaryColor} />
                </Pressable>
                <View>
                  <Text style={{ fontSize: 20, fontWeight: '900', color: '#1E293B' }}>Dossier Vaccinal</Text>
                  <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>Suivi complet de {selectedEnfant.nom}</Text>
                </View>
              </View>
            </LinearGradient>

            <View style={{ paddingLeft: 10 }}>
              {(() => {
                const ageDays = calculateAgeInDays(selectedEnfant.date_naissance || '');
                const allVaccins = CALENDRIER_PEV_IVOIRIEN.filter(item => item.type === 'vaccin');
                const milestones = [...new Set(allVaccins.map(v => v.age_requis_jours))].sort((a, b) => a - b);

                return milestones.map((milestone, mIdx) => {
                  const items = allVaccins.filter(v => v.age_requis_jours === milestone);
                  const isAgePast = ageDays >= milestone - 7;
                  const isCurrent = ageDays >= milestone - 7 && ageDays <= milestone + 14;

                  // Vérifier si au moins un vaccin de ce milestone est fait
                  const isMilestoneDone = items.some(item =>
                    vaccines.some(v =>
                      v.nom.toLowerCase() === item.nom.toLowerCase() &&
                      v.doses && v.doses.some(d => d.lieu && d.medecin)
                    )
                  );

                  return (
                    <View key={milestone} style={styles.timelineStep}>
                      <View style={[styles.timelineLine, mIdx === milestones.length - 1 && { height: 40 }]} />
                      <View style={[styles.timelineDot, isMilestoneDone && { backgroundColor: secondaryColor, borderColor: secondaryColor + '40' }]}>
                        {isMilestoneDone && <Ionicons name="checkmark" size={12} color="#FFF" />}
                      </View>

                      <View style={styles.timelineContent}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <Text style={[styles.timelineMilestone, isCurrent && { color: secondaryColor, marginBottom: 0 }]}>
                            {milestone === 0 ? 'À la naissance' :
                              milestone < 365 ? `${milestone / 7} semaines` :
                                `${Math.floor(milestone / 365)} ans`}
                          </Text>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8' }}>
                            {getMilestoneRange(selectedEnfant.date_naissance || '', milestone)}
                          </Text>
                        </View>

                        {items.map((item) => {
                          const isDone = vaccines.some(v =>
                            v.nom.toLowerCase() === item.nom.toLowerCase() &&
                            v.doses && v.doses.some(d => d.lieu && d.medecin)
                          );

                          return (
                            <Pressable
                              key={item.id}
                              style={styles.timelineCard}
                              onPress={() => {
                                setMedicalMode('vaccin');
                                setVName(item.nom);
                                setVDesc(item.description);
                                setShowAddModal(true);
                              }}
                            >
                              <View style={[styles.timelineCardIcon, { backgroundColor: isDone ? secondaryColor + '10' : '#F8FAFC' }]}>
                                <Ionicons name="shield-checkmark" size={18} color={isDone ? secondaryColor : '#94A3B8'} />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.timelineCardTitle}>{item.nom}</Text>
                                <Text style={styles.timelineCardDesc}>{item.description}</Text>
                              </View>
                              {isCurrent ? (
                                <View style={[styles.statusBadge, { backgroundColor: '#FEF3C7' }]}>
                                  <Text style={[styles.statusBadgeText, { color: '#D97706' }]}>À FAIRE</Text>
                                </View>
                              ) : isDone ? (
                                <Ionicons name="checkmark-circle" size={20} color={secondaryColor} />
                              ) : null}
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                });
              })()}
            </View>
          </View>
        ) : childSection === 'examens_pediatriques' ? (
          <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
            {/* Header Premium */}
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={{
                padding: 30,
                paddingTop: 40,
                borderBottomLeftRadius: 40,
                borderBottomRightRadius: 40,
                marginBottom: -40,
                zIndex: 1,
                shadowColor: '#10B981',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.2,
                shadowRadius: 15,
                elevation: 10
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Pressable
                    onPress={() => { setChildSection(null); showQuickNav(); }}
                    style={{
                      width: 45,
                      height: 45,
                      borderRadius: 15,
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 16
                    }}
                  >
                    <Ionicons name="chevron-back" size={24} color="#FFF" />
                  </Pressable>
                  <View>
                    <Text style={{ fontSize: 24, fontWeight: '900', color: '#FFF', letterSpacing: -0.5 }}>Suivi Pédiatrique</Text>
                    <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600' }}>Guide de santé personnalisé</Text>
                  </View>
                </View>
                <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="medical" size={26} color="#FFF" />
                </View>
              </View>
            </LinearGradient>

            <View style={{ paddingHorizontal: 20, paddingTop: 60 }}>
              {EXAMENS_PEDIATRIQUES.filter(milestone => {
                const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.44;
                return ageMonths >= milestone.min_age_months && ageMonths <= milestone.max_age_months;
              }).map((milestone) => (
                <View key={milestone.id}>
                  {/* Header de la consultation */}
                  <View style={{
                    backgroundColor: '#FFF',
                    borderRadius: 30,
                    padding: 24,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: 0.05,
                    shadowRadius: 15,
                    elevation: 5,
                    marginBottom: 20
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ width: 50, height: 50, borderRadius: 15, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center', marginRight: 15 }}>
                        <Ionicons name="calendar" size={24} color="#10B981" />
                      </View>
                      <View>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#64748B', letterSpacing: 1 }}>{`CONSULTATION ${milestone.label}`.toUpperCase()}</Text>
                        <Text style={{ fontSize: 20, fontWeight: '900', color: '#0F172A' }}>Suivi de routine</Text>
                      </View>
                    </View>
                  </View>

                  {/* Module Croissance */}
                  <View style={styles.moduleCard}>
                    <View style={styles.moduleHeader}>
                      <Ionicons name="trending-up" size={20} color="#10B981" />
                      <Text style={styles.moduleTitle}>Croissance</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 }}>
                      <View style={styles.metricBox}>
                        <Text style={styles.metricVal}>{selectedEnfant?.poids_naissance || '--'} kg</Text>
                        <Text style={styles.metricLab}>Poids</Text>
                      </View>
                      <View style={styles.metricBox}>
                        <Text style={styles.metricVal}>-- cm</Text>
                        <Text style={styles.metricLab}>Taille</Text>
                      </View>
                      <View style={styles.metricBox}>
                        <Text style={styles.metricVal}>-- cm</Text>
                        <Text style={styles.metricLab}>P.C.</Text>
                      </View>
                    </View>
                    <View style={styles.trendBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#059669" />
                      <Text style={styles.trendText}>Tendance : Normale</Text>
                    </View>
                  </View>

                  {/* Module Développement */}
                  <View style={styles.moduleCard}>
                    <View style={styles.moduleHeader}>
                      <Ionicons name="pulse-outline" size={20} color="#8B5CF6" />
                      <Text style={styles.moduleTitle}>Développement</Text>
                    </View>
                    {milestone.developpement.skills.map((skill, i) => (
                      <View key={i} style={styles.skillItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.skillCategory}>{skill.category}</Text>
                          <Text style={styles.skillQuestion}>{skill.question}</Text>
                        </View>
                        <View style={[styles.statusTag, { backgroundColor: skill.status === 'acquis' ? '#DCFCE7' : '#FEF3C7' }]}>
                          <Text style={[styles.statusTagText, { color: skill.status === 'acquis' ? '#166534' : '#92400E' }]}>
                            {skill.status === 'acquis' ? 'ACQUIS' : 'EN COURS'}
                          </Text>
                        </View>
                      </View>
                    ))}
                    {milestone.developpement.notes && (
                      <View style={styles.pediatreNote}>
                        <Ionicons name="chatbubble-ellipses" size={16} color="#64748B" />
                        <Text style={styles.pediatreNoteText}>{milestone.developpement.notes}</Text>
                      </View>
                    )}
                  </View>

                  {/* Module Nutrition */}
                  <View style={styles.moduleCard}>
                    <View style={styles.moduleHeader}>
                      <Ionicons name="restaurant" size={20} color="#F59E0B" />
                      <Text style={styles.moduleTitle}>Nutrition</Text>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                      {milestone.nutrition.feedingTypes.map((t, i) => (
                        <View key={i} style={styles.feedingTag}><Text style={styles.feedingTagText}>{t}</Text></View>
                      ))}
                    </View>
                    <View style={{ marginTop: 15 }}>
                      {milestone.nutrition.advice.map((adv, i) => (
                        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F59E0B', marginRight: 10 }} />
                          <Text style={{ fontSize: 13, color: '#475569', fontWeight: '600' }}>{adv}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Module Bilan */}
                  <View style={[styles.moduleCard, { backgroundColor: '#F8FAFC', borderLeftWidth: 4, borderLeftColor: '#1E293B' }]}>
                    <View style={styles.moduleHeader}>
                      <Ionicons name="clipboard" size={20} color="#1E293B" />
                      <Text style={styles.moduleTitle}>Bilan & Ordonnance</Text>
                    </View>
                    <Text style={{ fontSize: 14, color: '#334155', fontWeight: '700', marginTop: 12 }}>Prescriptions :</Text>
                    <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '500', marginTop: 4 }}>
                      {milestone.bilan.prescriptions?.join(', ') || 'Aucune prescription particulière.'}
                    </Text>
                    <View style={{
                      marginTop: 20,
                      padding: 15,
                      backgroundColor: '#FFF',
                      borderRadius: 15,
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#E2E8F0'
                    }}>
                      <Ionicons name="calendar-outline" size={20} color="#1E293B" />
                      <View style={{ marginLeft: 12 }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#94A3B8' }}>PROCHAIN RDV</Text>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B' }}>
                          Bilan des {milestone.bilan.nextAppointmentMonths} mois
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
              {EXAMENS_PEDIATRIQUES.filter(milestone => {
                const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.44;
                return ageMonths >= milestone.min_age_months && ageMonths <= milestone.max_age_months;
              }).length === 0 && (
                  <View style={{
                    backgroundColor: '#FFF',
                    borderRadius: 24,
                    padding: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    borderStyle: 'dashed'
                  }}>
                    <Ionicons name="information-circle-outline" size={48} color="#94A3B8" />
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748B', marginTop: 12, textAlign: 'center' }}>
                      Aucun examen spécifique pour cet âge.
                    </Text>
                    <Text style={{ fontSize: 13, color: '#94A3B8', marginTop: 4, textAlign: 'center' }}>
                      Continuez à suivre la croissance et les vaccins.
                    </Text>
                  </View>
                )}
            </View>

            {/* Badge d'Information additionnelle */}
            <View style={{
              marginTop: 30,
              backgroundColor: '#1E293B',
              padding: 20,
              borderRadius: 25,
              flexDirection: 'row',
              alignItems: 'center',
              marginHorizontal: 20,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.1,
              shadowRadius: 15,
              elevation: 5
            }}>
              <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', marginRight: 15 }}>
                <Ionicons name="information-circle" size={24} color="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>Guide Vitalia Baby</Text>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 }}>
                  Ce suivi est indicatif. Consultez toujours votre pédiatre.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            <View style={{ marginTop: 10 }} />

            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <Text style={styles.dashboardSectionTitle}>Dossier Pédiatrique</Text>

              <Pressable
                onPress={() => setChildSection('vaccins')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FFF',
                  padding: 16,
                  borderRadius: 24,
                  borderWidth: 1.5,
                  borderColor: '#F1F5F9',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.05,
                  shadowRadius: 10,
                  elevation: 2,
                  marginBottom: 12,
                }}
              >
                <View style={{
                  width: 50,
                  height: 50,
                  borderRadius: 15,
                  backgroundColor: '#F5F3FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}>
                  <Ionicons name="folder" size={28} color="#8B5CF6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>Vaccins de {selectedEnfant?.nom}</Text>
                  <Text style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>Suivi vaccinal complet</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
              </Pressable>

              {/* 5 Nouvelles Fonctions Demandées */}
              <View style={{ gap: 12 }}>
                {[
                  { id: 'croissance', title: 'Croissance et biométrie', icon: 'trending-up', color: '#10B981', bg: '#F0FDF4', desc: 'Poids, taille et périmètre crânien' },
                  { id: 'sante_physique', title: 'Santé physique', icon: 'heart', color: '#EF4444', bg: '#FEF2F2', desc: 'Alertes et paramètres vitaux' },
                  { id: 'developpement', title: 'Développement et santé mentale', icon: 'pulse-outline', color: '#8B5CF6', bg: '#F5F3FF', desc: 'Étapes clés du développement' },
                  { id: 'nutrition', title: 'Nutrition et hygiène de vie', icon: 'restaurant', color: '#F59E0B', bg: '#FFFBEB', desc: 'Conseils alimentaires et sommeil' },
                  { id: 'bilan_synthese', title: 'Bilan synthétique du pédiatre', icon: 'clipboard', color: '#1E293B', bg: '#F8FAFC', desc: 'Résumé global et ordonnances' },
                ].map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => setChildSection(item.id as any)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#FFF',
                      padding: 16,
                      borderRadius: 24,
                      borderWidth: 1.5,
                      borderColor: '#F1F5F9',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.05,
                      shadowRadius: 10,
                      elevation: 2,
                    }}
                  >
                    <View style={{
                      width: 50,
                      height: 50,
                      borderRadius: 15,
                      backgroundColor: item.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 16,
                    }}>
                      <Ionicons name={item.icon as any} size={24} color={item.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>{item.title}</Text>
                      <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{item.desc}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
                  </Pressable>
                ))}
              </View>

              {/* Bouton Scanner Bilan Physique */}
              <LinearGradient
                colors={['#039790', '#02706B']}
                style={{
                  marginTop: 24,
                  padding: 24,
                  borderRadius: 30,
                  flexDirection: 'row',
                  alignItems: 'center',
                  shadowColor: '#039790',
                  shadowOffset: { width: 0, height: 10 },
                  shadowOpacity: 0.2,
                  shadowRadius: 15,
                  elevation: 8,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900' }}>Scanner Bilan Physique</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4, lineHeight: 18 }}>
                    Utilisez l'IA pour analyser les rapports de santé physiques de votre enfant.
                  </Text>
                  <Pressable
                    onPress={() => Alert.alert('Scanner IA', 'Le scanner de bilan physique sera bientôt disponible.')}
                    style={{
                      backgroundColor: '#FFF',
                      alignSelf: 'flex-start',
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      borderRadius: 15,
                      marginTop: 16,
                    }}
                  >
                    <Text style={{ color: '#039790', fontWeight: '800', fontSize: 13 }}>DÉMARRER LE SCAN</Text>
                  </Pressable>
                </View>
                <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="scan-circle" size={50} color="#FFF" />
                </View>
              </LinearGradient>
            </View>
          </>
        )
        }

      </ScrollView >
    );
  };

  return (
    <View style={[styles.container, isEmbedded && { backgroundColor: 'transparent' }]}>
      {!isEmbedded && <BackgroundOrbs />}
      <ContentWrapper style={{ flex: 1 }}>
        {!isEmbedded && (
          <View style={styles.headerRow}>
            <Pressable onPress={() => {
              if (childSection) {
                setChildSection(null);
                showQuickNav();
              } else if (selectedEnfant) {
                setSelectedEnfant(null);
                showQuickNav();
              } else {
                navigation.goBack();
              }
            }} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1E293B" />
            </Pressable>
            <Text style={styles.headerTitle}>
              {childSection === 'vaccins' ? `Vaccins de ${selectedEnfant?.nom}` :
                selectedEnfant ? `Programme de ${selectedEnfant.nom}` :
                  'Programme enfant'}
            </Text>
            <View style={{ width: 44 }} />
          </View>
        )}

        {isEmbedded ? (
          <>
            {loading ? (
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#8B5CF6" />
              </View>
            ) : (
              <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                {(() => {
                  const total = vaccines.length;
                  const completed = completedVaccines.length;
                  const pending = upcomingVaccines.length;
                  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
                  let statusText = 'À compléter';
                  if (percentage >= 100) statusText = 'Protégé';
                  else if (percentage > 0) statusText = 'Partiellement';
                  return (
                    <LinearGradient colors={['#8B5CF6', '#6D28D9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.immunityCard}>
                      <View style={styles.immunityHeader}>
                        <View>
                          <Text style={styles.immunityLabel}>STATUT IMMUNITAIRE • {percentage}%</Text>
                          <Text style={styles.immunityValue}>{statusText}</Text>
                        </View>
                        <View style={styles.immunityIcon}>
                          <Ionicons name={percentage >= 100 ? "shield-checkmark" : percentage > 0 ? "shield" : "shield-outline"} size={32} color="#8B5CF6" />
                        </View>
                      </View>
                      <View style={styles.immunityStats}>
                        <View style={{ flex: 1, alignItems: 'center' }}><Text style={styles.statNum}>{total}</Text><Text style={styles.statText}>VACCINS</Text></View>
                        <View style={styles.statDivider} />
                        <View style={{ flex: 1, alignItems: 'center' }}><Text style={styles.statNum}>{completed}</Text><Text style={styles.statText}>À JOUR</Text></View>
                        <View style={styles.statDivider} />
                        <View style={{ flex: 1, alignItems: 'center' }}><Text style={styles.statNum}>{pending}</Text><Text style={styles.statText}>RAPPELS</Text></View>
                      </View>
                    </LinearGradient>
                  );
                })()}
                <View style={styles.tabsContainer}>
                  <Pressable onPress={() => setSelectedTab('completed')} style={[styles.tab, selectedTab === 'completed' && styles.tabActive]}>
                    <Text style={[styles.tabText, selectedTab === 'completed' && styles.tabTextActive]}>Mes vaccins</Text>
                  </Pressable>
                  <Pressable onPress={() => setSelectedTab('upcoming')} style={[styles.tab, selectedTab === 'upcoming' && styles.tabActive]}>
                    <Text style={[styles.tabText, selectedTab === 'upcoming' && styles.tabTextActive]}>Rappels ({upcomingVaccines.length})</Text>
                  </Pressable>
                </View>
                <View style={styles.listContainer}>
                  {activeList.map((vaccine) => (
                    <View key={vaccine.id} style={styles.vaccineCard}>
                      <Pressable onPress={() => setSelectedVaccine(vaccine)} style={{ flexDirection: 'row', padding: 16 }}>
                        <View style={styles.cardIcon}><Ionicons name="medkit" size={24} color={vaccine.importance === 'high' ? '#EF4444' : '#8B5CF6'} /></View>
                        <View style={styles.cardContent}>
                          <View style={styles.cardHeader}>
                            <Text style={styles.cardTitle}>{vaccine.nom}</Text>
                            {vaccine.doses && vaccine.doses.length > 0 && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#DCFCE7', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, gap: 4 }}>
                                <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                                <Text style={{ fontSize: 11, fontWeight: '800', color: '#16A34A' }}>
                                  {vaccine.doses.length} dose{vaccine.doses.length > 1 ? 's' : ''}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.cardDesc}>{vaccine.description}</Text>
                        </View>
                      </Pressable>
                      <View style={[styles.cardFooter, { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: '#F8FAFC', paddingTop: 12, backgroundColor: '#F8FAFC', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }]}>
                        <Text style={styles.cardDate}>{vaccine.doses && vaccine.doses.length > 0 ? `Dernière: ${displayFormatDate(vaccine.doses[vaccine.doses.length - 1].date_administration)}` : 'Aucune dose'}</Text>
                        <View style={[styles.badge, { backgroundColor: vaccine.importance === 'high' ? '#FEF2F2' : '#F5F3FF' }]}>
                          <Text style={[styles.badgeText, { color: vaccine.importance === 'high' ? '#EF4444' : '#8B5CF6' }]}>{vaccine.importance === 'high' ? 'Prioritaire' : 'Standard'}</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                  {activeList.length === 0 && (
                    <View style={styles.emptyState}><Ionicons name="medical-outline" size={48} color="#CBD5E1" /><Text style={styles.emptyText}>Aucun vaccin enregistré.</Text></View>
                  )}
                </View>
              </ScrollView>
            )}
            <Pressable style={{ position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: '#8B5CF6', alignItems: 'center', justifyContent: 'center', zIndex: 100, shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 }} onPress={() => setShowAddModal(true)}>
              <Ionicons name="add" size={28} color="#FFF" />
            </Pressable>
          </>
        ) : (
          !selectedEnfant ? renderEnfantsGrid() : renderEnfantDashboard()
        )}
      </ContentWrapper>

      <Modal visible={!!selectedVaccine} animationType="slide" presentationStyle="pageSheet">
        {selectedVaccine && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedVaccine.nom}</Text>
              <Pressable onPress={() => setSelectedVaccine(null)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#000" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 24 }}>
              <Text style={styles.sectionHeader}>Historique des injections</Text>
              {selectedVaccine.doses?.map((d, i) => (
                <View key={d.id} style={styles.doseRow}>
                  <View style={styles.doseLine} />
                  <View style={styles.doseDot} />
                  <View style={styles.doseContent}>
                    <Text style={styles.doseTitle}>Dose {i + 1}</Text>
                    <Text style={styles.doseDate}>{displayFormatDate(d.date_administration)}</Text>
                    <Text style={styles.doseDetails}>{d.lieu} • {d.medecin}</Text>
                  </View>
                </View>
              ))}
              {(!selectedVaccine.doses || selectedVaccine.doses.length === 0) && (
                <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 20 }}>Aucune dose enregistrée pour ce vaccin.</Text>
              )}

            </ScrollView>
          </View>
        )}
      </Modal>

      <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{medicalMode === 'vaccin' ? 'Nouveau Vaccin' : 'Nouvel Événement'}</Text>
            <Pressable onPress={() => setShowAddModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            {medicalMode === 'vaccin' ? (
              <View>
                <Text style={styles.label}>Nom du vaccin *</Text>
                {vName ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F3FF', borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: '#DDD6FE' }}>
                    <Ionicons name="checkmark-circle" size={20} color="#8B5CF6" />
                    <Text style={{ flex: 1, marginLeft: 10, fontSize: 15, fontWeight: '800', color: '#1E293B' }}>{vName}</Text>
                    <Pressable onPress={() => { setVName(''); setVDesc(''); setShowVaccineList(true); }}>
                      <Text style={{ color: '#8B5CF6', fontSize: 13, fontWeight: '700' }}>Changer</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => setShowVaccineList(!showVaccineList)}
                    style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
                  >
                    <Ionicons name="list" size={20} color="#8B5CF6" />
                    <Text style={{ flex: 1, marginLeft: 10, color: '#94A3B8', fontSize: 14 }}>Choisir dans la liste des vaccins...</Text>
                    <Ionicons name={showVaccineList ? 'chevron-up' : 'chevron-down'} size={18} color="#CBD5E1" />
                  </Pressable>
                )}

                {showVaccineList && (
                  <View style={{ backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12, maxHeight: 280 }}>
                    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
                      {CALENDRIER_PEV_IVOIRIEN.filter(v => v.type === 'vaccin').map((v) => (
                        <Pressable
                          key={v.id}
                          onPress={() => {
                            setVName(v.nom);
                            setVDesc(v.description || '');
                            setShowVaccineList(false);
                          }}
                          style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}
                        >
                          <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                            <Ionicons name="shield-checkmark" size={16} color="#8B5CF6" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>{v.nom}</Text>
                            {v.description ? <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }} numberOfLines={1}>{v.description}</Text> : null}
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                )}

                <Text style={styles.label}>Description</Text>
                <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} placeholder="Informations complémentaires..." multiline value={vDesc} onChangeText={setVDesc} />
                <Text style={styles.label}>Importance</Text>
                <View style={styles.importanceRow}>
                  {(['low', 'medium', 'high'] as const).map((level) => (
                    <Pressable key={level} onPress={() => setVImportance(level)} style={[styles.importanceBtn, vImportance === level && styles.importanceBtnActive, vImportance === level && { backgroundColor: level === 'high' ? '#FEE2E2' : level === 'medium' ? '#FEF3C7' : '#DCFCE7' }]}>
                      <Text style={[styles.importanceBtnText, vImportance === level && { color: level === 'high' ? '#991B1B' : level === 'medium' ? '#92400E' : '#166534' }]}>{level === 'high' ? 'Crucial' : level === 'medium' ? 'Normal' : 'Optionnel'}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 20 }}>
                  <Text style={[styles.label, { marginTop: 0, color: '#8B5CF6', fontWeight: '900' }]}>📋 Informations de la dose</Text>
                  <Text style={styles.label}>Date d'administration</Text>
                  <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={dDate} onChangeText={setDDate} />
                  <Text style={styles.label}>Lieu / Centre de vaccination</Text>
                  <TextInput style={styles.input} placeholder="Nom du centre" value={dLieu} onChangeText={setDLieu} />
                  <Text style={styles.label}>Médecin / Infirmier</Text>
                  <TextInput style={styles.input} placeholder="Nom du professionnel" value={dMedecin} onChangeText={setDMedecin} />
                  <Text style={styles.label}>Numéro de lot <Text style={{ color: '#EF4444' }}>*</Text></Text>
                  <TextInput
                    style={[styles.input, !dLot && { borderColor: '#FCA5A5', borderWidth: 1.5 }]}
                    placeholder="ex: BN1234 (obligatoire)"
                    value={dLot}
                    onChangeText={setDLot}
                  />
                  <Text style={styles.label}>Réaction éventuelle</Text>
                  <TextInput style={styles.input} placeholder="ex: Fièvre légère, douleur..." value={dReaction} onChangeText={setDReaction} />
                </View>
                <Pressable style={[styles.primaryBtn, { marginTop: 40 }]} onPress={handleAddVaccine}>
                  <Text style={styles.primaryBtnText}>ENREGISTRER LE VACCIN</Text>
                </Pressable>
              </View>
            ) : (
              <View>
                <Text style={styles.label}>Type d'événement</Text>
                <View style={styles.importanceRow}>
                  {(['consultation', 'examen', 'hopital'] as const).map((type) => (
                    <Pressable key={type} onPress={() => setHType(type)} style={[styles.importanceBtn, hType === type && styles.importanceBtnActive]}>
                      <Text style={[styles.importanceBtnText, hType === type && styles.importanceBtnActiveText]}>{type === 'consultation' ? 'RDV' : type === 'examen' ? 'Examen' : 'Hôpital'}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.label}>Titre / Motif *</Text>
                <TextInput style={styles.input} placeholder="ex: Bilan de santé, Échographie..." value={hTitle} onChangeText={setHTitle} />
                <Text style={styles.label}>Médecin / Spécialiste</Text>
                <TextInput style={styles.input} placeholder="Nom du médecin" value={hMedecin} onChangeText={setHMedecin} />
                <Text style={styles.label}>Date</Text>
                <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={hDate} onChangeText={setHDate} />
                <Text style={styles.label}>Lieu</Text>
                <TextInput style={styles.input} placeholder="Clinique, Hôpital..." value={hLieu} onChangeText={setHLieu} />
                <Text style={styles.label}>Notes</Text>
                <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} placeholder="Observations..." multiline value={hNote} onChangeText={setHNote} />
                <Pressable style={[styles.primaryBtn, { marginTop: 40 }]} onPress={handleAddHealthRecord}>
                  <Text style={styles.primaryBtnText}>ENREGISTRER L'ÉVÉNEMENT</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={showAddDoseModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvelle Dose</Text>
            <Pressable onPress={() => setShowAddDoseModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            <Text style={styles.label}>Date d'administration</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={dDate} onChangeText={setDDate} />
            <Text style={styles.label}>Lieu / Centre</Text>
            <TextInput style={styles.input} placeholder="Nom du centre de santé" value={dLieu} onChangeText={setDLieu} />
            <Text style={styles.label}>Médecin / Infirmier</Text>
            <TextInput style={styles.input} placeholder="Nom du professionnel" value={dMedecin} onChangeText={setDMedecin} />
            <Text style={styles.label}>Numéro de lot</Text>
            <TextInput style={styles.input} placeholder="ex: BN1234..." value={dLot} onChangeText={setDLot} />
            <Text style={styles.label}>Réaction éventuelle</Text>
            <TextInput style={styles.input} placeholder="ex: Fièvre, douleur..." value={dReaction} onChangeText={setDReaction} />
            <Pressable style={[styles.primaryBtn, { marginTop: 40 }]} onPress={handleAddDose}>
              <Text style={styles.primaryBtnText}>VALIDER LA DOSE</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={showCroissanceModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvelle Mesure</Text>
            <Pressable onPress={() => setShowCroissanceModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            {(!selectedEnfant?.terme_naissance || !selectedEnfant?.taille_pere || !selectedEnfant?.taille_mere) && (
              <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 20 }}>
                <Text style={[styles.label, { marginTop: 0, color: '#8B5CF6' }]}>Informations de Naissance / Génétique</Text>
                {!selectedEnfant?.terme_naissance && (
                  <>
                    <Text style={styles.label}>Terme de naissance (SA)</Text>
                    <TextInput style={styles.input} placeholder="ex: 39" keyboardType="numeric" value={croissanceTerme} onChangeText={setCroissanceTerme} />
                  </>
                )}
                {!selectedEnfant?.taille_pere && (
                  <>
                    <Text style={styles.label}>Taille du père (cm)</Text>
                    <TextInput style={styles.input} placeholder="ex: 180" keyboardType="numeric" value={croissanceTaillePere} onChangeText={setCroissanceTaillePere} />
                  </>
                )}
                {!selectedEnfant?.taille_mere && (
                  <>
                    <Text style={styles.label}>Taille de la mère (cm)</Text>
                    <TextInput style={styles.input} placeholder="ex: 165" keyboardType="numeric" value={croissanceTailleMere} onChangeText={setCroissanceTailleMere} />
                  </>
                )}
              </View>
            )}

            <Text style={styles.label}>Date de consultation</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={croissanceDate} onChangeText={setCroissanceDate} />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Poids (kg)</Text>
                <TextInput style={styles.input} placeholder="ex: 14.5" keyboardType="numeric" value={croissancePoids} onChangeText={setCroissancePoids} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Taille (cm)</Text>
                <TextInput style={styles.input} placeholder="ex: 95" keyboardType="numeric" value={croissanceTaille} onChangeText={setCroissanceTaille} />
              </View>
            </View>

            {(calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437) < 24 && (
              <>
                <Text style={styles.label}>Périmètre Crânien (cm)</Text>
                <TextInput style={styles.input} placeholder="ex: 48" keyboardType="numeric" value={croissancePC} onChangeText={setCroissancePC} />
              </>
            )}

            {(calculateAgeInDays(selectedEnfant?.date_naissance || '') / 365.25) >= 8 && (
              <>
                <Text style={styles.label}>Stade de Tanner (1-5)</Text>
                <TextInput style={styles.input} placeholder="ex: 2" keyboardType="numeric" value={croissanceTanner} onChangeText={setCroissanceTanner} />
              </>
            )}

            {(() => {
              const newPoids = parseFloat(croissancePoids) || 0;
              const newTaille = parseFloat(croissanceTaille) || 0;
              const sexe = selectedEnfant?.sexe === 'Fille' ? 'Fille' : 'Garçon';
              const termeSA = selectedEnfant?.terme_naissance || 40;
              const heightVisits = allVisites.filter(v => v.taille > 0);
              const weightVisits = allVisites.filter(v => v.poids > 0);
              const ageCurrentMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;

              if (!newTaille && !newPoids) return null;

              // Z-scores for new entry
              const zNewTaille = newTaille > 0 ? calculateZScore(newTaille, ageCurrentMonths, sexe, 'taille', termeSA) : 0;
              const zNewPoids = newPoids > 0 ? calculateZScore(newPoids, ageCurrentMonths, sexe, 'poids', termeSA) : 0;

              // Previous visit metrics
              const prevHeightVisit = heightVisits[0];
              const prevWeightVisit = weightVisits[0];

              let vel = 0;
              let deltaZTaille = 0;
              let deltaZPoids = 0;
              let slope = 0;

              if (prevHeightVisit && newTaille > 0) {
                vel = calculateGrowthVelocity(newTaille, prevHeightVisit.taille, ageCurrentMonths, prevHeightVisit.age_jours / 30.437);
                const zPrev = calculateZScore(prevHeightVisit.taille, prevHeightVisit.age_jours / 30.437, sexe, 'taille', termeSA);
                deltaZTaille = parseFloat((zNewTaille - zPrev).toFixed(2));

                if (heightVisits.length >= 2) {
                  const zOlder = calculateZScore(heightVisits[1].taille, heightVisits[1].age_jours / 30.437, sexe, 'taille', termeSA);
                  slope = parseFloat((zNewTaille - zOlder).toFixed(2));
                }
              }
              if (prevWeightVisit && newPoids > 0) {
                const zPrev = calculateZScore(prevWeightVisit.poids, prevWeightVisit.age_jours / 30.437, sexe, 'poids', termeSA);
                deltaZPoids = parseFloat((zNewPoids - zPrev).toFixed(2));
              }

              return (
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 20, padding: 16, marginTop: 24, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#8B5CF6', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Calculs automatiques</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {newTaille > 0 && (
                      <View style={{ flex: 1, minWidth: 80, backgroundColor: '#FFF', padding: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}>
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>v-croissance</Text>
                        <Text style={{ fontSize: 16, fontWeight: '900', color: vel < 4 ? '#EF4444' : '#10B981', marginTop: 4 }}>{vel} cm/an</Text>
                      </View>
                    )}
                    {newTaille > 0 && (
                      <View style={{ flex: 1, minWidth: 80, backgroundColor: '#FFF', padding: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}>
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>Pente (Slope)</Text>
                        <Text style={{ fontSize: 16, fontWeight: '900', color: slope < 0 ? '#EF4444' : '#0F172A', marginTop: 4 }}>{slope > 0 ? `+${slope}` : slope}</Text>
                      </View>
                    )}
                    {newTaille > 0 && (
                      <View style={{ flex: 1, minWidth: 80, backgroundColor: '#FFF', padding: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}>
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>ΔZ Taille</Text>
                        <Text style={{ fontSize: 16, fontWeight: '900', color: deltaZTaille < -0.67 ? '#EF4444' : '#10B981', marginTop: 4 }}>{deltaZTaille > 0 ? `+${deltaZTaille}` : deltaZTaille}</Text>
                      </View>
                    )}
                    {newPoids > 0 && (
                      <View style={{ flex: 1, minWidth: 80, backgroundColor: '#FFF', padding: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}>
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>ΔZ Poids</Text>
                        <Text style={{ fontSize: 16, fontWeight: '900', color: deltaZPoids < -0.67 ? '#EF4444' : '#10B981', marginTop: 4 }}>{deltaZPoids > 0 ? `+${deltaZPoids}` : deltaZPoids}</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })()}

            <Pressable style={[styles.primaryBtn, { marginTop: 24, backgroundColor: '#8B5CF6' }]} onPress={handleSaveCroissance}>
              <Text style={styles.primaryBtnText}>ENREGISTRER LA MESURE</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={showAddEnfantModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{isEditingEnfant ? 'Modifier le profil' : 'Nouvel Enfant'}</Text>
            <Pressable onPress={() => {
              setShowAddEnfantModal(false);
              setIsEditingEnfant(false);
              setEditingEnfantId(null);
            }} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            <Text style={styles.label}>Nom et Prénom de l'enfant *</Text>
            <TextInput style={styles.input} placeholder="ex: Koffi Emmanuel, Traoré Fatoumata..." value={enfantName} onChangeText={setEnfantName} />

            {!isEditingEnfant && (
              <>
                <Text style={[styles.label, { color: '#8B5CF6' }]}>Récupérer un programme (ID)</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <TextInput
                    style={[styles.input, { flex: 1, borderColor: '#DDD6FE', backgroundColor: '#F5F3FF' }]}
                    placeholder="ex: ABC12"
                    value={enfantSearchCode}
                    onChangeText={(val) => setEnfantSearchCode(val.toUpperCase())}
                    maxLength={5}
                  />
                  <Pressable
                    style={{
                      backgroundColor: '#8B5CF6',
                      paddingHorizontal: 16,
                      height: 56,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      shadowColor: '#8B5CF6',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.2,
                      shadowRadius: 8,
                      elevation: 4
                    }}
                    onPress={handleRecoverEnfant}
                  >
                    <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>RÉCUPÉRER</Text>
                  </Pressable>
                </View>
                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, fontStyle: 'italic' }}>
                  Laissez vide pour créer un nouveau programme.
                </Text>
              </>
            )}
            <Text style={styles.label}>Date de naissance *</Text>
            <Pressable
              onPress={() => setShowDatePicker(true)}
              style={[styles.input, { justifyContent: 'center' }]}
            >
              <Text style={{ color: enfantDob ? '#1E293B' : '#94A3B8', fontWeight: '600' }}>
                {enfantDob ? formatDate(enfantDob) : 'Choisir une date'}
              </Text>
              <Ionicons name="calendar" size={20} color="#8B5CF6" style={{ position: 'absolute', right: 16 }} />
            </Pressable>

            {showDatePicker && (
              <DateTimePicker
                value={enfantDob ? new Date(enfantDob) : new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={new Date()}
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (date) {
                    setEnfantDob(date.toISOString().split('T')[0]);
                  }
                }}
              />
            )}

            <Text style={styles.label}>Poids à la naissance (kg)</Text>
            <TextInput style={styles.input} placeholder="ex: 3.5" value={enfantPoids} onChangeText={setEnfantPoids} keyboardType="numeric" />

            <Text style={styles.label}>Antécédents majeurs</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {['Prématurité', 'Drépanocytose', 'Aucun'].map((ant) => (
                <Pressable
                  key={ant}
                  onPress={() => toggleAntecedent(ant)}
                  style={[
                    styles.tagBtn,
                    selectedAntecedents.includes(ant) && styles.tagBtnActive
                  ]}
                >
                  <Text style={[
                    styles.tagBtnText,
                    selectedAntecedents.includes(ant) && styles.tagBtnActiveText
                  ]}>{ant}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Sexe</Text>
            <View style={styles.importanceRow}>
              {(['Garçon', 'Fille'] as const).map((s) => (
                <Pressable key={s} onPress={() => setEnfantSexe(s)} style={[styles.importanceBtn, enfantSexe === s && styles.importanceBtnActive, enfantSexe === s && { backgroundColor: s === 'Fille' ? '#FCE7F3' : '#DBEAFE' }]}>
                  <Ionicons name={s === 'Fille' ? 'female' : 'male'} size={16} color={enfantSexe === s ? (s === 'Fille' ? '#EC4899' : '#3B82F6') : '#64748B'} />
                  <Text style={[styles.importanceBtnText, enfantSexe === s && { color: s === 'Fille' ? '#EC4899' : '#3B82F6' }]}>{s}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={[styles.primaryBtn, { marginTop: 40, backgroundColor: '#8B5CF6' }]} onPress={handleAddEnfant}>
              <Text style={styles.primaryBtnText}>AJOUTER L'ENFANT</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={showHistoryModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Historique des mesures</Text>
            <Pressable onPress={() => setShowHistoryModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            {allVisites.length === 0 ? (
              <View style={{ alignItems: 'center', marginTop: 40 }}>
                <Ionicons name="calendar-outline" size={64} color="#E2E8F0" />
                <Text style={{ color: '#64748B', marginTop: 16, fontSize: 15 }}>Aucune mesure enregistrée pour le moment.</Text>
              </View>
            ) : (
              allVisites.map((v, idx) => (
                <View key={v.id || idx} style={{ backgroundColor: '#F8FAFC', padding: 20, borderRadius: 24, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#8B5CF6' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                    <Text style={{ fontWeight: '900', color: '#0F172A' }}>{formatDate(v.date_visite)}</Text>
                    <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '700' }}>{Math.round(v.age_jours / 30.437)} mois</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 20 }}>
                    <View>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>POIDS</Text>
                      <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>{v.poids} kg</Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>TAILLE</Text>
                      <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>{v.taille} cm</Text>
                    </View>
                    {v.pc ? (
                      <View>
                        <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>P.C.</Text>
                        <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>{v.pc} cm</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Clinical Exam Modal (Physical) */}
      <Modal visible={showPhysicalExamModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Examen Physique</Text>
            <Pressable onPress={() => { setShowPhysicalExamModal(false); setCurrentPhysicalExam({}); setCurrentPhysicalAdvice([]); }} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            {(() => {
              const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;
              const config = PHYSICAL_EXAM_CONFIGS.find(c => ageMonths >= c.minAgeMonths && ageMonths < c.maxAgeMonths);
              if (!config) return <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 20 }}>Aucun programme spécifique pour cet âge.</Text>;

              return (
                <View>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: '#8B5CF6', marginBottom: 20 }}>{config.label}</Text>
                  {config.sections.map((section, sIdx) => (
                    <View key={sIdx} style={{ marginBottom: 24 }}>
                      {section.title && <Text style={{ fontSize: 13, fontWeight: '800', color: '#94A3B8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>{section.title}</Text>}
                      {section.fields.map((field) => (
                        <View key={field.id} style={{ marginBottom: 16 }}>
                          <Text style={styles.label}>{field.label}</Text>
                          {field.type === 'checkbox-group' ? (
                            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                              {field.options.map(opt => (
                                <Pressable
                                  key={opt}
                                  onPress={() => setCurrentPhysicalExam(prev => ({ ...prev, [field.label]: opt }))}
                                  style={{
                                    flex: 1, padding: 12, borderRadius: 12, borderWidth: 1,
                                    borderColor: currentPhysicalExam[field.label] === opt ? '#8B5CF6' : '#E2E8F0',
                                    backgroundColor: currentPhysicalExam[field.label] === opt ? '#F5F3FF' : '#FFF',
                                    alignItems: 'center'
                                  }}
                                >
                                  <Text style={{ fontWeight: '700', color: currentPhysicalExam[field.label] === opt ? '#8B5CF6' : '#64748B' }}>{opt}</Text>
                                </Pressable>
                              ))}
                            </View>
                          ) : (
                            <TextInput
                              style={styles.input}
                              value={currentPhysicalExam[field.label] || ''}
                              onChangeText={(t) => setCurrentPhysicalExam(prev => ({ ...prev, [field.label]: t }))}
                              placeholder="..."
                            />
                          )}
                        </View>
                      ))}
                    </View>
                  ))}

                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#94A3B8', marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 }}>Conseils à cocher</Text>
                  {config.advice.map(adv => (
                    <Pressable
                      key={adv}
                      onPress={() => {
                        setCurrentPhysicalAdvice(prev => prev.includes(adv) ? prev.filter(a => a !== adv) : [...prev, adv]);
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12 }}
                    >
                      <Ionicons
                        name={currentPhysicalAdvice.includes(adv) ? "checkbox" : "square-outline"}
                        size={22} color={currentPhysicalAdvice.includes(adv) ? "#10B981" : "#CBD5E1"}
                      />
                      <Text style={{ marginLeft: 12, color: '#1E293B', fontWeight: '600', fontSize: 14 }}>{adv}</Text>
                    </Pressable>
                  ))}

                  <Pressable style={[styles.primaryBtn, { marginTop: 40, backgroundColor: '#8B5CF6' }]} onPress={handleSavePhysicalExam}>
                    <Text style={styles.primaryBtnText}>ENREGISTRER L'EXAMEN</Text>
                  </Pressable>
                </View>
              );
            })()}
          </ScrollView>
        </View>
      </Modal>

      {/* Clinical Exam Modal (Development) */}
      <Modal visible={showDevelopmentExamModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Dév. & Santé Mentale</Text>
            <Pressable onPress={() => { setShowDevelopmentExamModal(false); setCurrentDevelopmentExam({}); setCurrentDevelopmentAdvice([]); }} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            {(() => {
              const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;
              const config = DEVELOPMENT_EXAM_CONFIGS.find(c => ageMonths >= c.minAgeMonths && ageMonths < c.maxAgeMonths);
              if (!config) return <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 20 }}>Aucun programme spécifique pour cet âge.</Text>;

              return (
                <View>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: '#8B5CF6', marginBottom: 20 }}>{config.label}</Text>
                  {config.sections.map((section, sIdx) => (
                    <View key={sIdx} style={{ marginBottom: 24 }}>
                      {section.title && <Text style={{ fontSize: 13, fontWeight: '800', color: '#94A3B8', marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 }}>{section.title}</Text>}
                      {section.fields.map((field) => (
                        <View key={field.id} style={{ marginBottom: 16 }}>
                          <Text style={styles.label}>{field.label}</Text>
                          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                            {field.options.map(opt => (
                              <Pressable
                                key={opt}
                                onPress={() => setCurrentDevelopmentExam(prev => ({ ...prev, [field.label]: opt }))}
                                style={{
                                  flex: 1, padding: 8, borderRadius: 10, borderWidth: 1,
                                  borderColor: currentDevelopmentExam[field.label] === opt ? '#8B5CF6' : '#E2E8F0',
                                  backgroundColor: currentDevelopmentExam[field.label] === opt ? '#F5F3FF' : '#FFF',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                              >
                                <Text style={{ fontSize: 10, fontWeight: '700', color: currentDevelopmentExam[field.label] === opt ? '#8B5CF6' : '#64748B', textAlign: 'center' }}>{opt}</Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      ))}
                    </View>
                  ))}

                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#94A3B8', marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 }}>Conseils à cocher</Text>
                  {config.advice.map(adv => (
                    <Pressable
                      key={adv}
                      onPress={() => {
                        setCurrentDevelopmentAdvice(prev => prev.includes(adv) ? prev.filter(a => a !== adv) : [...prev, adv]);
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12 }}
                    >
                      <Ionicons
                        name={currentDevelopmentAdvice.includes(adv) ? "checkbox" : "square-outline"}
                        size={22} color={currentDevelopmentAdvice.includes(adv) ? "#10B981" : "#CBD5E1"}
                      />
                      <Text style={{ marginLeft: 12, color: '#1E293B', fontWeight: '600', fontSize: 14 }}>{adv}</Text>
                    </Pressable>
                  ))}

                  <Pressable style={[styles.primaryBtn, { marginTop: 40, backgroundColor: '#8B5CF6' }]} onPress={handleSaveDevelopmentExam}>
                    <Text style={styles.primaryBtnText}>ENREGISTRER L'EXAMEN</Text>
                  </Pressable>
                </View>
              );
            })()}
          </ScrollView>
        </View>
      </Modal>
      {/* Vital Signs Modal */}
      <Modal visible={showVitalSignsModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Signes Vitaux</Text>
            <Pressable onPress={() => setShowVitalSignsModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            <Text style={styles.label}>Température (°C)</Text>
            <TextInput
              style={styles.input}
              placeholder="ex: 37.2"
              keyboardType="numeric"
              value={vitalTemp}
              onChangeText={setVitalTemp}
            />

            <Text style={styles.label}>Fréquence Cardiaque (bpm)</Text>
            <TextInput
              style={styles.input}
              placeholder="ex: 80"
              keyboardType="numeric"
              value={vitalFreq}
              onChangeText={setVitalFreq}
            />

            <Text style={styles.label}>Tension Artérielle (mmHg)</Text>
            <TextInput
              style={styles.input}
              placeholder="ex: 110/70"
              value={vitalTA}
              onChangeText={setVitalTA}
            />

            <Text style={styles.label}>Glycémie (g/L)</Text>
            <TextInput
              style={styles.input}
              placeholder="ex: 0.95"
              keyboardType="numeric"
              value={vitalGly}
              onChangeText={setVitalGly}
            />

            <Pressable
              style={[styles.primaryBtn, { marginTop: 40, backgroundColor: '#EF4444' }]}
              onPress={handleSaveVitalSigns}
            >
              <Text style={styles.primaryBtnText}>ENREGISTRER LES CONSTANTES</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Vital History Modal */}
      <Modal visible={showVitalHistoryModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Historique des Constantes</Text>
            <Pressable onPress={() => setShowVitalHistoryModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            {allVisites
              .filter(v => v.temperature || v.frequence_cardiaque || v.tension_arterielle || v.glycemie)
              .slice(0, 5)
              .map((visite, idx) => (
                <View key={visite.id || idx} style={{ backgroundColor: '#FFF', padding: 16, borderRadius: 20, marginBottom: 15, borderWidth: 1, borderColor: '#F1F5F9' }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#64748B', marginBottom: 12 }}>
                    Visite du {displayFormatDate(visite.date_visite)}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <View style={{ backgroundColor: '#FEF2F2', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#EF4444' }}>T°: {visite.temperature || '--'}°C</Text>
                    </View>
                    <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#3B82F6' }}>FC: {visite.frequence_cardiaque || '--'} bpm</Text>
                    </View>
                    <View style={{ backgroundColor: '#F0FDF4', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#10B981' }}>TA: {visite.tension_arterielle || '--'}</Text>
                    </View>
                    <View style={{ backgroundColor: '#FFFBEB', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#F59E0B' }}>Gly: {visite.glycemie || '--'}</Text>
                    </View>
                  </View>
                </View>
              ))}
            {allVisites.filter(v => v.temperature || v.frequence_cardiaque || v.tension_arterielle || v.glycemie).length === 0 && (
              <Text style={{ textAlign: 'center', color: '#64748B', marginTop: 40 }}>Aucune donnée historique trouvée.</Text>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Nutrition Exam Modal */}
      <Modal visible={showNutritionExamModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nutrition et Hygiène</Text>
            <Pressable onPress={() => { setShowNutritionExamModal(false); setCurrentNutritionExam({}); setCurrentNutritionAdvice([]); }} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            {(() => {
              const ageMonths = calculateAgeInDays(selectedEnfant?.date_naissance || '') / 30.437;
              const config = NUTRITION_EXAM_CONFIGS.find(c => ageMonths >= c.minAgeMonths && ageMonths < c.maxAgeMonths);
              if (!config) return <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 20 }}>Aucun programme spécifique pour cet âge.</Text>;

              return (
                <View>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: '#F59E0B', marginBottom: 20 }}>{config.label}</Text>
                  {config.sections.map((section, sIdx) => (
                    <View key={sIdx} style={{ marginBottom: 24 }}>
                      {section.title && <Text style={{ fontSize: 13, fontWeight: '800', color: '#94A3B8', marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 }}>{section.title}</Text>}
                      {section.fields.map((field) => (
                        <View key={field.id} style={{ marginBottom: 16 }}>
                          <Text style={styles.label}>{field.label}</Text>
                          {field.type === 'checkbox-group' ? (
                            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                              {field.options.map(opt => (
                                <Pressable
                                  key={opt}
                                  onPress={() => {
                                    const current = currentNutritionExam[field.label] || [];
                                    const next = current.includes(opt) ? current.filter((o: string) => o !== opt) : [...current, opt];
                                    setCurrentNutritionExam(prev => ({ ...prev, [field.label]: next }));
                                  }}
                                  style={{
                                    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
                                    borderColor: (currentNutritionExam[field.label] || []).includes(opt) ? '#F59E0B' : '#E2E8F0',
                                    backgroundColor: (currentNutritionExam[field.label] || []).includes(opt) ? '#FFFBEB' : '#FFF',
                                  }}
                                >
                                  <Text style={{ fontSize: 12, fontWeight: '700', color: (currentNutritionExam[field.label] || []).includes(opt) ? '#F59E0B' : '#64748B' }}>{opt}</Text>
                                </Pressable>
                              ))}
                            </View>
                          ) : (field.type as string) === 'radio-group' ? (
                            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                              {field.options.map(opt => (
                                <Pressable
                                  key={opt}
                                  onPress={() => setCurrentNutritionExam(prev => ({ ...prev, [field.label]: opt }))}
                                  style={{
                                    flex: 1, padding: 10, borderRadius: 10, borderWidth: 1,
                                    borderColor: currentNutritionExam[field.label] === opt ? '#F59E0B' : '#E2E8F0',
                                    backgroundColor: currentNutritionExam[field.label] === opt ? '#FFFBEB' : '#FFF',
                                    alignItems: 'center'
                                  }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: '700', color: currentNutritionExam[field.label] === opt ? '#F59E0B' : '#64748B' }}>{opt}</Text>
                                </Pressable>
                              ))}
                            </View>
                          ) : (
                            <TextInput
                              style={styles.input}
                              value={currentNutritionExam[field.label] || ''}
                              onChangeText={(t) => setCurrentNutritionExam(prev => ({ ...prev, [field.label]: t }))}
                              placeholder="..."
                              keyboardType={field.label.toLowerCase().includes('quantité') || field.label.toLowerCase().includes('durée') ? 'numeric' : 'default'}
                            />
                          )}
                        </View>
                      ))}
                    </View>
                  ))}

                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#94A3B8', marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 }}>Conseils / Check-list</Text>
                  {config.advice.map(adv => (
                    <Pressable
                      key={adv}
                      onPress={() => {
                        setCurrentNutritionAdvice(prev => prev.includes(adv) ? prev.filter(a => a !== adv) : [...prev, adv]);
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12 }}
                    >
                      <Ionicons
                        name={currentNutritionAdvice.includes(adv) ? "checkbox" : "square-outline"}
                        size={22} color={currentNutritionAdvice.includes(adv) ? "#F59E0B" : "#CBD5E1"}
                      />
                      <Text style={{ marginLeft: 12, color: '#1E293B', fontWeight: '600', fontSize: 14 }}>{adv}</Text>
                    </Pressable>
                  ))}

                  <Pressable style={[styles.primaryBtn, { marginTop: 40, backgroundColor: '#F59E0B' }]} onPress={handleSaveNutritionExam}>
                    <Text style={styles.primaryBtnText}>ENREGISTRER LES DONNÉES</Text>
                  </Pressable>
                </View>
              );
            })()}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

export default VaccinScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 10 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
  addButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },

  medicalModeSelector: {
    flexDirection: 'row',
    marginHorizontal: 24,
    padding: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    borderRadius: 12,
  },
  modeBtnActive: {
    backgroundColor: '#0F172A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  modeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  modeBtnActiveText: {
    color: '#FFF',
  },

  immunityCard: {
    marginHorizontal: 24,
    marginTop: 10,
    marginBottom: 25,
    borderRadius: 32,
    padding: 24,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  immunityHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  immunityLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  immunityValue: { color: '#FFF', fontSize: 28, fontWeight: '900', marginTop: 4 },
  immunityIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  immunityStats: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 20, padding: 16 },
  statNum: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  statText: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600' },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 20 },

  tabsContainer: { flexDirection: 'row', paddingHorizontal: 24, marginBottom: 20, gap: 12 },
  tab: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 16, backgroundColor: '#F1F5F9' },
  tabActive: { backgroundColor: '#8B5CF6' },
  tabText: { fontWeight: '700', color: '#64748B', fontSize: 13 },
  tabTextActive: { color: '#FFF' },

  listContainer: { paddingHorizontal: 24 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 3,
  },
  vaccineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 3,
  },
  cardIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  cardContent: { flex: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  cardDesc: { fontSize: 13, color: '#64748B', marginTop: 4, marginBottom: 10, lineHeight: 18 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardDate: { fontSize: 12, fontWeight: '700', color: '#334155' },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  badgeText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },

  emptyState: { alignItems: 'center', marginTop: 40, padding: 20 },
  emptyText: { color: '#94A3B8', marginTop: 12, fontWeight: '600' },

  modalContainer: { flex: 1, backgroundColor: '#FFF' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  closeBtn: { padding: 4 },
  sectionHeader: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginBottom: 20 },
  doseRow: { flexDirection: 'row', marginBottom: 28, position: 'relative' },
  doseLine: { position: 'absolute', left: 7, top: 20, bottom: -28, width: 2, backgroundColor: '#F1F5F9' },
  doseDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#10B981', marginRight: 16, borderWidth: 3, borderColor: '#DCFCE7', zIndex: 1 },
  doseContent: { flex: 1, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 16 },
  doseTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  doseDate: { fontSize: 13, color: '#64748B', fontWeight: '600', marginTop: 3 },
  doseDetails: { fontSize: 12, color: '#94A3B8', marginTop: 6, fontWeight: '500' },

  recordTag: {
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    color: '#8B5CF6',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  doctorName: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: '#0F172A',
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Form Styles
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginTop: 20,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '600',
  },
  importanceRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },
  importanceBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  importanceBtnActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#F5F3FF',
  },
  importanceBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  importanceBtnActiveText: {
    color: '#8B5CF6',
  },

  // Dashboard Child Styles
  childHero: {
    padding: 18,
    borderRadius: 24,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8,
  },
  childHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  childHeroName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: -0.5,
  },
  childHeroAge: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
    marginTop: 4,
  },
  scoreCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  scoreVal: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFF',
  },
  scoreMax: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: -2,
    fontWeight: '700',
  },
  ipeContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    borderRadius: 20,
  },
  ipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ipeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0.5,
  },
  ipeStatus: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFF',
  },
  ipeBarBg: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  ipeBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  scoreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  scoreCard: {
    width: '48%',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    alignItems: 'center',
  },
  scoreCardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 8,
  },
  scoreCardVal: {
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  dashboardSectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  alertBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
  },
  alertList: {
    gap: 12,
    marginBottom: 24,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 20,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    gap: 12,
  },
  alertTextContent: {
    flex: 1,
  },
  alertMsg: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  alertTime: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  emptyAlert: {
    backgroundColor: '#F0FDF4',
    padding: 24,
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  emptyAlertText: {
    marginTop: 12,
    fontSize: 14,
    color: '#15803D',
    fontWeight: '600',
    textAlign: 'center',
  },
  programList: {
    marginBottom: 24,
  },
  programPlaceholder: {
    backgroundColor: '#F8FAFC',
    padding: 24,
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  programPlaceholderText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginVertical: 12,
    lineHeight: 20,
  },
  viewCalendrierBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  viewCalendrierBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8B5CF6',
  },
  recCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    gap: 16,
  },
  recIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },
  recDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  recAge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  recCheck: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardActions: {
    marginTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    padding: 18,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
  tagBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  tagBtnActive: {
    backgroundColor: '#F5F3FF',
    borderColor: '#8B5CF6',
  },
  tagBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  tagBtnActiveText: {
    color: '#8B5CF6',
  },
  // Timeline Styles
  timelineStep: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  timelineLine: {
    position: 'absolute',
    left: 11,
    top: 24,
    bottom: 0,
    width: 2,
    backgroundColor: '#E2E8F0',
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 6,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
    paddingLeft: 20,
    paddingBottom: 32,
  },
  timelineMilestone: {
    fontSize: 14,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timelineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 14,
    borderRadius: 18,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  timelineCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  timelineCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },
  timelineCardDesc: {
    fontSize: 12,
    color: '#94A3B8',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '900',
  },
  // Pediatric Modules Styles
  moduleCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
  },
  moduleTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 15,
    marginHorizontal: 4,
  },
  metricVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  metricLab: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 15,
    alignSelf: 'flex-start',
    gap: 6,
  },
  trendText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },
  skillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  skillCategory: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  skillQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginTop: 2,
  },
  statusTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusTagText: {
    fontSize: 10,
    fontWeight: '900',
  },
  pediatreNote: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginTop: 15,
    gap: 10,
  },
  pediatreNoteText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  feedingTag: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  feedingTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D97706',
  },
  pevModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  pevModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: '90%',
    padding: 24,
  },
  pevModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  pevModalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  pevModalSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  pevCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pevFormGroup: {
    marginBottom: 20,
  },
  pevDatePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
  },
  pevDatePickerText: {
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '600',
  },
  pevSubmitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    padding: 16,
    borderRadius: 16,
    marginTop: 10,
    marginBottom: 40,
  },
  pevSubmitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
