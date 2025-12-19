import React from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

 type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationSearch'>;

const ConsultationSearchScreen = ({ route, navigation }: Props) => {
  const { doctor, category, dateKey, hour } = route.params;

  // Animation radar/pulse
  const pulse1 = React.useRef(new Animated.Value(0)).current;
  const pulse2 = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const loop = (val: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: 1600, delay, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
    };
    const l1 = loop(pulse1, 0);
    const l2 = loop(pulse2, 800);
    l1.start();
    l2.start();
    return () => { l1.stop(); l2.stop(); };
  }, [pulse1, pulse2]);

  const scaleFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] });
  const opacityFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  const [accepted, setAccepted] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setAccepted(true), 2200);
    return () => clearTimeout(t);
  }, []);

  // Marqueurs de docteurs type "taxis" autour du centre
  const doctorPoints = React.useMemo(() => (
    [
      { x: -90, y: -70, delay: 0 },
      { x: 95, y: -50, delay: 200 },
      { x: -60, y: 85, delay: 400 },
      { x: 80, y: 70, delay: 600 },
      { x: -5, y: -110, delay: 800 },
    ]
  ), []);
  const doctorVals = React.useRef(doctorPoints.map(() => new Animated.Value(0))).current;
  React.useEffect(() => {
    const loops = doctorVals.map((v, idx) => (
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 1200, delay: doctorPoints[idx].delay, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 1200, useNativeDriver: true }),
        ])
      )
    ));
    loops.forEach(l => l.start());
    return () => { loops.forEach(l => l.stop()); };
  }, [doctorVals, doctorPoints]);
  const scaleFromMarker = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.08] });

  // Tarif par catégorie (pour l'affichage de la carte médecin quand trouvé)
  const rateByCategory: Record<Props['route']['params']['category'], string> = {
    generaliste: '15 000 F/h',
    gynecologue: '25 000 F/h',
    pediatrie: '18 000 F/h',
    dentiste: '20 000 F/h',
    cardiologue: '30 000 F/h',
    diabetologue: '25 000 F/h',
  };

  // Animation "demande à décrocher" (anneaux autour d'une icône téléphone)
  const ring1 = React.useRef(new Animated.Value(0)).current;
  const ring2 = React.useRef(new Animated.Value(0)).current;
  const ring3 = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const mkLoop = (val: Animated.Value, delay: number) => Animated.loop(
      Animated.sequence([
        Animated.timing(val, { toValue: 1, duration: 1600, delay, useNativeDriver: true }),
        Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    const l1 = mkLoop(ring1, 0);
    const l2 = mkLoop(ring2, 500);
    const l3 = mkLoop(ring3, 1000);
    l1.start(); l2.start(); l3.start();
    return () => { l1.stop(); l2.stop(); l3.stop(); };
  }, [ring1, ring2, ring3]);
  const ringScaleFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.15] });
  const ringOpacityFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#111" />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={styles.title}>Recherche</Text>
          <Text style={styles.subtitle}>{category}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconButton}><Ionicons name="heart-outline" size={18} color="#6B7280"/></Pressable>
          <Pressable style={styles.iconButton}><Ionicons name="share-social-outline" size={18} color="#6B7280"/></Pressable>
        </View>
      </View>

      {/* Contenu centré + CTA en bas */}
      <View style={[styles.content, accepted && styles.contentFound]}>
        {!accepted ? (
          <>
            {/* Radar */}
            <View style={styles.radarWrap}>
              <View style={styles.radarDot} />
              {/* Pulses centrés */}
              <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse1) }], opacity: opacityFrom(pulse1) }]} />
              <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse2) }], opacity: opacityFrom(pulse2) }]} />
              {/* Marqueurs docteur */}
              {doctorPoints.map((p, i) => (
                <Animated.View
                  key={`doc-${i}`}
                  style={[
                    styles.doctorMarker,
                    { transform: [
                        { translateX: p.x - 14 },
                        { translateY: p.y - 14 },
                        { scale: scaleFromMarker(doctorVals[i]) },
                      ]
                    }
                  ]}
                >
                  <View style={styles.doctorMarkerInner}>
                    <Image source={require('../../assets/icons8-medical-doctor-100.png')} style={styles.doctorImage} resizeMode="contain" />
                  </View>
                </Animated.View>
              ))}
            </View>
          </>
        ) : (
          <>
            {/* Carte médecin (quand trouvé) */}
            <View style={styles.doctorCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={styles.photoHolder}>
                  {doctor.image ? (
                    <Image source={doctor.image} style={styles.photo} resizeMode="cover" />
                  ) : (
                    <Ionicons name="person" size={40} color="#6B7280" />
                  )}
                </View>
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.doctorName}>{doctor.name}</Text>
                  <Text style={styles.doctorSpec}>{doctor.specialty}</Text>
                </View>
              </View>
              <Text style={styles.rate}>{rateByCategory[category]}</Text>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}><Text style={styles.statValue}>12 ans</Text><Text style={styles.statLabel}>Expérience</Text></View>
              <View style={styles.statItem}><Text style={styles.statValue}>1 744</Text><Text style={styles.statLabel}>Patients</Text></View>
              <View style={styles.statItem}><Text style={styles.statValue}><Ionicons name="star" size={12} color="#F59E0B"/> 3.6k</Text><Text style={styles.statLabel}>Avis</Text></View>
            </View>

            {/* Animation demande à décrocher (au milieu, sans texte) */}
            <View style={styles.incomingWrap}>
              <Animated.View style={[styles.ringPulse, { transform: [{ scale: ringScaleFrom(ring1) }], opacity: ringOpacityFrom(ring1) }]} />
              <Animated.View style={[styles.ringPulse, { transform: [{ scale: ringScaleFrom(ring2) }], opacity: ringOpacityFrom(ring2) }]} />
              <Animated.View style={[styles.ringPulse, { transform: [{ scale: ringScaleFrom(ring3) }], opacity: ringOpacityFrom(ring3) }]} />
              <View style={styles.incomingCenter}>
                <Ionicons name="call" size={26} color="#FFFFFF" />
              </View>
            </View>
          </>
        )}
      </View>

      {/* Statut près du CTA (en bas) */}
      <Text style={styles.statusTextBottom}>{accepted ? `${doctor.name} est disponible` : 'Recherche des médecins disponibles…'}</Text>

      {/* CTA en bas */}
      <Pressable
        disabled={!accepted}
        onPress={() => navigation.navigate('ConsultationCall', { doctor, category, dateKey, hour })}
        style={{ borderRadius: 16, overflow: 'hidden', opacity: accepted ? 1 : 0.6, marginTop: 16, marginBottom: 12 }}
      >
        <LinearGradient colors={["#238f89ff", "#034b42ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtn}>
          <Text style={styles.ctaText}>{accepted ? 'Se connecter à l\'appel vidéo' : 'En attente…'}</Text>
        </LinearGradient>
      </Pressable>
    </SafeAreaView>
  );
};

export default ConsultationSearchScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 24, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 20 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  title: { fontSize: 20, fontWeight: '900', color: '#0B2221', marginLeft: 8 },
  subtitle: { fontSize: 13, color: '#6B7280', marginLeft: 8 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6', marginLeft: 8 },
  content: { flex: 1, justifyContent: 'center' },
  contentFound: { justifyContent: 'flex-start' },
  radarWrap: { alignSelf: 'center', marginTop: 4, width: 320, height: 320, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  radarDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#034b42ff' },
  radarPulse: { position: 'absolute', top: '50%', left: '50%', width: 300, height: 300, marginLeft: -150, marginTop: -150, borderRadius: 150, backgroundColor: '#0c686322' },
  doctorMarker: { position: 'absolute', top: '50%', left: '50%', width: 28, height: 28, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  doctorMarkerInner: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#034b42ff' },
  doctorImage: { width: 18, height: 18 },
  statusText: { textAlign: 'center', marginTop: 12, color: '#374151' },
  statusTextBottom: { textAlign: 'center', marginTop: 8, color: '#374151' },
  ctaBtn: { paddingVertical: 18, alignItems: 'center' },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  // Styles carte médecin (alignés avec ConsultationCategorie)
  doctorCard: { backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#EEF2F7', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoHolder: { width: 60, height: 60, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EEF2F7' },
  photo: { width: 60, height: 60, borderRadius: 16 },
  doctorName: { fontSize: 16, fontWeight: '800', color: '#0B2221' },
  doctorSpec: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  rate: { color: '#034b42ff', fontWeight: '800' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 14, fontWeight: '800', color: '#111827' },
  statLabel: { fontSize: 12, color: '#6B7280' },
  // Animation demande à décrocher
  incomingWrap: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center', width: 280, height: 280, marginTop: 12 },
  ringPulse: { position: 'absolute', top: '50%', left: '50%', width: 240, height: 240, marginLeft: -120, marginTop: -120, borderRadius: 120, backgroundColor: '#34D39933' },
  incomingCenter: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ECFDF5' },
});
