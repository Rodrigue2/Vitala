import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Pressable, KeyboardAvoidingView, Platform, Dimensions, Alert, ActivityIndicator, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { PharmacyService } from '../services/PharmacyService';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const MEDICAMENTS_MOCK = [
  { id: '1', nom: 'Doliprane 1000mg', forme: 'Comprimés', prix_estime: '1 500 CFA' },
  { id: '2', nom: 'Amoxicilline 500mg', forme: 'Gélules', prix_estime: '2 200 CFA' },
  { id: '3', nom: 'Efferalgan 500mg', forme: 'Comprimés effervescents', prix_estime: '1 800 CFA' },
  { id: '4', nom: 'Smecta', forme: 'Sachets', prix_estime: '2 500 CFA' },
  { id: '5', nom: 'Ibuprofène 400mg', forme: 'Comprimés', prix_estime: '1 200 CFA' },
  { id: '6', nom: 'Spasfon', forme: 'Comprimés', prix_estime: '1 800 CFA' },
  { id: '7', nom: 'Paracétamol 500mg', forme: 'Comprimés', prix_estime: '1 000 CFA' },
  { id: '8', nom: 'Fervex', forme: 'Sachets', prix_estime: '2 800 CFA' },
  { id: '9', nom: 'Meteospasmyl', forme: 'Capsules', prix_estime: '3 000 CFA' },
  { id: '10', nom: 'Coartem', forme: 'Comprimés', prix_estime: '4 500 CFA' },
  { id: '11', nom: 'Augmentin 1g', forme: 'Comprimés', prix_estime: '6 000 CFA' },
  { id: '12', nom: 'Doliprane 500mg', forme: 'Comprimés', prix_estime: '1 000 CFA' },
  { id: '13', nom: 'Aspirine', forme: 'Comprimés', prix_estime: '1 500 CFA' },
  { id: '14', nom: 'Clamoxyl 1g', forme: 'Comprimés', prix_estime: '3 500 CFA' },
];

type Props = NativeStackScreenProps<RootStackParamList, 'MedicamentSearch'>;

const MedicamentSearchScreen = ({ navigation }: Props) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(MEDICAMENTS_MOCK);
  const [selectedMeds, setSelectedMeds] = useState<typeof MEDICAMENTS_MOCK>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showRecapModal, setShowRecapModal] = useState(false); // Ajout du Modal
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'android' ? 'keyboardDidShow' : 'keyboardWillShow',
      () => setKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === 'android' ? 'keyboardDidHide' : 'keyboardWillHide',
      () => setKeyboardVisible(false)
    );

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, []);

  const toggleSelection = (med: typeof MEDICAMENTS_MOCK[0]) => {
    const exists = selectedMeds.find(m => m.id === med.id);
    if (exists) {
      setSelectedMeds(selectedMeds.filter(m => m.id !== med.id));
    } else {
      if (selectedMeds.length >= 5) {
        Alert.alert('Limite atteinte', 'Vous ne pouvez sélectionner que 5 médicaments maximum.');
        return;
      }
      setSelectedMeds([...selectedMeds, med]);
    }
  };

  const calculateTotal = () => {
    return selectedMeds.reduce((acc, curr) => {
      const price = parseInt(curr.prix_estime.replace(/[^0-9]/g, ''), 10) || 0;
      return acc + price;
    }, 0);
  };

  const confirmOrdonnanceSelection = () => {
    if (selectedMeds.length === 0) return;
    setShowRecapModal(true); // Ouvre le reçu au lieu d'enregistrer direct
  };

  const generateAutoOrdonnance = async () => {
    setIsGenerating(true);
    try {
      const orderId = await PharmacyService.createAutoOrdonnance(
         selectedMeds.map(m => ({ nom: m.nom, forme: m.forme, prix_estime: m.prix_estime }))
      );
      if (orderId) {
         setShowRecapModal(false);
         navigation.navigate('PharmacySelection', { ordonnanceId: orderId });
      } else {
         Alert.alert('Erreur', 'Impossible de générer l\'ordonnance.');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', 'Une erreur est survenue.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSearch = (text: string) => {
    setQuery(text);
    if (text.trim() === '') {
      setResults(MEDICAMENTS_MOCK);
    } else {
      const filtered = MEDICAMENTS_MOCK.filter(m => 
        m.nom.toLowerCase().includes(text.toLowerCase())
      );
      setResults(filtered);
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
            <View style={styles.headerTitleContainer}>
               <Text style={styles.screenTitle}>Médicaments</Text>
               <Text style={styles.screenSubtitle}>Sélectionnez jusqu'à 5 médicaments</Text>
            </View>
            <View style={{width: 44}} />
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#94A3B8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Trouvez votre médicament..."
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={handleSearch}
            autoFocus={true}
          />
          {query.length > 0 && (
            <Pressable onPress={() => handleSearch('')} style={styles.clearBtn}>
               <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          )}
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => {
              const isSelected = selectedMeds.some(m => m.id === item.id);
              return (
              <Pressable 
                style={({ pressed }) => [
                  styles.resultItem, 
                  isSelected && styles.resultItemSelected,
                  pressed && { transform: [{ scale: 0.98 }] }
                ]}
                onPress={() => toggleSelection(item)}
              >
                <View style={[styles.itemIconContainer, isSelected && styles.itemIconContainerSelected]}>
                  {isSelected ? (
                    <LinearGradient
                      colors={['#0D9488', '#059669']}
                      style={styles.iconCircle}
                    >
                      <Ionicons name="checkmark" size={24} color="#FFFFFF" />
                    </LinearGradient>
                  ) : (
                    <View style={styles.iconCirclePlaceholder}>
                      <Ionicons name="bandage-outline" size={24} color="#0D9488" />
                    </View>
                  )}
                </View>

                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, isSelected && {color: '#0F766E'}]} numberOfLines={1}>{item.nom}</Text>
                  <View style={styles.itemFormeRow}>
                    <Ionicons name="layers-outline" size={12} color="#94A3B8" />
                    <Text style={styles.itemForme}>{item.forme}</Text>
                  </View>
                </View>

                <View style={styles.priceColumn}>
                  <View style={[styles.priceTag, isSelected && styles.priceTagSelected]}>
                    <Text style={[styles.priceValue, isSelected && styles.priceValueSelected]}>{item.prix_estime}</Text>
                  </View>
                  <Text style={styles.priceMeta}>prix estimé</Text>
                </View>
              </Pressable>
            )}}
            ListEmptyComponent={() => (
               <View style={styles.emptyState}>
                  <Ionicons name="search-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyText}>Aucun médicament trouvé pour "{query}"</Text>
               </View>
            )}
          />
        </KeyboardAvoidingView>

        {selectedMeds.length > 0 && !isKeyboardVisible && (
          <View style={styles.basketContainer}>
             <View style={styles.basketInfo}>
                <Text style={styles.basketCount}>{selectedMeds.length} / 5 sélectionnés</Text>
                <Text style={styles.basketSub}>Prêt pour automédication</Text>
             </View>
             <Pressable 
                style={styles.btnGenerate} 
                onPress={confirmOrdonnanceSelection}
                disabled={isGenerating || showRecapModal}
             >
                <Text style={styles.btnGenerateText}>Générer l'Ordonnance</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
             </Pressable>
          </View>
        )}
      </SafeAreaView>

      {/* MODAL DU REÇU / ORDONNANCE VIRTUELLE */}
      {showRecapModal && (
         <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
               <View style={styles.modalHeader}>
                 <Ionicons name="document-text" size={32} color="#0369A1" />
                 <Text style={styles.modalTitle}>Examen de l'Ordonnance</Text>
               </View>
               
               <View style={styles.modalList}>
                 {selectedMeds.map(med => (
                   <View key={med.id} style={styles.modalItemRow}>
                     <Text style={styles.modalItemName}>• {med.nom}</Text>
                     <Text style={styles.modalItemPrice}>{med.prix_estime}</Text>
                   </View>
                 ))}
               </View>
               
               <View style={styles.modalTotalContainer}>
                 <Text style={styles.modalTotalLabel}>Prix Total Estimé :</Text>
                 <Text style={styles.modalTotalValue}>{calculateTotal().toLocaleString('fr-FR')} CFA</Text>
               </View>

               <Text style={styles.modalDisclaimer}>
                 *Ceci est une ordonnance d'automédication générée automatiquement. Les prix sont indicatifs.
               </Text>

               <View style={styles.modalActions}>
                 <Pressable style={styles.modalBtnCancel} onPress={() => setShowRecapModal(false)}>
                   <Text style={styles.modalBtnCancelText}>Annuler</Text>
                 </Pressable>
                 <Pressable style={styles.modalBtnConfirm} onPress={generateAutoOrdonnance} disabled={isGenerating}>
                    {isGenerating ? (
                       <ActivityIndicator color="#FFFFFF" />
                    ) : (
                       <Text style={styles.modalBtnConfirmText}>Valider & Envoyer</Text>
                    )}
                 </Pressable>
               </View>
            </View>
         </View>
      )}
    </View>
  );
};

export default MedicamentSearchScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      paddingHorizontal: 20, 
      paddingTop: 10,
      marginBottom: 10
  },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    height: 56,
    paddingHorizontal: 16,
    marginHorizontal: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  searchIcon: {
    marginRight: 12
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '500',
  },
  clearBtn: {
    padding: 4
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    paddingTop: 10
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(15, 23, 42, 0.08)', 
  },
  resultItemSelected: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
    borderWidth: 1.8,
  },
  itemIconContainer: {
    marginRight: 16,
  },
  itemIconContainerSelected: {
    transform: [{ scale: 1.05 }],
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  iconCirclePlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 20,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1'
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'center'
  },
  itemName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
    letterSpacing: -0.3
  },
  itemFormeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  itemForme: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600'
  },
  priceColumn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 10
  },
  priceTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  priceTagSelected: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  priceValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '800'
  },
  priceValueSelected: {
    color: '#FFFFFF'
  },
  priceMeta: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 4,
    letterSpacing: 0.5
  },
  emptyState: {
      alignItems: 'center',
      marginTop: 60
  },
  emptyText: {
      marginTop: 16,
      color: '#94A3B8',
      fontSize: 15,
      fontStyle: 'italic'
  },
  basketContainer: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 25,
    elevation: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  basketInfo: {
    flex: 1,
  },
  basketCount: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
  },
  basketSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
    fontWeight: '500'
  },
  btnGenerate: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D9488',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 20,
    gap: 8,
  },
  btnGenerateText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(15,23,42,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modalContent: {
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.98)' : '#FFFFFF',
    width: '90%',
    borderRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 24
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 12,
    letterSpacing: -0.5
  },
  modalList: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  modalItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  modalItemName: {
    fontSize: 15,
    color: '#334155',
    fontWeight: '600',
    flex: 1
  },
  modalItemPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0D9488'
  },
  modalTotalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 20,
    marginBottom: 20
  },
  modalTotalLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B'
  },
  modalTotalValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0D9488'
  },
  modalDisclaimer: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 24,
    fontStyle: 'italic',
    lineHeight: 16
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center'
  },
  modalBtnCancelText: {
    color: '#64748B',
    fontWeight: '800',
    fontSize: 15
  },
  modalBtnConfirm: {
    flex: 1.5,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5
  },
  modalBtnConfirmText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15
  }
});
