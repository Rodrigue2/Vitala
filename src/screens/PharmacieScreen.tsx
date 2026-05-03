import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, ActivityIndicator, Alert, Linking, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

import { BackgroundOrbs } from '../components/BackgroundOrbs'; 
import { PHARMACIES_SEED_DATA, PharmacyData } from '../data/pharmacies_data';
import { checkPharmacyStatus, PharmacyService } from '../services/PharmacyService';
import SecurityService from '../services/SecurityService';

type Props = NativeStackScreenProps<RootStackParamList, 'Pharmacie'>;

const { width } = Dimensions.get('window');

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
  return communeColors[commune] || '#6B7280';
};

// Haversine formula to calculate distance between two lat/lon points in km
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

interface ExtendedPharmacy extends PharmacyData {
  distance?: number;
}

const PharmacieScreen = ({ navigation }: Props) => {
  const [pharmacies, setPharmacies] = useState<ExtendedPharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number, lon: number} | null>(null);

  useEffect(() => {
    fetchNearestPharmacies();
  }, []);

  const fetchNearestPharmacies = async () => {
    setLoading(true);
    let coords = null;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        coords = { lat: location.coords.latitude, lon: location.coords.longitude };
        setUserLocation(coords);
      }
    } catch (e) {
      console.warn("Location error:", e);
    }

    let pList: ExtendedPharmacy[] = [...PHARMACIES_SEED_DATA].filter(p => !!p.is_vitalia_active);

    if (coords) {
      // 1. Calculer les distances
      pList = pList.map(p => {
        if (p.lat && p.lon) {
          return { ...p, distance: getDistance(coords!.lat, coords!.lon, p.lat, p.lon) };
        }
        return { ...p, distance: 9999 };
      });

      // 2. Identifier la ville/commune pour le filtrage
      try {
        const cityInfo = await PharmacyService.getCityFromCoords(coords.lat, coords.lon);
        if (cityInfo) {
          console.log('📍 Current City detected:', cityInfo);
          const cityLower = cityInfo.toLowerCase();
          
          // On filtre pour ne garder que les pharmacies de la même ville ou commune si possible
          const cityPartners = pList.filter(p => 
            p.ville.toLowerCase().includes(cityLower) || 
            cityLower.includes(p.ville.toLowerCase()) ||
            p.commune.toLowerCase().includes(cityLower) ||
            cityLower.includes(p.commune.toLowerCase())
          );

          if (cityPartners.length > 0) {
            pList = cityPartners;
            console.log(`✅ Filtered to ${pList.length} partners in ${cityInfo}`);
          }
        }
      } catch (geocodingError) {
        console.warn("Geocoding error, showing all partners:", geocodingError);
      }

      // 3. Trier par distance
      pList.sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
    }

    // Afficher TOUTES les pharmacies de la ville (plus de slice)
    setPharmacies(pList);
    setLoading(false);
  };

  const callPharmacy = (phone?: string) => {
    if (!phone) {
      Alert.alert("Désolé", "Aucun numéro de téléphone disponible pour cette pharmacie.");
      return;
    }
    SecurityService.setSkipNextLock(true);
    Linking.openURL(`tel:${phone}`);
  };

  const getDirections = (lat?: number, lon?: number, name?: string) => {
    if (!lat || !lon) {
      Alert.alert("Désolé", "La position GPS exacte de cette pharmacie n'est pas disponible.");
      return;
    }
    
    SecurityService.setSkipNextLock(true);
    if (Platform.OS === 'android') {
      Linking.openURL(`geo:0,0?q=${lat},${lon}(${name || 'Pharmacie'})`);
    } else {
      Alert.alert(
        "Itinéraire",
        "Choisissez l'application de navigation",
        [
          {
            text: "Google Maps",
            onPress: () => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`)
          },
          {
            text: "Apple Maps",
            onPress: () => Linking.openURL(`maps://app?daddr=${lat},${lon}`)
          },
          {
            text: "Annuler",
            style: "cancel"
          }
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
      <BackgroundOrbs />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
            <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1E293B" />
            </Pressable>
            <Text style={styles.screenTitle}>Pharmacies Proches</Text>
            <View style={{width: 44}} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100, paddingTop: 10 }}>
          
          <View style={styles.infoBanner}>
            <Ionicons name="flash" size={20} color="#7C3AED" />
            <Text style={styles.infoText}>
              {userLocation
                ? 'Pharmacies partenaires Vitalia ouvertes, triées par distance'
                : 'Pharmacies partenaires Vitalia — position non disponible'}
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
          ) : (
            <View style={styles.pharmacieList}>
              {pharmacies.map((pharma, index) => {
                return (
                  <View key={pharma.code_pharmacie || index.toString()} style={styles.pharmaItem}>
                    
                    <View style={styles.pharmaHeaderRow}>
                      <View style={[styles.pharmaIcon, { backgroundColor: getCommuneColor(pharma.commune) + '15' }]}>
                        <Ionicons name="medkit" size={24} color={getCommuneColor(pharma.commune)} />
                      </View>
                      
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pharmaName}>{pharma.designation}</Text>
                        <View style={styles.pharmaLocation}>
                          <Ionicons name="location-sharp" size={12} color="#64748B" />
                          <Text style={styles.pharmaCity}>{pharma.commune} - {pharma.quartier}</Text>
                        </View>
                        {/* Badge partenaire + ouvert */}
                        <View style={styles.statusBadge}>
                          <Ionicons name="flash" size={11} color="#7C3AED" style={{ marginRight: 3 }} />
                          <View style={[styles.statusDot, { backgroundColor: '#16A34A' }]} />
                          <Text style={[styles.statusText, { color: '#15803D' }]}>Ouvert · Partenaire Vitalia</Text>
                        </View>
                      </View>
                      
                      {pharma.distance !== undefined && pharma.distance < 9000 && (
                        <View style={styles.distanceBadge}>
                          <Text style={styles.distanceText}>{pharma.distance.toFixed(1)} km</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.pharmaActionsRow}>
                       <Pressable style={styles.actionBtnCall} onPress={() => callPharmacy(pharma.contacts)}>
                          <Ionicons name="call" size={18} color="#2563EB" />
                          <Text style={styles.actionTxtCall}>Appeler</Text>
                       </Pressable>

                       <Pressable style={styles.actionBtnMap} onPress={() => getDirections(pharma.lat, pharma.lon, pharma.designation)}>
                          <Ionicons name="navigate" size={18} color="#FFFFFF" />
                          <Text style={styles.actionTxtMap}>Itinéraire</Text>
                       </Pressable>
                    </View>

                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default PharmacieScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      paddingHorizontal: 20, 
      paddingTop: 10,
      marginBottom: 10
  },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '800', color: '#2563EB' },
  
  infoBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F0FDFA',
      padding: 12,
      marginHorizontal: 24,
      borderRadius: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: '#CCFBF1'
  },
  infoText: {
      marginLeft: 8,
      color: '#334155',
      fontSize: 13,
      fontWeight: '500',
      flex: 1
  },

  pharmacieList: { paddingHorizontal: 24, paddingBottom: 20 },
  pharmaItem: {
    backgroundColor: '#FFFFFF', 
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  pharmaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16
  },
  pharmaIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  pharmaName: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 4 },
  pharmaLocation: { flexDirection: 'row', alignItems: 'center' },
  pharmaCity: { fontSize: 13, color: '#64748B', marginLeft: 4, fontWeight: '500' },
  
  distanceBadge: {
      backgroundColor: '#F1F5F9',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8
  },
  distanceText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#475569'
  },

  pharmaActionsRow: {
      flexDirection: 'row',
      gap: 12
  },
  actionBtnCall: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#F0FDFA',
      borderWidth: 1,
      borderColor: '#CCFBF1',
      paddingVertical: 12,
      borderRadius: 12
  },
  actionTxtCall: {
      color: '#2563EB',
      fontWeight: '700',
      marginLeft: 6
  },
  actionBtnMap: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#2563EB',
      paddingVertical: 12,
      borderRadius: 12
  },
  actionTxtMap: {
      color: '#FFFFFF',
      fontWeight: '700',
      marginLeft: 6
  },

  statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 20,
      alignSelf: 'flex-start',
  },
  statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      marginRight: 5,
  },
  statusText: {
      fontSize: 11,
      fontWeight: '700',
  },
});
