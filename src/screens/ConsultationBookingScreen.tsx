import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Dimensions, Alert, Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { getActiveDossierCode, saveRendezVous, saveNotification, getCliniques, Clinique } from '../services/database';
import * as Location from 'expo-location';
import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationBooking'>;

const { width } = Dimensions.get('window');

const ConsultationBookingScreen = ({ route, navigation }: Props) => {
    const { doctor, category } = route.params;
    const [selectedDate, setSelectedDate] = useState(0);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [reason, setReason] = useState(route.params.motif || '');
    const [loading, setLoading] = useState(false);

    const [cliniques, setCliniques] = useState<Clinique[]>([]);
    const [selectedClinique, setSelectedClinique] = useState<number | null>(null);
    const [isTimeModalVisible, setIsTimeModalVisible] = useState(false);
    const [modalStep, setModalStep] = useState<'time' | 'mode' | 'reason' | 'summary'>('time');
    const [tempSelectedTime, setTempSelectedTime] = useState<string | null>(null);
    const [selectedModalite, setSelectedModalite] = useState<'presentiel' | 'en_ligne' | null>(null);
    const [tempModalite, setTempModalite] = useState<'presentiel' | 'en_ligne' | null>(null);
    const [tempReason, setTempReason] = useState<string[]>([]);
    const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [rankedCliniques, setRankedCliniques] = useState<any[]>([]);
    const [availableSlots, setAvailableSlots] = useState<{ id: number, heure: string }[]>([]);
    const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);

    const getSymptomsForCategory = (cat: string) => {
        let specificSymptoms: string[] = [];

        if (cat === 'pediatrie') {
            specificSymptoms = [
                "Fièvre chez l’enfant",
                "Toux ou rhume",
                "Vomissements ou diarrhée",
                "Problèmes d’alimentation",
                "Retard de croissance",
                "Vaccination ou suivi de développement"
            ];
        } else if (cat === 'gynecologue') {
            specificSymptoms = [
                "Douleurs pelviennes",
                "Règles douloureuses ou irrégulières",
                "Saignements anormaux",
                "Pertes vaginales",
                "Suivi de grossesse",
                "Infertilité"
            ];
        } else if (cat === 'cardiologue') {
            specificSymptoms = [
                "Douleur thoracique",
                "Palpitations",
                "Essoufflement",
                "Hypertension",
                "Gonflement des jambes",
                "Malaise ou syncope"
            ];
        } else if (cat === 'dermatologie') {
            specificSymptoms = [
                "Éruption cutanée",
                "Démangeaisons",
                "Acné",
                "Taches ou grains de beauté suspects",
                "Chute de cheveux",
                "Infection de la peau"
            ];
        } else if (cat === 'ophtalmologie') {
            specificSymptoms = [
                "Vision floue",
                "Rougeur oculaire",
                "Douleur à l’œil",
                "Sensibilité à la lumière",
                "Baisse de vision",
                "Larmoiement"
            ];
        } else if (cat === 'orl') {
            specificSymptoms = [
                "Mal d’oreille",
                "Perte d’audition",
                "Nez bouché ou qui coule",
                "Sinusite",
                "Mal de gorge",
                "Vertiges"
            ];
        } else if (cat === 'gastro') {
            specificSymptoms = [
                "Douleurs abdominales",
                "Brûlures d’estomac",
                "Nausées ou vomissements",
                "Diarrhée",
                "Constipation",
                "Ballonnements"
            ];
        } else if (cat === 'neurologie') {
            specificSymptoms = [
                "Maux de tête sévères",
                "Vertiges",
                "Tremblements",
                "Engourdissement ou faiblesse d’un membre",
                "Perte de mémoire",
                "Crises convulsives"
            ];
        } else if (cat === 'pneumologie') {
            specificSymptoms = [
                "Toux persistante",
                "Essoufflement",
                "Sifflements respiratoires",
                "Douleur thoracique respiratoire",
                "Crises d’asthme",
                "Infection pulmonaire"
            ];
        } else if (cat === 'endocrinologie' || cat === 'diabetologue') {
            specificSymptoms = [
                "Soif excessive",
                "Urines fréquentes",
                "Prise ou perte de poids inexpliquée",
                "Fatigue chronique",
                "Troubles hormonaux",
                "Troubles de la thyroïde"
            ];
        } else if (cat === 'urologie') {
            specificSymptoms = [
                "Brûlure en urinant",
                "Urines fréquentes",
                "Difficulté à uriner",
                "Douleur lombaire",
                "Sang dans les urines",
                "Problèmes de prostate"
            ];
        } else if (cat === 'rhumatologie') {
            specificSymptoms = [
                "Douleurs articulaires",
                "Raideur des articulations",
                "Gonflement articulaire",
                "Douleurs musculaires",
                "Difficulté à bouger"
            ];
        } else if (cat === 'psychiatrie' || cat === 'psychologue') {
            specificSymptoms = [
                "Anxiété",
                "Dépression",
                "Stress intense",
                "Troubles du sommeil",
                "Crises de panique",
                "Troubles du comportement"
            ];
        } else if (cat === 'interne') {
            specificSymptoms = [
                "Fièvre prolongée",
                "Fatigue chronique",
                "Perte de poids inexpliquée",
                "Maladies complexes touchant plusieurs organes",
                "Inflammation inexpliquée"
            ];
        } else if (cat === 'nephrologie') {
            specificSymptoms = [
                "Gonflement des jambes ou du visage",
                "Urines anormales",
                "Sang dans les urines",
                "Hypertension liée aux reins",
                "Douleur lombaire"
            ];
        } else if (cat === 'hematologie') {
            specificSymptoms = [
                "Fatigue liée à l’anémie",
                "Pâleur",
                "Saignements fréquents",
                "Ecchymoses faciles",
                "Ganglions ou anomalies sanguines"
            ];
        } else if (cat === 'oncologie') {
            specificSymptoms = [
                "Perte de poids inexpliquée",
                "Fatigue intense",
                "Masse ou tumeur",
                "Saignements anormaux",
                "Douleur persistante"
            ];
        } else if (cat === 'chirurgie') {
            specificSymptoms = [
                "Hernie",
                "Douleurs abdominales nécessitant une opération",
                "Appendicite",
                "Masse ou kyste",
                "Plaies nécessitant intervention"
            ];
        } else if (cat === 'radiologie') {
            specificSymptoms = [
                "Douleur nécessitant une imagerie (radio, scanner, IRM)",
                "Suspicion de fracture",
                "Recherche de tumeur",
                "Exploration d’un organe",
                "Suivi d’une maladie"
            ];
        } else {
            // Default to General Medicine array
            specificSymptoms = [
                "Fièvre",
                "Fatigue ou malaise général",
                "Maux de tête",
                "Douleurs diffuses",
                "Toux, rhume",
                "Bilan de santé"
            ];
        }

        // Add universal options
        specificSymptoms.push("Suivi médical", "Autre");

        // Return only the specific symptoms for the selected category (as requested)
        return specificSymptoms;
    };

    const reasons = getSymptomsForCategory(category);

    useEffect(() => {
        requestLocation();
    }, []);

    useEffect(() => {
        if (userLocation) {
            loadCliniques();
        }
    }, [userLocation, selectedDate]);

    const requestLocation = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const location = await Location.getCurrentPositionAsync({});
                setUserLocation({
                    lat: location.coords.latitude,
                    lng: location.coords.longitude
                });
            }
        } catch (e) {
            console.log('Location error:', e);
        }
    };

    const loadCliniques = async () => {
        setLoading(true);
        try {
            // Normalisation de la spécialité pour correspondre au backend (minuscules, sans accents si possible)
            const normalizedCategory = category.toLowerCase().trim();
            
            const response = await axios.post(`${API_BASE_URL}/cliniques/search`, {
                date: dates[selectedDate].full,
                specialite: normalizedCategory,
                user_lat: userLocation?.lat || 5.35,
                user_lng: userLocation?.lng || -4.01
            });
            setRankedCliniques(response.data);
        } catch (e: any) {
            console.error('Search error details:', e);
            if (e.code === 'ERR_NETWORK') {
                console.warn('⚠️ Erreur Réseau : Vérifiez que le backend FastAPI est lancé sur le port 8000 et que le CORS est activé.');
            }
            Alert.alert('Erreur', 'Impossible de récupérer les cliniques disponibles. Vérifiez votre connexion au serveur.');
        } finally {
            setLoading(false);
        }
    };

    const loadSlots = async (clinicId: number) => {
        try {
            const response = await axios.get(`${API_BASE_URL}/slots`, {
                params: {
                    clinic_id: clinicId,
                    date: dates[selectedDate].full,
                    specialite: category
                }
            });
            setAvailableSlots(response.data);
        } catch (e) {
            console.error('Slots error:', e);
        }
    };

    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371; // Rayon de la terre en km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    // Générer les 7 prochains jours
    const dates = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return {
            day: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
            num: d.getDate(),
            full: d.toISOString().split('T')[0]
        };
    });

    // Générer les créneaux horaires : 15 min consultation + 5 min pause = 20 min par créneau
    const generateTimes = () => {
        let slots: string[] = [];
        let start = 8 * 60; // 08:00
        let end = 18 * 60;  // 18:00
        let interval = 20;

        for (let current = start; current < end; current += interval) {
            // Pause entre 12:00 et 14:00
            if (current >= 12 * 60 && current < 14 * 60) continue;
            
            let hh = Math.floor(current / 60);
            let mm = current % 60;
            slots.push(`${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`);
        }
        return slots;
    };

    const times = generateTimes();

    // Logic removed as it is now handled by the backend
    // rankedCliniques is now a state updated by loadCliniques()



    const handleConfirm = async (overrideData?: { time: string, modalite: string, reason: string }) => {
        const finalTime = overrideData?.time || selectedTime;
        const finalModalite = overrideData?.modalite || selectedModalite;
        const finalReason = overrideData?.reason || reason;

        if (!finalTime) {
            Alert.alert('Attention', 'Veuillez sélectionner un créneau horaire.');
            return;
        }

        if (!selectedClinique) {
            Alert.alert('Attention', 'Veuillez sélectionner une clinique.');
            return;
        }

        setLoading(true);
        try {
            // STEP 1: Lock the slot on the backend
            if (selectedSlotId) {
                const lockResp = await axios.post(`${API_BASE_URL}/slots/lock`, {
                    slot_id: selectedSlotId
                });
                if (!lockResp.data.success) {
                    throw new Error('Impossible de verrouiller le créneau.');
                }
            }

            const codeDossier = await getActiveDossierCode();
            if (!codeDossier) {
                Alert.alert('Erreur', 'Aucun dossier patient trouvé.');
                return;
            }

            const dateTime = `${dates[selectedDate].full} ${finalTime}:00`;

            await saveRendezVous({
                code_dossier: codeDossier,
                id_clinique: selectedClinique,
                date_heure: dateTime,
                motif: finalReason || `Consultation ${category}`,
                service: category,
                type_consultation: 'rdv_programme',
                modalite: finalModalite || 'presentiel',
                statut: 'en_attente'
            });

            // Notification automatique
            await saveNotification({
                titre: 'Rendez-vous programmé',
                description: `Votre consultation (${category}) est prévue le ${dateTime}.`,
                type: 'rdv'
            });

            Alert.alert(
                'Succès',
                'Votre rendez-vous a été programmé avec succès.',
                [{
                    text: 'OK', onPress: () => navigation.navigate('Home')
                }]
            );
        } catch (e) {
            console.error(e);
            Alert.alert('Erreur', 'Impossible d\'enregistrer le rendez-vous.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.headerRow}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={styles.headerTitle}>RDV en clinique</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                    {/* Doctor Info */}
                    <View style={styles.doctorSummary}>
                        <View style={[styles.iconCircle, (doctor?.nom?.includes('Service') || doctor?.prenom?.includes('Service')) && { backgroundColor: '#F0FDFA' }]}>
                            <Ionicons
                                name={(doctor?.nom?.includes('Service') || doctor?.prenom?.includes('Service')) ? "medical" : "person"}
                                size={30}
                                color={(doctor?.nom?.includes('Service') || doctor?.prenom?.includes('Service')) ? "#039790" : "#039790"}
                            />
                        </View>
                        <View style={{ marginLeft: 16, flex: 1 }}>
                            <Text style={styles.doctorName}>{doctor ? `${doctor.prenom} ${doctor.nom}` : "Service Médical"}</Text>
                            <Text style={styles.doctorSpec}>
                                {(doctor?.nom?.includes('Service') || doctor?.prenom?.includes('Service')) ? `Consultation spécialisée` : (doctor?.specialite || "Médecin Spécialiste")}
                            </Text>
                        </View>
                    </View>


                    {/* Date Selection */}
                    <Text style={styles.sectionTitle}>Choisir une date</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateScroll}>
                        {dates.map((d, i) => (
                            <Pressable
                                key={i}
                                onPress={() => setSelectedDate(i)}
                                style={[styles.dateCard, selectedDate === i && styles.dateCardActive]}
                            >
                                <Text style={[styles.dateDay, selectedDate === i && styles.textWhite]}>{d.day}</Text>
                                <Text style={[styles.dateNum, selectedDate === i && styles.textWhite]}>{d.num}</Text>
                            </Pressable>
                        ))}
                    </ScrollView>

                    {/* Clinique Selection */}
                    <Text style={styles.sectionTitle}>Cliniques disponibles</Text>
                    <Text style={styles.sectionSubtitle}>
                        Triées par pertinence · {dates[selectedDate]?.day} {dates[selectedDate]?.num}
                    </Text>
                    <View style={styles.cliniqueList}>
                        {rankedCliniques.map((c, index) => {
                            const isSelected = selectedClinique === c.id;
                            const palettes = [
                                { accent: '#039790', light: '#F0FDFA', grad: ['#039790', '#06B6D4'] as [string,string] },
                                { accent: '#7C3AED', light: '#F5F3FF', grad: ['#7C3AED', '#A78BFA'] as [string,string] },
                                { accent: '#D97706', light: '#FFFBEB', grad: ['#D97706', '#FBBF24'] as [string,string] },
                                { accent: '#DC2626', light: '#FEF2F2', grad: ['#DC2626', '#F87171'] as [string,string] },
                                { accent: '#2563EB', light: '#EFF6FF', grad: ['#2563EB', '#60A5FA'] as [string,string] },
                            ];
                            const p = palettes[index % palettes.length];
                            return (
                                <Pressable
                                    key={c.id}
                                    onPress={() => {
                                        setSelectedClinique(c.clinic_id);
                                        loadSlots(c.clinic_id);
                                        setTempSelectedTime(selectedTime);
                                        setModalStep('time');
                                        setIsTimeModalVisible(true);
                                    }}
                                >
                                    {selectedClinique === c.clinic_id ? (
                                        <LinearGradient
                                            colors={p.grad}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={styles.cliniqueCardSelected}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                                                {/* Icon */}
                                                <View style={styles.cliniqueIconSelected}>
                                                    <Ionicons name="business" size={22} color="#FFF" />
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.cliniqueNameSelected}>{c.nom}</Text>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                                        <Ionicons name="location-outline" size={11} color="rgba(255,255,255,0.7)" />
                                                        <Text style={styles.cliniqueDetailsSelected}>Proximité : {c.distance} km</Text>
                                                    </View>
                                                </View>
                                                <View style={styles.distancePillSelected}>
                                                    <Text style={styles.distancePillSelectedText}>Score: {c.score}</Text>
                                                </View>
                                            </View>

                                            <View style={styles.cliniqueCardDividerSelected} />

                                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                    <View style={styles.slotDotSelected} />
                                                    <Text style={styles.nextSlotTextSelected}>{c.prochain_slot || '--'}</Text>
                                                    <Text style={styles.slotCountSelected}>· {c.nb_slots} créneaux</Text>
                                                </View>
                                                {c.badge && (
                                                    <View style={styles.cliniqueBadgeSelected}>
                                                        <Ionicons name={c.badge.includes('🔥') ? 'flash' : 'time'} size={10} color="#FFF" />
                                                        <Text style={styles.cliniqueBadgeTextSelected}>{c.badge}</Text>
                                                    </View>
                                                )}
                                            </View>
                                        </LinearGradient>
                                    ) : (
                                        <View style={[styles.cliniqueCard, { borderLeftColor: p.accent }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                                                {/* Colored icon avatar */}
                                                <View style={[styles.cliniqueIcon, { backgroundColor: p.light }]}>
                                                    <Ionicons name="business" size={22} color={p.accent} />
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.cliniqueName}>{c.nom}</Text>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                                        <Ionicons name="location-outline" size={11} color="#94A3B8" />
                                                        <Text style={styles.cliniqueDetails}>Distance : {c.distance} km</Text>
                                                    </View>
                                                </View>
                                                <View style={[styles.distancePill, { backgroundColor: p.light, borderColor: p.accent + '30' }]}>
                                                    <Ionicons name="navigate" size={10} color={p.accent} />
                                                    <Text style={[styles.distancePillText, { color: p.accent }]}>Score: {c.score}</Text>
                                                </View>
                                            </View>

                                            <View style={styles.cliniqueCardDivider} />

                                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                    <View style={[styles.slotDot, { backgroundColor: p.accent }]} />
                                                    <Text style={styles.nextSlotText}>{c.prochain_slot || '--'}</Text>
                                                    <Text style={styles.slotCountText}>· {c.nb_slots} créneaux</Text>
                                                </View>
                                                {c.badge ? (
                                                    <View style={[styles.cliniqueBadge, { backgroundColor: '#F0FDFA', borderColor: '#CCFBF1' }]}>
                                                        <Ionicons name={c.badge.includes('🔥') ? 'flash' : 'time'} size={10} color="#059669" />
                                                        <Text style={[styles.cliniqueBadgeText, { color: '#059669' }]}>{c.badge}</Text>
                                                    </View>
                                                ) : (
                                                    <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
                                                )}
                                            </View>
                                        </View>
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>


                </ScrollView>

                {/* Time Selection Modal */}
                <Modal
                    visible={isTimeModalVisible}
                    transparent={true}
                    animationType="slide"
                    onRequestClose={() => setIsTimeModalVisible(false)}
                >
                    <View style={styles.modalOverlay}>
                        <Pressable
                            style={styles.modalBlur}
                            onPress={() => setIsTimeModalVisible(false)}
                        />
                        <View style={styles.timeModalContainer}>
                            <View style={styles.sheetHandle} />

                            {modalStep === 'time' && (
                                <>
                                    <Text style={styles.modalTitle}>Sélectionnez une heure</Text>
                                    <Text style={styles.modalSubtitle}>
                                        Créneaux disponibles pour {rankedCliniques.find(c => c.clinic_id === selectedClinique)?.nom}
                                    </Text>

                                    <View style={styles.timeGrid}>
                                        {availableSlots.map((slot) => (
                                            <Pressable
                                                key={slot.id}
                                                onPress={() => {
                                                    setTempSelectedTime(slot.heure);
                                                    setSelectedSlotId(slot.id);
                                                }}
                                                style={[styles.timeCard, tempSelectedTime === slot.heure && styles.timeCardActive]}
                                            >
                                                <Text style={[
                                                    styles.timeText,
                                                    tempSelectedTime === slot.heure && styles.textWhite
                                                ]}>{slot.heure}</Text>
                                            </Pressable>
                                        ))}
                                    </View>

                                    <View style={styles.modalActions}>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnSecondary]}
                                            onPress={() => setIsTimeModalVisible(false)}
                                        >
                                            <Text style={styles.modalBtnTextSecondary}>Annuler</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnPrimary, !tempSelectedTime && styles.modalBtnDisabled]}
                                            onPress={() => {
                                                if (tempSelectedTime) {
                                                    setModalStep('mode');
                                                    setTempModalite(selectedModalite || 'presentiel');
                                                }
                                            }}
                                            disabled={!tempSelectedTime}
                                        >
                                            <Text style={styles.modalBtnTextPrimary}>Suivant</Text>
                                        </Pressable>
                                    </View>
                                </>
                            )}

                            {modalStep === 'mode' && (
                                <>
                                    <Text style={styles.modalTitle}>Mode de consultation</Text>
                                    <Text style={styles.modalSubtitle}>
                                        Comment souhaitez-vous consulter le médecin ?
                                    </Text>

                                    <View style={styles.modeSelectionContainer}>
                                        <Pressable
                                            style={[styles.modeCard, tempModalite === 'presentiel' && styles.modeCardActive]}
                                            onPress={() => setTempModalite('presentiel')}
                                        >
                                            <View style={[styles.modeIconContainer, tempModalite === 'presentiel' && styles.modeIconContainerActive]}>
                                                <Ionicons name="business" size={24} color={tempModalite === 'presentiel' ? "#FFF" : "#039790"} />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={[styles.modeTitle, tempModalite === 'presentiel' && styles.textWhite]}>En Présentiel</Text>
                                                <Text style={[styles.modeDesc, tempModalite === 'presentiel' && styles.textWhiteOpacity]}>Rendez-vous physique à la clinique</Text>
                                            </View>
                                            {tempModalite === 'presentiel' && <Ionicons name="checkmark-circle" size={24} color="#FFF" />}
                                        </Pressable>

                                        <Pressable
                                            style={[styles.modeCard, tempModalite === 'en_ligne' && styles.modeCardActive]}
                                            onPress={() => setTempModalite('en_ligne')}
                                        >
                                            <View style={[styles.modeIconContainer, tempModalite === 'en_ligne' && styles.modeIconContainerActive]}>
                                                <Ionicons name="videocam" size={24} color={tempModalite === 'en_ligne' ? "#FFF" : "#039790"} />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={[styles.modeTitle, tempModalite === 'en_ligne' && styles.textWhite]}>En Ligne</Text>
                                                <Text style={[styles.modeDesc, tempModalite === 'en_ligne' && styles.textWhiteOpacity]}>Téléconsultation vidéo via l'app</Text>
                                            </View>
                                            {tempModalite === 'en_ligne' && <Ionicons name="checkmark-circle" size={24} color="#FFF" />}
                                        </Pressable>
                                    </View>

                                    <View style={styles.modalActions}>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnSecondary]}
                                            onPress={() => setModalStep('time')}
                                        >
                                            <Text style={styles.modalBtnTextSecondary}>Retour</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnPrimary]}
                                            onPress={() => {
                                                if (reason) {
                                                    // Ensure tempReason is synchronized with reason before skipping
                                                    setTempReason(reason.split(', '));
                                                    setModalStep('summary');
                                                } else {
                                                    setModalStep('reason');
                                                    setTempReason([]);
                                                }
                                            }}
                                        >
                                            <Text style={styles.modalBtnTextPrimary}>Suivant</Text>
                                        </Pressable>

                                    </View>
                                </>
                            )}

                            {modalStep === 'reason' && (
                                <>
                                    <Text style={styles.modalTitle}>Motif de consultation</Text>
                                    <Text style={styles.modalSubtitle}>
                                        Dites-nous pourquoi vous consultez
                                    </Text>

                                    <ScrollView style={{ maxHeight: 300 }}>
                                        <View style={{ gap: 10, paddingBottom: 10 }}>
                                            {reasons.map((r) => (
                                                <Pressable
                                                    key={r}
                                                    onPress={() => {
                                                        if (tempReason.includes(r)) {
                                                            setTempReason(tempReason.filter(item => item !== r));
                                                        } else {
                                                            setTempReason([...tempReason, r]);
                                                        }
                                                    }}
                                                    style={[
                                                        { padding: 16, borderRadius: 16, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
                                                        tempReason.includes(r) && { backgroundColor: '#039790', borderColor: '#039790' }
                                                    ]}
                                                >
                                                    <Text style={[{ fontSize: 15, fontWeight: '600', color: '#0F172A' }, tempReason.includes(r) && { color: '#FFF' }]}>
                                                        {r}
                                                    </Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                    </ScrollView>

                                    <View style={[styles.modalActions, { marginTop: 20 }]}>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnSecondary]}
                                            onPress={() => setModalStep('mode')}
                                        >
                                            <Text style={styles.modalBtnTextSecondary}>Retour</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnPrimary, tempReason.length === 0 && styles.modalBtnDisabled]}
                                            onPress={() => {
                                                if (tempReason.length > 0) {
                                                    setModalStep('summary');
                                                }
                                            }}
                                            disabled={tempReason.length === 0}
                                        >
                                            <Text style={styles.modalBtnTextPrimary}>Suivant</Text>
                                        </Pressable>
                                    </View>
                                </>
                            )}

                            {modalStep === 'summary' && (
                                <>
                                    <Text style={styles.modalTitle}>Vérifiez vos informations</Text>
                                    <Text style={styles.modalSubtitle}>Résumé de votre rendez-vous</Text>

                                    <View style={[styles.selectionSummary, { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', padding: 20 }]}>
                                        <View style={styles.summaryItem}>
                                            <Ionicons name="calendar" size={18} color="#039790" />
                                            <Text style={styles.summaryText}>Date : <Text style={{ fontWeight: '700' }}>{dates[selectedDate].day} {dates[selectedDate].num}</Text></Text>
                                        </View>
                                        <View style={styles.summaryItem}>
                                            <Ionicons name="time" size={18} color="#039790" />
                                            <Text style={styles.summaryText}>Heure : <Text style={{ fontWeight: '700' }}>{tempSelectedTime}</Text></Text>
                                        </View>
                                        <View style={styles.summaryItem}>
                                            <Ionicons name="business" size={18} color="#039790" />
                                            <Text style={styles.summaryText}>Clinique : <Text style={{ fontWeight: '700' }}>{cliniques.find(c => c.id === selectedClinique)?.nom}</Text></Text>
                                        </View>
                                        <View style={styles.summaryItem}>
                                            <Ionicons name="videocam" size={18} color="#039790" />
                                            <Text style={styles.summaryText}>Mode : <Text style={{ fontWeight: '700' }}>{tempModalite === 'presentiel' ? 'Présentiel' : 'En Ligne'}</Text></Text>
                                        </View>
                                        <View style={styles.summaryItem}>
                                            <Ionicons name="help-circle" size={18} color="#039790" />
                                            <Text style={styles.summaryText}>Motifs : <Text style={{ fontWeight: '700' }}>{tempReason.join(', ')}</Text></Text>
                                        </View>
                                    </View>

                                    <View style={styles.modalActions}>
                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnSecondary]}
                                            onPress={() => {
                                                if (route.params.motif) {
                                                    setModalStep('mode');
                                                } else {
                                                    setModalStep('reason');
                                                }
                                            }}
                                        >
                                            <Text style={styles.modalBtnTextSecondary}>Retour</Text>
                                        </Pressable>

                                        <Pressable
                                            style={[styles.modalBtn, styles.modalBtnPrimary, loading && styles.modalBtnDisabled]}
                                            onPress={() => {
                                                if (tempSelectedTime && tempModalite && tempReason.length > 0) {
                                                    setSelectedTime(tempSelectedTime);
                                                    setSelectedModalite(tempModalite);
                                                    
                                                    const finalReasonStr = tempReason.join(', ');
                                                    setReason(finalReasonStr);

                                                    setIsTimeModalVisible(false);
                                                    handleConfirm({
                                                        time: tempSelectedTime,
                                                        modalite: tempModalite,
                                                        reason: finalReasonStr
                                                    });
                                                }
                                            }}
                                            disabled={loading}
                                        >
                                            <Text style={styles.modalBtnTextPrimary}>
                                                {loading ? 'Traitement...' : 'Confirmer le RDV'}
                                            </Text>
                                        </Pressable>
                                    </View>
                                </>
                            )}
                        </View>
                    </View>
                </Modal>

                <View style={{ height: 40 }} />

            </SafeAreaView>
        </View>
    );
};

export default ConsultationBookingScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 10,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 100,
    },
    doctorSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        padding: 16,
        borderRadius: 24,
        marginTop: 20,
        marginBottom: 32,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    iconCircle: {
        width: 56,
        height: 56,
        borderRadius: 20,
        backgroundColor: '#E6F4F1',
        alignItems: 'center',
        justifyContent: 'center',
    },
    doctorName: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    doctorSpec: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '500',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#475569',
        marginBottom: 16,
        marginTop: 8,
    },
    dateScroll: {
        paddingBottom: 8,
        gap: 12,
    },
    dateCard: {
        width: 64,
        height: 80,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    dateCardActive: {
        backgroundColor: '#039790',
    },
    dateDay: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    dateNum: {
        fontSize: 20,
        color: '#0F172A',
        fontWeight: '800',
        marginTop: 4,
    },
    timeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 24,
    },
    timeCard: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 16,
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    timeCardActive: {
        backgroundColor: '#039790',
    },
    timeText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F172A',
    },
    textWhite: {
        color: '#FFF',
    },
    textWhiteOpacity: {
        color: 'rgba(255, 255, 255, 0.7)',
    },
    selectionSummary: {
        backgroundColor: '#F0FDFA',
        padding: 16,
        borderRadius: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#CCFBF1',
    },
    summaryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    summaryText: {
        fontSize: 14,
        color: '#0F172A',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        justifyContent: 'flex-end',
    },
    modalBlur: {
        ...StyleSheet.absoluteFillObject,
    },
    timeModalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        paddingBottom: 40,
    },
    sheetHandle: {
        width: 40,
        height: 5,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        alignSelf: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 8,
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 24,
        textAlign: 'center',
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 12,
    },
    modalBtn: {
        flex: 1,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBtnPrimary: {
        backgroundColor: '#039790',
    },
    modalBtnSecondary: {
        backgroundColor: '#F1F5F9',
    },
    modalBtnDisabled: {
        opacity: 0.5,
    },
    modalBtnTextPrimary: {
        color: '#FFF',
        fontWeight: '700',
        fontSize: 15,
    },
    modalBtnTextSecondary: {
        color: '#64748B',
        fontWeight: '700',
        fontSize: 15,
    },
    modeSelectionContainer: {
        gap: 16,
        marginBottom: 24,
    },
    modeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 20,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        gap: 16,
    },
    modeCardActive: {
        backgroundColor: '#039790',
        borderColor: '#039790',
    },
    modeIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#E6F4F1',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modeIconContainerActive: {
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    modeTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 2,
    },
    modeDesc: {
        fontSize: 12,
        color: '#64748B',
    },
    reasonInput: {
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        padding: 16,
        fontSize: 15,
        color: '#0F172A',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        textAlignVertical: 'top',
        height: 120,
        marginTop: 8,
    },
    sectionSubtitle: {
        fontSize: 13,
        color: '#64748B',
        marginTop: -12,
        marginBottom: 16,
    },
    cliniqueList: {
        gap: 16,
        marginBottom: 24,
    },
    cliniqueCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        borderLeftWidth: 6,
        paddingHorizontal: 20,
        paddingVertical: 20,
        marginBottom: 4,
        ...Platform.select({
            ios: {
                shadowColor: '#64748B',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
            },
            android: { elevation: 4 },
            web: { boxShadow: '0 8px 16px rgba(100, 116, 139, 0.1)' }
        })
    },
    cliniqueCardActive: {
        backgroundColor: '#039790',
        borderColor: '#039790',
        borderLeftColor: '#027A74',
    },
    cliniqueCardSelected: {
        borderRadius: 24,
        paddingHorizontal: 20,
        paddingVertical: 20,
        borderLeftWidth: 6,
        borderLeftColor: 'rgba(255,255,255,0.4)',
        ...Platform.select({
            ios: {
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.3,
                shadowRadius: 20,
            },
            android: { elevation: 10 },
            web: { boxShadow: '0 12px 24px rgba(0, 0, 0, 0.2)' }
        })
    },
    cliniqueAccentBar: {
        width: 4,
        borderRadius: 4,
        marginRight: 14,
        alignSelf: 'stretch',
    },
    cliniqueCardDivider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginVertical: 12,
    },
    cliniqueName: {
        fontSize: 15,
        fontWeight: '800',
        color: '#0F172A',
        letterSpacing: -0.2,
    },
    cliniqueDetails: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '500',
    },
    distancePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 14,
        borderWidth: 1,
    },
    distancePillText: {
        fontSize: 12,
        fontWeight: '900',
    },
    nextSlotText: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0F172A',
    },
    slotDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 4,
    },
    slotCountText: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
    },

    // Selected (gradient) card styles
    cliniqueIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cliniqueIconSelected: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cliniqueNameSelected: {
        fontSize: 15,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: -0.2,
    },
    cliniqueDetailsSelected: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '500',
    },
    cliniqueCardDividerSelected: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginVertical: 12,
    },
    distancePillSelected: {
        backgroundColor: 'rgba(255,255,255,0.25)',
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    distancePillSelectedText: {
        fontSize: 11,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    slotDotSelected: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.7)',
    },
    nextSlotTextSelected: {
        fontSize: 13,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    slotCountSelected: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '600',
    },
    cliniqueBadgeSelected: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    cliniqueBadgeTextSelected: {
        fontSize: 11,
        fontWeight: '700',
        color: '#FFFFFF',
    },

    distanceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E6F4F1',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
        gap: 4,
    },
    distanceText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#039790',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 24,
        left: 24,
        right: 24,
    },
    confirmBtnContainer: {
        borderRadius: 22,
        overflow: 'hidden',
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 8,
    },
    confirmBtn: {
        paddingVertical: 18,
        alignItems: 'center',
    },
    confirmBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    cliniqueBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        borderWidth: 1,
        alignSelf: 'flex-start',
        marginBottom: 2,
    },
    cliniqueBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.2,
    },
});
