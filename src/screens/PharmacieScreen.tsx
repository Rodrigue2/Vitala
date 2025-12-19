import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { PharmacyService } from '../services/PharmacyService';
import { Pharmacy } from '../types';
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
    <Pressable style={styles.ordCard} onPress={onPress}>
      <View style={styles.ordHeader}>
        <Ionicons name="document-text-outline" size={24} color="#333" />
        <Text style={styles.ordTitle}>Ordonnance</Text>
        <View
          style={[
            styles.ordStatusBadge,
            { backgroundColor: etatColor[ordonnance.etat as Etat] },
          ]}
        >
          <Text style={styles.ordStatusText}>
            {etatLabel[ordonnance.etat as Etat]}
          </Text>
        </View>
      </View>

      <View style={styles.ordRow}>
        <Text style={styles.ordLabel}>Date :</Text>
        <Text style={styles.ordValue}>{ordonnance.date}</Text>
      </View>
      <View style={styles.ordRow}>
        <Text style={styles.ordLabel}>Médecin :</Text>
        <Text style={styles.ordValue}>{ordonnance.medecin}</Text>
      </View>
      <View style={styles.ordRow}>
        <Text style={styles.ordLabel}>Nb. médoc :</Text>
        <Text style={styles.ordValue}>{ordonnance.nbMedicaments}</Text>
      </View>

      <View style={styles.chevron}>
        <Ionicons name="chevron-forward" size={20} color="#999" />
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
      // Adapt DB object to UI component expectation for now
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
    // Re-use loadData logic or separate if needed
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
        // Envoi uniquement des codes. Le détail sera géré côté pharmacie.
        const success = await PharmacyService.createDemandePrix(
          currentOrdonnance.code, // Code Ordonnance
          pharma.code_pharmacie   // Code Pharmacie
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
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 70 }}>

        <Text style={styles.screenTitle}> <Ionicons name="medical" size={24} color="#039790" style={{ marginRight: 8 }} /> Pharmacie</Text>

        {currentOrdonnance && (
          <DerniereOrdonnance
            ordonnance={currentOrdonnance}
            onPress={() => navigation.navigate('DetailOrdonnance', { id: currentOrdonnance.id })}
          />
        )}

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher une pharmacie (nom, commune)..."
            value={searchQuery}
            onChangeText={handleSearch}
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <Pressable onPress={envoyerDemande} style={{ borderRadius: 12, overflow: 'hidden', marginTop: 10 }}>
          <LinearGradient
            colors={['#039790', '#02665E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.askPriceButton}
          >
            <Ionicons
              name="document-text-outline"
              size={18}
              color="#fff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.askPriceText}>
              Envoyer demande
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
                      isSelected && {
                        borderColor: '#039790',
                        borderWidth: 2,
                        backgroundColor: '#E0F2F1',
                      },
                    ]}
                  >
                    <Ionicons
                      name="medkit-outline"
                      size={28}
                      color={getCommuneColor(pharma.commune)}
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pharmaName}>{pharma.designation}</Text>
                      <Text style={styles.pharmaCity}>{pharma.commune} - {pharma.quartier}</Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={24} color="#039790" />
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
          console.log("DB Content:", demandes);
          alert(`Vérification DB :\nIl y a ${demandes.length} demande(s) enregistrée(s).\n\nDernière : ${JSON.stringify(demandes[demandes.length - 1] || 'Aucune', null, 2)}`);
        }} style={{ position: 'absolute', top: -40, alignSelf: 'center', backgroundColor: '#333', padding: 8, borderRadius: 8 }}>
          <Text style={{ color: '#fff', fontSize: 12 }}>🔎 Vérifier DB ({pharmacies.length} pharmas)</Text>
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
        <Pressable onPress={() => navigation.navigate('Wallet')} style={styles.navButton}>
          <Ionicons name="card-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Wallet</Text>
        </Pressable>
      </View>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />

    </SafeAreaView >
  );
};

export default PharmacieScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#111',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111',
  },
  askPriceButton: {
    flexDirection: 'row',
    backgroundColor: '#039790',
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  askPriceText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 12,
    marginTop: 10,
  },
  pharmacieList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    paddingBottom: 20,
  },
  pharmaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    elevation: 1,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pharmaName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  pharmaCity: {
    fontSize: 13,
    color: '#6B7280',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6B7280',
    marginTop: 20,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderColor: '#eef1f5ff',
    backgroundColor: '#FFF',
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
  ordCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginVertical: 12,
  },
  ordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ordTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
    flex: 1,
    color: '#111',
  },
  ordStatusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  ordStatusText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 12,
  },
  ordRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  ordLabel: {
    fontWeight: '600',
    color: '#555',
    width: 130,
  },
  ordValue: {
    color: '#111',
    fontWeight: '500',
  },
  chevron: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -10,
  },
});
