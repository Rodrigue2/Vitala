import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Image, ImageSourcePropType, Dimensions, Platform, Modal, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { Alert } from 'react-native';
import { getActiveDossierCode, saveRendezVous, getRendezVousByDossier, RendezVous, saveNotification, deleteRendezVous } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthTestReminder } from '../components/HealthTestReminder';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationCategorie'>;

const titleMap: Record<Props['route']['params']['category'], string> = {
  generaliste: 'Généraliste',
  gynecologue: 'Gynécologue',
  pediatrie: 'Pédiatrie',
  dentiste: 'Dentiste',
  cardiologue: 'Cardiologue',
  diabetologue: 'Diabétologue',
  nutritionniste: 'Nutrition',
  psychologue: 'Psychologie',
  generaliste_autre: 'Médecine générale',
  ophtalmologie: 'Ophtalmologie',
  orl: 'ORL',
  gastro: 'Gastro-entérologie',
  neurologie: 'Neurologie',
  pneumologie: 'Pneumologie',
  endocrinologie: 'Endocrinologie',
  urologie: 'Urologie',
  rhumatologie: 'Rhumatologie',
  psychiatrie: 'Psychiatrie',
  interne: 'Médecine interne',
  nephrologie: 'Néphrologie',
  hematologie: 'Hématologie',
  oncologie: 'Oncologie',
  chirurgie: 'Chirurgie',
  radiologie: 'Radiologie',
  dermatologie: 'Dermatologie',
};

const ConsultationCategorieScreen = ({ route, navigation }: Props) => {
  const { category, motif } = route.params;
  const [isChoiceModalVisible, setIsChoiceModalVisible] = useState(false);
  const [showReminder, setShowReminder] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const checkReminder = async () => {
        if (category === 'pediatrie') {
          const score = await AsyncStorage.getItem('health_score');
          if (!score || score === '0') {
            setShowReminder(true);
          } else {
            setShowReminder(false);
          }
        }
      };
      checkReminder();
    }, [category])
  );


  const metaByCategory: Record<Props['route']['params']['category'], { name: string; specialty: string; rate: string; image?: ImageSourcePropType }> = {
    generaliste: { name: 'Dr. Amadou Koné', specialty: 'Généraliste', rate: '15 000 F/h', image: require('../../assets/docteur-africain.png') },
    gynecologue: { name: 'Dr. Aïcha Traoré', specialty: 'Gynécologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    pediatrie: { name: 'Dr. Francis Kouadio', specialty: 'Pédiatre', rate: '18 000 F/h', image: require('../../assets/docteur-africain.png') },
    dentiste: { name: 'Dr. Logan Mason', specialty: 'Dentiste', rate: '20 000 F/h', image: require('../../assets/docteur-africain.png') },
    cardiologue: { name: 'Dr. Marie Diarra', specialty: 'Cardiologue', rate: '30 000 F/h', image: require('../../assets/docteur-africain.png') },
    diabetologue: { name: 'Dr. Ousmane Keita', specialty: 'Diabétologue', rate: '28 000 F/h', image: require('../../assets/docteur-africain.png') },
    dermatologie: { name: 'Dr. Sarah Koné', specialty: 'Dermatologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    nutritionniste: { name: 'Mme Lyne Sako', specialty: 'Nutritionniste', rate: '20 000 F/h', image: require('../../assets/docteur-africain.png') },
    psychologue: { name: 'Dr. Paul Koffi', specialty: 'Psychologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    generaliste_autre: { name: 'Dr. Amadou Koné', specialty: 'Généraliste', rate: '15 000 F/h', image: require('../../assets/docteur-africain.png') },
    ophtalmologie: { name: 'Dr. Jean Bamba', specialty: 'Ophtalmologue', rate: '22 000 F/h', image: require('../../assets/docteur-africain.png') },
    orl: { name: 'Dr. Cissé', specialty: 'ORL', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    gastro: { name: 'Dr. Touré', specialty: 'Gastro-entérologue', rate: '28 000 F/h', image: require('../../assets/docteur-africain.png') },
    neurologie: { name: 'Dr. Yobouet', specialty: 'Neurologue', rate: '35 000 F/h', image: require('../../assets/docteur-africain.png') },
    pneumologie: { name: 'Dr. Diallo', specialty: 'Pneumologue', rate: '28 000 F/h', image: require('../../assets/docteur-africain.png') },
    endocrinologie: { name: 'Dr. Sylla', specialty: 'Endocrinologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    urologie: { name: 'Dr. Coulibaly', specialty: 'Urologue', rate: '30 000 F/h', image: require('../../assets/docteur-africain.png') },
    rhumatologie: { name: 'Dr. Ouattara', specialty: 'Rhumatologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    psychiatrie: { name: 'Dr. Aké', specialty: 'Psychiatre', rate: '30 000 F/h', image: require('../../assets/docteur-africain.png') },
    interne: { name: 'Dr. Fofana', specialty: 'Médecin interne', rate: '35 000 F/h', image: require('../../assets/docteur-africain.png') },
    nephrologie: { name: 'Dr. Yao', specialty: 'Néphrologue', rate: '30 000 F/h', image: require('../../assets/docteur-africain.png') },
    hematologie: { name: 'Dr. Boka', specialty: 'Hématologue', rate: '30 000 F/h', image: require('../../assets/docteur-africain.png') },
    oncologie: { name: 'Dr. Kassi', specialty: 'Oncologue', rate: '40 000 F/h', image: require('../../assets/docteur-africain.png') },
    chirurgie: { name: 'Dr. N\'Guessan', specialty: 'Chirurgien', rate: '50 000 F/h', image: require('../../assets/docteur-africain.png') },
    radiologie: { name: 'Dr. Konan', specialty: 'Radiologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
  };

  const info = metaByCategory[category];
  const [history, setHistory] = useState<RendezVous[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const codeDossier = await getActiveDossierCode();
      if (!codeDossier) return;

      const allRdv = await getRendezVousByDossier(codeDossier);
      const filtered = [];
      const todayStr = new Date().toISOString().split('T')[0];
      for (const d of allRdv) {
        if (d.service !== category) continue;
        const timeStr = d.date_heure.includes('T') ? d.date_heure.split('T')[1]?.substring(0, 5) : d.date_heure.split(' ')[1]?.substring(0, 5);
        const dateStr = d.date_heure.includes('T') ? d.date_heure.split('T')[0] : d.date_heure.split(' ')[0];

        if (dateStr === todayStr && timeStr < "08:00") {
          await deleteRendezVous(d.id);
          continue;
        }
        filtered.push(d);
      }
      const now = new Date().getTime();
      const sorted = filtered.sort((a, b) => {
        const tA = new Date(a.date_heure.replace(' ', 'T')).getTime();
        const tB = new Date(b.date_heure.replace(' ', 'T')).getTime();
        const isAFuture = tA >= now - 60 * 60 * 1000; // Consider future up to 1h past
        const isBFuture = tB >= now - 60 * 60 * 1000;
        
        if (isAFuture && !isBFuture) return -1;
        if (!isAFuture && isBFuture) return 1;
        if (isAFuture && isBFuture) return tA - tB; // closest future first
        return tB - tA; // most recent past first
      });
      setHistory(sorted);
    } catch (e) {
      console.error('Erreur chargement historique:', e);
    } finally {
      setIsLoading(false);
    }
  }, [category]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handleImmediateCall = () => {
    setIsChoiceModalVisible(false);
    const now = new Date();
    navigation.navigate('ConsultationSearch', {
      category,
      dateKey: now.toISOString().split('T')[0],
      hour: 'Maintenant',
      motif,
      withRadar: true
    } as any);
  };

  const handleScheduledCall = () => {
    setIsChoiceModalVisible(false);
    const now = new Date();
    navigation.navigate('ConsultationSearch', {
      category,
      dateKey: now.toISOString().split('T')[0],
      hour: '', // Case for scheduled search
      motif,
      withRadar: true
    } as any);
  };

  return (
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </Pressable>
          <Text style={styles.headerTitle}>Service {titleMap[category]}</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

          <View style={styles.heroSection}>
            <View style={styles.serviceIconContainer}>
              <LinearGradient
                colors={['#039790', '#02665E']}
                style={styles.serviceIconGradient}
              >
                <Ionicons name="medical" size={40} color="#FFF" />
              </LinearGradient>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            <Text style={styles.sectionTitle}>Que souhaitez-vous faire ?</Text>

            <Pressable
              onPress={() => setIsChoiceModalVisible(true)}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { transform: [{ scale: 0.98 }] }
              ]}
            >
              <View style={[styles.actionIconBox, { backgroundColor: '#F0FDFA' }]}>
                <Ionicons name="videocam" size={24} color="#039790" />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.actionCardTitle}>Consultation en ligne</Text>
                <Text style={styles.actionCardSub}>mise en relation avec un médecin pour téléconsultation</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>

            <Pressable
              onPress={() => {
                navigation.navigate('ConsultationBooking', {
                  doctor: { nom: `Service`, prenom: titleMap[category], specialite: titleMap[category] },
                  category,
                  motif
                });

              }}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { transform: [{ scale: 0.98 }] }
              ]}
            >
              <View style={[styles.actionIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="calendar" size={24} color="#3B82F6" />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.actionCardTitle}>RDV en clinique</Text>
                <Text style={styles.actionCardSub}>consultations en présentiel ou en ligne</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>

            <Pressable
              onPress={() => {
                const now = new Date();
                navigation.navigate('ConsultationSearch', {
                  category,
                  dateKey: now.toISOString().split('T')[0],
                  hour: '',
                  motif,
                  withRadar: false
                } as any);
              }}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { transform: [{ scale: 0.98 }] }
              ]}
            >
              <View style={[styles.actionIconBox, { backgroundColor: '#F5F3FF' }]}>
                <Ionicons name="people" size={24} color="#8B5CF6" />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.actionCardTitle}>Rechercher un médecin</Text>
                <Text style={styles.actionCardSub}>choisir son medecin</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <View style={styles.historySection}>
            <View style={styles.historyHeader}>
              <Ionicons name="time" size={20} color="#039790" />
              <Text style={styles.historyTitle}>Historique des rendez vous</Text>
            </View>
            <View style={styles.historyList}>
              {history.length > 0 ? (
                history.map((item: any, index) => {
                  const dateObj = new Date(item.date_heure.replace(' ', 'T'));
                  const formattedTime = `${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;
                  const formattedDate = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()}`;
                  
                  const isTeleconsultation = item.type_consultation === 'rdv_programme' && item.modalite === 'video';
                  
                  return (
                    <Pressable 
                      key={item.id?.toString() || index.toString()} 
                      style={[styles.listItem, { flexDirection: 'column', alignItems: 'stretch' }]} 
                      onPress={() => navigation.navigate('DetailRendezVous' as any, { 
                        id: item.id, date: item.date_heure, note: item.motif, clinique: item.nom_clinique || 'En ligne / Autre', 
                        type_consultation: item.type_consultation, modalite: item.modalite,
                        statut: item.statut
                      })}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="time-outline" size={24} color="#039790" style={{ marginRight: 12 }} />
                        <View style={{ flex: 1 }}>
                          {isTeleconsultation && item.nom_agent ? (
                            <Text style={styles.itemTitle}>Téléconsultation avec Dr {item.nom_agent} à {formattedTime}</Text>
                          ) : (
                            <Text style={styles.itemTitle}>{item.date_heure}</Text>
                          )}
                          <Text style={styles.itemSub}>{formattedDate} • {item.motif || (item.nom_clinique || 'Service ' + category)}</Text>
                        </View>
                        {!isTeleconsultation && <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />}
                      </View>
                      
                      {isTeleconsultation && (
                        <Pressable 
                          style={[
                            styles.commencerBtn, 
                            { marginTop: 12, marginLeft: 0, justifyContent: 'center' },
                            item.statut === 'annule' && { backgroundColor: '#9CA3AF' }
                          ]}
                          onPress={() => navigation.navigate('DetailRendezVous' as any, { 
                            id: item.id, date: item.date_heure, note: item.motif, clinique: item.nom_clinique || 'En ligne / Autre', 
                            type_consultation: item.type_consultation, modalite: item.modalite,
                            nom_agent: item.nom_agent, prenom_agent: item.prenom_agent,
                            statut: item.statut
                          })}
                        >
                          <Text style={styles.commencerText}>
                            {item.statut === 'annule' ? 'Annulé' : 'Voir détails et commencer'}
                          </Text>
                          {item.statut !== 'annule' && <Ionicons name="play" size={14} color="#FFF" style={{ marginLeft: 6 }} />}
                        </Pressable>
                      )}
                    </Pressable>
                  );
                })
              ) : (
                <View style={styles.emptyHistory}>
                  <Ionicons name="calendar-outline" size={40} color="#CBD5E1" />
                  <Text style={styles.emptyText}>Aucune consultation passée pour ce service.</Text>
                </View>
              )}
            </View>
          </View>

        </ScrollView>
      </SafeAreaView>

      {/* Choice Modal: Immediate vs Scheduled */}
      <Modal
        visible={isChoiceModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsChoiceModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsChoiceModalVisible(false)} />
          <View style={styles.choiceModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Téléconsultation</Text>
              <Pressable onPress={() => setIsChoiceModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>
            
            <View style={styles.choiceOptions}>
              <Pressable 
                onPress={handleImmediateCall}
                style={({ pressed }) => [
                  styles.choiceItem,
                  { backgroundColor: '#F0FDFA', borderColor: '#CCFBF1' },
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }
                ]}
              >
                <View style={[styles.choiceIcon, { backgroundColor: '#039790' }]}>
                  <Ionicons name="flash-sharp" size={24} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.choiceTitle, { color: '#039790' }]}>Téléconsultation immédiate</Text>
                  <Text style={styles.choiceSub}>Un médecin disponible tout de suite</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#039790" opacity={0.5} />
              </Pressable>

              <Pressable 
                onPress={handleScheduledCall}
                style={({ pressed }) => [
                  styles.choiceItem,
                  { backgroundColor: '#EFF6FF', borderColor: '#DBEAFE' },
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }
                ]}
              >
                <View style={[styles.choiceIcon, { backgroundColor: '#3B82F6' }]}>
                  <Ionicons name="calendar-sharp" size={24} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.choiceTitle, { color: '#3B82F6' }]}>Programmer</Text>
                  <Text style={styles.choiceSub}>Choisir un créneau pour plus tard (recherche multi-médecins)</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#3B82F6" opacity={0.5} />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <HealthTestReminder 
        visible={showReminder}
        onClose={() => setShowReminder(false)}
        onConfirm={() => {
          setShowReminder(false);
          navigation.navigate('Home', { triggerHealthTest: true } as any);
        }}
      />
    </View>
  );
};

export default ConsultationCategorieScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 10,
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

  profileSection: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
    paddingHorizontal: 24,
  },
  imageContainer: {
    marginBottom: 16,
  },
  doctorImage: {
    width: 100,
    height: 100,
    borderRadius: 40,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: -5,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 2,
  },
  doctorName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  doctorSpec: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    width: '100%',
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },

  aboutSection: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  aboutText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#64748B',
    fontWeight: '500',
  },

  bottomBar: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  priceLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#039790',
  },
  bookBtnContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  bookBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
  },
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 32,
  },
  serviceIconContainer: {
    marginBottom: 20,
    shadowColor: '#039790',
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
    paddingHorizontal: 24,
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
  historySection: {
    paddingHorizontal: 24,
    marginTop: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginLeft: 10,
  },
  historyList: {
    gap: 16,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
      }
    }),
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 4 },
  itemSub: { fontSize: 13, color: '#6B7280' },
  commencerBtn: {
    backgroundColor: '#039790',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8
  },
  commencerText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700'
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 2,
  },
  historyDesc: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 18,
    marginBottom: 4,
  },
  emptyHistory: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  typeBadge: {
    backgroundColor: '#EFF6FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  typeBadgeText: {
    color: '#3B82F6',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  choiceModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    width: '100%',
  },
  choiceOptions: {
    gap: 16,
    marginTop: 8,
  },
  choiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  choiceIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  choiceTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 2,
  },
  choiceSub: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
