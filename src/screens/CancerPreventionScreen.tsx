import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Animated, TouchableOpacity, Alert, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveBreastExamEntry, saveRendezVous, getActiveDossierCode } from '../services/database';
import { HealthTestReminder } from '../components/HealthTestReminder';

const { width } = Dimensions.get('window');

type FlowStep = 'dashboard' | 'step1' | 'step2' | 'step3' | 'step4' | 'scoring' | 'result' | 'journal' | 'confirmation';

const PREDEFINED_OBSERVATIONS = [
    "Rien à signaler",
    "Sensibilité ou douleur localisée",
    "Chaleur de la peau au toucher",
    "Rougeur ou coloration anormale",
    "Ganglions lymphatiques palpables",
    "Variation taille selon cycle",
    "Douleur (palpation ou spontanée)",
    "Localisation précise",
    "Texture de la peau (autour du nodule)",
    "Chaleur ou brûlures dans la zone",
    "Autres (bosses, fissures, plaies, etc.)"
];

export default function CancerPreventionScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const [currentStep, setCurrentStep] = useState<FlowStep>('dashboard');
    const [cycleType, setCycleType] = useState<null | 'regular' | 'irregular'>(null);
    const [reminderDay, setReminderDay] = useState<number>(new Date().getDate());
    const [journalNote, setJournalNote] = useState('');
    const [showReminder, setShowReminder] = useState(false);

    useFocusEffect(
        React.useCallback(() => {
            const timer = setTimeout(async () => {
                const score = await AsyncStorage.getItem('health_score');
                if (!score || score === '0') {
                    setShowReminder(true);
                } else {
                    setShowReminder(false);
                }
            }, 2000);
            return () => clearTimeout(timer);
        }, [])
    );
    
    useEffect(() => {
        if (route.params?.initialAction === 'assessment') {
            setCurrentStep('step1');
            navigation.setParams({ initialAction: null });
        }
    }, [route.params]);

    // Checklists
    const [check1, setCheck1] = useState({
        size: false,
        texture: false,
        dimple: false,
        mamelon: false,
        discharge: false
    });
    const [check2, setCheck2] = useState({
        circles: false,
        pressure: false,
        coverage: false,
        axilla: false,
        clavicle: false
    });
    const [check3, setCheck3] = useState({ nipplePress: false });

    // Scoring States
    const [hasUnusual, setHasUnusual] = useState<null | boolean>(null);
    const [scoreData, setScoreData] = useState({
        isNew: 0,
        symmetry: 0,
        consistency: 0,
        mobility: 0,
        associatedSignsList: [] as string[],
        duration: 0,
        evolution: 0
    });

    // Animation for transitions
    const fadeAnim = useRef(new Animated.Value(1)).current;

    const transitionTo = (step: FlowStep) => {
        setCurrentStep(step);
    };

    const calculateTotalScore = () => {
        let total = Object.values(scoreData)
            .filter(v => typeof v === 'number')
            .reduce((a, b) => (a as number) + (b as number), 0) as number;

        // Add associated signs points
        scoreData.associatedSignsList.forEach(sign => {
            if (sign === 'Boule dans l’aisselle') total += 2;
            else total += 3;
        });
        return total;
    };

    const handleTakeRDV = async () => {
        try {
            const dossierCode = await getActiveDossierCode();
            if (!dossierCode) {
                Alert.alert('Erreur', 'Impossible de récupérer votre dossier médical.');
                return;
            }

            await saveRendezVous({
                code_dossier: dossierCode,
                date_heure: new Date().toISOString(),
                motif: 'Prévention Cancer du Sein - Dépistage anormal (Auto-palpation)',
                service: 'Gynécologie',
                type_consultation: 'appel_direct',
                modalite: 'video',
                statut: 'en_attente'
            });

            navigation.navigate('ConsultationCategorie', {
                category: 'gynecologue'
            });
        } catch (e) {
            console.error(e);
            Alert.alert('Erreur', 'Une erreur est survenue lors de l\'enregistrement du rendez-vous.');
        }
    };

    const handleRequestCallback = async () => {
        try {
            const dossierCode = await getActiveDossierCode();
            if (!dossierCode) {
                Alert.alert('Erreur', 'Impossible de récupérer votre dossier médical.');
                return;
            }

            await saveRendezVous({
                code_dossier: dossierCode,
                date_heure: new Date().toISOString(),
                motif: 'Demande de rappel - Dépistage Cancer du Sein (Auto-palpation)',
                service: 'Gynécologie',
                type_consultation: 'appel_direct',
                modalite: 'video',
                statut: 'rappel_demande'
            });

            Alert.alert('Demande envoyée', 'Un professionnel de santé vous rappellera dans les plus brefs délais.');
        } catch (e) {
            console.error(e);
            Alert.alert('Erreur', 'Une erreur est survenue lors de la demande de rappel.');
        }
    };

    const handleSaveAndClose = async () => {
        try {
            await saveBreastExamEntry({
                score: calculateTotalScore(),
                notes: journalNote,
                details: JSON.stringify(scoreData)
            });

            // Set reminder
            const nextReminder = new Date();
            if (cycleType === 'regular') {
                nextReminder.setDate(nextReminder.getDate() + 30);
            } else {
                nextReminder.setMonth(nextReminder.getMonth() + 1);
                nextReminder.setDate(reminderDay);
            }
            await AsyncStorage.setItem('breast_exam_reminder', nextReminder.toISOString());

            navigation.goBack();
        } catch (e) {
            console.error(e);
            navigation.goBack();
        }
    };

    const ProgressBar = ({ progress }: { progress: number }) => (
        <View style={styles.progressContainer}>
            <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
        </View>
    );

    const CustomCheckbox = ({ label, checked, onPress, sublabel }: { label: string, checked: boolean, onPress: () => void, sublabel?: string }) => (
        <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.checkboxRow, checked && styles.checkboxRowActive]}
            onPress={onPress}
        >
            <View style={[styles.checkbox, checked && styles.checkboxActive]}>
                {checked && <Ionicons name="checkmark" size={16} color="#fff" />}
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.checkboxLabel, checked && styles.checkboxLabelActive]}>{label}</Text>
                {sublabel && <Text style={styles.checkboxSublabel}>{sublabel}</Text>}
            </View>
        </TouchableOpacity>
    );

    // --- RENDER MODES ---

    const renderDashboard = () => (
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </Pressable>
                <Text style={styles.headerTitle}>Auto palpation</Text>
                <View style={{ width: 44 }} />
            </View>

            <View style={styles.dashboardHero}>
                <Text style={styles.greetingText}>Bonjour ! 👋</Text>
                <Text style={styles.heroSubText}>
                    L’auto-palpation permet de mieux connaître vos seins afin de remarquer rapidement tout changement inhabituel.
                </Text>
            </View>

            <LinearGradient
                colors={['#FDA4AF', '#F43F5E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.warningBox}
            >
                <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 12 }}>
                    <Ionicons name="shield-checkmark" size={24} color="#fff" />
                </View>
                <Text style={[styles.warningText, { color: '#fff', marginLeft: 12 }]}>
                    Important : L'auto-palpation ne remplace pas une consultation médicale annuelle.
                </Text>
            </LinearGradient>

            <View style={styles.cycleStatusCard}>
                <Text style={styles.cardSectionTitle}>Choisissez votre situation :</Text>
                <CustomCheckbox
                    label="Règle régulier"
                    sublabel="Période idéale : 4 à 10 jours après le début."
                    checked={cycleType === 'regular'}
                    onPress={() => setCycleType('regular')}
                />
                <View style={[styles.checkboxRow, cycleType === 'irregular' && styles.checkboxRowActive]}>
                    <TouchableOpacity
                        style={[styles.checkbox, cycleType === 'irregular' && styles.checkboxActive]}
                        onPress={() => setCycleType('irregular')}
                    >
                        {cycleType === 'irregular' && <Ionicons name="checkmark" size={16} color="#fff" />}
                    </TouchableOpacity>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.checkboxLabel, cycleType === 'irregular' && styles.checkboxLabelActive]}>
                            Ménopause / Règle irrégulière / Contraception continue
                        </Text>
                        <Text style={styles.checkboxSublabel}>Choisissez un jour fixe chaque mois.</Text>
                        {cycleType === 'irregular' && (
                            <View style={styles.dayPicker}>
                                <Text style={styles.dayPickerLabel}>Rappel le : </Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1.5, borderColor: '#FDA4AF', paddingHorizontal: 4 }}>
                                    <TouchableOpacity
                                        style={{ padding: 8 }}
                                        onPress={() => setReminderDay(prev => prev > 1 ? prev - 1 : 31)}
                                    >
                                        <Ionicons name="remove" size={20} color="#F43F5E" />
                                    </TouchableOpacity>
                                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#BE123C', minWidth: 28, textAlign: 'center' }}>
                                        {reminderDay}
                                    </Text>
                                    <TouchableOpacity
                                        style={{ padding: 8 }}
                                        onPress={() => setReminderDay(prev => prev < 31 ? prev + 1 : 1)}
                                    >
                                        <Ionicons name="add" size={20} color="#F43F5E" />
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.dayPickerLabel}> / mois</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>

            <TouchableOpacity
                style={[styles.primaryBtn, !cycleType && styles.primaryBtnDisabled]}
                disabled={!cycleType}
                onPress={() => transitionTo('step1')}
            >
                <Text style={styles.primaryBtnText}>COMMENCER</Text>
            </TouchableOpacity>
        </ScrollView>
    );

    const renderStep1 = () => (
        <View style={styles.flowContainer}>
            <View style={styles.flowHeader}>
                <Pressable onPress={() => transitionTo('dashboard')} style={styles.flowBackBtn}>
                    <Ionicons name="close" size={24} color="#333" />
                </Pressable>
                <Text style={styles.flowTitle}>Étape 1 sur 4</Text>
                <View style={{ width: 40 }} />
            </View>
            <ProgressBar progress={0.2} />
            <ScrollView style={styles.flowScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.stepCard}>
                    <Text style={styles.stepCardTitle}>Inspection Visuelle</Text>
                    <Text style={styles.stepCardDesc}>Placez-vous torse nu devant un miroir, bras le long du corps, puis bras levés.</Text>

                    <View style={styles.divider} />

                    <Text style={styles.checklistTitle}>Cochez si vous remarquez :</Text>
                    <CustomCheckbox
                        label="Changement de taille ou forme"
                        checked={check1.size}
                        onPress={() => setCheck1({ ...check1, size: !check1.size })}
                    />
                    <CustomCheckbox
                        label="Rougeur, épaississement (peau d'orange)"
                        checked={check1.texture}
                        onPress={() => setCheck1({ ...check1, texture: !check1.texture })}
                    />
                    <CustomCheckbox
                        label="Creux, fossette ou zone qui tire"
                        checked={check1.dimple}
                        onPress={() => setCheck1({ ...check1, dimple: !check1.dimple })}
                    />
                    <CustomCheckbox
                        label="Mamelon rentré récemment"
                        checked={check1.mamelon}
                        onPress={() => setCheck1({ ...check1, mamelon: !check1.mamelon })}
                    />
                    <CustomCheckbox
                        label="Écoulement spontané"
                        checked={check1.discharge}
                        onPress={() => setCheck1({ ...check1, discharge: !check1.discharge })}
                    />

                    <View style={styles.infoSmallCard}>
                        <Ionicons name="information-circle-outline" size={18} color="#F43F5E" />
                        <Text style={styles.infoSmallText}>Ce qui compte = ce qui est nouveau ou différent.</Text>
                    </View>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => transitionTo('step2')}>
                    <Text style={styles.primaryBtnText}>ÉTAPE SUIVANTE</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep2 = () => (
        <View style={styles.flowContainer}>
            <View style={styles.flowHeader}>
                <Pressable onPress={() => transitionTo('step1')} style={styles.flowBackBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </Pressable>
                <Text style={styles.flowTitle}>Étape 2 sur 4</Text>
                <View style={{ width: 40 }} />
            </View>
            <ProgressBar progress={0.4} />
            <ScrollView style={styles.flowScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.stepCard}>
                    <Text style={styles.stepCardTitle}>Palpation du sein</Text>
                    <Text style={styles.stepCardDesc}>Allongée ou sous la douche. Utilisez les 3 doigts du milieu, à plat.</Text>

                    <View style={styles.divider} />

                    <View style={styles.techniqueBox}>
                        <Text style={styles.techniqueTitle}>Technique :</Text>
                        <View style={styles.techniqueItem}><Ionicons name="ellipse" size={6} color="#F43F5E" /><Text style={styles.techniqueText}>Petits mouvements circulaires</Text></View>
                        <View style={styles.techniqueItem}><Ionicons name="ellipse" size={6} color="#F43F5E" /><Text style={styles.techniqueText}>3 niveaux de pression : léger → moyen → profond</Text></View>
                        <View style={styles.techniqueItem}><Ionicons name="ellipse" size={6} color="#F43F5E" /><Text style={styles.techniqueText}>Parcours systématique de tout le sein</Text></View>
                    </View>

                    <Text style={styles.checklistTitle}>Zones à couvrir :</Text>
                    <CustomCheckbox label="Sein entier" checked={check2.circles} onPress={() => setCheck2({ ...check2, circles: !check2.circles })} />
                    <CustomCheckbox label="Prolongement vers l’aisselle" checked={check2.axilla} onPress={() => setCheck2({ ...check2, axilla: !check2.axilla })} />
                    <CustomCheckbox label="Région claviculaire (clavier)" checked={check2.clavicle} onPress={() => setCheck2({ ...check2, clavicle: !check2.clavicle })} />

                    <View style={styles.symmetryHint}>
                        <Ionicons name="bulb-outline" size={20} color="#F43F5E" />
                        <Text style={styles.symmetryText}><Text style={styles.bold}>Test de Symétrie :</Text> Si vous sentez une bosse, vérifiez le même endroit sur l'autre sein.</Text>
                    </View>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => transitionTo('step3')}>
                    <Text style={styles.primaryBtnText}>ÉTAPE SUIVANTE</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep3 = () => (
        <View style={styles.flowContainer}>
            <View style={styles.flowHeader}>
                <Pressable onPress={() => transitionTo('step2')} style={styles.flowBackBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </Pressable>
                <Text style={styles.flowTitle}>Étape 3 sur 4</Text>
                <View style={{ width: 40 }} />
            </View>
            <ProgressBar progress={0.6} />
            <ScrollView style={styles.flowScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.stepCard}>
                    <Text style={styles.stepCardTitle}>Vérifier le mamelon</Text>
                    <Text style={styles.stepCardDesc}>Appuyez doucement sur le mamelon pour voir s’il existe un écoulement inhabituel.</Text>

                    <View style={styles.divider} />

                    <CustomCheckbox
                        label="J'ai vérifié le mamelon"
                        checked={check3.nipplePress}
                        onPress={() => setCheck3({ nipplePress: !check3.nipplePress })}
                    />
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.primaryBtn, !check3.nipplePress && styles.primaryBtnDisabled]}
                    disabled={!check3.nipplePress}
                    onPress={() => transitionTo('step4')}
                >
                    <Text style={styles.primaryBtnText}>CONTINUER</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep4 = () => (
        <View style={styles.flowContainer}>
            <View style={styles.flowHeader}>
                <Pressable onPress={() => transitionTo('step3')} style={styles.flowBackBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </Pressable>
                <Text style={styles.flowTitle}>Étape 4 sur 4</Text>
                <View style={{ width: 40 }} />
            </View>
            <ProgressBar progress={0.8} />
            <View style={styles.flowContent}>
                <Text style={styles.questionMain}>Avez-vous senti quelque chose d’inhabituel ?</Text>

                <View style={styles.responseOptions}>
                    <TouchableOpacity
                        style={[styles.respOption, hasUnusual === false && styles.respOptionActive]}
                        onPress={() => {
                            setHasUnusual(false);
                            transitionTo('result');
                        }}
                    >
                        <Ionicons name="checkmark-circle" size={32} color={hasUnusual === false ? "#fff" : "#10B981"} />
                        <Text style={[styles.respText, hasUnusual === false && styles.respTextActive]}>Non, rien de nouveau</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.respOption, hasUnusual === true && styles.respOptionActive]}
                        onPress={() => {
                            setHasUnusual(true);
                            transitionTo('scoring');
                        }}
                    >
                        <Ionicons name="alert-circle" size={32} color={hasUnusual === true ? "#fff" : "#F43F5E"} />
                        <Text style={[styles.respText, hasUnusual === true && styles.respTextActive]}>Oui, une zone différente</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    const renderScoring = () => (
        <View style={styles.flowContainer}>
            <View style={styles.flowHeader}>
                <Pressable onPress={() => transitionTo('step4')} style={styles.flowBackBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </Pressable>
                <Text style={styles.flowTitle}>Diagnostic Assisté</Text>
                <View style={{ width: 40 }} />
            </View>
            <ScrollView style={styles.flowScroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.scoringIntro}>Précisons votre ressenti pour évaluer le niveau d'alerte.</Text>

                <View style={styles.scoringCard}>
                    <Text style={styles.scoringLabel}>1) Modification nouvelle</Text>
                    <View style={styles.chipRow}>
                        {[
                            { label: 'Oui', val: 2 },
                            { label: 'Déjà connue', val: -2 },
                            { label: 'Pas sûre', val: 1 }
                        ].map(o => (
                            <TouchableOpacity
                                key={o.label}
                                style={[styles.chip, scoreData.isNew === o.val && styles.chipActive]}
                                onPress={() => setScoreData({ ...scoreData, isNew: o.val })}
                            >
                                <Text style={[styles.chipText, scoreData.isNew === o.val && styles.chipTextActive]}>{o.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.scoringLabel}>2) Comparaison (autre sein)</Text>
                    <View style={styles.chipRow}>
                        {[
                            { label: 'Différent', val: 2 },
                            { label: 'Identique', val: -2 },
                            { label: 'Pas sûre', val: 1 }
                        ].map(o => (
                            <TouchableOpacity
                                key={o.label}
                                style={[styles.chip, scoreData.symmetry === o.val && styles.chipActive]}
                                onPress={() => setScoreData({ ...scoreData, symmetry: o.val })}
                            >
                                <Text style={[styles.chipText, scoreData.symmetry === o.val && styles.chipTextActive]}>{o.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.scoringLabel}>3) Consistance</Text>
                    <View style={styles.chipRow}>
                        {[
                            { label: 'Dure / Irrégulière', val: 2 },
                            { label: 'Souple', val: -1 },
                            { label: 'Indéfinissable', val: 1 }
                        ].map(o => (
                            <TouchableOpacity
                                key={o.label}
                                style={[styles.chip, scoreData.consistency === o.val && styles.chipActive]}
                                onPress={() => setScoreData({ ...scoreData, consistency: o.val })}
                            >
                                <Text style={[styles.chipText, scoreData.consistency === o.val && styles.chipTextActive]}>{o.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.scoringLabel}>4) Mobilité</Text>
                    <View style={styles.chipRow}>
                        {[
                            { label: 'Fixe', val: 2 },
                            { label: 'Mobile', val: -1 },
                            { label: 'Pas sûre', val: 1 }
                        ].map(o => (
                            <TouchableOpacity
                                key={o.label}
                                style={[styles.chip, scoreData.mobility === o.val && styles.chipActive]}
                                onPress={() => setScoreData({ ...scoreData, mobility: o.val })}
                            >
                                <Text style={[styles.chipText, scoreData.mobility === o.val && styles.chipTextActive]}>{o.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.scoringLabel}>5) Signes associés</Text>
                    <View style={styles.checklistCompact}>
                        {[
                            { label: 'Peau d’orange / Peau qui tire', val: 3 },
                            { label: 'Mamelon rentré', val: 3 },
                            { label: 'Écoulement', val: 3 },
                            { label: 'Boule dans l’aisselle', val: 2 }
                        ].map(o => {
                            const isActive = scoreData.associatedSignsList.includes(o.label);
                            return (
                                <TouchableOpacity
                                    key={o.label}
                                    style={[styles.smallChip, isActive && styles.associatedChipActive, !isActive && { backgroundColor: '#F1F5F9' }]}
                                    onPress={() => {
                                        if (isActive) {
                                            setScoreData({ ...scoreData, associatedSignsList: scoreData.associatedSignsList.filter(l => l !== o.label) });
                                        } else {
                                            setScoreData({ ...scoreData, associatedSignsList: [...scoreData.associatedSignsList, o.label] });
                                        }
                                    }}
                                >
                                    <Text style={[styles.smallChipText, !isActive && { color: '#475569' }]}>
                                        {isActive ? '✓ ' : '+ '}{o.label}
                                    </Text>
                                </TouchableOpacity>
                            )
                        })}
                        <TouchableOpacity onPress={() => setScoreData({ ...scoreData, associatedSignsList: [] })}>
                            <Text style={{ color: '#64748B', fontSize: 12, marginTop: 4 }}>Réinitialiser signes</Text>
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.scoringLabel}>6) Durée</Text>
                    <View style={styles.chipRow}>
                        {[
                            { label: 'Aujourd’hui', val: 0 },
                            { label: 'Jours', val: 1 },
                            { label: 'Semaines', val: 2 },
                            { label: '> 1 mois', val: 3 }
                        ].map(o => (
                            <TouchableOpacity
                                key={o.label}
                                style={[styles.chip, scoreData.duration === o.val && styles.chipActive]}
                                onPress={() => setScoreData({ ...scoreData, duration: o.val })}
                            >
                                <Text style={[styles.chipText, scoreData.duration === o.val && styles.chipTextActive]}>{o.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.scoringLabel}>7) Évolution</Text>
                    <View style={styles.chipRow}>
                        {[
                            { label: 'Augmente', val: 2 },
                            { label: 'Stable', val: 1 },
                            { label: 'Diminue', val: -1 }
                        ].map(o => (
                            <TouchableOpacity
                                key={o.label}
                                style={[styles.chip, scoreData.evolution === o.val && styles.chipActive]}
                                onPress={() => setScoreData({ ...scoreData, evolution: o.val })}
                            >
                                <Text style={[styles.chipText, scoreData.evolution === o.val && styles.chipTextActive]}>{o.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => transitionTo('result')}>
                    <Text style={styles.primaryBtnText}>VOIR LE RÉSULTAT</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderResult = () => {
        const total = calculateTotalScore();
        let resultType: 'green' | 'yellow' | 'red' = 'green';
        if (total >= 6) resultType = 'red';
        else if (total >= 2) resultType = 'yellow';

        const config = {
            green: {
                color: '#10B981',
                bg: '#F0FDF4',
                title: '🟢 Normal',
                desc: 'Aucun élément préoccupant identifié aujourd’hui.',
                action: 'Auto-surveillance habituelle. Rappel dans 30 jours.'
            },
            yellow: {
                color: '#F59E0B',
                bg: '#FFFBEB',
                title: '🟡 Attention',
                desc: 'Des éléments justifient une attention particulière.',
                action: 'Recontrôle conseillé au prochain cycle avant RDV médecin. Consultation si inquiétude.'
            },
            red: {
                color: '#EF4444',
                bg: '#FEF2F2',
                title: '🔴 Avis Médical Recommandé',
                desc: 'Un avis médical est vivement recommandé rapidement.',
                action: 'N\'attendez pas pour consulter un professionnel.'
            }
        }[resultType];

        return (
            <View style={styles.flowContainer}>
                <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
                    <LinearGradient
                        colors={config.bg === '#F0FDF4' ? ['#F0FDF4', '#DCFCE7'] : config.bg === '#FFFBEB' ? ['#FFFBEB', '#FEF3C7'] : ['#FEF2F2', '#FEE2E2']}
                        style={styles.resultHero}
                    >
                        <View style={{ backgroundColor: 'rgba(255,255,255,0.5)', padding: 12, borderRadius: 20, marginBottom: 16 }}>
                            <Ionicons name={resultType === 'green' ? 'checkmark-circle' : resultType === 'yellow' ? 'alert-circle' : 'warning'} size={48} color={config.color} />
                        </View>
                        <Text style={[styles.resultTitle, { color: config.color }]}>{config.title}</Text>
                        <Text style={styles.resultDesc}>{config.desc}</Text>
                    </LinearGradient>

                    <View style={styles.actionCard}>
                        <Text style={styles.actionCardTitle}>Recommandation Vitalia</Text>
                        <Text style={styles.actionCardText}>{config.action}</Text>
                    </View>

                    {resultType === 'red' && (
                        <View style={styles.urgentButtons}>
                            <TouchableOpacity style={styles.urgentBtn} onPress={handleTakeRDV}>
                                <Ionicons name="calendar-outline" size={22} color="#fff" />
                                <Text style={styles.urgentBtnText}>Prendre RDV</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.urgentBtn, { backgroundColor: '#334155' }]} onPress={handleRequestCallback}>
                                <Ionicons name="call-outline" size={22} color="#fff" />
                                <Text style={styles.urgentBtnText}>Être rappelée</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    <View style={styles.medicalDisclaimerResult}>
                        <Ionicons name="information-circle-outline" size={16} color="#64748B" />
                        <Text style={styles.medicalDisclaimerText}>Seul un médecin peut confirmer un diagnostic.</Text>
                    </View>
                </ScrollView>
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.primaryBtn} onPress={() => transitionTo('journal')}>
                        <Text style={styles.primaryBtnText}>ACCÉDER AU JOURNAL</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    const renderJournal = () => (
        <View style={styles.flowContainer}>
            <View style={styles.flowHeader}>
                <Pressable onPress={() => transitionTo('result')} style={styles.flowBackBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </Pressable>
                <Text style={styles.flowTitle}>Journal Mensuel</Text>
                <View style={{ width: 40 }} />
            </View>
            <ScrollView style={styles.flowScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.journalCard}>
                    <Text style={styles.journalCardTitle}>Observations</Text>
                    <Text style={styles.journalCardDesc}>Notez vos ressentis pour comparer dans le temps.</Text>

                    <View style={styles.obsList}>
                        {PREDEFINED_OBSERVATIONS.map(obs => (
                            <TouchableOpacity
                                key={obs}
                                style={[styles.obsChip, journalNote === obs && styles.obsChipActive]}
                                onPress={() => setJournalNote(obs)}
                            >
                                <Text style={[styles.obsChipText, journalNote === obs && styles.obsChipTextActive]}>{obs}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TextInput
                        multiline
                        numberOfLines={4}
                        style={styles.journalInput}
                        placeholder="Ex : RAS ou précisions sur un changement observé..."
                        value={journalNote}
                        onChangeText={setJournalNote}
                        textAlignVertical="top"
                    />

                    <TouchableOpacity style={styles.photoPlaceholder}>
                        <Ionicons name="camera" size={32} color="#CBD5E1" />
                        <Text style={styles.photoText}>Ajouter une photo (facultatif)</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => transitionTo('confirmation')}>
                    <Text style={styles.primaryBtnText}>FINALISER L'EXAMEN</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderConfirmation = () => (
        <View style={styles.flowContainer}>
            <ScrollView contentContainerStyle={styles.confContent} showsVerticalScrollIndicator={false}>
                <View style={styles.confIconBox}>
                    <LinearGradient
                        colors={['#FDA4AF', '#F43F5E']}
                        style={styles.confCircle}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 20, borderRadius: 50 }}>
                            <Ionicons name="heart" size={70} color="#fff" />
                        </View>
                    </LinearGradient>
                </View>
                <Text style={styles.confTitle}>Examen enregistré !</Text>
                <Text style={styles.confSubTitle}>Prendre soin de soi est essentiel.</Text>

                <View style={styles.confTipCard}>
                    <Text style={styles.confTipText}>
                        "La connaissance de votre corps est votre meilleure alliée pour une santé sereine." ✨
                    </Text>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#10B981' }]} onPress={handleSaveAndClose}>
                    <Text style={styles.primaryBtnText}>FERMER</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={{ flex: 1 }}>
                {currentStep === 'dashboard' && renderDashboard()}
                {currentStep === 'step1' && renderStep1()}
                {currentStep === 'step2' && renderStep2()}
                {currentStep === 'step3' && renderStep3()}
                {currentStep === 'step4' && renderStep4()}
                {currentStep === 'scoring' && renderScoring()}
                {currentStep === 'result' && renderResult()}
                {currentStep === 'journal' && renderJournal()}
                {currentStep === 'confirmation' && renderConfirmation()}
            </View>

            <HealthTestReminder 
                visible={showReminder}
                onClose={() => setShowReminder(false)}
                onConfirm={() => {
                    setShowReminder(false);
                    navigation.navigate('Home', { triggerHealthTest: true });
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF9FB' },
    bold: { fontWeight: '800' },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 20 },
    backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#BE123C' },

    // Dashboard
    dashboardHero: { paddingHorizontal: 24, paddingVertical: 24, alignItems: 'center' },
    greetingText: { fontSize: 34, fontWeight: '900', color: '#F43F5E', marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
    heroSubText: { fontSize: 16, color: '#64748B', textAlign: 'center', lineHeight: 24, fontWeight: '600' },

    warningBox: { flexDirection: 'row', backgroundColor: '#FEF2F2', marginHorizontal: 24, padding: 18, borderRadius: 24, borderWidth: 1, borderColor: '#FEE2E2', alignItems: 'center', marginBottom: 24 },
    warningText: { flex: 1, marginLeft: 12, fontSize: 13, color: '#991B1B', fontWeight: '700', lineHeight: 18 },

    cycleStatusCard: { backgroundColor: '#fff', marginHorizontal: 24, borderRadius: 32, padding: 24, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16 },
    cardSectionTitle: { fontSize: 17, fontWeight: '900', color: '#1E293B', marginBottom: 20 },

    dayPicker: { flexDirection: 'row', alignItems: 'center', marginTop: 16, backgroundColor: '#FFF5F7', padding: 12, borderRadius: 16 },
    dayPickerLabel: { fontSize: 14, color: '#64748B', fontWeight: '700' },
    dayInput: { width: 44, height: 38, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1.5, borderColor: '#FDA4AF', textAlign: 'center', fontSize: 17, fontWeight: '800', color: '#F43F5E' },

    // Progress
    progressContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 12 },
    progressBg: { flex: 1, height: 8, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: 8, backgroundColor: '#F43F5E', borderRadius: 4 },
    progressText: { marginLeft: 14, fontSize: 13, fontWeight: '900', color: '#F43F5E', width: 40 },

    // UI Elements
    checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', padding: 18, borderRadius: 24, borderWidth: 1.5, borderColor: '#F1F5F9', marginBottom: 12, backgroundColor: '#F8FAFC' },
    checkboxRowActive: { borderColor: '#F43F5E', backgroundColor: '#FFF5F7', elevation: 2 },
    checkbox: { width: 26, height: 26, borderRadius: 10, borderWidth: 2.5, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', marginTop: 2 },
    checkboxActive: { backgroundColor: '#F43F5E', borderColor: '#F43F5E' },
    checkboxLabel: { fontSize: 15, color: '#475569', fontWeight: '700' },
    checkboxLabelActive: { color: '#E11D48', fontWeight: '800' },
    checkboxSublabel: { fontSize: 12, color: '#64748B', marginTop: 4, fontWeight: '600' },

    expertTipBox: { backgroundColor: '#FFFBEB', marginHorizontal: 24, marginTop: 28, padding: 24, borderRadius: 28, borderWidth: 1, borderColor: '#FEF3C7' },
    tipHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    tipTitle: { marginLeft: 10, fontSize: 14, fontWeight: '900', color: '#B45309', textTransform: 'uppercase', letterSpacing: 1 },
    tipBody: { fontSize: 14, color: '#92400E', fontStyle: 'italic', lineHeight: 22, fontWeight: '600' },

    // Step Layout
    flowContainer: { flex: 1, backgroundColor: '#FFF9FB' },
    flowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 20 },
    flowBackBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    flowTitle: { fontSize: 13, fontWeight: '900', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1 },
    flowScroll: { flex: 1, paddingHorizontal: 24 },
    flowContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
    footer: { padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, backgroundColor: '#FFF9FB' },

    stepCard: { backgroundColor: '#fff', borderRadius: 32, padding: 24, marginTop: 12, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12 },
    stepCardTitle: { fontSize: 26, fontWeight: '900', color: '#BE123C', marginBottom: 10, letterSpacing: -0.5 },
    stepCardDesc: { fontSize: 15, color: '#64748B', lineHeight: 22, marginBottom: 24, fontWeight: '600' },
    divider: { height: 1.5, backgroundColor: '#F1F5F9', marginBottom: 24 },
    checklistTitle: { fontSize: 17, fontWeight: '900', color: '#BE123C', marginBottom: 18 },

    infoSmallCard: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#FFF1F2', borderRadius: 16, marginTop: 12 },
    infoSmallText: { flex: 1, marginLeft: 12, fontSize: 13, color: '#F43F5E', fontWeight: '800' },

    techniqueBox: { marginBottom: 28, backgroundColor: '#FFF1F2', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#FFE4E6' },
    techniqueTitle: { fontSize: 16, fontWeight: '900', color: '#BE123C', marginBottom: 14 },
    techniqueItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    techniqueText: { marginLeft: 12, fontSize: 14, color: '#E11D48', fontWeight: '700' },

    symmetryHint: { flexDirection: 'row', alignItems: 'center', padding: 18, backgroundColor: '#FFF1F2', borderRadius: 20, marginTop: 12, borderWidth: 1, borderColor: '#FFE4E6' },
    symmetryText: { flex: 1, marginLeft: 14, fontSize: 14, color: '#BE123C', fontWeight: '600', lineHeight: 20 },

    // Scoring
    questionMain: { fontSize: 26, fontWeight: '900', color: '#BE123C', textAlign: 'center', marginBottom: 48, letterSpacing: -0.5 },
    responseOptions: { width: '100%', gap: 16 },
    respOption: { flexDirection: 'row', alignItems: 'center', padding: 24, backgroundColor: '#fff', borderRadius: 28, borderWidth: 2, borderColor: '#F1F5F9', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
    respOptionActive: { borderColor: '#F43F5E', backgroundColor: '#F43F5E' },
    respText: { flex: 1, marginLeft: 18, fontSize: 18, fontWeight: '900', color: '#334155' },
    respTextActive: { color: '#fff' },

    scoringIntro: { fontSize: 15, color: '#64748B', textAlign: 'center', marginVertical: 24, fontWeight: '700' },
    scoringCard: { backgroundColor: '#fff', borderRadius: 32, padding: 24, marginBottom: 20, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16 },
    scoringLabel: { fontSize: 15, fontWeight: '900', color: '#BE123C', marginTop: 20, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 16, backgroundColor: '#F1F5F9' },
    chipActive: { backgroundColor: '#F43F5E', elevation: 4, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 6 },
    chipText: { fontSize: 14, fontWeight: '800', color: '#475569' },
    chipTextActive: { color: '#fff' },
    checklistCompact: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
    smallChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
    smallChipText: { fontSize: 13, fontWeight: '800', color: '#BE123C' },
    associatedChipActive: { backgroundColor: '#FFE4E6', borderColor: '#FECDD3', borderWidth: 1.5 },

    // Results
    resultScroll: { flexGrow: 1, paddingBottom: 40 },
    resultHero: { padding: 32, borderRadius: 32, margin: 24, alignItems: 'center', elevation: 4 },
    resultTitle: { fontSize: 26, fontWeight: '900', marginBottom: 14, textAlign: 'center', letterSpacing: -0.5 },
    resultDesc: { fontSize: 16, color: '#1E293B', textAlign: 'center', lineHeight: 24, fontWeight: '700' },

    actionCard: { backgroundColor: '#fff', margin: 24, marginTop: 0, padding: 24, borderRadius: 32, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12 },
    actionCardTitle: { fontSize: 15, fontWeight: '900', color: '#94A3B8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
    actionCardText: { fontSize: 17, color: '#1E293B', lineHeight: 26, fontWeight: '800' },

    urgentButtons: { paddingHorizontal: 24, gap: 14 },
    urgentBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F43F5E', paddingVertical: 20, borderRadius: 20, elevation: 8, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
    urgentBtnText: { marginLeft: 14, color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },

    medicalDisclaimerResult: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 24, opacity: 0.7 },
    medicalDisclaimerText: { marginLeft: 10, fontSize: 12, color: '#64748B', textAlign: 'center', fontWeight: '600' },

    // Journal
    journalCard: { backgroundColor: '#fff', borderRadius: 32, padding: 24, marginTop: 12, elevation: 8 },
    journalCardTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B', marginBottom: 10 },
    journalCardDesc: { fontSize: 15, color: '#64748B', marginBottom: 24, fontWeight: '600' },
    obsList: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    obsChip: { backgroundColor: '#F8FAFC', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, borderColor: '#E2E8F0' },
    obsChipActive: { backgroundColor: '#F43F5E', borderColor: '#F43F5E' },
    obsChipText: { fontSize: 13, color: '#475569', fontWeight: '800' },
    obsChipTextActive: { color: '#fff' },
    journalInput: { backgroundColor: '#F8FAFC', borderRadius: 24, padding: 24, fontSize: 16, color: '#1E293B', borderWidth: 1.5, borderColor: '#E2E8F0', minHeight: 160, textAlignVertical: 'top', fontWeight: '600' },
    photoPlaceholder: { marginTop: 24, height: 140, borderStyle: 'dashed', borderWidth: 2.5, borderColor: '#E2E8F0', borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' },
    photoText: { marginTop: 12, fontSize: 14, color: '#94A3B8', fontWeight: '700' },

    // Confirmation
    confContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
    confIconBox: { marginBottom: 40 },
    confCircle: { width: 160, height: 160, borderRadius: 80, alignItems: 'center', justifyContent: 'center', elevation: 20, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 20 },
    confTitle: { fontSize: 32, fontWeight: '900', color: '#1E293B', textAlign: 'center', marginBottom: 12, letterSpacing: -0.5 },
    confSubTitle: { fontSize: 18, color: '#64748B', fontWeight: '700', marginBottom: 48 },
    confTipCard: { backgroundColor: '#fff', padding: 28, borderRadius: 32, width: '100%', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.08, shadowRadius: 15 },
    confTipText: { fontSize: 16, color: '#475569', textAlign: 'center', lineHeight: 26, fontWeight: '700', fontStyle: 'italic' },

    // Buttons
    primaryBtn: { marginHorizontal: 24, marginVertical: 12, backgroundColor: '#F43F5E', paddingVertical: 20, borderRadius: 24, alignItems: 'center', elevation: 8, shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12 },
    primaryBtnDisabled: { opacity: 0.4, elevation: 0 },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1 }
});
