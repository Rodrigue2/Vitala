import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Dimensions,
  SafeAreaView, TextInput, Modal, Alert, Platform,
  KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  saveCycleEntry,
  getLatestCycleEntry,
  savePregnancyEntry,
  getLatestPregnancyEntry,
  saveDailyPregnancyLog,
  getDailyPregnancyLogs,
  saveDailyCycleLog,
  getDailyCycleLogs,
  saveRendezVous,
  getRendezVousByDossier,
  getActiveDossierCode,
  updateMedicalProfile
} from '../services/database';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BlurView } from 'expo-blur';
import { useOverlay } from '../context/OverlayContext';


const { width } = Dimensions.get('window');

// Données du programme de grossesse Vitalia
const VITALIA_WEEKLY_PROGRAM = [
  {
    range: [1, 4],
    title: "SEMAINES 1–4",
    subtitle: "(Début – souvent on ne sait même pas encore qu’on est enceinte)",
    whatHappens: ["Fécondation", "Implantation", "Retard des règles", "Fatigue légère possible"],
    program: ["Commencer acide folique (400 µg/jour)", "Éviter alcool / tabac", "Noter date des dernières règles", "Faire test de grossesse si retard"],
    objective: "Confirmer la grossesse."
  },
  {
    range: [5, 8],
    title: "SEMAINES 5–8",
    subtitle: "(Premier trimestre – phase fragile)",
    symptomes: ["Nausées", "Fatigue", "Seins sensibles", "Somnolence"],
    program: ["Première consultation prénatale", "Bilan sanguin initial (groupe sanguin, NFS, VIH, hépatite B, glycémie…)", "Échographie de datation", "Hydratation + alimentation fractionnée"],
    objective: "Confirmer que la grossesse évolue bien."
  },
  {
    range: [9, 12],
    title: "SEMAINES 9–12",
    whatHappens: ["Formation des organes", "Diminution progressive des nausées (parfois)"],
    program: ["Dépistage trisomie (si proposé)", "Contrôle tension artérielle", "Surveillance poids", "Activité physique douce (marche 20–30 min/jour)"],
    objective: "Sécuriser le premier trimestre."
  },
  {
    range: [13, 16],
    title: "SEMAINES 13–16",
    subtitle: "DEUXIÈME TRIMESTRE (Période la plus confortable)",
    whatHappens: ["Énergie qui revient", "Annonce du sexe possible"],
    program: ["Continuer vitamines", "Suivi mensuel"],
  },
  {
    range: [17, 20],
    title: "SEMAINES 17–20",
    important: "Échographie morphologique (clé)",
    program: ["Vérifier développement du bébé", "Dépister malformations", "Surveiller tension", "Surveiller prise de poids"],
  },
  {
    range: [21, 24],
    title: "SEMAINES 21–24",
    whatHappens: ["Bébé commence à bouger"],
    program: ["Test de diabète gestationnel (entre 24–28 semaines)", "Continuer alimentation équilibrée", "Surveillance œdèmes"],
  },
  {
    range: [25, 27],
    title: "SEMAINES 25–27",
    program: ["Surveillance tension", "Prévention anémie (fer si besoin)", "Commencer à penser au plan d’accouchement"],
  },
  {
    range: [28, 32],
    title: "SEMAINES 28–32",
    subtitle: "TROISIÈME TRIMESTRE (Préparation à l’accouchement)",
    program: ["Surveillance mouvements du bébé", "Contrôle croissance", "Vaccin antitétanique (selon pays)", "Préparation psychologique"],
  },
  {
    range: [33, 36],
    title: "SEMAINES 33–36",
    program: ["Consultation toutes les 2 semaines", "Vérification position du bébé", "Préparer valise maternité"],
  },
  {
    range: [37, 40],
    title: "SEMAINES 37–40",
    important: "Bébé à terme",
    program: ["Consultation chaque semaine", "Surveillance tension", "Surveillance liquide amniotique", "Surveillance contractions"],
  }
];

const EMERGENCY_SIGNS = [
  "Saignement",
  "Douleur abdominale intense",
  "Fièvre",
  "Perte de liquide",
  "Diminution mouvements bébé (après 28 SA)"
];

export default function GrossesseScreen() {
  const navigation = useNavigation<any>();
  const { showQuickNav } = useOverlay();

  // Etat
  const [week, setWeek] = useState<number>(18);
  const [day, setDay] = useState<number>(3);
  const [weight, setWeight] = useState<number>(64.5);
  const [checklist, setChecklist] = useState<Array<{ id: string; label: string; completed: boolean; desc: string }>>([
    { id: 'h1', label: 'Hydratation (2L)', completed: true, desc: 'Essentiel pour le liquide amniotique' },
    { id: 'v1', label: 'Vitamines prénatales', completed: false, desc: 'Fer et acide folique recommandés' },
  ]);
  const [appointments, setAppointments] = useState<Array<{ id: number; date: string; note: string }>>([
    { id: 1, date: '2025-11-03 10:00', note: 'Contrôle trimestriel' },
    { id: 2, date: '2025-10-20 09:00', note: 'Échographie T2' },
  ]);

  // States pour les nouveaux éléments
  const [isAddingChecklistItem, setIsAddingChecklistItem] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');

  const [isAddingAppt, setIsAddingAppt] = useState(false);
  const [newApptDate, setNewApptDate] = useState('');
  const [newApptNote, setNewApptNote] = useState('');

  // Dual Mode / Conversational State
  const [activeMode, setActiveMode] = useState<'pregnancy' | 'cycle' | 'none'>('none');
  const [setupStep, setSetupStep] = useState(0);
  const [tempGoal, setTempGoal] = useState<'pregnancy' | 'cycle' | 'none'>('none');
  const [showProgram, setShowProgram] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pregInputMode, setPregInputMode] = useState<'week' | 'date'>('week');

  // BMI Modal States
  const [isBmiModalVisible, setIsBmiModalVisible] = useState(false);
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');

  // Cycle States
  const [lastPeriod, setLastPeriod] = useState<Date>(new Date());
  const [cycleDays, setCycleDays] = useState(28);
  const [cycleSymptoms, setCycleSymptoms] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeMode !== 'none') {
      saveData();
    }
  }, [activeMode, lastPeriod, cycleDays]);

  const loadData = async () => {
    try {
      const savedMode = await AsyncStorage.getItem('vitala_grossesse_mode');
      if (savedMode) setActiveMode(savedMode as any);

      const codeDossier = await getActiveDossierCode();
      if (!codeDossier) {
        setIsLoading(false);
        return;
      }

      const todayStr = new Date().toISOString().split('T')[0];

      if (savedMode === 'cycle') {
        // ── Mode Cycle : charger uniquement les données cycle ──
        const latestCycle = await getLatestCycleEntry();
        if (latestCycle) {
          setLastPeriod(new Date(latestCycle.date_debut));
          setCycleDays(latestCycle.duree_cycle);
        }

        const dailyCycleLogs = await getDailyCycleLogs();
        const todayCycleLog = dailyCycleLogs.find(l => l.date_jour === todayStr);
        if (todayCycleLog?.symptomes) setCycleSymptoms(todayCycleLog.symptomes);

      } else if (savedMode === 'pregnancy') {
        // ── Mode Grossesse : charger uniquement les données grossesse ──
        const latestPreg = await getLatestPregnancyEntry();
        if (latestPreg && latestPreg.ddr) {
          setLastPeriod(new Date(latestPreg.ddr));
          if (latestPreg.poids_initial) setWeight(latestPreg.poids_initial);

          // Recalculer les semaines depuis le DDR sauvegardé
          const diff = Date.now() - new Date(latestPreg.ddr).getTime();
          const weeks = Math.floor(diff / (1000 * 60 * 60 * 24 * 7));
          if (weeks >= 0 && weeks <= 42) setWeek(weeks);
        }

        // Logs quotidiens grossesse
        const dailyPregLogs = await getDailyPregnancyLogs();
        const todayPregLog = dailyPregLogs.find(l => l.date_jour === todayStr);
        if (todayPregLog) {
          if (todayPregLog.checklist) setChecklist(todayPregLog.checklist);
        }

        // Privilégier le poids du profil global récent (Single Source Of Truth)
        try {
          const savedProfile = await AsyncStorage.getItem('user_profile_local');
          if (savedProfile) {
            const data = JSON.parse(savedProfile);
            if (data && data.poids) {
              setWeight(data.poids);
            } else if (todayPregLog && todayPregLog.poids) {
              setWeight(todayPregLog.poids);
            }
          } else if (todayPregLog && todayPregLog.poids) {
            setWeight(todayPregLog.poids);
          }
        } catch (e) {
          if (todayPregLog && todayPregLog.poids) setWeight(todayPregLog.poids);
        }

      }

      // Rendez-vous : toujours charger quel que soit le mode
      const rdv = await getRendezVousByDossier(codeDossier);
      if (rdv.length > 0) {
        setAppointments(rdv.map(r => ({
          id: r.id!,
          date: r.date_heure,
          note: r.motif || 'Rendez-vous',
          statut: r.statut
        })));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const saveData = async () => {
    try {
      await AsyncStorage.setItem('vitala_grossesse_mode', activeMode);

      if (activeMode === 'cycle') {
        await saveCycleEntry({
          date_debut: lastPeriod.toISOString(),
          duree_cycle: cycleDays,
          duree_regles: 5
        });
      } else if (activeMode === 'pregnancy') {
        await savePregnancyEntry({
          ddr: lastPeriod.toISOString(),
          poids_initial: weight
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Cycle Logic
  const cycleInfo = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(lastPeriod);
    start.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    let currentDay = (diffDays % cycleDays) + 1;
    if (currentDay <= 0) currentDay = cycleDays + currentDay;

    const peakDayOfCycle = Math.max(1, cycleDays - 14);

    let phase = 'Phase Folliculaire';
    let status = 'Fertilité faible';
    let color = '#7C3AED';
    let icon = 'leaf-outline';

    if (currentDay <= 5) {
      phase = 'Règles';
      status = 'Menstruation';
      color = '#EF4444';
      icon = 'water';
    } else if (currentDay >= (peakDayOfCycle - 5) && currentDay <= (peakDayOfCycle + 1)) {
      phase = 'Ovulation';
      status = 'Fenêtre fertile';
      color = '#DB2777';
      icon = 'heart';
    } else if (currentDay > (peakDayOfCycle + 1)) {
      phase = 'Phase Lutéale';
      status = 'Fertilité faible';
      color = '#F59E0B';
      icon = 'sunny-outline';
    }

    const nextPeriod = new Date(start);
    nextPeriod.setDate(start.getDate() + cycleDays);
    while (nextPeriod <= today) {
      nextPeriod.setDate(nextPeriod.getDate() + cycleDays);
    }

    // Calcul exact de la fenêtre de fertilité
    const currentCycleStart = new Date(nextPeriod);
    currentCycleStart.setDate(currentCycleStart.getDate() - cycleDays);

    const peakDate = new Date(currentCycleStart);
    peakDate.setDate(currentCycleStart.getDate() + peakDayOfCycle - 1);

    const fertStart = new Date(peakDate);
    fertStart.setDate(peakDate.getDate() - 5);

    const fertEnd = new Date(peakDate);
    fertEnd.setDate(peakDate.getDate() + 1);

    const fertilityStart = fertStart.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    const fertilityEnd = fertEnd.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    const peakDay = peakDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

    return {
      currentDay, phase, status, color, icon, nextPeriod,
      fertilityStart, fertilityEnd, peakDay
    };
  }, [lastPeriod, cycleDays]);

  const totalDays = week * 7 + day;
  const pct = Math.min(1, totalDays / (40 * 7));
  const trimester = week < 13 ? '1er trimestre' : week < 27 ? '2e trimestre' : '3e trimestre';

  const edd = useMemo(() => {
    const today = new Date();
    const remainingDays = 40 * 7 - totalDays;
    const due = new Date(today);
    due.setDate(today.getDate() + remainingDays);
    return due.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }, [totalDays]);

  const toggleChecklist = async (id: string) => {
    const updated = checklist.map(item => item.id === id ? { ...item, completed: !item.completed } : item);
    setChecklist(updated);

    // Auto-save daily log
    await saveDailyPregnancyLog({
      date_jour: new Date().toISOString().split('T')[0],
      checklist: updated,
      poids: weight
    });
  };

  const toggleSymptom = async (s: string) => {
    let updated;
    if (cycleSymptoms.includes(s)) {
      updated = cycleSymptoms.filter(item => item !== s);
    } else {
      updated = [...cycleSymptoms, s];
    }
    setCycleSymptoms(updated);

    await saveDailyCycleLog({
      date_jour: new Date().toISOString().split('T')[0],
      symptomes: updated
    });
  };

  const signalPeriodStart = async () => {
    const today = new Date();
    setLastPeriod(today);

    // Save as primary cycle entry
    await saveCycleEntry({
      date_debut: today.toISOString(),
      duree_cycle: cycleDays,
      duree_regles: 5
    });

    // Add to daily log
    await saveDailyCycleLog({
      date_jour: today.toISOString().split('T')[0],
      flux: 'moyen',
      symptomes: [...cycleSymptoms, 'Début des règles']
    });

    Alert.alert("Cycle mis à jour", "La date de vos dernières règles a été enregistrée.");
  };

  const addChecklistItem = async () => {
    if (!newItemLabel) return;
    const newItem = {
      id: Date.now().toString(),
      label: newItemLabel,
      completed: false,
      desc: newItemDesc || 'Objectif personnalisé'
    };
    const updated = [...checklist, newItem];
    setChecklist(updated);

    await saveDailyPregnancyLog({
      date_jour: new Date().toISOString().split('T')[0],
      checklist: updated,
      poids: weight
    });

    setNewItemLabel('');
    setNewItemDesc('');
    setIsAddingChecklistItem(false);
  };

  const addAppointment = async () => {
    if (!newApptDate || !newApptNote) {
      Alert.alert("Erreur", "Veuillez remplir la date et la note.");
      return;
    }

    const codeDossier = await getActiveDossierCode();
    if (!codeDossier) return;

    await saveRendezVous({
      code_dossier: codeDossier,
      date_heure: newApptDate,
      motif: newApptNote,
      statut: 'en_attente',
      service: 'Maternité'
    });

    // Refresh list
    const rdv = await getRendezVousByDossier(codeDossier);
    setAppointments(rdv.map(r => ({
      id: r.id!,
      date: r.date_heure,
      note: r.motif || 'Rendez-vous',
      statut: r.statut
    })));

    setNewApptDate('');
    setNewApptNote('');
    setIsAddingAppt(false);
  };

  const updateWeight = async (newWeight: number) => {
    setWeight(newWeight);

    // Sauvegarder dans le journal de grossesse
    await saveDailyPregnancyLog({
      date_jour: new Date().toISOString().split('T')[0],
      checklist: checklist,
      poids: newWeight
    });

    // Mettre à jour le profil médical de base pour déclencher la maj de l'IMC partout
    try {
      await updateMedicalProfile('poids', newWeight);
      // Aussi forcer la mise à jour locale si l'écran d'accueil est relancé
      let savedProfile = await AsyncStorage.getItem('user_profile_local');
      if (savedProfile) {
        let data = JSON.parse(savedProfile);
        data.poids = newWeight;
        await AsyncStorage.setItem('user_profile_local', JSON.stringify(data));
      }
    } catch (e) {
      console.error("Erreur lors de la MAJ du profil médical:", e);
    }
  };

  const handleOpenBmiModal = async () => {
    setEditWeight(weight.toString());

    // Essayer de récupérer la taille existante du profil
    try {
      const savedProfile = await AsyncStorage.getItem('user_profile_local');
      if (savedProfile) {
        const data = JSON.parse(savedProfile);
        if (data && data.taille) {
          setEditHeight(data.taille.toString());
        }
      }
    } catch (e) { }

    setIsBmiModalVisible(true);
  };

  const handleSaveBmi = async () => {
    // Robustesse Android : remplace la virgule par un point
    const p = parseFloat(editWeight.replace(',', '.'));
    const t = parseFloat(editHeight.replace(',', '.'));

    if (isNaN(p) || isNaN(t) || p <= 0 || t <= 0) {
      Alert.alert("Erreur", "Veuillez entrer des valeurs valides pour le poids et la taille.");
      return;
    }

    await updateWeight(p);

    try {
      await updateMedicalProfile('taille', t);
      let savedProfile = await AsyncStorage.getItem('user_profile_local');
      if (savedProfile) {
        let data = JSON.parse(savedProfile);
        data.taille = t;
        await AsyncStorage.setItem('user_profile_local', JSON.stringify(data));
      }
    } catch (e) { }

    setIsBmiModalVisible(false);
  };

  const getBabySize = (w: number) => {
    if (w < 12) return { fruit: 'Olive', icon: 'nutrition' };
    if (w < 20) return { fruit: 'Avocat', icon: 'leaf' };
    if (w < 30) return { fruit: 'Chou-fleur', icon: 'flower' };
    return { fruit: 'Pastèque', icon: 'basketball' };
  };

  const babySize = getBabySize(week);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 24, paddingTop: 10 }} showsVerticalScrollIndicator={false}>

          <View style={styles.headerRow}>
            <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1E293B" />
            </Pressable>
            <Text style={styles.headerTitle}>
              {activeMode === 'cycle' ? 'Mon Cycle' : activeMode === 'pregnancy' ? 'Ma Grossesse' : 'Grossesse et Cycle'}
            </Text>
            <View style={{ width: 44 }} />
          </View>

          {isLoading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', height: 400 }}>
              <Text style={{ color: '#64748B' }}>Chargement...</Text>
            </View>
          ) : activeMode === 'none' ? (
            <View style={styles.setupContainer}>
              <View style={styles.heroSection}>
                <View style={styles.serviceIconContainer}>
                  <LinearGradient
                    colors={setupStep === 0 ? ['#8B5CF6', '#7C3AED'] : tempGoal === 'cycle' ? ['#8B5CF6', '#7C3AED'] : ['#EC4899', '#DB2777']}
                    style={styles.serviceIconGradient}
                  >
                    <Ionicons
                      name={setupStep === 0 ? "sparkles" : tempGoal === 'cycle' ? "calendar" : "woman"}
                      size={40}
                      color="#FFF"
                    />
                  </LinearGradient>
                </View>
                <Text style={styles.serviceName}>
                  {setupStep === 0 ? "Votre Compagnon Vitalia" : tempGoal === 'cycle' ? "Suivi de Cycle" : "Suivi de Grossesse"}
                </Text>
                <Text style={styles.serviceDesc}>
                  {setupStep === 0
                    ? "Pour un accompagnement personnalisé, choisissez votre objectif principal."
                    : tempGoal === 'cycle'
                      ? "Calculez vos phases de fertilité et anticipez vos prochaines règles."
                      : "Suivez l'évolution de votre bébé et gérez vos rendez-vous médicaux."}
                </Text>
              </View>

              {setupStep === 0 && (
                <View style={styles.actionsContainer}>
                  <Text style={styles.sectionTitle}>Que souhaitez-vous faire ?</Text>

                  <Pressable
                    onPress={() => { setTempGoal('cycle'); setSetupStep(1); }}
                    style={({ pressed }) => [
                      styles.actionCard,
                      pressed && { transform: [{ scale: 0.98 }] }
                    ]}
                  >
                    <View style={[styles.actionIconBox, { backgroundColor: '#F5F3FF' }]}>
                      <Ionicons name="calendar-outline" size={24} color="#7C3AED" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 16 }}>
                      <Text style={styles.actionCardTitle}>Suivre mon cycle</Text>
                      <Text style={styles.actionCardSub}>Anticiper mes règles et ma fertilité</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
                  </Pressable>

                  <Pressable
                    onPress={() => { setTempGoal('pregnancy'); setSetupStep(1); }}
                    style={({ pressed }) => [
                      styles.actionCard,
                      pressed && { transform: [{ scale: 0.98 }] }
                    ]}
                  >
                    <View style={[styles.actionIconBox, { backgroundColor: '#FDF2F8' }]}>
                      <Ionicons name="woman-outline" size={24} color="#DB2777" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 16 }}>
                      <Text style={styles.actionCardTitle}>Suivre ma grossesse</Text>
                      <Text style={styles.actionCardSub}>Évolution hebdomadaire et carnet de bord</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
                  </Pressable>
                </View>
              )}

              {setupStep === 1 && tempGoal === 'cycle' && (
                <View style={styles.pickerSetup}>
                  <Text style={[styles.sectionTitle, { textAlign: 'center', marginBottom: 20 }]}>Date de début de vos dernières règles</Text>

                  <Pressable
                    onPress={() => setShowDatePicker(true)}
                    style={styles.setupValueDisplay}
                  >
                    <Ionicons name="calendar-outline" size={24} color="#7C3AED" style={{ marginRight: 10 }} />
                    <Text style={styles.setupDateValue}>
                      {lastPeriod.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </Text>
                  </Pressable>

                  {showDatePicker && (
                    <DateTimePicker
                      value={lastPeriod}
                      mode="date"
                      display="spinner"
                      maximumDate={new Date()}
                      onChange={(event, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) {
                          setLastPeriod(selectedDate);
                        }
                      }}
                    />
                  )}
                  <Pressable
                    onPress={async () => {
                      setActiveMode('cycle');
                      // Sauvegarde directe (saveData() lirait activeMode='none' encore)
                      try {
                        await AsyncStorage.setItem('vitala_grossesse_mode', 'cycle');
                        await saveCycleEntry({
                          date_debut: lastPeriod.toISOString(),
                          duree_cycle: cycleDays,
                          duree_regles: 5,
                        });
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                    style={styles.setupDoneBtn}
                  >
                    <Text style={styles.setupDoneText}>Valider et continuer</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFF" />
                  </Pressable>

                  <Pressable onPress={() => { setSetupStep(0); showQuickNav(); }} style={styles.setupBackBtn}>
                    <Ionicons name="arrow-back" size={16} color="#64748B" />
                    <Text style={styles.setupBackText}>Choisir un autre objectif</Text>
                  </Pressable>
                </View>
              )}

              {setupStep === 1 && tempGoal === 'pregnancy' && (
                <View style={styles.pickerSetup}>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
                    <Pressable onPress={() => setPregInputMode('week')} style={{ flex: 1, padding: 10, borderRadius: 8, backgroundColor: pregInputMode === 'week' ? '#EC4899' : '#F1F5F9', alignItems: 'center' }}>
                      <Text style={{ color: pregInputMode === 'week' ? '#FFF' : '#64748B', fontWeight: 'bold' }}>Par semaine</Text>
                    </Pressable>
                    <Pressable onPress={() => setPregInputMode('date')} style={{ flex: 1, padding: 10, borderRadius: 8, backgroundColor: pregInputMode === 'date' ? '#EC4899' : '#F1F5F9', alignItems: 'center' }}>
                      <Text style={{ color: pregInputMode === 'date' ? '#FFF' : '#64748B', fontWeight: 'bold' }}>Par date (DDR)</Text>
                    </Pressable>
                  </View>

                  {pregInputMode === 'week' ? (
                    <>
                      <View style={styles.setupValueDisplay}>
                        <Text style={[styles.setupDateValue, { color: '#EC4899' }]}>
                          Semaine {week}
                        </Text>
                        <Text style={{ color: '#94A3B8', fontSize: 13, marginTop: 4 }}>
                          {week === 0 ? 'Début de grossesse' : `≈ ${Math.round(week / 4.33 * 10) / 10} mois`}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                        <Pressable onPress={() => setWeek(w => w > 0 ? w - 1 : 0)} style={[styles.adjustBtn, { borderColor: '#EC4899' }]}>
                          <Ionicons name="remove" size={24} color="#EC4899" />
                        </Pressable>
                        <Pressable onPress={() => setWeek(w => w < 42 ? w + 1 : 42)} style={[styles.adjustBtn, { borderColor: '#EC4899' }]}>
                          <Ionicons name="add" size={24} color="#EC4899" />
                        </Pressable>
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.sectionTitle, { textAlign: 'center', marginBottom: 20 }]}>Date de dernières règles</Text>
                      <Pressable
                        onPress={() => setShowDatePicker(true)}
                        style={[styles.setupValueDisplay, { borderColor: '#EC4899' }]}
                      >
                        <Ionicons name="calendar-outline" size={24} color="#EC4899" style={{ marginRight: 10 }} />
                        <Text style={[styles.setupDateValue, { color: '#EC4899' }]}>
                          {lastPeriod.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </Text>
                      </Pressable>

                      {showDatePicker && (
                        <DateTimePicker
                          value={lastPeriod}
                          mode="date"
                          display="spinner"
                          maximumDate={new Date()}
                          onChange={(event, selectedDate) => {
                            setShowDatePicker(false);
                            if (selectedDate) {
                              setLastPeriod(selectedDate);
                              // Auto calculate weeks if user switches back to 'week' mode
                              const diff = Date.now() - selectedDate.getTime();
                              const weeks = Math.floor(diff / (1000 * 60 * 60 * 24 * 7));
                              setWeek(Math.max(0, Math.min(42, weeks)));
                            }
                          }}
                        />
                      )}
                    </>
                  )}

                  <Pressable
                    onPress={async () => {
                      const ddr = new Date(lastPeriod);
                      if (pregInputMode === 'week') {
                        // Recapitulatif: si mode semaine, DDR = aujourd'hui - week
                        const today = new Date();
                        ddr.setTime(today.getTime() - week * 7 * 24 * 60 * 60 * 1000);
                        setLastPeriod(ddr);
                      }
                      setActiveMode('pregnancy');
                      try {
                        await AsyncStorage.setItem('vitala_grossesse_mode', 'pregnancy');
                        await savePregnancyEntry({
                          ddr: ddr.toISOString(),
                          poids_initial: weight
                        });
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                    style={[styles.setupDoneBtn, { backgroundColor: '#EC4899', marginTop: 30 }]}
                  >
                    <Text style={styles.setupDoneText}>Démarrer le suivi</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFF" />
                  </Pressable>

                  <Pressable onPress={() => setSetupStep(0)} style={styles.setupBackBtn}>
                    <Ionicons name="arrow-back" size={16} color="#64748B" />
                    <Text style={styles.setupBackText}>Choisir un autre objectif</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : activeMode === 'pregnancy' ? (
            <>
              <View style={styles.statusCard}>
                <View style={styles.statusHeader}>
                  <View style={styles.statusIconBox}>
                    <Ionicons name={babySize.icon as any} size={24} color="#DB2777" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.statusTitle}>Semaine {week}</Text>
                    <Text style={styles.statusSub}>{trimester} • Bébé {babySize.fruit}</Text>
                  </View>
                  <Pressable
                    onPress={() => { setActiveMode('none'); setSetupStep(0); }}
                    style={styles.miniSettingsBtn}
                  >
                    <Ionicons name="settings-outline" size={18} color="#94A3B8" />
                  </Pressable>
                </View>

                <View style={styles.progressContainer}>
                  <View style={styles.progressBarBg}>
                    <View style={[styles.progressBarFill, { width: `${Math.floor(pct * 100)}%`, backgroundColor: '#DB2777' }]} />
                  </View>
                  <View style={styles.progressLabels}>
                    <Text style={styles.progressText}>{Math.floor(pct * 100)}% du parcours</Text>
                    <Text style={styles.progressText}>Terme : {edd}</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.sectionTitle}>Ma santé & Bébé</Text>

              <View style={styles.actionCard}>
                <View style={[styles.actionIconBox, { backgroundColor: '#FDF2F8' }]}>
                  <Ionicons name="scale-outline" size={24} color="#DB2777" />
                </View>
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={styles.actionCardTitle}>Poids actuel : {weight} kg</Text>
                  <Text style={styles.actionCardSub}>Suivi & IMC liés à ce poids</Text>
                </View>
                <Pressable onPress={handleOpenBmiModal} style={styles.modifierPoidsBtn}>
                  <Text style={styles.modifierPoidsText}>Modifier</Text>
                </Pressable>
              </View>



              <View style={[styles.historySection, { marginTop: 24 }]}>
                <View style={styles.historyHeader}>
                  <Ionicons name="map" size={20} color="#DB2777" />
                  <Text style={styles.historyTitle}>Mon Programme Vitalia</Text>
                </View>

                <Pressable
                  onPress={() => navigation.navigate('SuiviGrossesse' as never)}
                  style={[styles.actionCard, { borderColor: '#DB2777', backgroundColor: '#FDF2F8', marginBottom: 12 }]}
                >
                  <View style={[styles.actionIconBox, { backgroundColor: '#DB2777' }]}>
                    <Ionicons name="medical" size={24} color="#FFF" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={[styles.actionCardTitle, { color: '#DB2777' }]}>🩺 Suivi Médical</Text>
                    <Text style={styles.actionCardSub}>Scores, examens & consultations</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#DB2777" />
                </Pressable>

                <Pressable
                  onPress={() => setShowProgram(!showProgram)}
                  style={({ pressed }) => [
                    styles.actionCard,
                    { borderColor: '#FDF2F8' },
                    pressed && { transform: [{ scale: 0.98 }] }
                  ]}
                >
                  <View style={[styles.actionIconBox, { backgroundColor: '#FDF2F8' }]}>
                    <Ionicons name="book" size={24} color="#DB2777" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.actionCardTitle}>Programme de la Semaine {week}</Text>
                    <Text style={styles.actionCardSub}>Conseils et examens détaillés</Text>
                  </View>
                  <Ionicons name={showProgram ? "chevron-up" : "chevron-down"} size={20} color="#94A3B8" />
                </Pressable>

                {showProgram && (
                  <View style={styles.programDetailsBox}>
                    {(() => {
                      const currentProgram = VITALIA_WEEKLY_PROGRAM.find(p => week >= p.range[0] && week <= p.range[1]) || VITALIA_WEEKLY_PROGRAM[0];
                      return (
                        <>
                          <View style={styles.programHeaderInfo}>
                            <Text style={styles.programFullTitle}>{currentProgram.title}</Text>
                            {currentProgram.subtitle && <Text style={styles.programFullSubtitle}>{currentProgram.subtitle}</Text>}
                          </View>

                          {(currentProgram.whatHappens || currentProgram.symptomes) && (
                            <View style={styles.programCard}>
                              <Text style={styles.programSubtitle}>
                                {currentProgram.symptomes ? "🧠 Symptômes possibles" : "👶 Ce qui se passe"}
                              </Text>
                              {(currentProgram.symptomes || currentProgram.whatHappens || []).map((t, i) => (
                                <Text key={i} style={styles.programItem}>• {t}</Text>
                              ))}
                            </View>
                          )}

                          {currentProgram.important && (
                            <View style={styles.programCard}>
                              <Text style={styles.programSubtitle}>⚠️ Important</Text>
                              <Text style={styles.programItem}>{currentProgram.important}</Text>
                            </View>
                          )}

                          <View style={styles.programCard}>
                            <Text style={styles.programSubtitle}>✅ Programme</Text>
                            {currentProgram.program.map((m, i) => (
                              <Text key={i} style={styles.programItem}>• {m}</Text>
                            ))}
                          </View>

                          {currentProgram.objective && (
                            <View style={[styles.programCard, { borderBottomWidth: 0 }]}>
                              <Text style={styles.programSubtitle}>🎯 Objectif</Text>
                              <Text style={styles.programDesc}>{currentProgram.objective}</Text>
                            </View>
                          )}

                          <View style={styles.emergencyBox}>
                            <View style={styles.emergencyHeader}>
                              <Ionicons name="warning" size={18} color="#EF4444" />
                              <Text style={styles.emergencyTitle}>Signes d’urgence</Text>
                            </View>
                            {EMERGENCY_SIGNS.map((s, i) => (
                              <Text key={i} style={styles.emergencyItem}>⚠️ {s}</Text>
                            ))}
                          </View>
                        </>
                      );
                    })()}
                  </View>
                )}
              </View>

              <View style={[styles.historySection, { marginTop: 24, marginBottom: 40 }]}>


                <Pressable
                  onPress={() => { setActiveMode('none'); setSetupStep(0); }}
                  style={[styles.changeModeFullBtn, { marginTop: 24 }]}
                >
                  <Ionicons name="options-outline" size={20} color="#64748B" />
                  <Text style={styles.changeModeFullText}>Changer de suivi (Cycle / Grossesse)</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.statusCard}>
                <View style={[styles.statusHeader, { borderBottomWidth: 0 }]}>
                  <View style={[styles.statusIconBox, { backgroundColor: cycleInfo.color + '10' }]}>
                    <Ionicons name={cycleInfo.icon as any} size={24} color={cycleInfo.color} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={[styles.statusTitle, { color: cycleInfo.color }]}>Jour {cycleInfo.currentDay}</Text>
                    <Text style={styles.statusSub}>{cycleInfo.phase} • {cycleInfo.status}</Text>
                  </View>
                  <Pressable
                    onPress={() => { setActiveMode('none'); setSetupStep(0); }}
                    style={styles.miniSettingsBtn}
                  >
                    <Ionicons name="settings-outline" size={18} color="#94A3B8" />
                  </Pressable>
                </View>
                <View style={[styles.progressBarBg, { marginTop: 10, backgroundColor: cycleInfo.color + '10' }]}>
                  <View style={[styles.progressBarFill, { width: `${(cycleInfo.currentDay / cycleDays) * 100}%`, backgroundColor: cycleInfo.color }]} />
                </View>
              </View>

              <Text style={styles.sectionTitle}>Prévisions & Journal</Text>

              <View style={styles.actionsContainer}>
                <View style={styles.actionCard}>
                  <View style={[styles.actionIconBox, { backgroundColor: '#F5F3FF' }]}>
                    <Ionicons name="calendar-outline" size={24} color="#8B5CF6" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.actionCardTitle}>Prochaines règles</Text>
                    <Text style={styles.actionCardSub}>Prévues le {cycleInfo.nextPeriod.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</Text>
                  </View>
                </View>

                <View style={styles.actionCard}>
                  <View style={[styles.actionIconBox, { backgroundColor: '#FDF2F8' }]}>
                    <Ionicons name="heart-outline" size={24} color="#DB2777" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.actionCardTitle}>Fenêtre de fertilité</Text>
                    <Text style={styles.actionCardSub}>
                      Du {cycleInfo.fertilityStart} au {cycleInfo.fertilityEnd}
                    </Text>
                    <Text style={[styles.actionCardSub, { color: '#DB2777', fontWeight: 'bold', marginTop: 2 }]}>
                      Pic le {cycleInfo.peakDay}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.historySection}>
                <View style={styles.historyHeader}>
                  <Ionicons name="journal" size={20} color="#8B5CF6" />
                  <Text style={styles.historyTitle}>Journal des symptômes</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 10 }}>
                  <Pressable
                    onPress={signalPeriodStart}
                    style={[styles.symptomPill, { backgroundColor: '#DB2777', borderColor: '#DB2777' }]}
                  >
                    <Ionicons name="water" size={16} color="#FFF" style={{ marginRight: 6 }} />
                    <Text style={[styles.symptomText, { color: '#FFF' }]}>Signaler mes règles</Text>
                  </Pressable>
                  {['Fatiguée', 'Énergique', 'Ballonnée', 'Crampes', 'Heureuse', 'Stressée'].map(s => {
                    const isSelected = cycleSymptoms.includes(s);
                    return (
                      <Pressable
                        key={s}
                        onPress={() => toggleSymptom(s)}
                        style={[styles.symptomPill, isSelected && { backgroundColor: '#7C3AED', borderColor: '#7C3AED' }]}
                      >
                        <Text style={[styles.symptomText, isSelected && { color: '#FFF' }]}>{s}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={[styles.actionCard, { marginTop: 20 }]}>
                <View style={[styles.actionIconBox, { backgroundColor: '#F8FAFC' }]}>
                  <Ionicons name="water-outline" size={24} color="#64748B" />
                </View>
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={styles.actionCardTitle}>Durée du cycle : {cycleDays} jours</Text>
                  <Text style={styles.actionCardSub}>Dernières règles : {lastPeriod.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</Text>
                </View>
                <View style={styles.weightControls}>
                  <Pressable onPress={() => setCycleDays(d => Math.max(21, d - 1))} style={styles.miniWeightBtn}>
                    <Ionicons name="remove" size={16} color="#64748B" />
                  </Pressable>
                  <Pressable onPress={() => setCycleDays(d => Math.min(35, d + 1))} style={styles.miniWeightBtn}>
                    <Ionicons name="add" size={16} color="#64748B" />
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={() => { setActiveMode('none'); setSetupStep(0); showQuickNav(); }}
                style={[styles.changeModeFullBtn, { marginTop: 30, marginBottom: 40 }]}
              >
                <Ionicons name="options-outline" size={20} color="#64748B" />
                <Text style={styles.changeModeFullText}>Changer de suivi (Cycle / Grossesse)</Text>
              </Pressable>
            </>
          )}

        </ScrollView>
      </SafeAreaView>

      {/* Modal Ajout Checklist */}
      <Modal visible={isAddingChecklistItem} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nouvel Objectif</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ex: Marcher 30 min"
              value={newItemLabel}
              onChangeText={setNewItemLabel}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Description (optionnel)"
              value={newItemDesc}
              onChangeText={setNewItemDesc}
            />
            <View style={styles.modalButtons}>
              <Pressable onPress={() => setIsAddingChecklistItem(false)} style={[styles.modalBtn, { backgroundColor: '#F1F5F9' }]}>
                <Text style={{ color: '#64748B', fontWeight: '700' }}>Annuler</Text>
              </Pressable>
              <Pressable onPress={addChecklistItem} style={[styles.modalBtn, { backgroundColor: '#DB2777' }]}>
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Ajouter</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Edition Poids / Taille (IMC) */}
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
          <View style={[styles.modalOverlay, { justifyContent: 'flex-end', padding: 0 }]}>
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

                <Pressable style={styles.bmiSaveButton} onPress={handleSaveBmi}>
                  <Text style={styles.bmiSaveButtonText}>Enregistrer</Text>
                </Pressable>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Ajout Rappel */}
      <Modal visible={isAddingAppt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nouveau Rappel</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Date (ex: 2025-11-15 14:00)"
              value={newApptDate}
              onChangeText={setNewApptDate}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Note (ex: Echo T3)"
              value={newApptNote}
              onChangeText={setNewApptNote}
            />
            <View style={styles.modalButtons}>
              <Pressable onPress={() => setIsAddingAppt(false)} style={[styles.modalBtn, { backgroundColor: '#F1F5F9' }]}>
                <Text style={{ color: '#64748B', fontWeight: '700' }}>Annuler</Text>
              </Pressable>
              <Pressable onPress={addAppointment} style={[styles.modalBtn, { backgroundColor: '#3B82F6' }]}>
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 24,
    marginTop: Platform.OS === 'android' ? 40 : 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 32,
  },
  serviceIconContainer: {
    marginBottom: 20,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  serviceIconGradient: {
    width: 80,
    height: 80,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  serviceDesc: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },
  actionsContainer: {
    marginBottom: 32,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  actionIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  actionCardSub: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 16,
    marginTop: 24,
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FDF2F8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  statusSub: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  miniSettingsBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  miniWeightBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  weightControls: {
    flexDirection: 'row',
    gap: 8,
  },
  symptomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  symptomText: {
    color: '#7C3AED',
    fontSize: 13,
    fontWeight: '600',
  },
  historySection: {
    marginTop: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginLeft: 10,
  },
  historyList: {
    gap: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  historyBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 14,
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  historyDesc: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  addApptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 20,
    marginTop: 16,
    gap: 8,
  },
  addApptText: {
    fontWeight: '700',
    fontSize: 14,
  },
  setupContainer: {
    paddingVertical: 10,
  },
  pickerSetup: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  setupValueDisplay: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  setupDateValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#7C3AED',
  },
  adjustBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  setupDoneBtn: {
    marginTop: 40,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 32,
    paddingVertical: 18,
    borderRadius: 100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    justifyContent: 'center',
  },
  setupDoneText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  programDetailsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginTop: -8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  programHeaderInfo: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  programFullTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 4,
  },
  programFullSubtitle: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 18,
  },
  programCard: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  programSubtitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#DB2777',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  programItem: {
    fontSize: 14,
    color: '#334155',
    marginBottom: 6,
    lineHeight: 20,
    fontWeight: '500',
  },
  programDesc: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '700',
    lineHeight: 18,
  },
  emergencyBox: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  emergencyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#B91C1C',
  },
  emergencyItem: {
    fontSize: 13,
    color: '#991B1B',
    marginBottom: 4,
    fontWeight: '600',
  },
  setupBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  setupBackText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  changeModeFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    marginTop: 10,
    gap: 10,
    backgroundColor: '#F8FAFC',
  },
  changeModeFullText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    fontSize: 15,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalBtn: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
    marginLeft: 4,
  },
  modifierPoidsBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FDF2F8',
    borderWidth: 1,
    borderColor: '#FCC2D7',
  },
  modifierPoidsText: {
    color: '#DB2777',
    fontSize: 13,
    fontWeight: '700',
  },
  modalBlur: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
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
  sheetHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 20,
  },
});
