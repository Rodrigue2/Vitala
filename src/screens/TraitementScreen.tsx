import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Image,
  ActivityIndicator, TextInput, Alert, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { BilansService, BilanPhysique, BILAN_SECTIONS } from '../services/BilansService';
import Constants from 'expo-constants';
import VaccinScreen from './VaccinScreen';

// Lazy-load expo-image-picker to avoid crashes if not available
let ImagePicker: any = null;
try { ImagePicker = require('expo-image-picker'); } catch (e) { }

// ─── AI extraction helper ────────────────────────────────────────────────────
async function extractBilanWithAI(imageUri: string): Promise<Partial<BilanPhysique>> {
  const GROQ_KEY: string =
    (Constants.expoConfig?.extra?.groqApiKey as string) ||
    (process.env.GROQ_API_KEY as string) ||
    '';

  if (!GROQ_KEY) {
    return {
      notes_ia: "⚠️ Aucune clé API IA configurée. Les champs ci-dessous n'ont pas pu être remplis automatiquement.",
      statut: 'error',
    };
  }

  try {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    const reader = new FileReader();
    const base64: string = await new Promise(resolve => {
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.readAsDataURL(blob);
    });

    const payload = {
      model: 'llama-3.2-90b-vision-preview', // Updated to Groq vision model
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Tu es un assistant médical. Analyse ce document (bilan biologique) et extrais les valeurs suivantes en JSON strict (uniquement le JSON, sans explication, en respectant exactement ces clés):
{
  "glycemie": "valeur en g/L ou null",
  "hemoglobine": "valeur en g/dL ou null",
  "cholesterol_total": "valeur en g/L ou null",
  "triglycerides": "valeur en g/L ou null",
  "creatinine": "valeur en mg/L ou null",
  "uree": "valeur en g/L ou null",
  "acide_urique": "valeur en mg/L ou null",
  "globules_blancs": "valeur en G/L ou null",
  "globules_rouges": "valeur en T/L ou null",
  "plaquettes": "valeur en G/L ou null",
  "tension_arterielle": "ex: 120/80 ou null",
  "saturations_o2": "valeur en % ou null",
  "notes_ia": "résumé en français du bilan en 2-3 phrases, mentionnant les valeurs anormales"
}`
            },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${base64}` },
            },
          ],
        },
      ],
      max_tokens: 600,
    };

    const aiRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    if (!aiRes.ok) throw new Error(`Groq API error: ${aiRes.status}`);

    const aiJson = await aiRes.json();
    const content = aiJson.choices?.[0]?.message?.content || '{}';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const extracted = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    return { ...extracted, statut: 'analysed' };
  } catch (err) {
    console.error('❌ AI Bilan extraction error:', err);
    return {
      notes_ia: "⚠️ L'analyse IA a échoué. Les valeurs n'ont pas pu être extraites automatiquement. Veuillez les saisir manuellement.",
      statut: 'error',
    };
  }
}



// ─── Detail Modal ────────────────────────────────────────────────────────────
function BilanDetailModal({ bilan, onClose, onCompare, canCompare }: { bilan: BilanPhysique; onClose: () => void, onCompare?: () => void, canCompare?: boolean }) {
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={{ flex: 1, backgroundColor: '#FFF' }}>
        <View style={modal.header}>
          <Text style={modal.title}>Détail du bilan</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {canCompare && onCompare && (
              <Pressable onPress={onCompare} style={modal.compareBtn}>
                <Ionicons name="analytics" size={20} color="#039790" />
                <Text style={modal.compareBtnText}>Comparer</Text>
              </Pressable>
            )}
            <Pressable onPress={onClose} style={modal.closeBtn}>
              <Ionicons name="close" size={24} color="#374151" />
            </Pressable>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
          <Text style={modal.date}>{new Date(bilan.date_bilan).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>

          {bilan.image_uri && (
            <Image source={{ uri: bilan.image_uri }} style={modal.image} resizeMode="contain" />
          )}

          {bilan.notes_ia && (
            <View style={modal.noteBox}>
              <Ionicons name="sparkles" size={16} color="#039790" style={{ marginBottom: 6 }} />
              <Text style={modal.noteText}>{bilan.notes_ia}</Text>
            </View>
          )}

          <Text style={[modal.sectionTitle, { marginTop: 16 }]}>Valeurs du bilan</Text>
          {BILAN_SECTIONS.map(section => {
            // Check if any field in this section has a value
            const hasData = section.fields.some(f => {
              const val = bilan[f.key];
              return val !== null && val !== undefined && val !== '';
            });

            if (!hasData) return null; // Don't show empty sections

            return (
              <View key={section.key} style={{ marginBottom: 16 }}>
                <Text style={modal.sectionSubtitle}>{section.emoji} {section.title}</Text>
                {section.fields.map(f => {
                  const val = bilan[f.key as keyof BilanPhysique] as string | null | undefined;
                  if (!val) return null; // Only show filled values
                  return (
                    <View key={f.key as string} style={modal.row}>
                      <Text style={modal.rowLabel}>{f.label}</Text>
                      <Text style={modal.rowVal}>
                        {val} {f.unit ? f.unit : ''}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function TraitementScreen() {
  const navigation = useNavigation<any>();
  const [bilans, setBilans] = useState<BilanPhysique[]>([]);
  const [scanning, setScanning] = useState(false);
  const [selectedBilan, setSelectedBilan] = useState<BilanPhysique | null>(null);
  const [activeTab, setActiveTab] = useState<'bilans' | 'carnet'>('bilans');

  const loadBilans = useCallback(async () => {
    const data = await BilansService.getAllBilans();
    setBilans(data);
  }, []);

  useFocusEffect(useCallback(() => { loadBilans(); }, [loadBilans]));

  const handleCompare = (id: number) => {
    setSelectedBilan(null); // Close modal
    navigation.navigate('ComparatifBilanScreen', { bilanId: id });
  };

  const handleAddBilan = () => {
    navigation.navigate('AddBilanScreen');
  };

  const pickAndScan = async (useCamera = false) => {
    if (!ImagePicker) {
      Alert.alert('Non disponible', "La galerie photo n'est pas disponible sur cette plateforme.");
      return;
    }
    try {
      const permResult = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permResult.status !== 'granted') {
        Alert.alert('Permission refusée', 'Accordez l\'accès à la caméra/galerie dans les paramètres.');
        return;
      }
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.85 });
      if (result.canceled) return;

      const uri = result.assets[0].uri;
      setScanning(true);

      // Extract with AI
      const extracted = await extractBilanWithAI(uri);

      // Navigate to AddBilanScreen with pre-filled data
      navigation.navigate('AddBilanScreen', { initialData: extracted, imageUri: uri });

    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', 'Impossible de traiter le bilan. Réessayez.');
    } finally {
      setScanning(false);
    }
  };

  const confirmDelete = (id: number) => {
    Alert.alert(
      'Supprimer ce bilan ?',
      'Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await BilansService.deleteBilan(id);
            loadBilans();
          },
        },
      ]
    );
  };

  return (
    <View style={s.container}>
      {/* Background is handled by ConstantesScreen if it's active, otherwise we show it here */}
      {activeTab === 'bilans' && <BackgroundOrbs />}

      <SafeAreaView style={{ flex: 1 }}>
        {/* Header (Only for Bilans) */}
        <View style={s.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={s.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </Pressable>
          <Text style={s.headerTitle}>Santé & Dossier</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Global Tab Switcher */}
        <View style={s.tabContainer}>
          <Pressable onPress={() => setActiveTab('bilans')} style={[s.tabButton, activeTab === 'bilans' && s.activeTabButton]}>
            <Text style={[s.tabText, activeTab === 'bilans' && s.activeTabText]}>Bilans & Analyses</Text>
          </Pressable>
          <Pressable onPress={() => setActiveTab('carnet')} style={[s.tabButton, activeTab === 'carnet' && s.activeTabButton]}>
            <Text style={[s.tabText, activeTab === 'carnet' && s.activeTabText]}>Vaccins</Text>
          </Pressable>
        </View>

        {activeTab === 'bilans' ? (
          <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

            {/* Hero add card */}
            <LinearGradient
              colors={['#039790', '#025F5A']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={s.heroCard}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.heroTitle}>Bilan de santé</Text>
                <Text style={s.heroSub}>Saisissez manuellement ou scannez un document pour pré-remplir les valeurs.</Text>

                <View style={s.heroActionsVertical}>
                  <Pressable style={s.heroBtnPrimary} onPress={handleAddBilan}>
                    <Ionicons name="create-outline" size={18} color="#039790" />
                    <Text style={s.heroBtnPrimaryText}>Saisie Manuelle</Text>
                  </Pressable>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable style={s.heroBtnSecondary} onPress={() => pickAndScan(true)}>
                      <Ionicons name="camera-outline" size={18} color="#FFF" />
                      <Text style={s.heroBtnSecondaryText}>Scanner</Text>
                    </Pressable>
                    <Pressable style={s.heroBtnSecondary} onPress={() => pickAndScan(false)}>
                      <Ionicons name="images-outline" size={18} color="#FFF" />
                      <Text style={s.heroBtnSecondaryText}>Importer</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
              <View style={s.heroIcon}>
                <Ionicons name="scan-outline" size={48} color="rgba(255,255,255,0.7)" />
              </View>
            </LinearGradient>

            {/* Analysing overlay */}
            {scanning && (
              <View style={s.scanningBanner}>
                <ActivityIndicator color="#039790" size="small" />
                <Text style={s.scanningText}>Analyse IA en cours, veuillez patienter…</Text>
              </View>
            )}

            {/* History */}
            <Text style={s.sectionTitle}>Historique des bilans</Text>
            {bilans.length === 0 ? (
              <View style={s.emptyBox}>
                <Ionicons name="document-text-outline" size={40} color="#CBD5E1" />
                <Text style={s.emptyText}>Aucun bilan pour l'instant.{'\n'}Saisissez votre premier résultat.</Text>
              </View>
            ) : (
              bilans.map(b => (
                <Pressable key={b.id} style={s.bilanCard} onPress={() => setSelectedBilan(b)}>
                  {b.image_uri && (
                    <Image source={{ uri: b.image_uri }} style={s.bilanThumb} resizeMode="cover" />
                  )}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.bilanDate}>
                      {new Date(b.date_bilan).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                    <View style={[s.badge, b.statut === 'error' && { backgroundColor: '#FEF2F2' }]}>
                      <Ionicons
                        name={b.statut === 'analysed' ? 'checkmark-circle' : b.statut === 'error' ? 'alert-circle' : 'time'}
                        size={13}
                        color={b.statut === 'analysed' ? '#10B981' : b.statut === 'error' ? '#EF4444' : '#F59E0B'}
                      />
                      <Text style={[s.badgeText, { color: b.statut === 'analysed' ? '#10B981' : b.statut === 'error' ? '#EF4444' : '#F59E0B' }]}>
                        {b.statut === 'analysed' ? 'Complété' : b.statut === 'error' ? 'Erreur' : 'En attente'}
                      </Text>
                    </View>
                    {b.notes_ia && (
                      <Text style={s.bilanNote} numberOfLines={2}>{b.notes_ia}</Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 8 }}>
                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                    <Pressable onPress={() => confirmDelete(b.id)} style={s.deleteBtn}>
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </Pressable>
                  </View>
                </Pressable>
              ))
            )}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>
            <VaccinScreen navigation={navigation} isEmbedded={true} />
          </View>
        )}
      </SafeAreaView>

      {/* Detail modal */}
      {selectedBilan && (
        <BilanDetailModal
          bilan={selectedBilan}
          onClose={() => setSelectedBilan(null)}
          canCompare={bilans.length > 1}
          onCompare={() => handleCompare(selectedBilan.id)}
        />
      )
      }
    </View >
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 10 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    marginHorizontal: 24,
    marginTop: 10,
    marginBottom: 6,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTabButton: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#039790',
    fontWeight: '800',
  },

  heroCard: {
    marginHorizontal: 20, marginVertical: 20, borderRadius: 24, padding: 24,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#039790', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
  },
  heroTitle: { color: '#FFF', fontSize: 20, fontWeight: '900', marginBottom: 6 },
  heroSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, lineHeight: 18, marginBottom: 16 },
  heroActionsVertical: { flexDirection: 'column', gap: 10, marginTop: 4 },
  heroBtnPrimary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FFF', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  heroBtnPrimaryText: { color: '#039790', fontWeight: '800', fontSize: 14 },
  heroBtnSecondary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  heroBtnSecondaryText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  heroIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  scanningBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginBottom: 12, padding: 12, backgroundColor: '#F0FDFA', borderRadius: 12 },
  scanningText: { color: '#039790', fontWeight: '700', fontSize: 14 },

  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', paddingHorizontal: 24, marginBottom: 12 },

  emptyBox: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  emptyText: { marginTop: 12, color: '#94A3B8', fontSize: 15, textAlign: 'center', lineHeight: 22 },

  bilanCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 20, marginBottom: 12,
    backgroundColor: '#FFF',
    borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0',
    padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  bilanThumb: { width: 56, height: 56, borderRadius: 10, backgroundColor: '#F1F5F9' },
  bilanDate: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ECFDF5', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 6 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  bilanNote: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  deleteBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },

  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginHorizontal: 20, marginTop: 12, padding: 14, backgroundColor: '#F8FAFC', borderRadius: 12 },
  disclaimerText: { flex: 1, fontSize: 12, color: '#94A3B8', lineHeight: 18 },
});

const modal = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  title: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  compareBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0FDFA', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  compareBtnText: { color: '#039790', fontWeight: '700', fontSize: 13 },
  date: { fontSize: 14, color: '#64748B', marginBottom: 16 },
  image: { width: '100%', height: 200, borderRadius: 16, backgroundColor: '#F1F5F9', marginBottom: 16 },
  noteBox: { backgroundColor: '#F0FDFA', borderRadius: 12, padding: 14, marginBottom: 8 },
  noteText: { fontSize: 14, color: '#0F766E', lineHeight: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#64748B', marginBottom: 12, textTransform: 'uppercase' },
  sectionSubtitle: { fontSize: 14, fontWeight: '700', color: '#374151', backgroundColor: '#F8FAFC', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, overflow: 'hidden', marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingHorizontal: 12 },
  rowLabel: { fontSize: 14, color: '#475569' },
  rowVal: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
});
