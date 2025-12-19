import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

export default function GrossesseScreen() {
  const navigation = useNavigation<any>();

  // Etat minimal pour un suivi local (sans persistance pour le moment)
  const [week, setWeek] = React.useState<number>(12); // semaine de grossesse (0-42)
  const [day, setDay] = React.useState<number>(3); // jours additionnels (0-6)
  const [weight, setWeight] = React.useState<number>(62.0);
  const [checklist, setChecklist] = React.useState<{ hydratation: boolean; vitamines: boolean; repos: boolean }>({ hydratation: false, vitamines: false, repos: false });
  const [appointments, setAppointments] = React.useState<Array<{ id: number; date: string; note: string }>>([
    { id: 1, date: '2025-11-03 10:00', note: 'Contrôle trimestriel' },
    { id: 2, date: '2025-10-20 09:00', note: 'Échographie T2' },
  ]);
  const [newApptDate, setNewApptDate] = React.useState('');
  const [newApptNote, setNewApptNote] = React.useState('');

  const totalDays = week * 7 + day;
  const pct = Math.min(1, totalDays / (40 * 7));
  const trimester = week < 13 ? '1er trimestre' : week < 27 ? '2e trimestre' : '3e trimestre';

  // Calcul EDD (date d’accouchement estimée) à partir de l’âge gestationnel actuel
  const edd = React.useMemo(() => {
    const today = new Date();
    const remainingDays = 40 * 7 - totalDays;
    const due = new Date(today);
    due.setDate(today.getDate() + remainingDays);
    return due.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }, [totalDays]);

  const toggleChecklist = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const addAppointment = () => {
    const d = newApptDate.trim();
    const n = newApptNote.trim();
    if (!d) return;
    setAppointments((prev) => [{ id: Date.now(), date: d, note: n || 'Rendez-vous' }, ...prev]);
    setNewApptDate('');
    setNewApptNote('');
  };

  const parseDateStr = (s: string) => {
    const iso = s.replace(' ', 'T');
    const d = new Date(iso);
    return d;
  };

  const now = new Date();
  const upcomingAppointments = React.useMemo(() => appointments.filter(a => parseDateStr(a.date) >= now).sort((a, b) => +parseDateStr(a.date) - +parseDateStr(b.date)), [appointments]);
  const pastAppointments = React.useMemo(() => appointments.filter(a => parseDateStr(a.date) < now).sort((a, b) => +parseDateStr(b.date) - +parseDateStr(a.date)), [appointments]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <Text style={[styles.title, { marginLeft: 8 }]}>Suivi de grossesse</Text>
        </View>
        <Text style={styles.subtitle}>Suivi quotidien, rendez-vous et conseils</Text>

        {/* Progression */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.cardTitle}>Progression</Text>
            <Text style={styles.cardMeta}>{Math.floor(pct * 100)}%</Text>
          </View>
          <Text style={styles.bigWeek}>Semaine {week} + {day}j</Text>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${Math.floor(pct * 100)}%` }]} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.metaText}>{trimester}</Text>
            <Text style={styles.metaText}>EDD: {edd}</Text>
          </View>
          <View style={styles.steppersRow}>
            <View style={styles.stepper}>
              <Text style={styles.stepperLabel}>Sem.</Text>
              <View style={styles.stepperControls}>
                <Pressable onPress={() => setWeek((w) => Math.max(0, w - 1))} style={styles.stepBtn}><Ionicons name="remove" size={16} color="#111" /></Pressable>
                <Text style={styles.stepVal}>{week}</Text>
                <Pressable onPress={() => setWeek((w) => Math.min(42, w + 1))} style={styles.stepBtn}><Ionicons name="add" size={16} color="#111" /></Pressable>
              </View>
            </View>
            <View style={styles.stepper}>
              <Text style={styles.stepperLabel}>Jours</Text>
              <View style={styles.stepperControls}>
                <Pressable onPress={() => setDay((d) => (d - 1 + 7) % 7)} style={styles.stepBtn}><Ionicons name="remove" size={16} color="#111" /></Pressable>
                <Text style={styles.stepVal}>{day}</Text>
                <Pressable onPress={() => setDay((d) => (d + 1) % 7)} style={styles.stepBtn}><Ionicons name="add" size={16} color="#111" /></Pressable>
              </View>
            </View>
          </View>
        </View>

        {/* Checklist du jour */}
        <Text style={styles.sectionTitle}>Checklist du jour</Text>
        <View style={styles.listContainer}>
          {[
            { key: 'hydratation', label: 'Boire 8 verres d’eau' },
            { key: 'vitamines', label: 'Prendre les vitamines' },
            { key: 'repos', label: 'Repos 20 minutes' },
          ].map((it) => (
            <Pressable key={it.key} onPress={() => toggleChecklist(it.key as keyof typeof checklist)} style={styles.checkItem}>
              <View style={[styles.checkCircle, checklist[it.key as keyof typeof checklist] && styles.checkCircleOn]}>
                {checklist[it.key as keyof typeof checklist] && <Ionicons name="checkmark" size={14} color="#fff" />}
              </View>
              <Text style={styles.itemTitle}>{it.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Poids */}
        <Text style={styles.sectionTitle}>Poids</Text>
        <View style={styles.weightCard}>
          <Text style={styles.weightValue}>{weight.toFixed(1)} kg</Text>
          <View style={styles.stepperControls}>
            <Pressable onPress={() => setWeight((v) => Math.max(30, +(v - 0.5).toFixed(1)))} style={styles.stepBtn}><Ionicons name="remove" size={16} color="#111" /></Pressable>
            <Pressable onPress={() => setWeight((v) => Math.min(200, +(v + 0.5).toFixed(1)))} style={styles.stepBtn}><Ionicons name="add" size={16} color="#111" /></Pressable>
          </View>
        </View>

        {/* Rendez-vous (à venir) */}
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Rendez-vous</Text>
        </View>
        <View style={styles.listContainer}>
          <View style={styles.addApptRow}>
            <TextInput
              placeholder="YYYY-MM-DD HH:mm"
              value={newApptDate}
              onChangeText={setNewApptDate}
              style={styles.input}
              placeholderTextColor="#9CA3AF"
            />
            <TextInput
              placeholder="Note (optionnel)"
              value={newApptNote}
              onChangeText={setNewApptNote}
              style={[styles.input, { flex: 1 }]}
              placeholderTextColor="#9CA3AF"
            />
            <Pressable onPress={addAppointment} style={styles.addBtn}>
              <Ionicons name="add" size={18} color="#fff" />
            </Pressable>
          </View>

          {upcomingAppointments.map((a) => (
            <Pressable key={a.id} style={styles.listItem} onPress={() => navigation.navigate('DetailRendezVous' as any, { id: a.id, date: a.date, note: a.note })}>
              <Ionicons name="calendar-outline" size={22} color="#2563EB" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{a.date}</Text>
                {!!a.note && <Text style={styles.itemSub}>{a.note}</Text>}
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </Pressable>
          ))}
        </View>

        {/* Historique de rendez-vous (accès direct au dernier) */}
        <Text style={styles.sectionTitle}>Historique de rendez-vous</Text>
        <Pressable
          style={[styles.card, pastAppointments.length === 0 && { opacity: 0.6 }]}
          disabled={pastAppointments.length === 0}
          onPress={() => {
            if (pastAppointments.length === 0) return;
            const last = pastAppointments[0]; // plus récent
            navigation.navigate('DetailRendezVous' as any, { id: last.id, date: last.date, note: last.note });
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Ionicons name="time-outline" size={20} color="#6B7280" />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.itemTitle}>
                  {pastAppointments.length > 0 ? pastAppointments[0].date : 'Aucun rendez-vous passé'}
                </Text>
                {pastAppointments.length > 0 && !!pastAppointments[0].note && (
                  <Text style={styles.itemSub}>{pastAppointments[0].note}</Text>
                )}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24, paddingTop: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 4, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#111', marginBottom: 12, marginTop: 8 },
  listContainer: { backgroundColor: '#F9FAFB', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
      }
    }),
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  itemTitle: { fontSize: 16, fontWeight: '600', color: '#111' },
  itemSub: { fontSize: 13, color: '#6B7280' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)',
      }
    }),
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0B2221' },
  cardMeta: { fontSize: 14, color: '#6B7280', fontWeight: '700' },
  bigWeek: { fontSize: 22, fontWeight: '900', color: '#111827', marginTop: 6 },
  progressBarBg: { height: 10, backgroundColor: '#E5E7EB', borderRadius: 8, overflow: 'hidden', marginTop: 10, marginBottom: 10 },
  progressBarFill: { height: '100%', backgroundColor: '#034b42ff' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaText: { fontSize: 13, color: '#6B7280' },
  steppersRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  stepper: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#E5E7EB', flex: 1, marginRight: 10 },
  stepperLabel: { fontSize: 12, color: '#6B7280', marginBottom: 6 },
  stepperControls: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', marginHorizontal: 6 },
  stepVal: { fontSize: 16, fontWeight: '800', color: '#111827', minWidth: 26, textAlign: 'center' },
  checkItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  checkCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#034b42ff', marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  checkCircleOn: { backgroundColor: '#034b42ff' },
  weightCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#EEF2F7', marginBottom: 12, alignItems: 'center' },
  weightValue: { fontSize: 20, fontWeight: '900', color: '#111827', marginBottom: 8 },
  addApptRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, width: 160, marginRight: 8, backgroundColor: '#fff', color: '#111' },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#034b42ff', alignItems: 'center', justifyContent: 'center' },
  linkText: { color: '#034b42ff', fontWeight: '800' },
});
