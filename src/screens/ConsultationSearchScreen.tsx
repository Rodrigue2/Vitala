import React from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Image, Share, Modal, ActivityIndicator, Alert, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

import { getAgentsBySpecialty, AgentSante, saveRendezVous, getActiveDossierCode } from '../services/database';
import { io } from 'socket.io-client';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationSearch'>;

const ConsultationSearchScreen = ({ route, navigation }: Props) => {
  const { doctor: initialDoctor, category = 'generaliste', dateKey, hour, withRadar, motif } = route.params || {};

  const [foundDoctors, setFoundDoctors] = React.useState<AgentSante[]>([]);
  const [selectedDoctor, setSelectedDoctor] = React.useState<any>(initialDoctor || null);
  const [accepted, setAccepted] = React.useState(!!initialDoctor);
  const [showPaymentModal, setShowPaymentModal] = React.useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = React.useState(false);
  const [isActivated, setIsActivated] = React.useState(false);
  const isMaintenant = hour === 'Maintenant';
  const [searchQuery, setSearchQuery] = React.useState('');
  const [dispatchStatus, setDispatchStatus] = React.useState<any>(null);
  const socketRef = React.useRef<any>(null);

  // Nouveaux états pour le planning
  const [showPlanningModal, setShowPlanningModal] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState<string | null>(null);
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(null);
  const [availableDays, setAvailableDays] = React.useState<Date[]>([]);

  React.useEffect(() => {
    if (selectedDoctor) {
      const dispoJoursStr = selectedDoctor.dispo_jours || '1,2,3,4,5'; 
      const dispoJoursArr = dispoJoursStr.split(',').map(Number);
      
      const today = new Date();
      const next7Days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        let jsDay = d.getDay(); 
        let ourDay = jsDay === 0 ? 7 : jsDay; 
        if (dispoJoursArr.includes(ourDay)) {
           next7Days.push(d);
        }
      }
      setAvailableDays(next7Days);
      if (next7Days.length > 0) {
        setSelectedDate(next7Days[0]);
      }
    }
  }, [selectedDoctor]);

  React.useEffect(() => {
    const checkActivation = async () => {
      const activated = await AsyncStorage.getItem('vitala_plan_activated');
      setIsActivated(activated === 'true');
    };
    checkActivation();
  }, []);

  const getConsultationPrice = () => {
    if (isActivated) {
      return category === 'generaliste' ? '2 500 FCFA' : '5 000 FCFA';
    } else {
      return category === 'generaliste' ? '4 000 FCFA' : '8 000 FCFA';
    }
  };

  const generateDoctorSlots = (doc: any, targetDate: Date | null) => {
    if (!targetDate) return [];
    // Si pas de plages définies, on utilise des plages par défaut
    const heuresTexte = doc?.dispo_heures || '08:00-12:00,14:00-17:00';
    const ranges = heuresTexte.split(',');
    let slots: string[] = [];
    
    const now = new Date();
    const isToday = targetDate.getDate() === now.getDate() && targetDate.getMonth() === now.getMonth() && targetDate.getFullYear() === now.getFullYear();
    const currentMinsTotal = now.getHours() * 60 + now.getMinutes();

    ranges.forEach((range: string) => {
       const [start, end] = range.split('-');
       if (!start || !end) return;
       let [sH, sM] = start.split(':').map(Number);
       let [eH, eM] = end.split(':').map(Number);
       
       let currentMins = sH * 60 + sM;
       const endMins = eH * 60 + eM;
       
       // Créneaux de 20 min (15 min consult + 5 min pause)
       while(currentMins + 20 <= endMins) {
           const h = Math.floor(currentMins / 60);
           const m = currentMins % 60;
           if (!isToday || currentMins > currentMinsTotal) {
               slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
           }
           currentMins += 20;
       }
    });
    return slots;
  };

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

  const scaleFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] });
  const opacityFrom = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  const searchSteps = [
    'Scan des cliniques à proximité...',
    'Vérification des plannings...',
    'Analyse des profils médico-sociaux...',
    'Optimisation de la mise en relation...',
    'Sécurisation du tunnel de consultation...',
  ];

  React.useEffect(() => {
    if (!accepted) {
      if (!withRadar) {
        // Mode direct sans radar (Recherche simple)
        const fetchDoctors = async () => {
          try {
            const specialists = await getAgentsBySpecialty(category);
            setFoundDoctors(specialists);
            setAccepted(true);
          } catch (error) {
            console.error("Error fetching specialists:", error);
            setAccepted(true);
          }
        };
        fetchDoctors();
      } else if (isMaintenant) {
        // MODE DISPATCH RÉEL (Socket.io)
        console.log("🔌 Initialisation du Dispatch Engine en temps réel...");
        setSearchText("Recherche du serveur de dispatch...");
        
        const getSocketUrl = () => {
          if (typeof window !== 'undefined' && window.location) {
             // Priorité à l'hôte du navigateur
             return `http://${window.location.hostname}:8001`;
          }
          // Pour les émulateurs / mobiles réels
          return 'http://localhost:8001'; 
        };

        const socketUrl = getSocketUrl();
        console.log(`📡 Tentative de connexion sur : ${socketUrl}`);

        socketRef.current = io(socketUrl, {
          timeout: 10000,
          transports: ['polling', 'websocket'], // Inversé pour plus de stabilité initiale
          forceNew: true,
          reconnectionAttempts: 3
        });

        // FALLBACK AGRESSIF : Si pas d'assignation après 8 secondes (quelle que soit la raison)
        const fallbackTimeout = setTimeout(async () => {
          if (!accepted) {
            console.log("⚠️ Délai dépassé ou erreur connexion -> Passage en mode local");
            setSearchText("Moteur optimisé : Sélection du meilleur praticien...");
            const specialists = await getAgentsBySpecialty(category);
            setFoundDoctors(specialists);
            // On simule une petite attente pour faire "vrai"
            setTimeout(() => setAccepted(true), 2000);
          }
        }, 8000);

        socketRef.current.on('connect', () => {
          console.log("✅ Connecté au Dispatch Engine");
          clearTimeout(fallbackTimeout);
          setSearchText("Initialisation du Matching Engine...");
          socketRef.current.emit('start_consultation_search', {
            category,
            specialite: category,
            symptoms: motif || 'Consultation générale',
            urgency_level: 3
          });
        });

        socketRef.current.on('connect_error', (error: any) => {
          console.log("❌ Erreur de connexion Socket.io:", error);
          // On laisse le fallback s'en occuper
        });

        socketRef.current.on('dispatch_status', (data: any) => {
          setSearchText(data.message);
          setDispatchStatus(data);
        });

        socketRef.current.on('consultation_assigned', (data: any) => {
          console.log("👨‍⚕️ Médecin assigné :", data.assigned_doctor.nom);
          setSearchText(`Dr. ${data.assigned_doctor.nom} a accepté votre demande !`);
          const doc = data.assigned_doctor;
          setFoundDoctors([doc]);
          setSelectedDoctor(doc);
          
          setTimeout(() => {
            setAccepted(true);
          }, 1500);
        });

        return () => {
          clearTimeout(fallbackTimeout);
          if (socketRef.current) socketRef.current.disconnect();
        };
      } else {
        // Mode radar simulé (pour "Programmer")
        let step = 0;
        const interval = setInterval(() => {
          setSearchText(searchSteps[step % searchSteps.length]);
          step++;
        }, 1500);

        const t = setTimeout(async () => {
          const specialists = await getAgentsBySpecialty(category);
          setFoundDoctors(specialists);
          setAccepted(true);
        }, 6000);

        return () => {
          clearInterval(interval);
          clearTimeout(t);
        };
      }
    }
  }, [category, accepted, withRadar, isMaintenant]);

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
            <Text style={styles.title}>{accepted ? 'Médecin(s) disponible(s)' : 'Recherche médecins'}</Text>
            <Text style={styles.subtitle}>Spécialité : {category}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton}><Ionicons name="filter-outline" size={18} color="#6B7280" /></Pressable>
          </View>
        </View>

        {/* Contenu centré + CTA en bas */}
        <View style={[styles.content, accepted && styles.contentFound]}>
          {!accepted ? (
            <View style={styles.searchStage}>
              {/* Radar */}
              <View style={styles.radarWrap}>
                <View style={styles.radarDot} />
                <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse1) }], opacity: opacityFrom(pulse1) }]} />
                <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse2) }], opacity: opacityFrom(pulse2) }]} />
                <Animated.View style={[styles.radarPulse, { transform: [{ scale: scaleFrom(pulse3) }], opacity: opacityFrom(pulse3) }]} />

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
            <View style={styles.foundContainer}>
              {!isMaintenant && (
                <View style={styles.searchBarContainer}>
                  <View style={styles.searchBarInner}>
                    <Ionicons name="search-outline" size={20} color="#94A3B8" style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.searchBarInput}
                      placeholder="Rechercher par nom ou prénom..."
                      placeholderTextColor="#94A3B8"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                      <Pressable onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={18} color="#94A3B8" />
                      </Pressable>
                    )}
                  </View>
                </View>
              )}
              
              <Text style={styles.resultsText}>
                {isMaintenant 
                  ? (foundDoctors.length > 0 ? '1 médecin trouvé' : 'Aucun médecin trouvé')
                  : `${(isMaintenant ? foundDoctors.slice(0, 1) : foundDoctors).filter(d => 
                    (d.nom + ' ' + d.prenom).toLowerCase().includes(searchQuery.toLowerCase())
                  ).length} médecins disponibles`
                }
              </Text>
              
              <Animated.View style={{ flex: 1, opacity: accepted ? 1 : 0 }}>
                <Animated.ScrollView 
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 20 }}
                >
                  {(isMaintenant ? foundDoctors.slice(0, 1) : foundDoctors)
                    .filter(doc => (doc.nom + ' ' + doc.prenom).toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((doc, index) => (
                    <Pressable 
                      key={doc.id || `doc-${index}`} 
                      onPress={() => {
                        setSelectedDoctor(doc);
                        if (!isMaintenant) {
                          setShowPlanningModal(true);
                        }
                      }}
                      style={[
                        styles.premiumCard,
                        selectedDoctor?.id === doc.id && styles.selectedCard
                      ]}
                    >
                      <LinearGradient
                        colors={selectedDoctor?.id === doc.id ? ['#F0FDFA', '#CCFBF1'] : ['#FFFFFF', '#F8FAFC']}
                        style={styles.premiumCardGradient}
                      >
                        <View style={styles.cardHeader}>
                          <View style={styles.photoContainer}>
                            <View style={styles.photoInner}>
                              {doc.image_uri ? (
                                <Image source={{ uri: doc.image_uri }} style={styles.photo} resizeMode="cover" />
                              ) : (
                                <Ionicons name="person" size={32} color="#64748B" />
                              )}
                            </View>
                            <View style={styles.verifiedDot}>
                              <Ionicons name="checkmark-sharp" size={10} color="#FFF" />
                            </View>
                          </View>
                          <View style={styles.infoBlock}>
                            <Text style={styles.premiumName}>{doc.prenom} {doc.nom}</Text>
                            <Text style={styles.premiumSpec}>{doc.specialite}</Text>
                            <View style={styles.clinicRow}>
                              <Ionicons name="business" size={14} color="#039790" />
                              <Text style={styles.clinicText}>{doc.clinique || 'Clinique Partenaire'}</Text>
                            </View>
                          </View>
                          {selectedDoctor?.id === doc.id && (
                            <View style={styles.selectCheck}>
                              <Ionicons name="checkmark-circle" size={24} color="#039790" />
                            </View>
                          )}
                        </View>

                        <View style={styles.cardDivider} />

                        <View style={styles.premiumStats}>
                          <View style={styles.pStat}>
                            <Text style={styles.pStatVal}>12 ans</Text>
                            <Text style={styles.pStatLab}>Exp.</Text>
                          </View>
                          <View style={styles.pStatDivider} />
                          <View style={styles.pStat}>
                            <Text style={styles.pStatVal}>{doc.recommandations && doc.recommandations > 100 ? '5k+' : '1k+'}</Text>
                            <Text style={styles.pStatLab}>Consults</Text>
                          </View>
                          <View style={styles.pStatDivider} />
                          <View style={styles.pStat}>
                            <Text style={styles.pStatVal}>En ligne</Text>
                            <Text style={styles.pStatLab}>Statut</Text>
                          </View>
                        </View>
                      </LinearGradient>
                    </Pressable>
                  ))}
                </Animated.ScrollView>
              </Animated.View>
            </View>
          )}
        </View>

        {accepted && (
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>Montant de la consultation :</Text>
            <Text style={styles.priceValue}>{getConsultationPrice()}</Text>
            <Text style={styles.priceTypeLabel}>
              ({isActivated ? 'Tarif abonné' : 'Tarif non abonné'})
            </Text>
          </View>
        )}

        {/* Call to Action Button */}
        <Pressable
          disabled={!accepted || !selectedDoctor}
          onPress={() => {
            if (isMaintenant) {
              setShowPaymentModal(true);
            } else {
              setShowPlanningModal(true);
            }
          }}
          style={{ borderRadius: 16, overflow: 'hidden', opacity: accepted ? 1 : 0.6, marginTop: 8, marginBottom: 12 }}
        >
          <LinearGradient colors={["#238f89ff", "#034b42ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>
              {isMaintenant ? "Payer et commencer la consultation" : "Choisir un créneau horaires"}
            </Text>
          </LinearGradient>
        </Pressable>

        {/* Modal de Disponibilités (Planning) */}
        <Modal
          visible={showPlanningModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowPlanningModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.paymentModalContent, { maxHeight: '80%' }]}>
              <View style={styles.paymentModalHeader}>
                <Text style={styles.paymentModalTitle}>Disponibilités</Text>
                <Pressable onPress={() => setShowPlanningModal(false)} style={styles.closeModalBtn}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </Pressable>
              </View>
              
              <Text style={{ fontSize: 14, color: '#64748B', marginBottom: 16 }}>
                Prévoyez 15 min de consultation + 5 min de battement par créneau avec Dr. {selectedDoctor?.nom}.
              </Text>
              
              <View>
                <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16, gap: 10 }}>
                  {availableDays.map((d, index) => {
                    const isSelected = selectedDate === d;
                    const isToday = d.getDate() === new Date().getDate();
                    const dayName = isToday ? "Auj." : d.toLocaleDateString('fr-FR', { weekday: 'short' });
                    return (
                      <Pressable 
                        key={index} 
                        style={[styles.dateChip, isSelected && styles.dateChipSelected]} 
                        onPress={() => {
                          setSelectedDate(d);
                          setSelectedSlot(null);
                        }}
                      >
                        <Text style={[styles.dateChipDay, isSelected && styles.dateChipTextSelected]}>{dayName}</Text>
                        <Text style={[styles.dateChipDate, isSelected && styles.dateChipTextSelected]}>
                          {d.getDate()}/{d.getMonth()+1}
                        </Text>
                      </Pressable>
                    )
                  })}
                </Animated.ScrollView>
              </View>

              <Animated.ScrollView contentContainerStyle={styles.slotsGrid}>
                {selectedDoctor && generateDoctorSlots(selectedDoctor, selectedDate).length === 0 && (
                  <Text style={{ color: '#94A3B8', marginTop: 20 }}>Aucun créneau disponible pour cette date.</Text>
                )}
                {selectedDoctor && generateDoctorSlots(selectedDoctor, selectedDate).map((slot, index) => (
                  <Pressable
                    key={index}
                    style={[
                      styles.slotChip,
                      selectedSlot === slot && styles.slotChipSelected
                    ]}
                    onPress={() => {
                      setSelectedSlot(slot);
                      Alert.alert(
                        "Confirmer le créneau",
                        `Confirmez-vous ce rendez-vous à ${slot} ?`,
                        [
                          { text: "Annuler", style: "cancel" },
                          { 
                            text: "Confirmer", 
                            onPress: () => {
                              setShowPlanningModal(false);
                              setShowPaymentModal(true);
                            }
                          }
                        ]
                      );
                    }}
                  >
                    <Ionicons 
                      name="time-outline" 
                      size={18} 
                      color={selectedSlot === slot ? '#FFF' : '#039790'} 
                      style={{ marginRight: 6 }} 
                    />
                    <Text style={[
                      styles.slotChipText,
                      selectedSlot === slot && styles.slotChipTextSelected
                    ]}>{slot}</Text>
                  </Pressable>
                ))}
              </Animated.ScrollView>
            </View>
          </View>
        </Modal>

        {/* Modal de Paiement */}
        <Modal
          visible={showPaymentModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => !isProcessingPayment && setShowPaymentModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.paymentModalContent}>
              {!isProcessingPayment ? (
                <>
                  <View style={styles.paymentModalHeader}>
                    <Text style={styles.paymentModalTitle}>Paiement Requis</Text>
                    <Pressable onPress={() => setShowPaymentModal(false)} style={styles.closeModalBtn}>
                      <Ionicons name="close" size={24} color="#64748B" />
                    </Pressable>
                  </View>
                  <Text style={{ fontSize: 13, color: '#039790', fontWeight: '600', marginBottom: 20, marginTop: -10 }}>
                    * Vous serez remboursé en cas d'annulation dans les délais (avant 36h).
                  </Text>
                  
                  <Text style={styles.paymentAmountTitle}>Montant à régler</Text>
                  <Text style={styles.paymentAmount}>{getConsultationPrice()}</Text>
                  
                  <View style={styles.paymentOptionsGrid}>
                    {[
                      { id: 'wave', name: 'Wave', color: '#16B8EB', icon: 'water' },
                      { id: 'orange', name: 'Orange Money', color: '#FF7900', icon: 'phone-portrait' },
                      { id: 'mtn', name: 'MTN MoMo', color: '#FFCC00', icon: 'phone-portrait' }
                    ].map(method => (
                      <Pressable 
                        key={method.id} 
                        style={[styles.paymentOption, { borderColor: method.color + '40' }]}
                        onPress={() => {
                          setIsProcessingPayment(true);
                          setTimeout(async () => {
                             try {
                               const codeDossier = await getActiveDossierCode();
                               if (codeDossier && selectedDoctor) {
                                 // For immediate flow, use current time
                                 const rdvDate = isMaintenant ? new Date() : (selectedDate || new Date());
                                 const rdvTime = isMaintenant ? rdvDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : selectedSlot;
                                 
                                 await saveRendezVous({
                                   code_dossier: codeDossier,
                                   id_agent: selectedDoctor.id,
                                   date_heure: isMaintenant 
                                     ? rdvDate.toISOString().replace('T', ' ').split('.')[0]
                                     : (selectedDate ? selectedDate.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]) + ' ' + selectedSlot + ':00',
                                   motif: route.params.motif || (isMaintenant ? 'Téléconsultation immédiate ' : 'Consultation programmée ') + category,
                                   service: category,
                                   type_consultation: isMaintenant ? 'appel_direct' : 'rdv_programme',
                                   modalite: 'video',
                                   statut: 'en_attente'
                                 });
                               }

                             } catch (e) {
                               console.error(e);
                             }
                             setIsProcessingPayment(false);
                             setShowPaymentModal(false);

                             if (isMaintenant) {
                               navigation.navigate('ConsultationCall', {
                                 doctor: {
                                   name: `Dr. ${selectedDoctor.nom}`,
                                   image: selectedDoctor.image_uri ? { uri: selectedDoctor.image_uri } : require('../../assets/docteur-africain.png')
                                 },
                                 hour: 'Maintenant'
                               } as any);
                             } else {
                               Alert.alert('Succès', 'Paiement effectué et rendez-vous confirmé.', [
                                 { text: 'Terminer', onPress: () => navigation.navigate('ConsultationCategorie' as any, { category }) }
                               ]);
                             }
                          }, 3000); // Simulate connection
                        }}
                      >
                        <View style={[styles.paymentIconWrap, { backgroundColor: method.color + '20' }]}>
                          <Ionicons name={method.icon as any} size={24} color={method.color} />
                        </View>
                        <Text style={[styles.paymentOptionText, { color: method.color }]}>Payer avec {method.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : (
                <View style={styles.processingPayment}>
                  <ActivityIndicator size="large" color="#039790" />
                  <Text style={styles.processingText}>Connexion au service {isProcessingPayment ? '' : ''}...</Text>
                  <Text style={{ textAlign: 'center', marginTop: 12, color: '#64748B' }}>
                    Veuillez valider le paiement sur votre téléphone.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </Modal>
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
  
  searchStage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 20 },
  sweepLine: { position: 'absolute', top: '50%', left: '50%', width: 150, height: 1, marginLeft: -150, backgroundColor: 'transparent', transformOrigin: 'right center' },
  searchInfo: { marginTop: 40, alignItems: 'center' },
  searchText: { fontSize: 16, fontWeight: '700', color: '#334155', textAlign: 'center', height: 24 },
  connectivityRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 16, gap: 4 },
  signalBar: { width: 4, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2 },
  signalText: { fontSize: 12, color: '#94A3B8', fontWeight: '600', marginLeft: 6, textTransform: 'uppercase', letterSpacing: 1 },
  
  searchBarContainer: {
    marginBottom: 20,
    marginTop: 4,
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchBarInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '600',
  },
  
  premiumCard: { marginVertical: 10, borderRadius: 28, backgroundColor: '#FFF', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9' },
  premiumCardGradient: { padding: 24 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  photoContainer: { position: 'relative', marginRight: 16 },
  photoInner: { width: 72, height: 72, borderRadius: 24, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  verifiedDot: { position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: '#039790', borderWidth: 3, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  infoBlock: { flex: 1 },
  premiumName: { fontSize: 19, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  premiumSpec: { fontSize: 14, color: '#64748B', fontWeight: '600', marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  ratingText: { fontSize: 12, color: '#64748B', fontWeight: '600', marginLeft: 4 },
  clinicRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  clinicText: { fontSize: 13, color: '#039790', fontWeight: '700' },
  cardDivider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 20 },
  premiumStats: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pStat: { flex: 1, alignItems: 'center' },
  pStatVal: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  pStatLab: { fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 },
  pStatDivider: { width: 1, height: 24, backgroundColor: '#F1F5F9' },
  
  radarWrap: { alignSelf: 'center', marginTop: 4, width: 320, height: 320, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  radarDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#034b42ff' },
  radarPulse: { position: 'absolute', top: '50%', left: '50%', width: 300, height: 300, marginLeft: -150, marginTop: -150, borderRadius: 150, backgroundColor: '#0c686322' },
  doctorMarker: { position: 'absolute', top: '50%', left: '50%', width: 28, height: 28, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  doctorMarkerInner: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#034b42ff' },
  doctorImage: { width: 18, height: 18 },
  ctaBtn: { paddingVertical: 20, alignItems: 'center' },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  paymentModalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40 },
  paymentModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  paymentModalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  closeModalBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  paymentAmountTitle: { fontSize: 14, color: '#64748B', textAlign: 'center', fontWeight: '600' },
  paymentAmount: { fontSize: 28, color: '#034b42', textAlign: 'center', fontWeight: '900', marginVertical: 8, marginBottom: 24 },
  paymentOptionsGrid: { gap: 12 },
  paymentOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1.5, backgroundColor: '#FAFAFA' },
  paymentIconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  paymentOptionText: { fontSize: 16, fontWeight: '700' },
  processingPayment: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  processingText: { marginTop: 16, fontSize: 16, color: '#039790', fontWeight: '600' },
  
  priceContainer: { alignItems: 'center', marginBottom: 12, backgroundColor: '#F8FAFC', paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 10 },
  priceLabel: { fontSize: 13, color: '#64748B', fontWeight: '600', marginBottom: 4 },
  priceValue: { fontSize: 22, color: '#034b42', fontWeight: '900' },
  priceTypeLabel: { fontSize: 11, color: '#039790', fontWeight: '700', marginTop: 2, textTransform: 'uppercase' },

  resultsText: { fontSize: 14, fontWeight: '700', color: '#64748B', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  selectedCard: { borderColor: '#039790', borderWidth: 2, backgroundColor: '#F0FDFA' },
  recommendationsCount: { fontSize: 12, color: '#039790', fontWeight: '700' },
  selectCheck: { marginLeft: 8 },

  // Styles pour les créneaux horaires et jours
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 20, justifyContent: 'center' },
  slotChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: '#03979055', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 20, width: '45%', justifyContent: 'center' },
  slotChipSelected: { backgroundColor: '#039790', borderColor: '#039790' },
  slotChipText: { fontSize: 16, color: '#039790', fontWeight: '700' },
  slotChipTextSelected: { color: '#FFF' },
  
  dateChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0', width: 70 },
  dateChipSelected: { backgroundColor: '#039790', borderColor: '#039790' },
  dateChipDay: { fontSize: 12, color: '#64748B', fontWeight: '600', textTransform: 'capitalize' },
  dateChipDate: { fontSize: 16, color: '#0F172A', fontWeight: '800', marginTop: 2 },
  dateChipTextSelected: { color: '#FFF' }
});
