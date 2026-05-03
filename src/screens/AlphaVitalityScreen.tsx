import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { getAlphaStatus, AlphaStatus, calculateVitalityScore, calculateAgeOfVitality, calculateAutoLibido, calculatePsychologicalScore } from '../services/alphaService';
import { getPatientProfile, saveAlphaLog, updateAlphaActionStatus } from '../services/database';

type Props = NativeStackScreenProps<RootStackParamList, 'AlphaVitality'>;

const { width } = Dimensions.get('window');

const CustomSlider = ({ label, icon, value, onChange, color, labels, disabled }: any) => {
  const barWidth = width - 80;
  const steps = 5;
  const stepWidth = barWidth / (steps - 1);
  
  const [localIndex, setLocalIndex] = useState(Math.round((value / 100) * (steps - 1)));
  const animValue = useRef(new Animated.Value((value / 100) * 100)).current;

  // Sync internal state with external value (e.g. for reactive libido or external reset)
  useEffect(() => {
    const newIdx = Math.round((value / 100) * (steps - 1));
    if (newIdx !== localIndex) {
      setLocalIndex(newIdx);
      Animated.timing(animValue, {
        toValue: (newIdx / (steps - 1)) * 100,
        duration: 200,
        useNativeDriver: false
      }).start();
    }
  }, [value]);

  const handleTouch = (event: any) => {
    if (disabled) return;
    const touchX = event.nativeEvent.locationX;
    const newIndex = Math.round(Math.max(0, Math.min(steps - 1, touchX / stepWidth)));
    
    if (newIndex !== localIndex) {
        setLocalIndex(newIndex);
        Animated.timing(animValue, {
            toValue: (newIndex / (steps - 1)) * 100,
            duration: 150,
            useNativeDriver: false
        }).start();
        onChange((newIndex / (steps - 1)) * 100);
    }
  };

  return (
    <View style={styles.sliderContainer}>
      <View style={styles.sliderHeader}>
        <View style={styles.sliderTitleRow}>
            <Ionicons name={icon} size={18} color={color} />
            <Text style={styles.sliderLabel}>{label}</Text>
        </View>
        <Text style={[styles.sliderValue, { color }]}>{labels[localIndex]}</Text>
      </View>
      <View 
        style={styles.sliderBarContainer}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouch}
        onResponderMove={handleTouch}
      >
        <View style={styles.sliderTrack} />
        <View style={styles.stepDotsRow}>
            {[0, 1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.stepDot, { backgroundColor: i <= localIndex ? color : '#334155' }]} />
            ))}
        </View>
        <Animated.View style={[styles.sliderFill, { width: animValue.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), backgroundColor: color }]} />
        <Animated.View style={[styles.sliderThumb, { left: animValue.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), borderColor: color }]} />
      </View>
    </View>
  );
};

export default function AlphaVitalityScreen({ navigation }: Props) {
  const [status, setStatus] = useState<AlphaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [checkInData, setCheckInData] = useState({
    energy: 50,
    sleep: 50,
    stress: 50,
    moral: 50,
    libido: 50,
    activity: 50
  });

  const categoryLabels = {
    energy: ["Épuisé 😫", "Ralenti", "Ça va", "Productif", "Super 💪"],
    sleep: ["Haché 😵", "Agité", "Moyen", "Réparateur 🌙", "Excellent 🛌"],
    stress: ["Stressé 😰", "Sous pression", "Gérable 🧘‍♂️", "Faible 😌", "Zen 🏔️"],
    moral: ["Bas 📉", "Fragile", "Ça va 😐", "Haut 📈", "Super 😎"],
    libido: ["Nulle 📉", "Basse 🧊", "Moyenne 😐", "Correct 🙂", "Forte 🔥"],
    activity: ["Sédentaire 🛋️", "Peu actif", "Moyen", "Actif 🏃‍♂️", "Très actif 🔥"]
  };

  useEffect(() => {
    loadData();
  }, []);

  // Reactive Libido Calculation
  useEffect(() => {
    if (showCheckIn) {
      const autoL = calculateAutoLibido({
        energy: checkInData.energy,
        sleep: checkInData.sleep,
        stress: checkInData.stress,
        moral: checkInData.moral,
        activity: checkInData.activity
      });
      setCheckInData(prev => ({ ...prev, libido: autoL }));
    }
  }, [checkInData.energy, checkInData.sleep, checkInData.stress, checkInData.moral, checkInData.activity]);

  const loadData = async () => {
    try {
      const profile = await getPatientProfile();
      const age = profile?.age || 35;
      const alphaStatus = await getAlphaStatus(age);
      setStatus(alphaStatus);
    } catch (error) {
      console.error('Error loading Alpha data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCheckIn = async () => {
    try {
      const profile = await getPatientProfile();
      const age = profile?.age || 35;
      const score = calculateVitalityScore(checkInData);
      const age_v = calculateAgeOfVitality(age, score);
      const today = new Date().toISOString().split('T')[0];

      await saveAlphaLog({
        date_jour: today,
        ...checkInData,
        score_vitality: score,
        age_vitality: age_v,
        daily_action_completed: 0,
        json_data: JSON.stringify({ day: status?.day || 1 })
      });

      setShowCheckIn(false);
      loadData();
      Alert.alert('Bravo !', 'Tes données ont été enregistrées. Ton programme du jour est prêt.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible d\'enregistrer tes données.');
    }
  };

  const handleToggleAction = async () => {
    if (!status) return;
    const today = new Date().toISOString().split('T')[0];
    const newStatus = !status.is_action_completed;
    await updateAlphaActionStatus(today, newStatus);
    loadData();
    if (newStatus) {
        Alert.alert('Félicitations !', 'Tu as complété tes actions Alpha du jour. Ta série continue ! 🔥');
    }
  };

  if (loading || !status) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: '#FFF' }}>Chargement de Vitalité-Alpha...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#0F172A', '#1E293B']} style={StyleSheet.absoluteFill} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vitalité-Alpha</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* 30-Day Progress Bar */}
        <View style={styles.progressionContainer}>
            <View style={styles.progressionHeader}>
                <Text style={styles.progressionTitle}>Ton Evolution Alpha</Text>
                <Text style={styles.progressionDays}>{status.day} / 30 jours</Text>
            </View>
            <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${(status.day / 30) * 100}%` }]} />
            </View>
        </View>

        {/* Check-in Prompt */}
        <TouchableOpacity style={styles.mainCheckInCard} onPress={() => setShowCheckIn(true)}>
            <LinearGradient colors={['#0284C7', '#0369A1']} style={styles.mainCheckInGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
                <View style={styles.checkInTextContent}>
                    <Text style={styles.checkInTitle}>Appuie pour connaître ta performance</Text>
                    <Text style={styles.checkInSub}>Mets à jour tes paramètres de performance</Text>
                </View>
                <View style={styles.checkInIconCircle}>
                    <Ionicons name="stats-chart" size={20} color="#0284C7" />
                </View>
            </LinearGradient>
        </TouchableOpacity>

        <View style={styles.scoreSection}>
          <View style={styles.scoreRow}>
            <LinearGradient colors={['#1E293B', '#0F172A']} style={[styles.scoreCircle, { borderColor: '#38BDF8' }]}>
              <Text style={styles.scoreValue}>
                {status.score_vitality}
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#CBD5E1' }}> %</Text>
              </Text>
              <Text style={styles.scoreLabel}>Vitalité</Text>
            </LinearGradient>
            <LinearGradient colors={['#1E293B', '#0F172A']} style={[styles.scoreCircle, { borderColor: '#A78BFA' }]}>
              <Text style={styles.scoreValue}>
                {status.age_vitality}
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#CBD5E1' }}> ans</Text>
              </Text>
              <Text style={styles.scoreLabel}>Âge Vitalité</Text>
            </LinearGradient>
          </View>
          
          <View style={styles.pillContainer}>
              <Ionicons name="flash" size={16} color="#38BDF8" />
              <Text style={[styles.pillText, { color: '#38BDF8' }]}>
                Pilier Critique : {status.pilier_critique}
              </Text>
          </View>

          <View style={styles.insightBox}>
              <View style={styles.insightIconBg}>
                <Ionicons name="bulb" size={20} color="#F59E0B" />
              </View>
              <Text style={styles.statusMsg}>{status.insight_message}</Text>
          </View>
          
          {status.flags && status.flags.length > 0 && (
            <View style={styles.flagsContainer}>
              {status.flags.map((flag, idx) => (
                <View key={idx} style={styles.flagBadge}>
                  <Ionicons name="warning" size={14} color="#EF4444" />
                  <Text style={styles.flagText}>
                    {flag === "hormonal_risk" ? "Risque Hormonal" :
                     flag === "mental_stress" ? "Charge Mentale" :
                     flag === "vascular_risk" ? "Risque Vasculaire" : flag}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.pillarsSection}>
            <Text style={styles.sectionTitle}>Performance Psychologique</Text>
            <View style={styles.pillarCard}>
                <View style={styles.pillarRow}>
                    <View style={styles.pillarInfo}>
                        <Text style={styles.pillarStatus}>Score Psy (Moral + Stress)</Text>
                        <Text style={styles.pillarName}>{status.v_psychologique} %</Text>
                    </View>
                    <View style={[styles.statusIndicator, { backgroundColor: status.v_psychologique > 60 ? '#10B981' : '#F59E0B' }]} />
                </View>
            </View>
        </View>

        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Tes Défis du Jour</Text>
          <View style={[styles.actionCard, status.is_action_completed && styles.actionCardCompleted]}>
            <View style={[styles.actionIcon, status.is_action_completed && { backgroundColor: '#10B98120' }]}>
                <Ionicons name={status.is_action_completed ? "checkmark-circle" : "flash"} size={26} color={status.is_action_completed ? "#10B981" : "#0284C7"} />
            </View>
            <View style={styles.actionContent}>
                <Text style={styles.actionType}>Action Principale</Text>
                <Text style={[styles.actionText, status.is_action_completed && styles.actionTextCompleted]}>{status.main_action}</Text>
            </View>
            <TouchableOpacity 
                style={[styles.doneButton, status.is_action_completed && styles.doneButtonActive]} 
                onPress={handleToggleAction}
            >
                <Text style={[styles.doneButtonText, status.is_action_completed && styles.doneButtonTextActive]}>
                    {status.is_action_completed ? "Terminé" : "Effectué"}
                </Text>
                {status.is_action_completed && <Ionicons name="checkmark" size={14} color="#FFF" style={{ marginLeft: 4 }} />}
            </TouchableOpacity>
          </View>
          
          <View style={[styles.actionCard, { marginTop: 15 }, status.is_action_completed && styles.actionCardCompleted]}>
            <View style={[styles.actionIcon, { backgroundColor: '#10B98120' }]}>
                <Ionicons name="sparkles" size={26} color="#10B981" />
            </View>
            <View style={styles.actionContent}>
                <Text style={styles.actionType}>Micro-Habitude</Text>
                <Text style={[styles.actionText, status.is_action_completed && styles.actionTextCompleted]}>{status.micro_action}</Text>
            </View>
            <View style={[styles.doneButton, status.is_action_completed && styles.doneButtonActive, { opacity: status.is_action_completed ? 1 : 0.5 }]}>
                <Text style={[styles.doneButtonText, status.is_action_completed && styles.doneButtonTextActive]}>
                    {status.is_action_completed ? "Validé" : "Auto"}
                </Text>
            </View>
          </View>
        </View>

        <View style={styles.gamificationSection}>
            <LinearGradient colors={['#1E293B', '#0F172A']} style={styles.streakBadge}>
                <Ionicons name="flame" size={32} color="#F59E0B" />
                <Text style={styles.streakNumber}>{status.streak}</Text>
                <Text style={styles.streakLabel}>Série active</Text>
            </LinearGradient>
            <LinearGradient colors={['#1E293B', '#0F172A']} style={styles.levelBadge}>
                <Ionicons name="ribbon" size={32} color="#8B5CF6" />
                <Text style={styles.levelTextBadge}>{status.level}</Text>
                <Text style={styles.levelLabelBadge}>Statut</Text>
            </LinearGradient>
        </View>

        <TouchableOpacity 
            style={styles.supercoachBtn} 
            onPress={() => navigation.navigate('Conversation', { initialQuestion: "Bonjour Supercoach, j'aimerais optimiser ma vitalité. Mon score est de " + status.score_vitality + " et mon pilier critique est : " + status.pilier_critique })}
        >
            <LinearGradient colors={['#8B5CF6', '#7C3AED']} style={styles.supercoachGradient}>
                <Ionicons name="chatbubble-ellipses" size={24} color="#FFF" />
                <Text style={styles.supercoachText}>Parler au Supercoach</Text>
            </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.disclaimerBtn} 
          onPress={() => Alert.alert(
            "Note Importante",
            "Ce score est basé sur des déterminants physiologiques réels (hormones, sommeil, stress, activité) et des modèles inspirés des mécanismes de régulation de la libido, notamment l’axe hypothalamo-hypophyso-gonadique.\n\nIl intègre des mécanismes de correction (pénalités physiologiques, cohérence clinique, indice de confiance) afin de refléter au mieux l’état de vitalité globale et de limiter les biais liés aux déclarations utilisateur.\n\nCet indicateur vise à détecter des signaux précoces de déséquilibre et à orienter des actions quotidiennes. Il n’a pas vocation à remplacer une évaluation ou un avis médical."
          )}
        >
          <Ionicons name="information-circle-outline" size={16} color="#64748B" />
          <Text style={styles.disclaimerText}>Comment est calculé ce score ?</Text>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* MODAL CHECK-IN */}
      <Modal visible={showCheckIn} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
            <SafeAreaView style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Check-in Alpha</Text>
                    <TouchableOpacity onPress={() => setShowCheckIn(false)}>
                        <Ionicons name="close" size={28} color="#FFF" />
                    </TouchableOpacity>
                </View>
                
                <ScrollView contentContainerStyle={styles.modalScroll}>
                    <Text style={styles.modalIntro}>Comment te sens-tu aujourd'hui ?</Text>

                    <CustomSlider 
                        label="Énergie" icon="battery-charging" color="#38BDF8"
                        labels={categoryLabels.energy}
                        value={checkInData.energy} onChange={(v: any) => setCheckInData({...checkInData, energy: v})} 
                    />
                    <CustomSlider 
                        label="Sommeil" icon="moon" color="#818CF8"
                        labels={categoryLabels.sleep}
                        value={checkInData.sleep} onChange={(v: any) => setCheckInData({...checkInData, sleep: v})} 
                    />
                    <CustomSlider 
                        label="Stress" icon="medical" color="#FACC15"
                        labels={categoryLabels.stress}
                        value={100 - checkInData.stress} onChange={(v: any) => setCheckInData({...checkInData, stress: 100 - v})} 
                    />
                    <CustomSlider 
                        label="Moral" icon="happy" color="#A78BFA"
                        labels={categoryLabels.moral}
                        value={checkInData.moral} onChange={(v: any) => setCheckInData({...checkInData, moral: v})} 
                    />
                    <CustomSlider 
                        label="Activité Physique" icon="fitness" color="#F59E0B"
                        labels={categoryLabels.activity}
                        value={checkInData.activity} onChange={(v: any) => setCheckInData({...checkInData, activity: v})} 
                    />

                    <LinearGradient 
                        colors={['#F472B615', '#F472B625']} 
                        style={styles.libidoResultCard}
                    >
                        <View style={styles.libidoResultHeader}>
                            <Ionicons name="heart-circle" size={24} color="#F472B6" />
                            <Text style={styles.libidoResultLabel}>VOTRE LIBIDO AUJOURD'HUI</Text>
                        </View>
                        <Text style={styles.libidoResultValue}>
                            {categoryLabels.libido[Math.round((checkInData.libido / 100) * 4)]}
                        </Text>
                        <View style={styles.libidoProgressBg}>
                            <View style={[styles.libidoProgressFill, { width: `${checkInData.libido}%` }]} />
                        </View>
                    </LinearGradient>

                    <TouchableOpacity style={styles.saveBtn} onPress={handleSaveCheckIn}>
                        <LinearGradient colors={['#0284C7', '#0369A1']} style={styles.saveBtnGradient}>
                            <Text style={styles.saveBtnText}>Valider le check-in</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#334155', justifyContent: 'center', alignItems: 'center' },
  checkInBtnHeader: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#0284C7', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#FFF', letterSpacing: 0.5 },
  scrollContent: { padding: 20 },
  progressionContainer: { marginBottom: 25 },
  progressionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  progressionTitle: { fontSize: 13, color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase' },
  progressionDays: { fontSize: 14, color: '#0284C7', fontWeight: '900' },
  progressBarBg: { height: 6, backgroundColor: '#1E293B', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#0284C7', borderRadius: 3 },
  mainCheckInCard: { borderRadius: 24, overflow: 'hidden', marginBottom: 30, elevation: 12, shadowColor: '#0284C7', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12 },
  mainCheckInGradient: { padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  checkInTextContent: { flex: 1 },
  checkInTitle: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  checkInSub: { color: '#E0F2FE', fontSize: 13, marginTop: 4, fontWeight: '600' },
  checkInIconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center', alignItems: 'center' },
  scoreSection: { alignItems: 'center', marginBottom: 30 },
  scoreRow: { flexDirection: 'row', gap: 20, marginBottom: 20 },
  scoreCircle: { width: width / 2 - 40, height: width / 2 - 40, borderRadius: (width / 2 - 40) / 2, borderWidth: 3, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 },
  scoreValue: { fontSize: 40, fontWeight: '900', color: '#FFF' },
  scoreLabel: { fontSize: 11, color: '#94A3B8', textTransform: 'uppercase', fontWeight: '800', marginTop: 2, letterSpacing: 1 },
  pillContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1E293B', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 25, marginBottom: 25, borderWidth: 1, borderColor: '#334155' },
  pillText: { fontSize: 14, fontWeight: '800' },
  insightBox: { backgroundColor: '#1E293B', borderRadius: 24, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#2563EB40', borderLeftWidth: 5, borderLeftColor: '#2563EB' },
  insightIconBg: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F59E0B20', justifyContent: 'center', alignItems: 'center' },
  statusMsg: { fontSize: 15, color: '#CBD5E1', flex: 1, lineHeight: 22, fontWeight: '600' },
  flagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 15, justifyContent: 'flex-start' },
  flagBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EF444415', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#EF444440' },
  flagText: { color: '#FCA5A5', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  pillarsSection: { marginBottom: 30 },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', marginBottom: 15, letterSpacing: 2, marginLeft: 5 },
  pillarCard: { backgroundColor: '#1E293B', borderRadius: 24, padding: 20, elevation: 4 },
  pillarRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusIndicator: { width: 12, height: 12, borderRadius: 6 },
  pillarInfo: { flex: 1 },
  pillarStatus: { fontSize: 12, color: '#EF4444', fontWeight: '800', textTransform: 'uppercase', marginBottom: 4 },
  pillarName: { fontSize: 20, fontWeight: '900', color: '#FFF' },
  actionsSection: { marginBottom: 30 },
  actionCard: { flexDirection: 'row', backgroundColor: '#1E293B', borderRadius: 24, padding: 20, alignItems: 'center', elevation: 4, borderWidth: 1, borderColor: '#334155' },
  actionIcon: { width: 56, height: 56, borderRadius: 20, backgroundColor: '#0284C720', justifyContent: 'center', alignItems: 'center' },
  actionCardCompleted: { borderColor: '#10B981', borderWidth: 1, backgroundColor: '#10B98110' },
  actionContent: { marginLeft: 16, flex: 1 },
  actionType: { fontSize: 11, color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  actionText: { fontSize: 17, color: '#FFF', fontWeight: '800', marginTop: 4, lineHeight: 22 },
  actionTextCompleted: { color: '#94A3B8', textDecorationLine: 'line-through' },
  doneButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#334155', flexDirection: 'row', alignItems: 'center' },
  doneButtonActive: { backgroundColor: '#10B981' },
  doneButtonText: { fontSize: 13, fontWeight: '800', color: '#CBD5E1' },
  doneButtonTextActive: { color: '#FFF' },
  gamificationSection: { flexDirection: 'row', gap: 15, marginBottom: 30 },
  streakBadge: { flex: 1, borderRadius: 24, padding: 20, alignItems: 'center', elevation: 6, borderWidth: 1, borderColor: '#334155' },
  streakNumber: { fontSize: 32, fontWeight: '900', color: '#F59E0B', marginTop: 8 },
  streakLabel: { fontSize: 11, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', marginTop: 2 },
  levelBadge: { flex: 1, borderRadius: 24, padding: 20, alignItems: 'center', elevation: 6, borderWidth: 1, borderColor: '#334155' },
  levelTextBadge: { fontSize: 16, fontWeight: '900', color: '#8B5CF6', marginTop: 8, textAlign: 'center' },
  levelLabelBadge: { fontSize: 11, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', marginTop: 2 },
  supercoachBtn: { borderRadius: 20, overflow: 'hidden', elevation: 8, shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
  supercoachGradient: { paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  supercoachText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  disclaimerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 8, opacity: 0.8 },
  disclaimerText: { color: '#64748B', fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
  // Slider Styles
  sliderContainer: { marginBottom: 25 },
  sliderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sliderTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sliderLabel: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  sliderValue: { fontSize: 18, fontWeight: '900' },
  sliderBarContainer: { height: 40, justifyContent: 'center' },
  sliderTrack: { height: 8, backgroundColor: '#334155', borderRadius: 4 },
  stepDotsRow: { position: 'absolute', width: '100%', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 0, zIndex: 1 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#334155', borderWidth: 2, borderColor: '#0F172A' },
  sliderFill: { height: 8, borderRadius: 4, position: 'absolute' },
  sliderThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF', position: 'absolute', borderWidth: 4, transform: [{ translateX: -12 }], zIndex: 2 },
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)' },
  modalContent: { flex: 1, backgroundColor: '#0F172A' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#FFF' },
  modalScroll: { padding: 20 },
  modalIntro: { fontSize: 18, color: '#CBD5E1', fontWeight: '800', marginBottom: 30, textAlign: 'center' },
  libidoResultCard: { 
    marginVertical: 30, 
    borderRadius: 24, 
    padding: 24, 
    alignItems: 'center',
    backgroundColor: '#1E293B'
  },
  libidoResultHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  libidoResultLabel: { fontSize: 13, fontWeight: '900', color: '#F472B6', marginLeft: 8, letterSpacing: 1 },
  libidoResultValue: { fontSize: 32, fontWeight: '900', color: '#FFF', marginBottom: 16 },
  libidoProgressBg: { width: '100%', height: 6, backgroundColor: '#334155', borderRadius: 3, overflow: 'hidden' },
  libidoProgressFill: { height: '100%', backgroundColor: '#F472B6', borderRadius: 3 },
  saveBtn: { marginBottom: 40, borderRadius: 18, overflow: 'hidden' },
  saveBtnGradient: { paddingVertical: 18, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },
});
