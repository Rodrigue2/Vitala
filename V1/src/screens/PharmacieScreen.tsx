import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';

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

export type Ordonnance = {
  id: number;
  etat: Etat;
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
  const ordonnanceActuelle = {
    id: 123,
    date: '15 Oct 2025',
    medecin: 'Dr. Dupont',
    nbMedicaments: 4,
    etat: 'demande_envoyee',
  };

  const pharmaciesActives = [
    { id: 1, nom: 'Pharmacie du Plateau', ville: 'Abidjan (Plateau)', icon: 'medkit-outline', color: '#3B82F6' },
    { id: 2, nom: 'Pharmacie de la Riviera', ville: 'Abidjan (Cocody)', icon: 'medkit-outline', color: '#10B981' },
    { id: 3, nom: 'Pharmacie de Marcory', ville: "Abidjan (Marcory)", icon: 'medkit-outline', color: '#F59E0B' },
    { id: 4, nom: 'Pharmacie Les Arcades', ville: 'Abidjan (Treichville)', icon: 'medkit-outline', color: '#8B5CF6' },
    { id: 5, nom: 'Pharmacie Sainte Marie', ville: 'Abidjan (Yopougon)', icon: 'medkit-outline', color: '#EC4899' },
    { id: 6, nom: 'Pharmacie Principale', ville: 'Bouaké', icon: 'medkit-outline', color: '#06B6D4' },
    { id: 7, nom: 'Pharmacie du Commerce', ville: 'Yamoussoukro', icon: 'medkit-outline', color: '#84CC16' },
    { id: 8, nom: 'Pharmacie Notre Dame', ville: 'Daloa', icon: 'medkit-outline', color: '#F97316' },
    { id: 9, nom: 'Pharmacie San Pedro Port', ville: 'San-Pédro', icon: 'medkit-outline', color: '#A855F7' },
    { id: 10, nom: 'Pharmacie Municipale', ville: 'Korhogo', icon: 'medkit-outline', color: '#EF4444' },
  ];

  // 👉 Sélection des pharmacies
  const [pharmaciesSelectionnees, setPharmaciesSelectionnees] = React.useState<number[]>([]);

  const togglePharmacieSelection = (id: number) => {
    setPharmaciesSelectionnees(prev =>
      prev.includes(id)
        ? prev.filter(pharmaId => pharmaId !== id)
        : [...prev, id]
    );
  };

  const envoyerDemande = () => {
    console.log('Pharmacies sélectionnées :', pharmaciesSelectionnees);
    // 👉 Tu peux remplacer ça par navigation ou une API call
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 70 }}>
        
        <Text style={styles.screenTitle}> <Ionicons name="medical" size={24} color="#039790" style={{ marginRight: 8 }} /> Pharmacie</Text>

        <DerniereOrdonnance
          ordonnance={ordonnanceActuelle}
          onPress={() => navigation.navigate('DetailOrdonnance', { id: ordonnanceActuelle.id })}
        />

        <Pressable onPress={envoyerDemande} style={{ borderRadius: 12, overflow: 'hidden' }}>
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


        <Text style={styles.sectionTitle}>Pharmacies actives</Text>
        <View style={styles.pharmacieList}>
          {pharmaciesActives.map(pharma => {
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
                  name={pharma.icon as any}
                  size={28}
                  color={pharma.color}
                  style={{ marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pharmaName}>{pharma.nom}</Text>
                  <Text style={styles.pharmaCity}>{pharma.ville}</Text>
                </View>
                {isSelected && (
                  <Ionicons name="checkmark-circle" size={24} color="#039790" />
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottomNav}>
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
    </SafeAreaView>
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
  askPriceButton: {
    flexDirection: 'row',
    backgroundColor: '#039790',
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  askPriceText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 12,
    marginTop: 16,
  },
  pharmacieList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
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
});
