import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, Dimensions, Modal, TouchableOpacity, Alert, Linking } from 'react-native';
import AnimatedPressable from '../components/AnimatedPressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { getActiveDossierCode, saveRendezVous, saveNotification } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthTestReminder } from '../components/HealthTestReminder';

type Props = NativeStackScreenProps<RootStackParamList, 'Consultation'>;

const cards = [
  { key: 'generaliste', title: 'Médecine générale', icon: 'medkit', color: '#3B82F6', bg: '#EFF6FF' },
  { key: 'gynecologue', title: 'Gynécologie-obstétrique', icon: 'woman', color: '#EC4899', bg: '#FDF2F8' },
  { key: 'pediatrie', title: 'Pédiatrie', icon: 'happy', color: '#F59E0B', bg: '#FFFBEB' },
  { key: 'dentiste', title: 'Dentiste', icon: 'brush', color: '#039790', bg: '#F0FDFA' },
  { key: 'cardiologue', title: 'Cardiologie', icon: 'heart', color: '#EF4444', bg: '#FEF2F2' },
  { key: 'dermatologie', title: 'Dermatologie', icon: 'body', color: '#6366F1', bg: '#EEF2FF' },
] as const;

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 16) / 2;

const otherSpecialties = [
  { key: 'nutritionniste', title: 'Nutrition', icon: 'nutrition-outline' },
  { key: 'psychologue', title: 'Psychologie', icon: 'chatbubbles-outline' },
  { key: 'generaliste_autre', title: 'Médecine générale', icon: 'medkit-outline' },
  { key: 'ophtalmologie', title: 'Ophtalmologie', icon: 'eye-outline' },
  { key: 'orl', title: 'ORL (oto-rhino-laryngologie)', icon: 'ear-outline' },
  { key: 'gastro', title: 'Gastro-entérologie', icon: 'body-outline' },
  { key: 'neurologie', title: 'Neurologie', icon: 'hardware-chip-outline' },
  { key: 'pneumologie', title: 'Pneumologie', icon: 'medical-outline' },
  { key: 'endocrinologie', title: 'Endocrinologie (diabète, hormones)', icon: 'water-outline' },
  { key: 'urologie', title: 'Urologie', icon: 'water-outline' },
  { key: 'rhumatologie', title: 'Rhumatologie', icon: 'body-outline' },
  { key: 'psychiatrie', title: 'Psychiatrie / psychologie', icon: 'chatbubbles-outline' },
  { key: 'interne', title: 'Médecine interne', icon: 'pulse-outline' },
  { key: 'nephrologie', title: 'Néphrologie (maladies des reins)', icon: 'water-outline' },
  { key: 'hematologie', title: 'Hématologie (maladies du sang)', icon: 'water-outline' },
  { key: 'oncologie', title: 'Oncologie (cancers)', icon: 'ribbon-outline' },
  { key: 'chirurgie', title: 'Chirurgie', icon: 'cut-outline' },
  { key: 'radiologie', title: 'Radiologie / imagerie médicale', icon: 'scan-outline' },
];

const ConsultationScreen = ({ navigation, route }: Props) => {
  const [modalVisible, setModalVisible] = useState(false);
  const { triageResult } = route.params || {};
  const [showAllSpecialties, setShowAllSpecialties] = useState(!triageResult);
  const [showReminder, setShowReminder] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const checkHealthScore = async () => {
        const score = await AsyncStorage.getItem('health_score');
        if (!score || score === '0') {
          setShowReminder(true);
        } else {
          setShowReminder(false);
        }
      };
      checkHealthScore();
    }, [])
  );

  const onSelect = (key: string) => {
    setModalVisible(false);
    navigation.navigate('ConsultationMotif', { category: key as any });
  };

  const anims = useRef(
    cards.map(() => ({
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(20),
      scale: new Animated.Value(0.9),
    }))
  ).current;

  useEffect(() => {
    const seq = cards.map((_, idx) =>
      Animated.parallel([
        Animated.timing(anims[idx].opacity, { toValue: 1, duration: 400, delay: idx * 50, useNativeDriver: true }),
        Animated.timing(anims[idx].translateY, { toValue: 0, duration: 400, delay: idx * 50, useNativeDriver: true }),
        Animated.spring(anims[idx].scale, { toValue: 1, friction: 6, tension: 40, useNativeDriver: true }),
      ])
    );
    Animated.stagger(50, seq).start();
  }, [anims]);

  const handleAction = async (action: any, specialty: string) => {
    if (action.code === 'CALL_EMERGENCY') {
        Linking.openURL('tel:185');
        return;
    }

    if (action.code === 'START_VIDEO') {
        const startTeleconsultation = async () => {
            try {
                const codeDossier = await getActiveDossierCode();
                if (!codeDossier) {
                    Alert.alert('Erreur', 'Aucun dossier patient trouvé.');
                    return;
                }

                await saveRendezVous({
                    code_dossier: codeDossier,
                    date_heure: new Date().toISOString().replace('T', ' ').split('.')[0],
                    motif: `Téléconsultation (IA) : ${specialty}`,
                    service: specialty,
                    type_consultation: 'appel_direct',
                    modalite: 'video',
                    statut: 'en_attente'
                });

                await saveNotification({
                    titre: "Demande de téléconsultation",
                    description: `Votre demande d'appel immédiat a été transmise.`,
                    type: 'info'
                });

                const now = new Date();
                navigation.navigate('ConsultationSearch', {
                    category: specialty as any,
                    dateKey: now.toISOString().split('T')[0],
                    hour: 'Maintenant'
                });
            } catch (e) {
                console.error(e);
                Alert.alert('Erreur', 'Impossible de lancer la demande.');
            }
        };

        startTeleconsultation();
        return;
    }

    if (action.code === 'BOOK_STANDARD' || action.code === 'BOOK_URGENT') {
        const specialtyLabel = triageResult?.recommendation?.primary?.label || specialty;
        navigation.navigate('ConsultationBooking', {
            doctor: { nom: `Service ${specialtyLabel}`, prenom: '', specialite: specialtyLabel },
            category: specialty as any
        });
        return;
    }

    if (action.code === 'FIND_GP') {
        const now = new Date();
        navigation.navigate('ConsultationSearch', {
            category: specialty as any,
            dateKey: now.toISOString().split('T')[0],
            hour: ''
        });
        return;
    }

    if (action.code === 'SHOW_MAP') {
        navigation.navigate('HospitalMap');
        return;
    }

    onSelect(specialty);
  };

  return (
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24, paddingTop: 10 }}>

          {/* Header */}
          <View style={styles.headerRow}>
            <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1E293B" />
            </Pressable>
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.title}>Consultation et RDV</Text>
              <Text style={styles.subtitle}>Choisissez une spécialité</Text>
            </View>
          </View>

          {/* Triage Recommendation Card */}
          {triageResult && (
            <View style={styles.recommendationContainer}>
              <LinearGradient
                colors={triageResult.careMode === 'EMERGENCY' ? ['#FEF2F2', '#FEE2E2'] : 
                        triageResult.careMode === 'URGENT_VISIT' ? ['#FFF7ED', '#FFEDD5'] : 
                        triageResult.careMode === 'PHYSICAL_CONSULTATION' ? ['#F0FDF4', '#DCFCE7'] :
                        ['#F0FDFA', '#CCFBF1']}
                style={styles.recommendationCard}
              >
                <View style={styles.recHeader}>
                  <View style={[
                      styles.aiBadge, 
                      triageResult.careMode === 'EMERGENCY' ? { backgroundColor: '#EF4444' } : 
                      triageResult.careMode === 'URGENT_VISIT' ? { backgroundColor: '#F59E0B' } : 
                      triageResult.careMode === 'PHYSICAL_CONSULTATION' ? { backgroundColor: '#10B981' } :
                      { backgroundColor: '#0D9488' }
                  ]}>
                    <Ionicons 
                      name={triageResult.careMode === 'EMERGENCY' ? 'alert-circle' : 
                            triageResult.careMode === 'URGENT_VISIT' ? 'time' : 
                            triageResult.careMode === 'PHYSICAL_CONSULTATION' ? 'business' : 'videocam'} 
                      size={14} 
                      color="#FFFFFF" 
                    />
                    <Text style={styles.aiBadgeText}>
                      {triageResult.careMode === 'EMERGENCY' ? 'URGENCE CRITIQUE' : 
                       triageResult.careMode === 'URGENT_VISIT' ? 'VISITE URGENTE' :
                       triageResult.careMode === 'PHYSICAL_CONSULTATION' ? 'CONSULTATION CABINET' : 
                       'TÉLÉCONSULTATION IA'}
                    </Text>
                  </View>
                  <View style={styles.statsContainer}>
                    <Text style={styles.statLabel}>Sévérité : {triageResult.severityScore}/10</Text>
                    <Text style={styles.statLabel}>{Math.round(triageResult.recommendation.primary.confidence * 100)}% Confiance</Text>
                  </View>
                </View>

                <Text style={styles.recTitle}>Orientation recommandée :</Text>
                <Text style={styles.primarySpecialty}>
                  {triageResult.recommendation.primary.label}
                </Text>
                
                <View style={styles.reasonBox}>
                  <Text style={styles.reasonText}>
                    {triageResult.recommendation.primary.reason}
                  </Text>
                </View>

                {triageResult.recommendation.alternatives.length > 0 && (
                  <View style={styles.alternativesSection}>
                    <Text style={styles.altTitle}>Alternatives possibles :</Text>
                    <View style={styles.altList}>
                      {triageResult.recommendation.alternatives.map((alt: any, i: number) => (
                        <View key={i} style={styles.altItem}>
                          <Ionicons name="medical-outline" size={14} color="#64748B" />
                          <Text style={styles.altText}>{alt.label}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Next Action Buttons V4 */}
                <View style={styles.actionsGrid}>
                  <TouchableOpacity 
                    style={[
                      styles.actionButton, 
                      triageResult.careMode === 'EMERGENCY' ? { backgroundColor: '#EA580C' } : 
                      triageResult.careMode === 'URGENT_VISIT' ? { backgroundColor: '#D97706' } :
                      triageResult.careMode === 'PHYSICAL_CONSULTATION' ? { backgroundColor: '#059669' } :
                      { backgroundColor: '#0D9488' }
                    ]}
                    onPress={() => handleAction(triageResult.actions.primary, triageResult.recommendation.primary.specialty)}
                  >
                    <Ionicons 
                      name={triageResult.actions.primary.code === 'CALL_EMERGENCY' ? 'call' : 
                            triageResult.actions.primary.code === 'SHOW_MAP' ? 'map-outline' : 'arrow-forward'} 
                      size={20} 
                      color="#FFFFFF" 
                    />
                    <Text style={styles.actionButtonText}>{triageResult.actions.primary.label}</Text>
                  </TouchableOpacity>
                  
                  {triageResult.actions.secondary && (
                    <TouchableOpacity 
                      style={[
                        styles.actionButton, 
                        { 
                          backgroundColor: '#FFFFFF', 
                          borderWidth: 2, 
                          borderColor: triageResult.careMode === 'EMERGENCY' ? '#EF4444' : '#64748B' 
                        }
                      ]}
                      onPress={() => handleAction(triageResult.actions.secondary, triageResult.recommendation.primary.specialty)}
                    >
                      <Ionicons 
                        name={triageResult.actions.secondary.code === 'SHOW_MAP' ? 'map-outline' : 
                              triageResult.actions.secondary.code === 'CALL_EMERGENCY' ? 'call' : 'business-outline'} 
                        size={20} 
                        color={triageResult.careMode === 'EMERGENCY' ? '#EF4444' : '#64748B'} 
                      />
                      <Text style={[styles.actionButtonText, { color: triageResult.careMode === 'EMERGENCY' ? '#EF4444' : '#64748B' }]}>
                        {triageResult.actions.secondary.label}
                      </Text>
                    </TouchableOpacity>
                  )}


                  {triageResult.actions.tertiary && (
                    <TouchableOpacity 
                      style={[
                        styles.actionButton, 
                        { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#EF4444' }
                      ]}
                      onPress={() => handleAction(triageResult.actions.tertiary, triageResult.recommendation.primary.specialty)}
                    >
                      <Ionicons 
                        name={triageResult.actions.tertiary.code === 'CALL_EMERGENCY' ? 'call' : 'arrow-forward'} 
                        size={20} 
                        color="#EF4444" 
                      />
                      <Text style={[styles.actionButtonText, { color: '#EF4444' }]}>
                        {triageResult.actions.tertiary.label}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

              </LinearGradient>
            </View>
          )}

          {showAllSpecialties && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {triageResult ? 'Toutes les spécialités' : 'Spécialités'}
                </Text>
              </View>

              <View style={styles.grid}>
                {cards.map((c, idx) => (
                  <Animated.View
                    key={c.key}
                    style={{
                      width: CARD_WIDTH,
                      opacity: anims[idx].opacity,
                      transform: [{ translateY: anims[idx].translateY }, { scale: anims[idx].scale }],
                      marginBottom: 16,
                    }}
                  >
                    <AnimatedPressable
                      onPress={() => onSelect(c.key)}
                      style={styles.gridCard}
                    >
                      <View style={[styles.iconCircle, { backgroundColor: c.bg }]}>
                        <Ionicons name={c.icon as any} size={32} color={c.color} />
                      </View>
                      <Text style={styles.cardTitle}>{c.title}</Text>
                      <Text style={styles.cardSub}>Disponible</Text>
                    </AnimatedPressable>
                  </Animated.View>
                ))}
              </View>

              <View style={{ paddingHorizontal: 24, marginTop: 8, marginBottom: 32 }}>
                <Pressable 
                  style={styles.otherBtn}
                  onPress={() => setModalVisible(true)}
                >
                  <Text style={styles.otherBtnText}>Voir les autres spécialités</Text>
                  <Ionicons name="chevron-down" size={20} color="#1E40AF" />
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Autres spécialités</Text>
              <Pressable onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {otherSpecialties.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.modalItem}
                  onPress={() => onSelect(item.key)}
                >
                  <View style={styles.modalItemIcon}>
                    <Ionicons name={item.icon as any} size={24} color="#3B82F6" />
                  </View>
                  <Text style={styles.modalItemText}>{item.title}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <HealthTestReminder 
        visible={showReminder}
        onClose={() => setShowReminder(false)}
        onConfirm={() => {
          setShowReminder(false);
          navigation.navigate('Home', { triggerHealthTest: true });
        }}
      />
    </View>
  );
};

export default ConsultationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  sectionHeader: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  gridCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    height: 160,
    justifyContent: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
    textAlign: 'center',
  },
  cardSub: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  otherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 8,
  },
  otherBtnText: {
    color: '#1E40AF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    maxHeight: height * 0.85, 
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  modalItemText: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '600',
  },
  recommendationContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  recommendationCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(13, 148, 136, 0.2)',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D9488',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  aiBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statsContainer: {
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  recTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 5,
  },
  primarySpecialty: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 15,
  },
  reasonBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: 15,
    borderRadius: 16,
    marginBottom: 15,
  },
  reasonText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#475569',
    fontStyle: 'italic',
  },
  alternativesSection: {
    marginBottom: 20,
  },
  altTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  altList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  altItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  altText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  actionsGrid: {
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
