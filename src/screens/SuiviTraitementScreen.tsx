import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { TreatmentService, Traitement } from '../services/TreatmentService';

type Props = NativeStackScreenProps<RootStackParamList, 'SuiviTraitement'>;

export default function SuiviTraitementScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const [traitement, setTraitement] = React.useState<Traitement | null>(null);
  const [rappels, setRappels] = React.useState<string[]>([]);
  const [notes, setNotes] = React.useState('');
  const [newRappel, setNewRappel] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const load = async () => {
      setLoading(true);
      const t = await TreatmentService.getTraitementById(id);
      if (t) {
        setTraitement(t);
        setRappels(t.rappels || []);
        setNotes(t.notes || '');
      }
      setLoading(false);
    };
    load();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await TreatmentService.updateTraitement(id, {
        nom_medicament: traitement?.nom_medicament,
        dosage: traitement?.dosage,
        frequence_journaliere: rappels.length || traitement?.frequence_journaliere || 1,
        rappels,
        notes,
        statut: traitement?.statut || 'actif',
      });
      Alert.alert('Succès', 'Les horaires ont été enregistrés.');
    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', "Impossible d'enregistrer les modifications.");
    } finally {
      setSaving(false);
    }
  };

  const addRappel = () => {
    const t = newRappel.trim();
    if (!t || !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(t)) {
      Alert.alert('Format invalide', 'Veuillez entrer une heure au format HH:mm (ex: 08:30)');
      return;
    }
    setRappels(prev => Array.from(new Set([...prev, t])).sort());
    setNewRappel('');
  };

  const removeRappel = (t: string) => {
    setRappels(prev => prev.filter(x => x !== t));
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Chargement...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.title} numberOfLines={1}>{traitement?.nom_medicament}</Text>
            {!!traitement?.dosage && <Text style={styles.subtitle}>{traitement.dosage}</Text>}
          </View>
          <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>{saving ? '...' : 'ENREGISTRER'}</Text>
          </Pressable>
        </View>

        {/* Reminder info box */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={18} color="#039790" style={{ marginRight: 8 }} />
          <Text style={styles.infoText}>
            Modifiez ici les <Text style={{ fontWeight: '700' }}>heures de prise</Text> de ce médicament.
            Les rappels seront mis à jour immédiatement.
          </Text>
        </View>

        {/* Reminders */}
        <Text style={styles.sectionTitle}>Heures de prise</Text>
        <View style={styles.card}>
          {/* Current reminders */}
          <View style={styles.tagsWrap}>
            {rappels.length === 0 && (
              <Text style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: 14 }}>Aucun rappel configuré.</Text>
            )}
            {rappels.map(r => (
              <View key={r} style={styles.tagChip}>
                <Ionicons name="time-outline" size={14} color="#039790" style={{ marginRight: 4 }} />
                <Text style={styles.tagText}>{r}</Text>
                <Pressable onPress={() => removeRappel(r)} style={styles.tagX} accessibilityLabel={`Supprimer ${r}`}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </Pressable>
              </View>
            ))}
          </View>

          {/* Add new reminder */}
          <View style={styles.addRow}>
            <TextInput
              placeholder="Ajouter une heure (HH:mm)"
              value={newRappel}
              onChangeText={setNewRappel}
              onSubmitEditing={addRappel}
              style={styles.input}
              placeholderTextColor="#9CA3AF"
              keyboardType="numbers-and-punctuation"
              returnKeyType="done"
            />
            <Pressable onPress={addRappel} style={styles.addBtn} accessibilityLabel="Ajouter heure">
              <Ionicons name="add" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>

        {/* Quick presets */}
        <Text style={styles.sectionTitle}>Préréglages rapides</Text>
        <View style={styles.card}>
          <View style={styles.presetsWrap}>
            {[
              { label: '1×/jour (Matin)', times: ['08:00'] },
              { label: '1×/jour (Soir)', times: ['20:00'] },
              { label: '2×/jour', times: ['08:00', '20:00'] },
              { label: '3×/jour', times: ['08:00', '13:00', '20:00'] },
            ].map(preset => (
              <Pressable
                key={preset.label}
                style={styles.presetChip}
                onPress={() => setRappels(preset.times)}
              >
                <Text style={styles.presetText}>{preset.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Notes */}
        <Text style={styles.sectionTitle}>Notes</Text>
        <View style={styles.card}>
          <TextInput
            placeholder="Observations, effets secondaires…"
            value={notes}
            onChangeText={setNotes}
            style={styles.notesInput}
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={4}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' },
  title: { fontSize: 18, fontWeight: '900', color: '#0B2221' },
  subtitle: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  saveBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#039790' },
  saveBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },

  infoBox: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0FDFA', borderRadius: 12, padding: 12, marginBottom: 20 },
  infoText: { flex: 1, fontSize: 13, color: '#374151', lineHeight: 18 },

  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#64748B', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#EEF2F7', marginBottom: 20 },

  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  tagChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDFA', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: '#CCFBF1' },
  tagText: { fontSize: 14, color: '#0F766E', fontWeight: '700', marginRight: 4 },
  tagX: { marginLeft: 2 },

  addRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  input: { flex: 1, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginRight: 10, backgroundColor: '#FAFAFA', color: '#111', fontSize: 15 },
  addBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#039790', alignItems: 'center', justifyContent: 'center' },

  presetsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  presetText: { fontSize: 13, color: '#334155', fontWeight: '600' },

  notesInput: { minHeight: 100, textAlignVertical: 'top', color: '#111', fontSize: 14, lineHeight: 20 },
});
