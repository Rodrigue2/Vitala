import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Image, ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';

 type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationCategorie'>;

const titleMap: Record<Props['route']['params']['category'], string> = {
  generaliste: 'Généraliste',
  gynecologue: 'Gynécologue',
  pediatrie: 'Pédiatrie',
  dentiste: 'Dentiste',
  cardiologue: 'Cardiologue',
  diabetologue: 'Diabétologue',
};

const ConsultationCategorieScreen = ({ route, navigation }: Props) => {
  const { category } = route.params;

  // Métadonnées par catégorie (nom, spécialité, tarif horaire)
  const metaByCategory: Record<Props['route']['params']['category'], { name: string; specialty: string; rate: string; image?: ImageSourcePropType }> = {
    generaliste: { name: 'Dr. Amadou Koné', specialty: 'Généraliste', rate: '15 000 F/h', image: require('../../assets/docteur-africain.png') },
    gynecologue: { name: 'Dr. Aïcha Traoré', specialty: 'Gynécologue', rate: '25 000 F/h', image: require('../../assets/docteur-africain.png') },
    pediatrie: { name: 'Dr. Francis Kouadio', specialty: 'Pédiatre', rate: '18 000 F/h', image: require('../../assets/docteur-africain.png') },
    dentiste: { name: 'Dr. Logan Mason', specialty: 'Dentiste', rate: '20 000 F/h', image: require('../../assets/docteur-africain.png') },
    cardiologue: { name: 'Dr. Marie Diarra', specialty: 'Cardiologue', rate: '30 000 F/h', image: require('../../assets/docteur-africain.png') },
    diabetologue: { name: 'Dr. Ousmane Keita', specialty: 'Diabétologue', rate: '28 000 F/h', image: require('../../assets/docteur-africain.png') },
  };

  const info = metaByCategory[category];

  // Dates & créneaux
  const days = React.useMemo(() => {
    const today = new Date();
    return Array.from({ length: 21 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return d;
    });
  }, []);

  // Libellé du mois actuel (ex: Octobre 2025)
  const monthLabel = React.useMemo(() => {
    const now = new Date();
    const s = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, []);

  const [selectedDate, setSelectedDate] = React.useState<string>(() => {
    const t = new Date();
    return `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}`;
  });
  const dayShort = (d: Date) => ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][d.getDay()];
  const keyFor = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

  type Segment = 'Matin' | 'Après‑midi' | 'Soir' | 'Nuit';
  const segments: Segment[] = ['Matin', 'Après‑midi', 'Soir', 'Nuit'];
  const hoursBySegment: Record<Segment, string[]> = {
    'Matin': ['08:00', '08:30', '09:00', '09:30', '10:00'],
    'Après‑midi': ['13:00', '13:30', '14:00', '15:00', '16:00'],
    'Soir': ['18:00', '18:30', '19:00', '19:30'],
    'Nuit': ['21:00', '21:30', '22:00'],
  };

  const [segment, setSegment] = React.useState<Segment>('Matin');
  const [selectedHour, setSelectedHour] = React.useState<string | null>(null);
  const todayKey = React.useMemo(() => keyFor(new Date()), []);
  const isTodaySelected = selectedDate === todayKey;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.title}>{titleMap[category]}</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton}><Ionicons name="heart-outline" size={18} color="#6B7280"/></Pressable>
            <Pressable style={styles.iconButton}><Ionicons name="share-social-outline" size={18} color="#6B7280"/></Pressable>
          </View>
        </View>

        {/* Carte médecin */}
        <View style={styles.doctorCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={styles.photoHolder}>
              {info.image ? (
                <Image source={info.image} style={styles.photo} resizeMode="cover" />
              ) : (
                <Ionicons name="person" size={40} color="#6B7280" />
              )}
            </View>
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.doctorName}>{info.name}</Text>
              <Text style={styles.doctorSpec}>{info.specialty}</Text>
            </View>
          </View>
          <Text style={styles.rate}>{info.rate}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}><Text style={styles.statValue}>12 ans</Text><Text style={styles.statLabel}>Expérience</Text></View>
          <View style={styles.statItem}><Text style={styles.statValue}>1 744</Text><Text style={styles.statLabel}>Patients</Text></View>
          <View style={styles.statItem}><Text style={styles.statValue}><Ionicons name="star" size={12} color="#F59E0B"/> 3.6k</Text><Text style={styles.statLabel}>Avis</Text></View>
        </View>

        {/* Onglets (indicatifs) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
          {['Horaires', 'À propos', 'Expériences', 'Avis'].map((t, idx) => (
            <View key={t} style={[styles.tabChip, idx === 0 && styles.tabChipActive]}>
              <Text style={[styles.tabText, idx === 0 && styles.tabTextActive]}>{t}</Text>
            </View>
          ))}
        </ScrollView>

  {/* Mois courant */}
  <Text style={styles.sectionTitle}>{monthLabel}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
          {days.map((d) => {
            const k = keyFor(d);
            const selected = selectedDate === k;
            return (
              <Pressable key={k} onPress={() => setSelectedDate(k)} style={styles.dayItem}>
                <Text style={[styles.dayLabel, selected && { color: '#034b42ff', fontWeight: '700' }]}>{dayShort(d)}</Text>
                <View style={[styles.dayPill, selected && styles.dayPillSelected]}>
                  <Text style={[styles.dateNumber, selected && { color: '#fff' }]}>{d.getDate()}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Créneaux */}
        <Text style={styles.sectionTitle}>Heure</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmentRow}>
          {segments.map((s) => (
            <Pressable key={s} onPress={() => { setSegment(s); setSelectedHour(null); }} style={[styles.segmentChip, segment === s && styles.segmentChipActive]}>
              <Text style={[styles.segmentText, segment === s && styles.segmentTextActive]}>{s}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.slotsWrap}>
          {(isTodaySelected ? ['Maintenant', ...hoursBySegment[segment]] : hoursBySegment[segment]).map((h) => {
            const sel = selectedHour === h;
            return (
              <Pressable key={h} onPress={() => setSelectedHour(h)} style={[styles.slotChip, sel && styles.slotChipActive]}>
                <Text style={[styles.slotText, sel && styles.slotTextActive]}>{h}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* CTA */}
        <Pressable
          disabled={!selectedHour}
          onPress={() => {
            if (!selectedHour) return;
            navigation.navigate('ConsultationCall', {
              category,
              dateKey: selectedDate,
              hour: selectedHour,
              doctor: { name: info.name, specialty: info.specialty, image: (info.image as unknown as number | undefined) },
            });
          }}
          style={{ marginTop: 16, borderRadius: 16, overflow: 'hidden', opacity: selectedHour ? 1 : 0.6 }}
        >
          <LinearGradient colors={["#238f89ff", "#034b42ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>{selectedHour ? `Confirmer ${selectedHour}` : 'Sélectionnez une heure'}</Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ConsultationCategorieScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6', marginLeft: 8 },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0B2221',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  doctorCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photoHolder: { width: 60, height: 60, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EEF2F7' },
  photo: { width: 60, height: 60, borderRadius: 16 },
  doctorName: { fontSize: 16, fontWeight: '800', color: '#0B2221' },
  doctorSpec: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  rate: { color: '#034b42ff', fontWeight: '800' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 14, fontWeight: '800', color: '#111827' },
  statLabel: { fontSize: 12, color: '#6B7280' },
  tabChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F9FAFB', marginRight: 8 },
  tabChipActive: { backgroundColor: '#034b42ff' },
  tabText: { fontSize: 13, color: '#374151' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0B2221', marginTop: 8, marginBottom: 6 },
  dayItem: { alignItems: 'center', marginRight: 12 },
  dayLabel: { fontSize: 12, color: '#6B7280', marginBottom: 6 },
  dayPill: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6F5', borderWidth: 1, borderColor: '#E5E7EB' },
  dayPillSelected: { backgroundColor: '#034b42ff', borderColor: '#034b42ff' },
  dateNumber: { fontSize: 14, fontWeight: '800', color: '#0B2221' },
  segmentRow: { paddingVertical: 6 },
  segmentChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', marginRight: 8 },
  segmentChipActive: { backgroundColor: '#034b42ff', borderColor: '#034b42ff' },
  segmentText: { fontSize: 13, color: '#374151' },
  segmentTextActive: { color: '#FFFFFF', fontWeight: '800' },
  slotsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  slotChipActive: { backgroundColor: '#034b42ff', borderColor: '#034b42ff' },
  slotText: { fontSize: 13, color: '#111827' },
  slotTextActive: { color: '#FFFFFF', fontWeight: '800' },
  ctaBtn: { paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
  },
});
