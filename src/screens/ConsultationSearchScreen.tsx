import React from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Image, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationSearch'>;

const ConsultationSearchScreen = ({ route, navigation }: Props) => {
  const { doctor: initialDoctor, category = 'generaliste', dateKey, hour } = route.params || {};

  const [currentDoctor, setCurrentDoctor] = React.useState(initialDoctor);
  const [accepted, setAccepted] = React.useState(!!initialDoctor);

  // Animation radar/pulse
  const pulse1 = React.useRef(new Animated.Value(0)).current;
  const pulse2 = React.useRef(new Animated.Value(0)).current;
  const pulse3 = React.useRef(new Animated.Value(0)).current;
  const sweepAnim = React.useRef(new Animated.Value(0)).current;

  const [searchText, setSearchText] = React.useState('Recherche de praticiens disponibles...');

  React.useEffect(() => {
    const loop = (val: Animated.Value, duration: number, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration, delay, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
    };
    const l1 = loop(pulse1, 2000, 0);
    const l2 = loop(pulse2, 2000, 700);
    const l3 = loop(pulse3, 2000, 1400);

    const sweep = Animated.loop(
      Animated.timing(sweepAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    );

    l1.start();
    l2.start();
    l3.start();
    sweep.start();

    return () => { l1.stop(); l2.stop(); l3.stop(); sweep.stop(); };
  }, [pulse1, pulse2, pulse3, sweepAnim]);

  const searchSteps = [
    'Scan des cliniques à proximité...',
    'Vérification des plannings...',
    'Analyse des profils médico-sociaux...',
    'Optimisation de la mise en relation...',
    'Sécurisation du tunnel de consultation...',
  ];

  React.useEffect(() => {
    if (!accepted) {
      let step = 0;
      const interval = setInterval(() => {
        setSearchText(searchSteps[step % searchSteps.length]);
        step++;
      }, 1500);
      return () => clearInterval(interval);
    }
  }, [accepted]);

  const scaleFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] });
  const opacityFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  React.useEffect(() => {
    if (!accepted) {
      const t = setTimeout(() => {
        // Simulation de recherche réussie
        const docs: Record<string, any> = {
          generaliste: { name: 'Dr. Amadou Koné', specialty: 'Généraliste' },
          gynecologue: { name: 'Dr. Aïcha Traoré', specialty: 'Gynécologue' },
          pediatrie: { name: 'Dr. Francis Kouadio', specialty: 'Pédiatre' },
          dentiste: { name: 'Dr. Logan Mason', specialty: 'Dentiste' },
          cardiologue: { name: 'Dr. Marie Diarra', specialty: 'Cardiologue' },
          diabetologue: { name: 'Dr. Ousmane Keita', specialty: 'Diabétologue' },
          nutritionniste: { name: 'Mme Lyne Sako', specialty: 'Nutritionniste' },
          psychologue: { name: 'Dr. Paul Koffi', specialty: 'Psychologue' },
        };
        setCurrentDoctor(docs[category] || { name: 'Docteur de garde', specialty: category });
        setAccepted(true);
      }, 6000); // 6 secondes de recherche réaliste
      return () => clearTimeout(t);
    }
  }, [category, accepted]);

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
  const rateByCategory: Record<string, string> = {
    generaliste: '15 000 F/h',
    gynecologue: '25 000 F/h',
    pediatrie: '18 000 F/h',
    dentiste: '20 000 F/h',
    cardiologue: '30 000 F/h',
    diabetologue: '25 000 F/h',
    nutritionniste: '22 000 F/h',
    psychologue: '28 000 F/h',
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
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.title}>{accepted ? 'Médecin trouvé' : 'Demande en cours'}</Text>
            <Text style={styles.subtitle}>Spécialité : {category}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton}><Ionicons name="heart-outline" size={18} color="#6B7280" /></Pressable>
            <Pressable
              style={styles.iconButton}
              onPress={async () => {
                try {
                  await Share.share({
                    message: `Je suis en train de chercher une consultation en ${category} sur Vitalia !`,
                    title: 'Partage de consultation'
                  });
                } catch (error) {
                  console.error('Erreur de partage:', error);
                }
              }}
            >
              <Ionicons name="share-social-outline" size={18} color="#6B7280" />
            </Pressable>
          </View>
        </View>

        {/* Contenu centré + CTA en bas */}
        <View style={[styles.content, accepted && styles.contentFound]}>
          {!accepted ? (
            <View style={styles.searchStage}>
              {/* Radar */}
              <View style={styles.radarWrap}>
                <View style={styles.radarDot} />
                {/* Pulses centrés */}
                <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse1) }], opacity: opacityFrom(pulse1) }]} />
                <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse2) }], opacity: opacityFrom(pulse2) }]} />
                <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse3) }], opacity: opacityFrom(pulse3) }]} />

                {/* Scanning Sweep */}
                <Animated.View
                  style={[
                    styles.sweepLine,
                    {
                      transform: [
                        {
                          rotate: sweepAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', '360deg'],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#03979044', 'transparent']}
                    start={{ x: 1, y: 0.5 }}
                    end={{ x: 0, y: 0.5 }}
                    style={{ flex: 1 }}
                  />
                </Animated.View>

                {/* Marqueurs docteur */}
                {doctorPoints.map((p, i) => (
                  <Animated.View
                    key={`doc-${i}`}
                    style={[
                      styles.doctorMarker,
                      {
                        transform: [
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

              <View style={styles.searchInfo}>
                <Text style={styles.searchText}>{searchText}</Text>
                <View style={styles.connectivityRow}>
                  <View style={styles.signalBar} />
                  <View style={[styles.signalBar, { height: 8 }]} />
                  <View style={[styles.signalBar, { height: 12 }]} />
                  <View style={[styles.signalBar, { height: 16, backgroundColor: '#039790' }]} />
                  <Text style={styles.signalText}>Recherche sécurisée</Text>
                </View>
              </View>
            </View>
          ) : (
            <Animated.View
              style={[
                styles.foundContainer,
                { opacity: accepted ? 1 : 0 }
              ]}
            >
              {/* Elegant Doctor Card */}
              <View style={styles.premiumCard}>
                <LinearGradient
                  colors={['#FFFFFF', '#F8FAFC']}
                  style={styles.premiumCardGradient}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.photoContainer}>
                      <View style={styles.photoInner}>
                        {currentDoctor?.image ? (
                          <Image source={currentDoctor.image} style={styles.photo} resizeMode="cover" />
                        ) : (
                          <Ionicons name="person" size={32} color="#64748B" />
                        )}
                      </View>
                      <View style={styles.verifiedDot}>
                        <Ionicons name="checkmark-sharp" size={10} color="#FFF" />
                      </View>
                    </View>
                    <View style={styles.infoBlock}>
                      <Text style={styles.premiumName}>{currentDoctor?.name}</Text>
                      <Text style={styles.premiumSpec}>{currentDoctor?.specialty}</Text>
                    </View>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.premiumStats}>
                    <View style={styles.pStat}>
                      <Text style={styles.pStatVal}>12 ans</Text>
                      <Text style={styles.pStatLab}>Exp.</Text>
                    </View>
                    <View style={styles.pStatDivider} />
                    <View style={styles.pStat}>
                      <Text style={styles.pStatVal}>5k+</Text>
                      <Text style={styles.pStatLab}>Consults</Text>
                    </View>
                    <View style={styles.pStatDivider} />
                    <View style={styles.pStat}>
                      <Text style={styles.pStatVal}>En ligne</Text>
                      <Text style={styles.pStatLab}>Statut</Text>
                    </View>
                  </View>
                </LinearGradient>
              </View>

              {/* Calling Visualizer */}
              <View style={styles.callVisualizer}>
                <Text style={styles.callSignalText}>Établissement du signal...</Text>
                <View style={styles.incomingWrap}>
                  <Animated.View style={[styles.ringPulse, { transform: [{ scale: ringScaleFrom(ring1) }], opacity: ringOpacityFrom(ring1) }]} />
                  <Animated.View style={[styles.ringPulse, { transform: [{ scale: ringScaleFrom(ring2) }], opacity: ringOpacityFrom(ring2) }]} />
                  <Animated.View style={[styles.ringPulse, { transform: [{ scale: ringScaleFrom(ring3) }], opacity: ringOpacityFrom(ring3) }]} />
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.incomingCenter}
                  >
                    <Ionicons name="videocam" size={30} color="#FFFFFF" />
                  </LinearGradient>
                </View>
              </View>
            </Animated.View>
          )}
        </View>

        {/* CTA en bas */}
        <Pressable
          disabled={!accepted || !currentDoctor}
          onPress={() => currentDoctor && navigation.navigate('ConsultationCall', { doctor: currentDoctor, category, dateKey, hour })}
          style={{ borderRadius: 16, overflow: 'hidden', opacity: accepted ? 1 : 0.6, marginTop: 16, marginBottom: 12 }}
        >
          <LinearGradient colors={["#238f89ff", "#034b42ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>{accepted ? 'Se connecter à l\'appel vidéo' : 'Recherche en cours...'}</Text>
          </LinearGradient>
        </Pressable>
      </SafeAreaView>
    </View>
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
  foundContainer: { flex: 1, paddingTop: 10 },

  // Search Stage
  searchStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 20,
  },
  sweepLine: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 150,
    height: 1,
    marginLeft: -150,
    backgroundColor: 'transparent',
    transformOrigin: 'right center',
  },
  searchInfo: {
    marginTop: 40,
    alignItems: 'center',
  },
  searchText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
    height: 24,
  },
  connectivityRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 16,
    gap: 4,
  },
  signalBar: {
    width: 4,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
  },
  signalText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    marginLeft: 6,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // Premium Card Styles
  premiumCard: {
    marginVertical: 10,
    borderRadius: 28,
    backgroundColor: '#FFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  premiumCardGradient: {
    padding: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  photoContainer: {
    position: 'relative',
    marginRight: 16,
  },
  photoInner: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  verifiedDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#039790',
    borderWidth: 3,
    borderColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBlock: {
    flex: 1,
  },
  premiumName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  premiumSpec: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  ratingText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginLeft: 4,
  },
  premiumHistory: {
    marginTop: 0,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginLeft: 8,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingLeft: 4,
  },
  historyBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#039790',
    marginRight: 10,
    opacity: 0.5,
  },
  historyText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 20,
  },
  premiumStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pStat: {
    flex: 1,
    alignItems: 'center',
  },
  pStatVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  pStatLab: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  pStatDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#F1F5F9',
  },

  // Call Visualizer Styles
  callVisualizer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  callSignalText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 20,
  },
  waitingNotice: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 20,
  },

  radarWrap: { alignSelf: 'center', marginTop: 4, width: 320, height: 320, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  radarDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#034b42ff' },
  radarPulse: { position: 'absolute', top: '50%', left: '50%', width: 300, height: 300, marginLeft: -150, marginTop: -150, borderRadius: 150, backgroundColor: '#0c686322' },
  doctorMarker: { position: 'absolute', top: '50%', left: '50%', width: 28, height: 28, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  doctorMarkerInner: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#034b42ff' },
  doctorImage: { width: 18, height: 18 },
  statusText: { textAlign: 'center', marginTop: 12, color: '#374151' },
  statusTextBottom: { textAlign: 'center', marginVertical: 12, color: '#64748B', fontWeight: '500' },
  ctaBtn: { paddingVertical: 20, alignItems: 'center' },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 17, letterSpacing: 0.5 },

  // Animation demande à décrocher
  incomingWrap: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center', width: 200, height: 200 },
  ringPulse: { position: 'absolute', top: '50%', left: '50%', width: 180, height: 180, marginLeft: -90, marginTop: -90, borderRadius: 90, backgroundColor: '#10B98122' },
  incomingCenter: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', shadowColor: '#10B981', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
});
