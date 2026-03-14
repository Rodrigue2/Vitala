import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Image, ImageSourcePropType, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { Alert } from 'react-native';
import { getActiveDossierCode, saveRendezVous, getRendezVousByDossier, RendezVous, saveNotification } from '../services/database';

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
  const { category } = route.params;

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
      // Filtrer par service (ignore la casse et compare avec la catégorie)
      const filtered = allRdv.filter(r => r.service === category);
      setHistory(filtered.reverse()); // Plus récent en premier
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

  const handleRequestCall = async () => {
    Alert.alert(
      "Confirmer la demande",
      "Souhaitez-vous lancer une demande d'appel immédiat ? Un médecin vous répondra dès que possible.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Confirmer",
          onPress: async () => {
            try {
              const codeDossier = await getActiveDossierCode();
              if (!codeDossier) {
                Alert.alert('Erreur', 'Aucun dossier patient trouvé.');
                return;
              }

              await saveRendezVous({
                code_dossier: codeDossier,
                date_heure: new Date().toISOString().replace('T', ' ').split('.')[0],
                motif: `Demande d'appel immédiat : ${titleMap[category]}`,
                service: category,
                type_consultation: 'appel_direct',
                modalite: 'video',
                statut: 'en_attente'
              });

              // Notification automatique
              await saveNotification({
                titre: "Demande d'appel envoyée",
                description: `Votre demande d'appel immédiat en ${titleMap[category]} a été transmise.`,
                type: 'info'
              });

              const now = new Date();
              navigation.navigate('ConsultationSearch', {
                category,
                dateKey: now.toISOString().split('T')[0],
                hour: 'Maintenant'
              });
            } catch (e) {
              console.error(e);
              Alert.alert('Erreur', 'Impossible d\'enregistrer votre demande.');
            }
          }
        }
      ]
    );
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
            <Text style={styles.serviceName}>Consultation {titleMap[category]}</Text>
            <Text style={styles.serviceDesc}>
              Accédez à une expertise médicale qualifiée en {titleMap[category].toLowerCase()}.
              Nos praticiens sont disponibles pour vous accompagner dans vos soins.
            </Text>
          </View>

          <View style={styles.actionsContainer}>
            <Text style={styles.sectionTitle}>Que souhaitez-vous faire ?</Text>

            <Pressable
              onPress={handleRequestCall}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { transform: [{ scale: 0.98 }] }
              ]}
            >
              <View style={[styles.actionIconBox, { backgroundColor: '#F0FDFA' }]}>
                <Ionicons name="videocam" size={24} color="#039790" />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.actionCardTitle}>Demander un appel</Text>
                <Text style={styles.actionCardSub}>Mise en relation avec le premier médecin disponible</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>

            <Pressable
              onPress={() => {
                navigation.navigate('ConsultationBooking', {
                  doctor: { name: `Service ${titleMap[category]}`, specialty: titleMap[category] },
                  category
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
                <Text style={styles.actionCardTitle}>Programmer un RDV</Text>
                <Text style={styles.actionCardSub}>Choisir une date et une heure précises</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <View style={styles.historySection}>
            <View style={styles.historyHeader}>
              <Ionicons name="time" size={20} color="#039790" />
              <Text style={styles.historyTitle}>Historique des consultations</Text>
            </View>
            <View style={styles.historyList}>
              {history.length > 0 ? (
                history.map((item, index) => (
                  <View key={item.id?.toString() || index.toString()} style={styles.historyItem}>
                    <View style={styles.historyBullet} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyDate}>
                        {new Date(item.date_heure).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        })}
                      </Text>
                      <Text style={styles.historyDesc}>{item.motif}</Text>
                      {item.type_consultation === 'rdv_programme' && (
                        <View style={styles.typeBadge}>
                          <Text style={styles.typeBadgeText}>RDV Programmé</Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))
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
  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  historyBullet: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#039790',
    marginTop: 6,
    marginRight: 14,
    opacity: 0.6,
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
});
