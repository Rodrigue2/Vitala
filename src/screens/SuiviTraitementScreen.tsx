import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'SuiviTraitement'>;

export default function SuiviTraitementScreen({ route, navigation }: Props) {
  const { id, nom, detail } = route.params;

  // Etats simples pour un suivi local
  const [doseParJour, setDoseParJour] = React.useState<number>(2);
  const [priseEffectuee, setPriseEffectuee] = React.useState<boolean[]>(() => Array(7).fill(false)); // semaine courante
  const [rappels, setRappels] = React.useState<string[]>(['08:00', '20:00']);
  const [newRappel, setNewRappel] = React.useState('');
  const [notes, setNotes] = React.useState<string>('');

  const jours = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  const toggleJour = (idx: number) => {
    setPriseEffectuee((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  const addRappel = () => {
    const t = newRappel.trim();
    if (!t) return;
    setRappels((prev) => Array.from(new Set([...prev, t])));
    setNewRappel('');
  };

  const removeRappel = (t: string) => {
    setRappels((prev) => prev.filter((x) => x !== t));
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <Text style={[styles.title, { marginLeft: 8 }]} numberOfLines={1}>Suivi · {nom}</Text>
        </View>
        {!!detail && <Text style={styles.subtitle}>{detail}</Text>}

        {/* Posologie */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Posologie</Text>
            <Text style={styles.cardMeta}>{doseParJour}x/jour</Text>
          </View>
          <View style={styles.stepperControls}>
            <Pressable onPress={() => setDoseParJour((n) => Math.max(1, n - 1))} style={styles.stepBtn}><Ionicons name="remove" size={16} color="#111"/></Pressable>
            <Text style={styles.stepVal}>{doseParJour}</Text>
            <Pressable onPress={() => setDoseParJour((n) => Math.min(12, n + 1))} style={styles.stepBtn}><Ionicons name="add" size={16} color="#111"/></Pressable>
          </View>
        </View>

        {/* Adhérence (semaine) */}
        <Text style={styles.sectionTitle}>Adhérence (semaine)</Text>
        <View style={styles.weekRow}>
          {jours.map((j, idx) => (
            <Pressable key={j} onPress={() => toggleJour(idx)} style={[styles.dayPill, priseEffectuee[idx] && styles.dayPillOn]}>
              <Text style={[styles.dayText, priseEffectuee[idx] && { color: '#fff' }]}>{j}</Text>
            </Pressable>
          ))}
        </View>

        {/* Rappels */}
        <Text style={styles.sectionTitle}>Rappels</Text>
        <View style={styles.card}>
          <View style={styles.addRow}>
            <TextInput
              placeholder="HH:mm"
              value={newRappel}
              onChangeText={setNewRappel}
              style={styles.input}
              placeholderTextColor="#9CA3AF"
            />
            <Pressable onPress={addRappel} style={styles.addBtn}><Ionicons name="add" size={18} color="#fff"/></Pressable>
          </View>
          <View style={styles.tagsWrap}>
            {rappels.map((t) => (
              <View key={t} style={styles.tagChip}>
                <Text style={styles.tagText}>{t}</Text>
                <Pressable onPress={() => removeRappel(t)} style={styles.tagX}><Ionicons name="close" size={12} color="#6B7280"/></Pressable>
              </View>
            ))}
          </View>
        </View>

        {/* Notes */}
        <Text style={styles.sectionTitle}>Notes</Text>
        <View style={styles.card}>
          <TextInput
            placeholder="Observations, effets secondaires, recommandations…"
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
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24, paddingTop: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  title: { fontSize: 20, fontWeight: '900', color: '#0B2221', flexShrink: 1 },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 4, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0B2221', marginTop: 10, marginBottom: 8 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#EEF2F7', marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0B2221' },
  cardMeta: { fontSize: 14, color: '#6B7280', fontWeight: '700' },
  stepperControls: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  stepVal: { fontSize: 16, fontWeight: '800', color: '#111827', minWidth: 26, textAlign: 'center', marginRight: 8 },
  weekRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F9FAFB' },
  dayPillOn: { backgroundColor: '#034b42ff', borderColor: '#034b42ff' },
  dayText: { fontSize: 13, color: '#374151', fontWeight: '700' },
  addRow: { flexDirection: 'row', alignItems: 'center' },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, width: 120, marginRight: 8, backgroundColor: '#fff', color: '#111' },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#034b42ff', alignItems: 'center', justifyContent: 'center' },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tagChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  tagText: { fontSize: 12, color: '#374151', fontWeight: '700' },
  tagX: { marginLeft: 6 },
  notesInput: { minHeight: 100, textAlignVertical: 'top', color: '#111' },
});
