import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { PharmacyService } from '../services/PharmacyService';
import { Pharmacy } from '../types';
import { BackgroundOrbs } from '../components/BackgroundOrbs'; // Import BackgroundOrbs
import { Toast } from '../components/Toast'; // Import Toast

type Props = NativeStackScreenProps<RootStackParamList, 'Pharmacie'>;

const etatColor = {
  en_attente: '#FBBF24',
  demande_envoyee: '#3B82F6',
  reponse_recue: '#10B981',
} as const;

const etatLabel = {
  en_attente: 'En attente',
  demande_envoyee: 'Envoyée',
  reponse_recue: 'Réponse reçue',
} as const;

export type Etat = keyof typeof etatColor;

const communeColors: Record<string, string> = {
  'Cocody': '#0D9488', // Teal
  'Yopougon': '#EA580C', // Orange
  'Marcory': '#2563EB', // Blue
  'Koumassi': '#7C3AED', // Purple
  'Plateau': '#059669', // Emerald
  'Adjamé': '#DC2626', // Red
  'Abobo': '#4F46E5', // Indigo
  'Bouaké': '#DB2777', // Pink
  'Yamoussoukro': '#D97706', // Amber
  'San Pedro': '#0891B2', // Cyan
  'Man': '#65A30D', // Lime
};

const getCommuneColor = (commune: string) => {
  return communeColors[commune] || '#6B7280'; // Default gray if not found
};

const DerniereOrdonnance = ({ ordonnance, onPress }: { ordonnance: any; onPress: () => void }) => {
  return (
    <Pressable style={({ pressed }) => [styles.ordCard, pressed && { transform: [{ scale: 0.98 }] }]} onPress={onPress}>
      <LinearGradient
        colors={['#FFFFFF', '#F8FAFC']}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={styles.ordHeader}>
        <View style={[styles.iconBox, { backgroundColor: '#F0FDFA' }]}>
          <Ionicons name="document-text" size={24} color="#039790" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.ordTitle}>Dernière Ordonnance</Text>
          <Text style={styles.ordSubtitle}>{ordonnance.date} • {ordonnance.medecin}</Text>
        </View>
        <View
          style={[
            styles.ordStatusBadge,
            { backgroundColor: etatColor[ordonnance.etat as Etat] + '20' },
          ]}
        >
          <Text style={[styles.ordStatusText, { color: etatColor[ordonnance.etat as Etat] }]}>
            {etatLabel[ordonnance.etat as Etat]}
          </Text>
        </View>
      </View>

      <View style={styles.ordFooter}>
        <View style={styles.pillTag}>
          <Ionicons name="medkit-outline" size={14} color="#64748B" />
          <Text style={styles.pillText}>{ordonnance.nbMedicaments} médicaments</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
      </View>
    </Pressable>
  );
};

const PharmacieScreen = ({ navigation }: Props) => {
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [pharmaciesSelectionnees, setPharmaciesSelectionnees] = useState<number[]>([]);
  const [currentOrdonnance, setCurrentOrdonnance] = useState<any>(null); // To be typed properly

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const result = await PharmacyService.getAllPharmacies();
    setPharmacies(result);

    const lastOrd = await PharmacyService.getLastOrdonnance();
    if (lastOrd) {
      setCurrentOrdonnance({
        id: lastOrd.id,
        code: lastOrd.code_ordonnance,
        date: new Date(lastOrd.date_creation).toLocaleDateString(),
        medecin: lastOrd.medecin,
        nbMedicaments: 3, // Mocked count
        etat: 'en_attente'
      });
    }
    setLoading(false);
  };

  const loadPharmacies = async () => {
    const result = await PharmacyService.getAllPharmacies();
    setPharmacies(result);
  }

  // Toast State
  const [toast, setToast] = useState<{ visible: boolean; message: string; type: 'success' | 'error' }>({
    visible: false,
    message: '',
    type: 'success',
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  const handleSearch = async (text: string) => {
    setSearchQuery(text);
    if (text.length > 2) {
      const results = await PharmacyService.searchPharmacies(text);
      setPharmacies(results);
    } else if (text.length === 0) {
      loadPharmacies();
    }
  };

  const togglePharmacieSelection = (id: number) => {
    setPharmaciesSelectionnees(prev =>
      prev.includes(id)
        ? prev.filter(pharmaId => pharmaId !== id)
        : [...prev, id]
    );
  };

  const envoyerDemande = async () => {
    if (pharmaciesSelectionnees.length === 0) {
      showToast("Veuillez sélectionner au moins une pharmacie.", 'error');
      return;
    }
    if (!currentOrdonnance) {
      showToast("Aucune ordonnance active trouvée.", 'error');
      return;
    }

    let successCount = 0;
    for (const pharmaId of pharmaciesSelectionnees) {
      const pharma = pharmacies.find(p => p.id === pharmaId);
      if (pharma) {
        const success = await PharmacyService.createDemandePrix(
          currentOrdonnance.code,
          pharma.code_pharmacie
        );
        if (success) successCount++;
      }
    }

    if (successCount > 0) {
      showToast(`Traitée ! Demande envoyée à ${successCount} pharmacie(s).`, 'success');
      setPharmaciesSelectionnees([]);
    } else {
      showToast("Erreur lors de l'envoi des demandes.", 'error');
    }
  };

  return (
    <View style={styles.container}>
      <BackgroundOrbs />

      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100, paddingTop: 10 }}>

          <Text style={styles.screenTitle}>Pharmacie</Text>

          {currentOrdonnance && (
            <DerniereOrdonnance
              ordonnance={currentOrdonnance}
              onPress={() => navigation.navigate('DetailOrdonnance', { id: currentOrdonnance.id })}
            />
          )}

          {/* Search Bar Floating */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher une pharmacie..."
              value={searchQuery}
              onChangeText={handleSearch}
              placeholderTextColor="#94A3B8"
            />
          </View>

          <Pressable onPress={envoyerDemande} style={({ pressed }) => [styles.askPriceButtonContainer, pressed && { opacity: 0.9 }]}>
            <LinearGradient
              colors={['#039790', '#02665E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.askPriceButton}
            >
              <Ionicons
                name="send"
                size={18}
                color="#fff"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.askPriceText}>
                Envoyer demande de prix
                {pharmaciesSelectionnees.length > 0 ? ` (${pharmaciesSelectionnees.length})` : ''}
              </Text>
            </LinearGradient>
          </Pressable>


          <Text style={styles.sectionTitle}>Pharmacies disponibles</Text>

          {loading ? (
            <ActivityIndicator size="large" color="#039790" style={{ marginTop: 20 }} />
          ) : (
            <View style={styles.pharmacieList}>
              {pharmacies.length === 0 ? (
                <Text style={styles.emptyText}>Aucune pharmacie trouvée.</Text>
              ) : (
                pharmacies.map(pharma => {
                  const isSelected = pharmaciesSelectionnees.includes(pharma.id);
                  return (
                    <Pressable
                      key={pharma.id}
                      onPress={() => togglePharmacieSelection(pharma.id)}
                      style={[
                        styles.pharmaItem,
                        isSelected && styles.pharmaItemSelected
                      ]}
                    >
                      <View style={[styles.pharmaIcon, { backgroundColor: getCommuneColor(pharma.commune) + '15' }]}>
                        <Ionicons
                          name="medkit"
                          size={24}
                          color={getCommuneColor(pharma.commune)}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.pharmaName}>{pharma.designation}</Text>
                        <View style={styles.pharmaLocation}>
                          <Ionicons name="location-sharp" size={12} color="#64748B" />
                          <Text style={styles.pharmaCity}>{pharma.commune} - {pharma.quartier}</Text>
                        </View>
                      </View>

                      {isSelected ? (
                        <View style={styles.checkCircleSelected}>
                          <Ionicons name="checkmark" size={16} color="#FFF" />
                        </View>
                      ) : (
                        <View style={styles.checkCircle} />
                      )}
                    </Pressable>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>

        <View style={styles.bottomNav}>
          <Pressable onPress={async () => {
            const demandes = await PharmacyService.getAllDemandes();
            alert(`Debug DB: ${demandes.length} demandes`);
          }} style={styles.debugBtn}>
            <Ionicons name="bug" size={12} color="#FFF" />
          </Pressable>

          <Pressable onPress={() => navigation.navigate('Home')} style={styles.navButton}>
            <Ionicons name="home-outline" size={20} color="#6B7280" />
            <Text style={styles.navItem}>Home</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Plan')} style={styles.navButton}>
            <Ionicons name="ribbon-outline" size={20} color="#6B7280" />
            <Text style={styles.navItem}>Plan</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Pharmacie')} style={styles.navButton}>
            <Ionicons name="medkit-outline" size={20} color="#039790" />
            <Text style={[styles.navItem, { color: '#039790', fontWeight: 'bold' }]}>Pharma</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Pass')} style={styles.navButton}>
            <Ionicons name="qr-code-outline" size={20} color="#6B7280" />
            <Text style={styles.navItem}>Pass</Text>
          </Pressable>
        </View>

        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />

      </SafeAreaView >
    </View>
  );
};

export default PharmacieScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: 10,
    color: '#1E293B',
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
    height: 56,
    marginHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '500',
  },

  // Buttons
  askPriceButtonContainer: {
    marginHorizontal: 24,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#039790',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  askPriceButton: {
    flexDirection: 'row',
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  askPriceText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 16,
    marginTop: 10,
    paddingHorizontal: 24,
  },

  // List
  pharmacieList: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  pharmaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)', // Glassy
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  pharmaItemSelected: {
    borderColor: '#039790',
    backgroundColor: '#F0FDFA',
    borderWidth: 2,
  },
  pharmaIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  pharmaName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  pharmaLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pharmaCity: {
    fontSize: 13,
    color: '#64748B',
    marginLeft: 4,
    fontWeight: '500',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
  },
  checkCircleSelected: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#039790',
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 20,
    fontStyle: 'italic',
  },

  // Bottom Nav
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
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  debugBtn: {
    position: 'absolute',
    top: -30,
    alignSelf: 'center',
    backgroundColor: '#334155',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.5
  },

  // Prescription Card
  ordCard: {
    marginHorizontal: 24,
    marginTop: 10,
    marginBottom: 24,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  ordHeader: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ordTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  ordSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  ordStatusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    position: 'absolute',
    top: 16,
    right: 16,
  },
  ordStatusText: {
    fontWeight: '700',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  ordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    marginTop: 4,
  },
  pillTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  pillText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
});
