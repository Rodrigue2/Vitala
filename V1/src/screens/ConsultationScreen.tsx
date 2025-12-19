import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Animated } from 'react-native';
import AnimatedPressable from '../components/AnimatedPressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Consultation'>;

const cards = [
  { key: 'generaliste', title: 'Généraliste', icon: 'medkit-outline' },
  { key: 'gynecologue', title: 'Gynécologue', icon: 'woman-outline' },
  { key: 'pediatrie', title: 'Pédiatrie', icon: 'happy-outline' },
  { key: 'dentiste', title: 'Dentiste', icon: 'medkit-outline' },
  { key: 'cardiologue', title: 'Cardiologue', icon: 'heart-outline' },
  { key: 'diabetologue', title: 'Diabétologue', icon: 'flask-outline' },
] as const;

const ConsultationScreen = ({ navigation }: Props) => {
  // Génère une liste de jours à partir d'aujourd'hui (21 jours)
  const days = React.useMemo(() => {
    const today = new Date();
    return Array.from({ length: 21 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return d;
    });
  }, []);

  const [selectedDate, setSelectedDate] = React.useState<string>(() => {
    const t = new Date();
    return `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}`;
  });

  const dayShort = (d: Date) => ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][d.getDay()];
  const keyFor = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

  const onSelect = (key: 'generaliste'|'gynecologue'|'pediatrie'|'dentiste'|'cardiologue'|'diabetologue') => {
    navigation.navigate('ConsultationCategorie', { category: key });
  };

  // Animations d'apparition pour les cartes
  const anims = React.useRef(
    cards.map(() => ({
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(16),
    }))
  ).current;

  React.useEffect(() => {
    const seq = cards.map((_, idx) =>
      Animated.parallel([
        Animated.timing(anims[idx].opacity, { toValue: 1, duration: 380, delay: idx * 80, useNativeDriver: true }),
        Animated.timing(anims[idx].translateY, { toValue: 0, duration: 380, delay: idx * 80, useNativeDriver: true }),
      ])
    );
    Animated.stagger(60, seq).start();
  }, [anims]);

  return (
    <SafeAreaView style={styles.container}>
  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Header (même style que ConsultationCategorie) */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.title}>Consultation</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton}><Ionicons name="heart-outline" size={18} color="#6B7280"/></Pressable>
            <Pressable style={styles.iconButton}><Ionicons name="share-social-outline" size={18} color="#6B7280"/></Pressable>
          </View>
        </View>

        {/* Calendrier (jours) */}
        <View style={styles.weekHeaderRow}>
          <Text style={styles.weekTitle}>Date</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.weekScroll}
        >
          {days.map((d) => {
            const selected = selectedDate === keyFor(d);
            return (
              <Pressable
                key={keyFor(d)}
                onPress={() => setSelectedDate(keyFor(d))}
                style={styles.dayItem}
              >
                <Text style={[styles.dayLabel, selected && { color: '#034b42ff', fontWeight: '700' }]}>
                  {dayShort(d)}
                </Text>
                <View style={[styles.dayPill, selected && styles.dayPillSelected]}>
                  <Text style={[styles.dateNumber, selected && { color: '#fff' }]}>
                    {d.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.list}>
            <Text style={styles.learningTitle}>Dossier médical</Text>
          {cards.map((c, idx) => (
            <Animated.View key={c.key} style={{
              transform: [{ translateY: anims[idx].translateY }],
              opacity: anims[idx].opacity,
            }}>
            <AnimatedPressable style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1, borderRadius: 20, overflow: 'hidden' }]} onPress={() => onSelect(c.key)}>
              <LinearGradient
                colors={['#238f89ff', '#034b42ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.consultButton}
              >
                <View>
                  <Text style={styles.consultTitle}>
                    <Ionicons name={c.icon as any} size={22} color="#fff" /> {c.title}
                  </Text>
                  <Text style={styles.consultSubtitle}>Consulter un {c.title.toLowerCase()}</Text>
                </View>
                <Ionicons name="arrow-forward" size={22} color="#fff" />
              </LinearGradient>
            </AnimatedPressable>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

    </SafeAreaView>
  );
};

export default ConsultationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 20 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6', marginLeft: 8 },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    marginRight: 8,
  },
  list: {
    gap: 12,
  },
  weekHeaderRow: {
    marginTop: 6,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0B2221',
  },
  weekScroll: {
    paddingVertical: 6,
  },
  dayItem: {
    alignItems: 'center',
    marginRight: 12,
  },
  dayLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  dayPill: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6F5',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dayPillSelected: {
    backgroundColor: '#034b42ff',
    borderColor: '#034b42ff',
  },
  dateNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0B2221',
  },
  consultButton: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  consultTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  consultSubtitle: {
    color: '#dfe1e6ff',
    marginTop: 4,
  },
  learningTitle: {
    marginLeft: 10,
    marginTop: 15,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#111',
  },
});
