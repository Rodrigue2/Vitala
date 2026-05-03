import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Image, ActivityIndicator, Alert, Dimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<RootStackParamList, 'DocumentGallery'>;

interface DocumentItem {
  id: string;
  uri: string;
  date: string;
  side?: 'recto' | 'verso';
}

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 2;
const GAP = 16;
const PADDING = 24;
const ITEM_WIDTH = (width - (PADDING * 2) - (GAP * (COLUMN_COUNT - 1))) / COLUMN_COUNT;

export default function DocumentGalleryScreen({ navigation, route }: Props) {
  const { documentType, mode, ordonnanceId } = route.params;
  const isInsurance = documentType === 'insurance_card';
  const title = isInsurance ? "Cartes d'assurance" : "Ordonnances";
  const STORAGE_KEY = `vitalia_saved_docs_${documentType}`;

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setDocuments(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const saveDocuments = async (newDocs: DocumentItem[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newDocs));
      setDocuments(newDocs);
    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', 'Impossible de sauvegarder le document.');
    }
  };

  const handleActionTrigger = (source: 'camera' | 'gallery') => {
    if (isInsurance) {
      Alert.alert(
        "Carte d'assurance",
        "Quelle face de la carte souhaitez-vous ajouter ?",
        [
          { text: "Recto (Face)", onPress: () => pickImage(source, 'recto') },
          { text: "Verso (Arrière)", onPress: () => pickImage(source, 'verso') },
          { text: "Annuler", style: "cancel" }
        ]
      );
    } else {
      pickImage(source);
    }
  };

  const pickImage = async (source: 'camera' | 'gallery', side?: 'recto' | 'verso') => {
    let permissionResult;
    
    if (source === 'camera') {
      permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    } else {
      permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    }

    if (permissionResult.granted === false) {
      Alert.alert("Permission requise", "L'accès est nécessaire pour continuer.");
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false, // Pas de redimensionnement demandé
      quality: 0.8,
    };

    let pickerResult;
    if (source === 'camera') {
      pickerResult = await ImagePicker.launchCameraAsync(options);
    } else {
      pickerResult = await ImagePicker.launchImageLibraryAsync(options);
    }

    if (!pickerResult.canceled) {
      const newItem: DocumentItem = {
        id: Date.now().toString(),
        uri: pickerResult.assets[0].uri,
        date: new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        side
      };

      const updatedDocs = [newItem, ...documents].slice(0, 6); // Keep last 6
      await saveDocuments(updatedDocs);
    }
  };

  const deleteDocument = (id: string) => {
    Alert.alert("Supprimer", "Voulez-vous vraiment supprimer ce document ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: 'destructive', onPress: () => {
        const updatedDocs = documents.filter(d => d.id !== id);
        saveDocuments(updatedDocs);
      }}
    ]);
  };

  const handleSelectDocument = (docId: string) => {
    if (mode === 'select' && ordonnanceId) {
      navigation.navigate('PharmacySelection', {
        ordonnanceId: ordonnanceId,
        insuranceId: docId,
      });
    }
  };

  const handleSendToPharmacy = (docId: string) => {
    Alert.alert(
      "Assurance requise ?",
      "Voulez-vous ajouter une carte d'assurance à votre demande pour la pharmacie ?",
      [
        {
          text: "Oui",
          onPress: () => navigation.navigate('DocumentGallery', { documentType: 'insurance_card', mode: 'select', ordonnanceId: docId }),
        },
        {
          text: "Non",
          onPress: () => navigation.navigate('PharmacySelection', { ordonnanceId: docId }),
        },
        { text: "Annuler", style: "cancel" }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.actionButton} onPress={() => handleActionTrigger('camera')}>
              <LinearGradient
                colors={['#039790', '#02665E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionGradient}
              >
                <Ionicons name="camera" size={24} color="#FFFFFF" style={{ marginBottom: 4 }} />
                <Text style={styles.actionText}>Prendre photo</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={() => handleActionTrigger('gallery')}>
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionGradient}
              >
                <Ionicons name="images" size={24} color="#FFFFFF" style={{ marginBottom: 4 }} />
                <Text style={styles.actionText}>Importer</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            {documents.length > 0 
              ? `Vos 6 récents documents (${documents.length}/6)` 
              : "Aucun document enregistré."}
          </Text>

          {loading ? (
            <ActivityIndicator size="large" color="#039790" style={{ marginTop: 40 }} />
          ) : (
            <View style={styles.grid}>
              {documents.map((doc) => (
                <TouchableOpacity 
                  key={doc.id} 
                  style={[styles.card, mode === 'select' && styles.cardSelectable]}
                  activeOpacity={0.8}
                  onPress={() => mode === 'select' ? handleSelectDocument(doc.id) : null}
                  disabled={mode !== 'select'}
                >
                  <Image source={{ uri: doc.uri }} style={styles.image} resizeMode="cover" />
                  
                  {mode !== 'select' && (
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteDocument(doc.id)}>
                      <Ionicons name="trash" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}

                  <View style={styles.cardInfo}>
                    <Text style={styles.cardDate}>{doc.date}</Text>
                    {isInsurance && doc.side && (
                      <View style={[styles.badge, doc.side === 'recto' ? styles.badgeRecto : styles.badgeVerso]}>
                        <Text style={styles.badgeText}>{doc.side.toUpperCase()}</Text>
                      </View>
                    )}
                  </View>

                  {!isInsurance && mode !== 'select' && (
                    <TouchableOpacity style={styles.sendPromoBtn} onPress={() => handleSendToPharmacy(doc.id)}>
                      <Ionicons name="paper-plane" size={14} color="#FFFFFF" />
                      <Text style={styles.sendPromoText}>Envoyer à la pharmacie</Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

        </ScrollView>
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
    paddingVertical: 15 
  },
  backButton: { 
    width: 44, 
    height: 44, 
    borderRadius: 22, 
    backgroundColor: '#FFFFFF', 
    justifyContent: 'center', 
    alignItems: 'center', 
    elevation: 2, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 4 
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  scrollContent: { padding: PADDING, paddingBottom: 40 },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: GAP,
    marginBottom: 30,
  },
  actionButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  actionGradient: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: GAP,
  },
  card: {
    width: ITEM_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: GAP,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardSelectable: {
    borderColor: '#3B82F6',
    borderWidth: 2,
    shadowColor: '#3B82F6',
    shadowOpacity: 0.2,
  },
  image: {
    width: '100%',
    height: ITEM_WIDTH * 1.2,
    backgroundColor: '#F1F5F9',
  },
  deleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    padding: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  cardDate: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  badge: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeRecto: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  badgeVerso: {
    backgroundColor: '#FDF4FF',
    borderWidth: 1,
    borderColor: '#F5D0FE',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#475569',
  },
  sendPromoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: '#EFF6FF',
  },
  sendPromoText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 6,
  }
});
