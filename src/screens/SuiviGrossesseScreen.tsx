import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Modal, Platform, Image, Animated, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
// Imports des services DB crées
import {
    getActiveDossierCode,
    getGrossesseParametres, saveGrossesseParametres,
    getGrossesseCpns, saveGrossesseCpn,
    getGrossesseExamens, saveGrossesseExamen,
    updateMedicalProfile, getPatientProfile
} from '../services/database';

const CONSEILS_VITALIA = {
    hta: {
        icon: "pulse",
        color: "#EF4444",
        title: "Hypertension Artérielle (HTA)",
        explication: "Votre tension peut augmenter pendant la grossesse et affecter le placenta.",
        risques: ["Prééclampsie", "Retard de croissance du bébé", "Accouchement prématuré"],
        surveillance: ["Tension 2 fois/semaine", "Analyse d’urines (protéines)", "Échographie Doppler"],
        prevention: ["Réduction du sel", "Aspirine faible dose si prescrite", "Repos relatif"],
        frequence: "Consultation toutes les 2–3 semaines",
        message: "Une surveillance rigoureuse permet de mener votre grossesse à terme en toute sécurité."
    },
    diabete: {
        icon: "water",
        color: "#3B82F6",
        title: "Diabète (Type 1, 2 ou gestationnel)",
        explication: "Le sucre élevé peut faire grossir excessivement le bébé.",
        risques: ["Macrosomie", "Césarienne", "Hypoglycémie néonatale"],
        surveillance: ["Glycémie quotidienne", "HbA1c si nécessaire", "Échographie croissance 28–32 SA"],
        prevention: ["Régime adapté", "Activité physique modérée", "Insuline si nécessaire"],
        frequence: "Consultation toutes les 2 semaines",
        message: "Un bon équilibre glycémique est la clé pour la santé de votre bébé."
    },
    prematurite: {
        icon: "time",
        color: "#F59E0B",
        title: "Accouchement prématuré antérieur",
        explication: "Un antécédent augmente le risque de récidive.",
        risques: ["Naissance avant 37 SA"],
        surveillance: ["Mesure du col par échographie", "Surveillance contractions"],
        prevention: ["Repos adapté", "Progestérone si indiquée"],
        frequence: "Consultation rapprochée dès 16 SA",
        message: "Soyez à l'écoute de votre corps et de tout signe de contractions."
    },
    grossesseMultiple: {
        icon: "people",
        color: "#8B5CF6",
        title: "Grossesse multiple",
        explication: "Deux bébés = plus de sollicitation du corps.",
        risques: ["Prématurité", "HTA", "Anémie"],
        surveillance: ["Échographie mensuelle", "Bilan sanguin régulier"],
        prevention: ["Supplémentation fer", "Repos accru"],
        frequence: "Consultation toutes les 2–3 semaines",
        message: "Se reposer davantage est essentiel pour laisser vos bébés grandir."
    },
    cesarienne: {
        icon: "medkit",
        color: "#64748B",
        title: "Césarienne antérieure",
        explication: "Une cicatrice utérine nécessite une surveillance adaptée.",
        risques: ["Rupture utérine (rare)"],
        surveillance: ["Vérifier type de cicatrice", "Surveillance travail en milieu équipé"],
        frequence: "Plan d’accouchement personnalisé à 32–36 SA",
        message: "Un accouchement par voie basse peut rester possible selon l'avis médical."
    },
    fausseCouche: {
        icon: "heart-dislike",
        color: "#EC4899",
        title: "Fausse couche répétée",
        explication: "Si ≥ 2 fausses couches, un bilan spécialisé est recommandé.",
        surveillance: ["Bilan hormonal", "Bilan immunologique", "Thyroïde"],
        message: "Ne perdez pas espoir, de nombreuses solutions existent pour accompagner votre grossesse."
    }
};

export default function SuiviGrossesseScreen() {
    const navigation = useNavigation();
    const isFocused = useIsFocused();

    const [activeTab, setActiveTab] = useState<'profil' | 'cpn' | 'examens' | 'scores'>('profil');
    const [dossierCode, setDossierCode] = useState('');

    // Tab 1 States (Profil)
    const [parite, setParite] = useState('');
    const [hta, setHta] = useState(false);
    const [diabete, setDiabete] = useState(false);
    const [cesarienne, setCesarienne] = useState(false);
    const [fausseCoucheCount, setFausseCoucheCount] = useState(0); // 0, 1, 2 (pour 2+)
    const [prematurite, setPrematurite] = useState(false);
    const [grossesseMultiple, setGrossesseMultiple] = useState(false);
    const [niveauRisque, setNiveauRisque] = useState('bas'); // bas, modere, haut
    const [scoreSro, setScoreSro] = useState(0);

    // Patient Data for Age/BMI
    const [patientProfile, setPatientProfile] = useState<any>(null);
    const [age, setAge] = useState<number | null>(null);
    const [imc, setImc] = useState<number | null>(null);

    // Tab 2 States (CPN)
    const [cpns, setCpns] = useState<any[]>([]);
    const [dpaDate, setDpaDate] = useState<Date>(new Date());
    const [activeCpnIndex, setActiveCpnIndex] = useState<number | null>(null);
    const [isCpnModalVisible, setIsCpnModalVisible] = useState(false);

    // CPN Form States
    const [cpnPoids, setCpnPoids] = useState('');
    const [cpnTaSys, setCpnTaSys] = useState('');
    const [cpnTaDia, setCpnTaDia] = useState('');
    const [cpnHu, setCpnHu] = useState('');
    const [cpnMouvements, setCpnMouvements] = useState('');
    const [cpnProteinurie, setCpnProteinurie] = useState('');
    const [cpnGlycosurie, setCpnGlycosurie] = useState('');
    const [cpnOedemes, setCpnOedemes] = useState('');
    const [cpnBcf, setCpnBcf] = useState('');

    // Tab 3 States (Examens)
    const [examens, setExamens] = useState<any[]>([]);
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    useEffect(() => {
        if (isFocused) {
            loadData();
        }
    }, [isFocused]);

    const loadData = async () => {
        const code = await getActiveDossierCode();
        if (code) setDossierCode(code);

        // Parametres initiaux
        const params = await getGrossesseParametres();
        if (params) {
            setParite(params.parite || '');
            setHta(!!params.hta);
            setDiabete(!!params.diabete);
            setCesarienne(!!params.cesarienne);
            setFausseCoucheCount(params.fausse_couche || 0);
            setPrematurite(!!params.prematurite);
            setGrossesseMultiple(!!params.grossesse_multiple);
            setNiveauRisque(params.niveau_risque || 'bas');
            setScoreSro(params.score_sro || 0);
        }

        // Fetch initial DDR/DPA directly from current cycle tracked if not in params
        let internalDpa = new Date();
        const cycleMode = await AsyncStorage.getItem('vitala_grossesse_mode');
        if (cycleMode === 'pregnancy') {
            const db = await getActiveDossierCode();
            // Fallback simplistic fetch for now, assuming standard 280 days from DDR
            const ddrStr = await AsyncStorage.getItem('vitala_grossesse_ddr');
            if (ddrStr) {
                const ddr = new Date(ddrStr);
                internalDpa = new Date(ddr);
                internalDpa.setDate(internalDpa.getDate() + 280); // +40 semaines
            }
        }
        setDpaDate(internalDpa);

        // CPNs
        const loadedCpns = await getGrossesseCpns();
        setCpns(loadedCpns || []);

        // Examens
        const loadedExamens = await getGrossesseExamens();
        setExamens(loadedExamens || []);

        // Patient Profile for Age/BMI
        const profile = await getPatientProfile();
        if (profile) {
            setPatientProfile(profile);

            // Calculate Age
            if (profile.date_de_naissance) {
                const birthDate = new Date(profile.date_de_naissance);
                const today = new Date();
                let ageVal = today.getFullYear() - birthDate.getFullYear();
                const m = today.getMonth() - birthDate.getMonth();
                if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
                    ageVal--;
                }
                setAge(ageVal);
            }

            // Calculate BMI
            if (profile.poids && profile.taille) {
                const bmiVal = profile.poids / ((profile.taille / 100) ** 2);
                setImc(Math.round(bmiVal * 10) / 10);
            }
        }
    };

    // --- CPN LOGIC ---
    const OMS_CPN_WEEKS = [8, 12, 20, 26, 30, 34, 36, 38];

    const handleOpenCpn = (index: number) => {
        setActiveCpnIndex(index);
        const existing = cpns.find(c => c.semaine === OMS_CPN_WEEKS[index]);
        if (existing) {
            setCpnPoids(existing.poids?.toString() || '');
            setCpnTaSys(existing.ta_systolique ? (existing.ta_systolique / 10).toString() : '');
            setCpnTaDia(existing.ta_diastolique ? (existing.ta_diastolique / 10).toString() : '');
            setCpnHu(existing.hauteur_uterine?.toString() || '');
            setCpnMouvements(existing.mouvements_foetaux || '');
            setCpnProteinurie(existing.proteinurie || '');
            setCpnGlycosurie(existing.glycosurie || '');
            setCpnOedemes(existing.oedemes || '');
            setCpnBcf(existing.bcf || '');
        } else {
            // Pré-remplissage du poids avec la dernière valeur connue du profil
            setCpnPoids(patientProfile?.poids?.toString() || '');
            setCpnTaSys(''); setCpnTaDia(''); setCpnHu('');
            setCpnMouvements('Normaux'); setCpnProteinurie('Négative'); setCpnGlycosurie('Négative'); setCpnOedemes('Non'); setCpnBcf('');
        }
        setIsCpnModalVisible(true);
    };

    const handleSaveCpnForm = async () => {
        if (activeCpnIndex === null) return;
        const week = OMS_CPN_WEEKS[activeCpnIndex];

        let score = 0;
        const sysVal = parseFloat(cpnTaSys.replace(',', '.')) || 0;
        const diaVal = parseFloat(cpnTaDia.replace(',', '.')) || 0;
        const sys = Math.round(sysVal * 10);
        const dia = Math.round(diaVal * 10);

        if (sys >= 140 || dia >= 90) score += 3;
        if (cpnProteinurie.toLowerCase().includes('oui') || cpnProteinurie.includes('+')) score += 3;
        if (cpnGlycosurie.toLowerCase().includes('oui') || cpnGlycosurie.includes('+')) score += 2;
        if (cpnMouvements.toLowerCase().includes('non') || cpnMouvements.toLowerCase().includes('absent')) score += 5;
        if (cpnOedemes.toLowerCase().includes('oui') || cpnOedemes.toLowerCase().includes('sévère')) score += 2;

        await saveGrossesseCpn({
            semaine: week,
            poids: parseFloat(cpnPoids.replace(',', '.')) || 0,
            ta_systolique: sys,
            ta_diastolique: dia,
            hauteur_uterine: parseFloat(cpnHu.replace(',', '.')) || 0,
            mouvements_foetaux: cpnMouvements,
            proteinurie: cpnProteinurie,
            glycosurie: cpnGlycosurie,
            oedemes: cpnOedemes,
            bcf: cpnBcf,
            score
        });

        // Sync weight to global profile for BMI calculation
        const weightNum = parseFloat(cpnPoids.replace(',', '.'));
        if (weightNum && weightNum > 0) {
            try {
                await updateMedicalProfile('poids', weightNum);
                let savedProfile = await AsyncStorage.getItem('user_profile_local');
                if (savedProfile) {
                    let data = JSON.parse(savedProfile);
                    data.poids = weightNum;
                    await AsyncStorage.setItem('user_profile_local', JSON.stringify(data));
                }
            } catch (e) {
                console.error("Erreur sync poids CPN vers profil global:", e);
            }
        }

        setIsCpnModalVisible(false);
        if (score >= 6) {
            Alert.alert("⚠️ Alerte Médicale Urgente", "Le score Vitalia de cette consultation indique un Maintien de Surveillance particulièrement élevé. Veuillez consulter le gynécologue immédiatement.");
        } else if (score >= 3) {
            Alert.alert("⚠️ Surveillance Rapprochée", "Des anomalies ont été détectées. Une surveillance continue est requise.");
        } else {
            Alert.alert("Succès", "Consultation CPN enregistrée. Surveillance normale.");
        }
        loadData(); // refresh list
    };

    const generateCpnDate = (weekNum: number) => {
        // Approximate date based on DPA (DPA is at 40 weeks)
        // DDR is DPA - 280 days. Date for week x is DDR + (x * 7)
        const ddr = new Date(dpaDate);
        ddr.setDate(ddr.getDate() - 280);
        const targetDate = new Date(ddr);
        targetDate.setDate(targetDate.getDate() + (weekNum * 7));
        return targetDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    };

    const handleSaveProfil = async () => {
        // Algorithme de Score de Risque Obstétrical (SRO)
        let score = 0;
        let factorsCount = 0;

        // Facteurs de base
        if (hta) { score += 25; factorsCount++; }
        if (diabete) { score += 25; factorsCount++; }
        if (prematurite) { score += 20; factorsCount++; }
        if (grossesseMultiple) { score += 20; factorsCount++; }
        if (cesarienne) { score += 15; factorsCount++; }

        if (fausseCoucheCount === 1) {
            score += 5;
            factorsCount++;
        } else if (fausseCoucheCount >= 2) {
            score += 10;
            factorsCount++;
        }

        // Facteur d'âge
        if (age && age >= 40) score += 20;
        else if (age && age >= 35) score += 10;

        // Facteur IMC
        if (imc && imc >= 30) score += 10;

        // Bonus de gravité cumulée
        if (hta && diabete) score += 10;
        if (hta && grossesseMultiple) score += 10;
        if (prematurite && grossesseMultiple) score += 10;
        if (factorsCount >= 3) score += 15;

        // Plafonnement
        score = Math.min(score, 100);

        // Interprétation
        let risk = 'bas';
        if (score >= 60) risk = 'haut';
        else if (score >= 30) risk = 'modere';

        setNiveauRisque(risk);
        setScoreSro(score);

        await saveGrossesseParametres({
            parite, hta, diabete, cesarienne, fausse_couche: fausseCoucheCount,
            prematurite, grossesse_multiple: grossesseMultiple, niveau_risque: risk,
            score_sro: score // Optionnel: on peut l'afficher plus tard
        });
        Alert.alert("Profil enregistré", `Score SRO : ${score}/100\nRisque estimé : ${risk.toUpperCase()}`);
    };

    const renderTabHeader = () => (
        <View style={styles.tabContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
                <Pressable onPress={() => setActiveTab('profil')} style={[styles.tabBtn, activeTab === 'profil' && styles.tabBtnActive]}>
                    <Text style={[styles.tabText, activeTab === 'profil' && styles.tabTextActive]}>Profil initial</Text>
                </Pressable>
                <Pressable onPress={() => setActiveTab('cpn')} style={[styles.tabBtn, activeTab === 'cpn' && styles.tabBtnActive]}>
                    <Text style={[styles.tabText, activeTab === 'cpn' && styles.tabTextActive]}>Consultations</Text>
                </Pressable>
                <Pressable onPress={() => setActiveTab('examens')} style={[styles.tabBtn, activeTab === 'examens' && styles.tabBtnActive]}>
                    <Text style={[styles.tabText, activeTab === 'examens' && styles.tabTextActive]}>Examens</Text>
                </Pressable>
                <Pressable onPress={() => setActiveTab('scores')} style={[styles.tabBtn, activeTab === 'scores' && styles.tabBtnActive]}>
                    <Text style={[styles.tabText, activeTab === 'scores' && styles.tabTextActive]}>Risque & Alertes</Text>
                </Pressable>
            </ScrollView>
        </View>
    );

    const CheckboxItem = ({ label, value, onToggle }: any) => (
        <Pressable onPress={onToggle} style={styles.checkboxRow}>
            <Ionicons name={value ? "checkbox" : "square-outline"} size={24} color={value ? "#DB2777" : "#CBD5E1"} />
            <Text style={styles.checkboxLabel}>{label}</Text>
        </Pressable>
    );

    const SelectionGrid = ({ label, options, value, onSelect }: { label: string, options: string[], value: string, onSelect: (v: string) => void }) => (
        <View style={{ marginBottom: 20 }}>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.selectionGrid}>
                {options.map(opt => (
                    <Pressable
                        key={opt}
                        onPress={() => onSelect(opt)}
                        style={[styles.selectionChip, value === opt && styles.selectionChipActive]}
                    >
                        <Text style={[styles.selectionText, value === opt && styles.selectionTextActive]}>{opt}</Text>
                    </Pressable>
                ))}
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <BackgroundOrbs />
            {/* Header */}
            <LinearGradient colors={['#DB2777', '#9D174D']} style={styles.header}>
                <View style={styles.headerTop}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#FFF" />
                    </Pressable>
                    <Text style={styles.headerTitle}>Suivi Médical</Text>
                    <View style={{ width: 40 }} />
                </View>
                <Text style={styles.headerSubtitle}>Module de surveillance avancée</Text>
            </LinearGradient>

            {renderTabHeader()}

            <ScrollView style={styles.content} contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
                {activeTab === 'profil' && (
                    <View style={styles.card}>
                        <Text style={styles.sectionTitle}>Maternité & Parité</Text>

                        <Text style={styles.label}>Parité (Ex: G1,P0)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Saisissez la parité"
                            value={parite}
                            onChangeText={setParite}
                        />

                        <Text style={styles.sectionTitle}>Antécédents et Risques</Text>

                        {/* Age & IMC Section */}
                        <View style={styles.proStatsRow}>
                            <View style={styles.proStatCard}>
                                <View style={[styles.proStatIcon, { backgroundColor: '#FDF2F8' }]}>
                                    <Ionicons name="calendar" size={20} color="#DB2777" />
                                </View>
                                <View>
                                    <Text style={styles.proStatLabel}>Âge</Text>
                                    <Text style={styles.proStatValue}>{age ? `${age} ans` : '--'}</Text>
                                </View>
                            </View>
                            <View style={styles.proStatCard}>
                                <View style={[styles.proStatIcon, { backgroundColor: '#F0FDF4' }]}>
                                    <Ionicons name="speedometer" size={20} color="#10B981" />
                                </View>
                                <View>
                                    <Text style={styles.proStatLabel}>IMC</Text>
                                    <Text style={styles.proStatValue}>{imc || '--'}</Text>
                                </View>
                            </View>
                        </View>

                        <CheckboxItem label="Hypertension Artérielle (HTA)" value={hta} onToggle={() => setHta(!hta)} />
                        <CheckboxItem label="Diabète (Type 1, 2 ou GT)" value={diabete} onToggle={() => setDiabete(!diabete)} />
                        <CheckboxItem label="Césarienne antérieure" value={cesarienne} onToggle={() => setCesarienne(!cesarienne)} />

                        <SelectionGrid
                            label="Fausse couche"
                            options={['0', '1', '2+']}
                            value={fausseCoucheCount === 0 ? '0' : fausseCoucheCount === 1 ? '1' : '2+'}
                            onSelect={(val) => setFausseCoucheCount(val === '0' ? 0 : val === '1' ? 1 : 2)}
                        />

                        <CheckboxItem label="Accouchement prématuré" value={prematurite} onToggle={() => setPrematurite(!prematurite)} />
                        <CheckboxItem label="Grossesse multiple (Gémellaire)" value={grossesseMultiple} onToggle={() => setGrossesseMultiple(!grossesseMultiple)} />

                        <Pressable
                            onPress={() => setActiveTab('scores')}
                            style={[styles.riskBadge, {
                                backgroundColor: niveauRisque === 'bas' ? '#D1FAE5' : niveauRisque === 'modere' ? '#FEF3C7' : '#FCE7F3',
                                borderColor: niveauRisque === 'bas' ? '#10B981' : niveauRisque === 'modere' ? '#F59E0B' : '#EF4444'
                            }]}>
                            <Ionicons
                                name={niveauRisque === 'bas' ? 'checkmark-circle' : niveauRisque === 'modere' ? 'warning' : 'alert-circle'}
                                size={24}
                                color={niveauRisque === 'bas' ? '#10B981' : niveauRisque === 'modere' ? '#F59E0B' : '#EF4444'}
                            />
                            <View style={{ marginLeft: 10, flex: 1 }}>
                                <Text style={{ fontWeight: 'bold', color: niveauRisque === 'bas' ? '#065F46' : niveauRisque === 'modere' ? '#92400E' : '#9F1239' }}>
                                    Niveau de Risque : {niveauRisque.toUpperCase()}
                                </Text>
                                <Text style={{ fontSize: 12, color: niveauRisque === 'bas' ? '#065F46' : niveauRisque === 'modere' ? '#92400E' : '#9F1239', opacity: 0.8 }}>
                                    Cliquez pour voir les conseils avisés
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={niveauRisque === 'bas' ? '#10B981' : niveauRisque === 'modere' ? '#F59E0B' : '#EF4444'} />
                        </Pressable>

                        <Pressable style={styles.saveBtn} onPress={handleSaveProfil}>
                            <Text style={styles.saveBtnText}>Calculer et enregistrer</Text>
                        </Pressable>
                    </View>
                )}

                {activeTab === 'cpn' && (
                    <View>
                        <Text style={styles.sectionTitle}>Calendrier des Consultations (CPN)</Text>
                        <Text style={styles.infoTextCpn}>Recommandations OMS pour 8 consultations minimales.</Text>

                        {OMS_CPN_WEEKS.map((week, index) => {
                            const cpnSaved = cpns.find(c => c.semaine === week);
                            const isDone = !!cpnSaved;
                            const isDanger = isDone && cpnSaved.score >= 5;
                            const isWarning = isDone && cpnSaved.score >= 3 && cpnSaved.score < 5;

                            return (
                                <Pressable
                                    key={week}
                                    onPress={() => handleOpenCpn(index)}
                                    style={[
                                        styles.cpnCard,
                                        isDone && { borderColor: isDanger ? '#EF4444' : isWarning ? '#F59E0B' : '#10B981', borderWidth: 1 }
                                    ]}
                                >
                                    <View style={[styles.cpnBadge, isDone && { backgroundColor: isDanger ? '#EF4444' : isWarning ? '#F59E0B' : '#10B981' }]}>
                                        <Text style={styles.cpnBadgeText}>CPN {index + 1}</Text>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.cpnTitle}>Semaine {week}</Text>
                                        <Text style={styles.cpnSub}>{isDone ? 'Effectuée' : `Prévue vers le ${generateCpnDate(week)}`}</Text>
                                    </View>
                                    <Ionicons name={isDone ? "checkmark-circle" : "chevron-forward"} size={24} color={isDone ? (isDanger ? '#EF4444' : isWarning ? '#F59E0B' : '#10B981') : "#CBD5E1"} />
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                {activeTab === 'examens' && (
                    <View>
                        <Text style={styles.sectionTitle}>Échographies Obligatoires</Text>

                        {[{ term: 'T1 (11-13 SA)', name: 'Écho de datation', desc: 'Clarté nucale, vitalité' },
                        { term: 'T2 (20-25 SA)', name: 'Écho morphologique', desc: 'Anatomie, biométrie' },
                        { term: 'T3 (30-34 SA)', name: 'Écho de croissance', desc: 'Poids estimé, placenta' }].map((echo, idx) => {
                            const savedEcho = examens.find(e => e.type_examen === `echo_${idx + 1}`);
                            const isDone = !!savedEcho;
                            const uri = savedEcho?.resultats;
                            const hasImage = uri && uri !== 'Fait';

                            return (
                                <View key={idx} style={styles.echoCard}>
                                    <View style={[styles.echoIconBox, isDone && !hasImage && { backgroundColor: '#10B981' }, hasImage && { backgroundColor: 'transparent', padding: 0 }]}>
                                        {hasImage ? (
                                            <Pressable onPress={() => setPreviewImage(uri)} style={{ width: '100%', height: '100%' }}>
                                                <Image source={{ uri }} style={styles.echoThumbnail} />
                                            </Pressable>
                                        ) : (
                                            <Ionicons name={isDone ? "images" : "image-outline"} size={24} color={isDone ? "#FFF" : "#DB2777"} />
                                        )}
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 16 }}>
                                        <Text style={styles.echoTitle}>{echo.name} - {echo.term}</Text>
                                        <Text style={styles.echoDesc}>{echo.desc}</Text>
                                    </View>
                                    <Pressable
                                        style={styles.echoBtn}
                                        onPress={() => {
                                            Alert.alert(
                                                isDone ? "Modifier l'échographie" : "Ajouter une échographie",
                                                `Comment souhaitez-vous ajouter votre ${echo.name} ?`,
                                                [
                                                    { text: "Annuler", style: "cancel" },
                                                    {
                                                        text: "Prendre une photo",
                                                        onPress: async () => {
                                                            const { status } = await ImagePicker.requestCameraPermissionsAsync();
                                                            if (status !== 'granted') {
                                                                Alert.alert("Permission", "L'accès à la caméra est nécessaire.");
                                                                return;
                                                            }
                                                            const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
                                                            if (!result.canceled) {
                                                                await saveGrossesseExamen({ type_examen: `echo_${idx + 1}`, resultats: result.assets[0].uri });
                                                                loadData();
                                                            }
                                                        }
                                                    },
                                                    {
                                                        text: "Importer",
                                                        onPress: async () => {
                                                            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                                                            if (status !== 'granted') {
                                                                Alert.alert("Permission", "L'accès à la galerie est nécessaire.");
                                                                return;
                                                            }
                                                            const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
                                                            if (!result.canceled) {
                                                                await saveGrossesseExamen({ type_examen: `echo_${idx + 1}`, resultats: result.assets[0].uri });
                                                                loadData();
                                                            }
                                                        }
                                                    }
                                                ]
                                            );
                                        }}
                                    >
                                        <Text style={styles.echoBtnText}>{isDone ? 'Modifier' : 'Ajouter'}</Text>
                                    </Pressable>
                                </View>
                            );
                        })}

                        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Bilans Biologiques</Text>
                        <View style={styles.bioCard}>
                            <Ionicons name="flask" size={24} color="#3B82F6" />
                            <View style={{ flex: 1, marginLeft: 16 }}>
                                <Text style={styles.echoTitle}>Bilan Prénatal</Text>
                                <Text style={styles.echoDesc}>Groupe Rhésus, Toxoplasmose, Rubéole, Syphilis, HIV...</Text>
                            </View>
                        </View>
                        <Pressable
                            style={styles.addBioBtn}
                            onPress={() => navigation.navigate('Traitement' as never)}
                        >
                            <Ionicons name="documents" size={20} color="#FFF" />
                            <Text style={styles.addBioBtnText}>Consulter ou Ajouter un Bilan</Text>
                        </Pressable>
                    </View>
                )}

                {activeTab === 'scores' && (
                    <View>
                        <Text style={styles.sectionTitle}>Risque & Alertes</Text>
                        <Text style={styles.infoTextCpn}>Calculs estimatifs et conseils personnalisés basés sur votre profil.</Text>

                        {/* Association cumulative Alert */}
                        {(hta && diabete) || (hta && grossesseMultiple) || (prematurite && grossesseMultiple) ? (
                            <View style={[styles.bioCard, { backgroundColor: '#FFF7ED', borderColor: '#FB923C', marginBottom: 20 }]}>
                                <Ionicons name="alert-circle" size={24} color="#EA580C" />
                                <Text style={{ color: '#9A3412', marginLeft: 12, flex: 1, fontWeight: 'bold' }}>
                                    Association augmentant le risque de complications placentaires. Suivi spécialisé fortement recommandé.
                                </Text>
                            </View>
                        ) : null}

                        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Analyse des CPN</Text>

                        {/* Prééclampsie Score */}
                        <View style={styles.scoreCard}>
                            <View style={styles.scoreHeader}>
                                <Ionicons name="heart-half" size={24} color="#EF4444" />
                                <Text style={styles.scoreTitle}>Risque de Prééclampsie</Text>
                            </View>
                            <Text style={styles.scoreDesc}>Ciblé par : HTA, Protéinurie, Œdèmes, Prise de poids rapide.</Text>

                            {(() => {
                                let preeRisk = 'Faible';
                                let htaCount = cpns.filter(c => c.ta_systolique >= 140 || c.ta_diastolique >= 90).length;
                                let protCount = cpns.filter(c => c.proteinurie?.includes('+') || c.proteinurie?.toLowerCase() === 'oui').length;

                                if (hta || htaCount >= 2 || protCount >= 1) preeRisk = 'Élevé';
                                else if (htaCount === 1) preeRisk = 'Modéré';

                                return (
                                    <View style={[styles.riskTag, preeRisk === 'Élevé' ? { backgroundColor: '#FEE2E2', borderColor: '#EF4444' } : preeRisk === 'Modéré' ? { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' } : { backgroundColor: '#D1FAE5', borderColor: '#10B981' }]}>
                                        <Text style={[styles.riskTagText, preeRisk === 'Élevé' ? { color: '#B91C1C' } : preeRisk === 'Modéré' ? { color: '#B45309' } : { color: '#047857' }]}>
                                            Niveau : {preeRisk}
                                        </Text>
                                    </View>
                                )
                            })()}
                        </View>

                        {/* Diabète Score */}
                        <View style={styles.scoreCard}>
                            <View style={styles.scoreHeader}>
                                <Ionicons name="water" size={24} color="#3B82F6" />
                                <Text style={styles.scoreTitle}>Risque de Diabète Gestationnel</Text>
                            </View>
                            <Text style={styles.scoreDesc}>Ciblé par : Diabète préexistant, Glycosurie, IMC, Macrosomie.</Text>

                            {(() => {
                                let diabRisk = 'Faible';
                                let glyCount = cpns.filter(c => c.glycosurie?.includes('+') || c.glycosurie?.toLowerCase() === 'oui').length;

                                if (diabete || glyCount >= 2) diabRisk = 'Élevé';
                                else if (glyCount === 1) diabRisk = 'Modéré';

                                return (
                                    <View style={[styles.riskTag, diabRisk === 'Élevé' ? { backgroundColor: '#FEE2E2', borderColor: '#EF4444' } : diabRisk === 'Modéré' ? { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' } : { backgroundColor: '#D1FAE5', borderColor: '#10B981' }]}>
                                        <Text style={[styles.riskTagText, diabRisk === 'Élevé' ? { color: '#B91C1C' } : diabRisk === 'Modéré' ? { color: '#B45309' } : { color: '#047857' }]}>
                                            Niveau : {diabRisk}
                                        </Text>
                                    </View>
                                )
                            })()}
                        </View>

                        <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Alertes de Consultation</Text>
                        {cpns.length === 0 ? (
                            <Text style={styles.infoTextCpn}>Aucune CPN enregistrée pour le moment.</Text>
                        ) : cpns.some(c => c.score >= 3) ? (
                            <View style={[styles.bioCard, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                                <Ionicons name="warning" size={24} color="#EF4444" />
                                <Text style={[styles.echoDesc, { color: '#991B1B', marginLeft: 12, flex: 1 }]}>
                                    Certaines de vos consultations indiquent des anomalies (Score {'>'} 3). Restez en contact avec votre médecin.
                                </Text>
                            </View>
                        ) : (
                            <View style={[styles.bioCard, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                                <Ionicons name="shield-checkmark" size={24} color="#10B981" />
                                <Text style={[styles.echoDesc, { color: '#065F46', marginLeft: 12, flex: 1 }]}>
                                    Tous les indicateurs des consultations sont au vert. Continuez ainsi !
                                </Text>
                            </View>
                        )}

                        {/* Medical Advice Cards - Moved to Bottom per User Request */}
                        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Conseils de DR Esdras</Text>

                        {(() => {
                            const activeFactors: any[] = [];
                            if (hta) activeFactors.push(CONSEILS_VITALIA.hta);
                            if (diabete) activeFactors.push(CONSEILS_VITALIA.diabete);
                            if (prematurite) activeFactors.push(CONSEILS_VITALIA.prematurite);
                            if (grossesseMultiple) activeFactors.push(CONSEILS_VITALIA.grossesseMultiple);
                            if (cesarienne) activeFactors.push(CONSEILS_VITALIA.cesarienne);
                            if (fausseCoucheCount >= 2) activeFactors.push(CONSEILS_VITALIA.fausseCouche);

                            if (activeFactors.length === 0) {
                                return <Text style={styles.infoTextCpn}>Aucun antécédent particulier détecté. Suivi standard recommandé.</Text>;
                            }

                            return activeFactors.map((conseil, index) => (
                                <View key={index} style={styles.adviceCard}>
                                    <View style={[styles.adviceHeader, { backgroundColor: `${conseil.color}10` }]}>
                                        <View style={[styles.adviceIconBg, { backgroundColor: conseil.color }]}>
                                            <Ionicons name={conseil.icon} size={20} color="#FFF" />
                                        </View>
                                        <Text style={[styles.adviceTitle, { color: conseil.color }]}>{conseil.title}</Text>
                                    </View>

                                    <View style={styles.adviceBody}>
                                        <View style={styles.adviceMainBox}>
                                            <Text style={styles.adviceExplication}>
                                                <Text style={{ fontWeight: '800', color: conseil.color }}>🧠 L'essentiel : </Text>
                                                {conseil.explication}
                                            </Text>
                                        </View>

                                        <View style={styles.adviceGrid}>
                                            {conseil.risques && (
                                                <View style={[styles.adviceSubCard, { backgroundColor: '#FEF2F2' }]}>
                                                    <Text style={[styles.adviceSectionTitle, { color: '#991B1B' }]}>⚠️ Risques</Text>
                                                    {conseil.risques.map((r: string, i: number) => <Text key={i} style={styles.adviceItem}>• {r}</Text>)}
                                                </View>
                                            )}

                                            <View style={[styles.adviceSubCard, { backgroundColor: '#F0F9FF' }]}>
                                                <Text style={[styles.adviceSectionTitle, { color: '#075985' }]}>🩺 Surveillance</Text>
                                                {conseil.surveillance.map((s: string, i: number) => <Text key={i} style={styles.adviceItem}>• {s}</Text>)}
                                            </View>

                                            {conseil.prevention && (
                                                <View style={[styles.adviceSubCard, { backgroundColor: '#F0FDF4' }]}>
                                                    <Text style={[styles.adviceSectionTitle, { color: '#166534' }]}>💊 Prévention</Text>
                                                    {conseil.prevention.map((p: string, i: number) => <Text key={i} style={styles.adviceItem}>• {p}</Text>)}
                                                </View>
                                            )}

                                            {conseil.frequence && (
                                                <View style={[styles.adviceSubCard, { backgroundColor: '#FDF2F8' }]}>
                                                    <Text style={[styles.adviceSectionTitle, { color: '#9D174D' }]}>📅 Fréquence</Text>
                                                    <Text style={styles.adviceItem}>{conseil.frequence}</Text>
                                                </View>
                                            )}
                                        </View>

                                        <View style={styles.adviceFooter}>
                                            <Ionicons name="chatbubble-ellipses" size={18} color="#64748B" />
                                            <Text style={styles.adviceMessage}>{conseil.message}</Text>
                                        </View>
                                    </View>
                                </View>
                            ));
                        })()}
                    </View>
                )}

            </ScrollView>

            {/* Modal CPN Form */}
            <Modal visible={isCpnModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>CPN {activeCpnIndex !== null ? activeCpnIndex + 1 : ''} (Semaine {activeCpnIndex !== null ? OMS_CPN_WEEKS[activeCpnIndex] : ''})</Text>
                            <Pressable onPress={() => setIsCpnModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </Pressable>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false} style={{ padding: 20 }}>
                            <Text style={styles.label}>Poids (kg)</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: '#F1F5F9', color: '#64748B' }]}
                                keyboardType="numeric"
                                value={cpnPoids}
                                onChangeText={setCpnPoids}
                                editable={false}
                            />

                            <Text style={styles.label}>Tension Artérielle (Systolique / Diastolique) en cmHg</Text>
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                                <TextInput style={[styles.input, { flex: 1 }]} placeholder="ex: 12" keyboardType="numeric" value={cpnTaSys} onChangeText={setCpnTaSys} />
                                <TextInput style={[styles.input, { flex: 1 }]} placeholder="ex: 8" keyboardType="numeric" value={cpnTaDia} onChangeText={setCpnTaDia} />
                            </View>

                            <Text style={styles.label}>Hauteur Utérine (cm)</Text>
                            <TextInput style={styles.input} keyboardType="numeric" value={cpnHu} onChangeText={setCpnHu} />

                            <Text style={styles.label}>Rythme Cardiaque Fœtal (BCF)</Text>
                            <TextInput style={styles.input} placeholder="ex: 140 bpm" value={cpnBcf} onChangeText={setCpnBcf} />

                            <SelectionGrid
                                label="Mouvements fœtaux"
                                options={['Normaux', 'Faibles', 'Absents']}
                                value={cpnMouvements}
                                onSelect={setCpnMouvements}
                            />

                            <SelectionGrid
                                label="Protéinurie"
                                options={['Négative', 'Traces', '+', '++', '+++']}
                                value={cpnProteinurie}
                                onSelect={setCpnProteinurie}
                            />

                            <SelectionGrid
                                label="Œdèmes"
                                options={['Non', 'Légers', 'Sévères']}
                                value={cpnOedemes}
                                onSelect={setCpnOedemes}
                            />

                            <SelectionGrid
                                label="Glycosurie"
                                options={['Négative', 'Traces', '+', '++']}
                                value={cpnGlycosurie}
                                onSelect={setCpnGlycosurie}
                            />

                            <Pressable style={[styles.saveBtn, { marginBottom: 40 }]} onPress={handleSaveCpnForm}>
                                <Text style={styles.saveBtnText}>Enregistrer la consultation</Text>
                            </Pressable>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Modal Full Screen Image Preview */}
            <Modal visible={!!previewImage} animationType="fade" transparent={true} onRequestClose={() => setPreviewImage(null)}>
                <View style={styles.previewOverlay}>
                    <Pressable style={styles.previewCloseBtn} onPress={() => setPreviewImage(null)}>
                        <Ionicons name="close" size={32} color="#FFF" />
                    </Pressable>
                    {previewImage && (
                        <Image source={{ uri: previewImage }} style={styles.previewImage} resizeMode="contain" />
                    )}
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 15 : 60, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: '#FFF', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: '#FDF2F8', fontSize: 14, textAlign: 'center', opacity: 0.9 },
    tabContainer: { flexDirection: 'row', marginTop: 16, marginBottom: 8 },
    tabBtn: { paddingVertical: 10, paddingHorizontal: 16, marginHorizontal: 4, borderRadius: 20, backgroundColor: '#F1F5F9' },
    tabBtnActive: { backgroundColor: '#DB2777' },
    tabText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
    tabTextActive: { color: '#FFF' },
    content: { flex: 1 },
    card: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', marginBottom: 16, marginTop: 10 },
    label: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 8 },
    input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, fontSize: 16, color: '#1E293B', marginBottom: 20 },
    checkboxRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    checkboxLabel: { flex: 1, marginLeft: 12, fontSize: 15, color: '#334155' },
    riskBadge: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1, marginVertical: 20 },
    saveBtn: { backgroundColor: '#DB2777', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
    saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
    proStatsRow: { flexDirection: 'row', gap: 12, marginBottom: 20, marginTop: 5 },
    proStatCard: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#F1F5F9' },
    proStatIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    proStatLabel: { fontSize: 11, color: '#64748B', fontWeight: '700', textTransform: 'uppercase' },
    proStatValue: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    selectionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
    selectionChip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    selectionChipActive: { backgroundColor: '#FCE7F3', borderColor: '#DB2777' },
    selectionText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
    selectionTextActive: { color: '#DB2777', fontWeight: '800' },
    infoText: { color: '#64748B', textAlign: 'center', marginTop: 40, fontSize: 16, lineHeight: 24 },
    infoTextCpn: { color: '#64748B', fontSize: 14, marginBottom: 16 },
    cpnCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 12, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
    cpnBadge: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    cpnBadgeText: { fontSize: 12, fontWeight: 'bold', color: '#FFF' },
    cpnTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    cpnSub: { fontSize: 13, color: '#64748B', marginTop: 2 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, flex: 0.9 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderColor: '#F1F5F9' },
    modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
    echoCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F1F5F9' },
    echoIconBox: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#FDF2F8', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    echoThumbnail: { width: '100%', height: '100%', resizeMode: 'cover' },
    echoTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
    echoDesc: { fontSize: 13, color: '#64748B', marginTop: 4 },
    echoBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#DB2777' },
    echoBtnText: { color: '#DB2777', fontSize: 13, fontWeight: 'bold' },
    bioCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F9FF', padding: 16, borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: '#BAE6FD' },
    addBioBtn: { flexDirection: 'row', backgroundColor: '#3B82F6', padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    addBioBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
    scoreCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 16, marginBottom: 16, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, borderWidth: 1, borderColor: '#F1F5F9' },
    scoreHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    scoreTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginLeft: 10 },
    scoreDesc: { fontSize: 13, color: '#64748B', marginBottom: 16 },
    riskTag: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
    riskTagText: { fontSize: 13, fontWeight: 'bold' },
    previewOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
    previewCloseBtn: { position: 'absolute', top: Platform.OS === 'android' ? RNStatusBar.currentHeight! + 20 : 60, right: 20, zIndex: 10, padding: 10 },
    previewImage: { width: '100%', height: '80%' },
    adviceCard: { backgroundColor: '#FFF', borderRadius: 20, marginBottom: 20, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, overflow: 'hidden' },
    adviceHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
    adviceIconBg: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    adviceTitle: { fontSize: 17, fontWeight: '800' },
    adviceBody: { padding: 16 },
    adviceMainBox: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#F1F5F9' },
    adviceExplication: { fontSize: 14, color: '#334155', lineHeight: 22 },
    adviceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    adviceSubCard: { flex: 1, minWidth: '45%', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(0,0,0,0.03)' },
    adviceSectionTitle: { fontSize: 12, fontWeight: '900', marginBottom: 6, textTransform: 'uppercase' },
    adviceItem: { fontSize: 13, color: '#475569', marginBottom: 2, lineHeight: 18 },
    adviceFooter: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9', flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    adviceMessage: { fontSize: 13, color: '#64748B', fontStyle: 'italic', flex: 1, lineHeight: 18 }
});
