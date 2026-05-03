import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, SafeAreaView, Platform, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationMotif'>;

const { width } = Dimensions.get('window');

const titleMap: Record<string, string> = {
  generaliste: 'Généraliste',
  gynecologue: 'Gynécologue',
  pediatrie: 'Pédiatrie',
  dentiste: 'Dentiste',
  cardiologue: 'Cardiologue',
  diabetologue: 'Diabétologue',
  nutritionniste: 'Nutrition',
  psychologue: 'Psychologie',
  dermatologie: 'Dermatologie',
  ophtalmologie: 'Ophtalmologie',
  orl: 'ORL',
  gastro: 'Gastro-entérologie',
  neurologie: 'Neurologie',
  pneumologie: 'Pneumologie',
  endocrinologie: 'Endocrinologie',
  urologie: 'Urologie',
  rhumatologie: 'Rhumatologie',
  psychiatrie: 'Psychiatrie',
  interne: 'Médecine interne',
  nephrologie: 'Néphrologie',
  hematologie: 'Hématologie',
  oncologie: 'Oncologie',
  chirurgie: 'Chirurgie',
  radiologie: 'Radiologie',
};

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
    }

    if (specificSymptoms.length === 0) {
        specificSymptoms = [
            "Fièvre",
            "Fatigue ou malaise général",
            "Maux de tête",
            "Douleurs diffuses",
            "Toux, rhume",
            "Bilan de santé"
        ];
    }

    specificSymptoms.push("Suivi médical", "Autre");

    return specificSymptoms;
};

const ConsultationMotifScreen = ({ route, navigation }: Props) => {
    const { category } = route.params;
    const [selectedMotifs, setSelectedMotifs] = useState<string[]>([]);
    
    const motifs = getSymptomsForCategory(category);

    const toggleMotif = (motif: string) => {
        if (selectedMotifs.includes(motif)) {
            setSelectedMotifs(selectedMotifs.filter(m => m !== motif));
        } else {
            setSelectedMotifs([...selectedMotifs, motif]);
        }
    };

    const handleNext = () => {
        navigation.navigate('ConsultationCategorie', {
            category,
            motif: selectedMotifs.join(', ')
        });
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    {/* Titre supprimé de l'en-tête pour descendre dans le corps */}
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <Text style={styles.pageTitle}>Consultation</Text>
                    <Text style={styles.subtitle}>Spécialité : {titleMap[category] || category}</Text>
                    <Text style={styles.questionText}>Quel est le motif de consultation ?</Text>

                    <View style={styles.motifsGrid}>
                        {motifs.map((motif) => (
                            <Pressable 
                                key={motif} 
                                onPress={() => toggleMotif(motif)}
                                style={[
                                    styles.motifCard,
                                    selectedMotifs.includes(motif) && styles.motifCardSelected
                                ]}
                            >
                                <View style={styles.motifContent}>
                                    <Text style={[
                                        styles.motifText,
                                        selectedMotifs.includes(motif) && styles.motifTextSelected
                                    ]}>{motif}</Text>
                                    {selectedMotifs.includes(motif) && (
                                        <Ionicons name="checkmark-circle" size={24} color="#039790" />
                                    )}
                                </View>
                            </Pressable>
                        ))}
                    </View>
                </ScrollView>

                <View style={styles.footer}>
                    <Pressable 
                        onPress={handleNext} 
                        disabled={selectedMotifs.length === 0}
                        style={({ pressed }) => [
                            styles.nextButton,
                            selectedMotifs.length === 0 && styles.nextButtonDisabled,
                            pressed && { opacity: 0.8 }
                        ]}
                    >
                        <LinearGradient
                            colors={selectedMotifs.length === 0 ? ['#CBD5E1', '#94A3B8'] : ['#039790', '#02665E']}
                            style={styles.gradient}
                        >
                            <Text style={styles.nextText}>Suivant</Text>
                            <Ionicons name="arrow-forward" size={20} color="#FFF" />
                        </LinearGradient>
                    </Pressable>
                </View>
            </SafeAreaView>
        </View>
    );
};

export default ConsultationMotifScreen;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 10,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
    },
    pageTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#0F172A',
        marginTop: 20,
        marginBottom: 4,
        letterSpacing: -1,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 100,
    },
    subtitle: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginTop: 10,
    },
    questionText: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0F172A',
        marginTop: 8,
        marginBottom: 24,
    },
    motifsGrid: {
        gap: 12,
    },
    motifCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.05,
                shadowRadius: 10,
            },
            android: { elevation: 3 }
        })
    },
    motifCardSelected: {
        borderColor: '#039790',
        backgroundColor: '#F0FDFA',
    },
    motifContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    motifText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: '#475569',
    },
    motifTextSelected: {
        color: '#039790',
        fontWeight: '700',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 24,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    nextButton: {
        height: 56,
        borderRadius: 16,
        overflow: 'hidden',
    },
    nextButtonDisabled: {
        opacity: 0.6,
    },
    gradient: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    nextText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    }
});
