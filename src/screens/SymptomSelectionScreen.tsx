import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { TriageService, TriageInput } from '../services/TriageService';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = NativeStackScreenProps<RootStackParamList, 'SymptomSelection'>;

const SYMPTOMS_DATA: Record<string, string[]> = {
    head: ['Maux de tête', 'Vertiges', 'Perte de connaissance', 'Confusion', 'Convulsions', 'Sensibilité à la lumière', 'Traumatisme crânien'],
    eye: ['Vision floue', 'Douleur oculaire', 'Rougeur', 'Larmoiement', 'Perte de vision', 'Sensation de corps étranger', 'Sensibilité à la lumière'],
    ear: ['Douleur oreille', 'Bourdonnement (acouphènes)', 'Perte auditive', 'Écoulement', 'Sensation d’oreille bouchée', 'Vertiges'],
    mouth: ['Douleur dentaire', 'Sensibilité chaud/froid', 'Gencives qui saignent', 'Gonflement', 'Mauvaise haleine', 'Abcès'],
    heart: ['Douleur thoracique', 'Palpitations', 'Essoufflement', 'Malaise', 'Fatigue inhabituelle', 'Gonflement des jambes'],
    lungs: ['Toux', 'Difficulté à respirer', 'Respiration rapide', 'Douleur thoracique respiratoire', 'Expectoration', 'Sifflement respiratoire'],
    stomach: ['Douleur abdominale', 'Ballonnements', 'Nausées', 'Vomissements', 'Diarrhée', 'Constipation', 'Perte d’appétit'],
    back: ['Douleur dorsale', 'Raideur', 'Douleur irradiée (jambe/bras)', 'Difficulté à bouger', 'Spasmes musculaires'],
    arm: ['Douleur', 'Faiblesse', 'Engourdissement', 'Fourmillements', 'Gonflement', 'Difficulté à bouger'],
    hand: ['Douleur', 'Engourdissement', 'Tremblements', 'Faiblesse', 'Gonflement', 'Perte de dextérité'],
    leg: ['Douleur', 'Crampes', 'Gonflement', 'Faiblesse', 'Engourdissement', 'Difficulté à marcher'],
    foot: ['Douleur', 'Gonflement', 'Plaies', 'Engourdissement', 'Sensation de brûlure', 'Difficulté à marcher'],
    skin: ['Éruption cutanée', 'Démangeaisons', 'Rougeur', 'Plaies', 'Boutons', 'Peau sèche', 'Décoloration'],
    bone: ['Douleur osseuse', 'Fracture suspectée', 'Déformation', 'Gonflement', 'Sensibilité'],
    kidney: ['Douleur lombaire', 'Brûlure urinaire', 'Sang dans urines', 'Urines fréquentes', 'Fièvre', 'Diminution urines'],
    liver: ['Jaunisse (yeux/peau jaunes)', 'Douleur côté droit', 'Fatigue', 'Nausées', 'Perte d’appétit', 'Urines foncées'],
    bladder: ['Brûlure en urinant', 'Urgence urinaire', 'Fréquence élevée', 'Douleur bas-ventre', 'Sang dans urines'],
    reproductive: ['Douleur pelvienne', 'Saignements anormaux', 'Retard de règles', 'Pertes vaginales', 'Démangeaisons', 'Douleur pendant rapports'],
    pediatrie: ['Fièvre', 'Refus de manger', 'Pleurs inhabituels', 'Vomissements', 'Diarrhée', 'Éruption cutanée', 'Difficulté à respirer'],
    general: ['Fièvre', 'Fatigue', 'Perte de poids', 'Douleurs diffuses', 'Frissons', 'Sueurs nocturnes', 'Malaise général'],
};

const GENERAL_SYMPTOMS = SYMPTOMS_DATA.general;

const SymptomSelectionScreen = ({ route, navigation }: Props) => {
    const { bodyPartId, bodyPartLabel } = route.params;
    const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
    const [duration, setDuration] = useState<'acute' | 'subacute' | 'chronic'>('acute');

    const specificSymptoms = SYMPTOMS_DATA[bodyPartId] || [];
    const filteredGeneralSymptoms = GENERAL_SYMPTOMS.filter(sym => !specificSymptoms.includes(sym));

    const toggleSymptom = (symptom: string) => {
        if (selectedSymptoms.includes(symptom)) {
            setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
        } else {
            setSelectedSymptoms([...selectedSymptoms, symptom]);
        }
    };

    const handleNext = async () => {
        try {
            // Tentative de récupération du profil utilisateur
            const savedProfile = await AsyncStorage.getItem('user_profile_local');
            let age = 30;
            let sex: 'male' | 'female' | 'neutral' = 'neutral';

            if (savedProfile) {
                const profile = JSON.parse(savedProfile);
                age = parseInt(profile.age) || 30;
                sex = profile.sexe === 'Homme' ? 'male' : profile.sexe === 'Femme' ? 'female' : 'neutral';
            }

            const triageInput: TriageInput = {
                zone: bodyPartId,
                symptoms: selectedSymptoms.filter(s => specificSymptoms.includes(s)),
                generalSymptoms: selectedSymptoms.filter(s => GENERAL_SYMPTOMS.includes(s)),
                age,
                sex,
                duration: duration === 'subacute' ? 'acute' : duration // V4 treats subacute as non-chronic
            };

            const triageResult = TriageService.computeTriage(triageInput);
            
            // On navigue vers Consultation avec le résultat
            navigation.navigate('Consultation', { triageResult });
        } catch (error) {
            console.error('Error in triage:', error);
            navigation.navigate('Consultation', {});
        }
    };

    const renderSymptom = (symptom: string) => {
        const isSelected = selectedSymptoms.includes(symptom);
        return (
            <TouchableOpacity
                key={symptom}
                style={[styles.symptomItem, isSelected && styles.symptomItemSelected]}
                onPress={() => toggleSymptom(symptom)}
                activeOpacity={0.7}
            >
                <View style={styles.symptomContent}>
                    <Text style={[styles.symptomText, isSelected && styles.symptomTextSelected]}>
                        {symptom}
                    </Text>
                    {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color="#0D9488" />
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <LinearGradient
                colors={['#FFFFFF', '#F0FDFA']}
                style={StyleSheet.absoluteFillObject}
            />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <Text style={styles.title}>{bodyPartLabel}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.quickActionsContainer}>
                    <TouchableOpacity 
                        style={styles.quickActionBtn}
                        onPress={() => {
                            navigation.navigate('Consultation', {
                                triageResult: {
                                    severityScore: 1,
                                    isEmergency: false,
                                    careMode: "PHYSICAL_CONSULTATION",
                                    recommendation: {
                                        primary: { specialty: 'generaliste', label: 'Médecine générale', confidence: 1.0, reason: "Demande de suivi médical régulier." },
                                        alternatives: []
                                    },
                                    actions: {
                                        primary: { label: "Prendre rendez-vous", code: "BOOK_STANDARD" },
                                        secondary: { label: "Téléconsultation", code: "START_VIDEO" }
                                    }
                                } as any
                            });
                        }}
                    >
                        <Ionicons name="medical-outline" size={20} color="#0D9488" />
                        <Text style={styles.quickActionText}>Suivi médical</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.quickActionBtn}
                        onPress={() => {
                            navigation.navigate('Consultation', {
                                triageResult: {
                                    severityScore: 1,
                                    isEmergency: false,
                                    careMode: "TELECONSULTATION",
                                    recommendation: {
                                        primary: { specialty: 'generaliste', label: 'Médecine générale', confidence: 1.0, reason: "Demande de renouvellement d'ordonnance." },
                                        alternatives: []
                                    },
                                    actions: {
                                        primary: { label: "Téléconsultation", code: "START_VIDEO" },
                                        secondary: { label: "Prendre RDV cabinet", code: "BOOK_STANDARD" }
                                    }
                                } as any
                            });
                        }}
                    >
                        <Ionicons name="document-text-outline" size={20} color="#0D9488" />
                        <Text style={styles.quickActionText}>Renouvellement ordonnance</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.sectionSubtitle}>Quels sont vos symptômes ?</Text>
                
                {specificSymptoms.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Symptômes spécifiques</Text>
                        <View style={styles.symptomsGrid}>
                            {specificSymptoms.map(renderSymptom)}
                        </View>
                    </View>
                )}

                <View style={styles.section}>
                    <View style={styles.generalHeader}>
                        <Ionicons name="alert-circle-outline" size={20} color="#F59E0B" />
                        <Text style={styles.sectionTitle}>Symptômes généraux</Text>
                    </View>
                    <View style={styles.symptomsGrid}>
                        {filteredGeneralSymptoms.map(renderSymptom)}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Durée des symptômes</Text>
                    <View style={styles.durationSelector}>
                        {(['acute', 'subacute', 'chronic'] as ('acute' | 'subacute' | 'chronic')[]).map((d) => (
                            <TouchableOpacity
                                key={d}
                                style={[styles.durationButton, duration === d && styles.durationButtonActive]}
                                onPress={() => setDuration(d)}
                            >
                                <Text style={[styles.durationText, duration === d && styles.durationTextActive]}>
                                    {d === 'acute' ? '< 48h' : d === 'subacute' ? '2j - 2sm' : '> 2 sm'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <Text style={styles.selectionCount}>
                    {selectedSymptoms.length} symptôme{selectedSymptoms.length > 1 ? 's' : ''} sélectionné{selectedSymptoms.length > 1 ? 's' : ''}
                </Text>
                <TouchableOpacity
                    style={[styles.nextButton, selectedSymptoms.length === 0 && styles.nextButtonDisabled]}
                    onPress={handleNext}
                    disabled={selectedSymptoms.length === 0}
                >
                    <Text style={styles.nextButtonText}>Suivant</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
        paddingTop: Platform.OS === 'android' ? 45 : 15,
        backgroundColor: '#FFFFFF',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 3,
            },
            android: {
                elevation: 2,
            },
            web: {
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }
        }),
    },
    backButton: {
        padding: 5,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 120,
    },
    sectionSubtitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 25,
        textAlign: 'center',
    },
    section: {
        marginBottom: 30,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 15,
    },
    generalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        gap: 8,
    },
    symptomsGrid: {
        gap: 10,
    },
    symptomItem: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    symptomItemSelected: {
        borderColor: '#0D9488',
        backgroundColor: '#F0FDFA',
    },
    symptomContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    symptomText: {
        fontSize: 15,
        fontWeight: '500',
        color: '#475569',
    },
    symptomTextSelected: {
        color: '#0D9488',
        fontWeight: '700',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    selectionCount: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
    },
    nextButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0D9488',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 12,
        gap: 8,
    },
    nextButtonDisabled: {
        backgroundColor: '#94A3B8',
    },
    nextButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
    durationSelector: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 10,
    },
    durationButton: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
    },
    durationButtonActive: {
        borderColor: '#0D9488',
        backgroundColor: '#F0FDFA',
    },
    durationText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748B',
    },
    durationTextActive: {
        color: '#0D9488',
    },
    quickActionsContainer: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 25,
    },
    quickActionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F0FDFA',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#0D9488',
        gap: 6,
    },
    quickActionText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#0D9488',
        textAlign: 'center',
        flexShrink: 1,
    },
});

export default SymptomSelectionScreen;
