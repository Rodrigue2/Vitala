import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { PharmacyService } from '../services/PharmacyService';
import { checkPharmacyStatus } from '../services/PharmacyService';
import { Pharmacy } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'PharmacySelection'>;

export default function PharmacySelectionScreen({ navigation, route }: Props) {
  const { ordonnanceId, insuranceId } = route.params;
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<number | null>(null);

  useEffect(() => {
    loadPharmacies();
  }, []);

  const loadPharmacies = async () => {
    setLoading(true);
    try {
      const results = await PharmacyService.getAllPharmacies();
      // Toutes les pharmacies partenaires Vitalia connectées
      let partners = results.filter(p => !!(p as any).is_vitalia_active);

      // Si on a des partenaires, on essaie de les filtrer par ville, sinon on garde tout
      if (partners.length > 0) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            // timeout de 3s pour la position pour ne pas bloquer l'utilisateur
            const location = await Promise.race([
              Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
              new Promise<null>((_, reject) => setTimeout(() => reject('timeout'), 3000))
            ]) as any;

            if (location) {
              const cityInfo = await PharmacyService.getCityFromCoords(location.coords.latitude, location.coords.longitude);
              
              if (cityInfo) {
                console.log('📍 [SELECTION] City detected:', cityInfo);
                const cityLower = cityInfo.toLowerCase();
                
                const filtered = partners.filter(p => 
                  p.ville.toLowerCase().includes(cityLower) || 
                  cityLower.includes(p.ville.toLowerCase()) ||
                  p.commune.toLowerCase().includes(cityLower) ||
                  cityLower.includes(p.commune.toLowerCase())
                );

                if (filtered.length > 0) {
                  partners = filtered;
                }
              }
            }
          }
        } catch (e) {
          console.warn("Location error during selection (fallback to all):", e);
        }
      }

      setPharmacies(partners);
    } catch (err) {
      console.error("Error loading pharmacies:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (selectedPharmacyId === null) return;
    const selectedPharma = pharmacies.find(p => p.id === selectedPharmacyId);
    
    navigation.navigate('PharmacyOrderTracking', {
      ordonnanceId,
      insuranceId,
      pharmacyId: selectedPharmacyId,
      pharmacyName: selectedPharma?.designation || 'Pharmacie',
      pharmacyLocation: selectedPharma?.localisation,
      pharmacyAddress: `${selectedPharma?.designation}, ${selectedPharma?.commune}, ${selectedPharma?.quartier}`,
      pharmacyLat: (selectedPharma as any)?.lat,
      pharmacyLon: (selectedPharma as any)?.lon,
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Choix de la Pharmacie</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.subtitle}>Pharmacies partenaires disponibles</Text>
          <Text style={styles.description}>
            Sélectionnez une pharmacie partenaire pour envoyer votre {insuranceId ? "ordonnance et carte d'assurance" : "ordonnance"}. Nos partenaires <Text style={{ color: '#2563EB', fontWeight: '700' }}>Vitalia connectés</Text> reçoivent vos demandes en temps réel.
          </Text>

          {loading ? (
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <ActivityIndicator size="large" color="#039790" />
              <Text style={{ marginTop: 16, color: '#64748B' }}>Recherche des partenaires...</Text>
            </View>
          ) : pharmacies.length === 0 ? (
            <View style={{ alignItems: 'center', marginTop: 40, paddingHorizontal: 20 }}>
              <Ionicons name="wifi-outline" size={48} color="#94A3B8" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#475569', marginTop: 16, textAlign: 'center' }}>Aucun partenaire connecté</Text>
              <Text style={{ fontSize: 13, color: '#94A3B8', marginTop: 8, textAlign: 'center', lineHeight: 20 }}>Il n'y a actuellement aucune pharmacie partenaire disponible dans votre zone. Réessayez plus tard.</Text>
            </View>
          ) : null}

          {!loading && pharmacies.map((pharma) => {
            const isSelected = selectedPharmacyId === pharma.id;
            return (
              <TouchableOpacity
                key={pharma.id}
                style={[styles.pharmacyCard, isSelected && styles.selectedCard]}
                onPress={() => setSelectedPharmacyId(pharma.id)}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.pharmaIconBg}>
                    <Ionicons name="medical" size={24} color={isSelected ? "#FFFFFF" : "#039790"} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={[styles.pharmaName, isSelected && styles.selectedText]}>{pharma.designation}</Text>
                    <Text style={[styles.pharmaAddress, isSelected && styles.selectedSubtext]}>
                      {pharma.quartier ? `${pharma.quartier}, ` : ''}{pharma.commune}
                    </Text>
                    <View style={styles.pharmaMeta}>
                      <Ionicons name="navigate-outline" size={14} color={isSelected ? "#E2E8F0" : "#64748B"} />
                      <Text style={[styles.pharmaDistance, isSelected && styles.selectedSubtext]}>2.5 km</Text>
                    </View>
                  </View>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={28} color="#FFFFFF" style={styles.checkIcon} />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.confirmButton, !selectedPharmacyId && styles.disabledButton]} 
            disabled={!selectedPharmacyId}
            onPress={handleConfirm}
          >
            <LinearGradient
              colors={selectedPharmacyId ? ['#039790', '#02665E'] : ['#CBD5E1', '#94A3B8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.confirmGradient}
            >
              <Text style={styles.confirmText}>Envoyer la commande</Text>
              <Ionicons name="paper-plane-outline" size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  scrollContent: { padding: 24, paddingBottom: 100 },
  subtitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginBottom: 8 },
  description: { fontSize: 14, color: '#64748B', lineHeight: 22, marginBottom: 24 },
  
  pharmacyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  selectedCard: {
    backgroundColor: '#039790',
    borderColor: '#028079',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pharmaIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 16,
  },
  pharmaName: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 4 },
  pharmaAddress: { fontSize: 13, color: '#64748B', marginBottom: 6 },
  pharmaMeta: { flexDirection: 'row', alignItems: 'center' },
  pharmaDistance: { fontSize: 12, color: '#64748B', marginLeft: 4, fontWeight: '500' },
  
  selectedText: { color: '#FFFFFF' },
  selectedSubtext: { color: '#E2E8F0' },
  checkIcon: { marginLeft: 'auto' },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  confirmButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#039790',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    shadowOpacity: 0,
    elevation: 0,
  },
  confirmGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  confirmText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
