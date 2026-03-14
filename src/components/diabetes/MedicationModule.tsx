import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions, Alert, Image, TextInput, Modal as RNModal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { DiabetesService, InsulinLog, INJECTION_ZONES } from '../../services/DiabetesService';
import { getActiveDossierCode, saveInsulinLog, getInsulinLogs } from '../../services/database';
import InjectionSiteMap from './InjectionSiteMap';
import { TreatmentService, Traitement } from '../../services/TreatmentService';

const { width, height } = Dimensions.get('window');

const DIABETES_MEDS = [
    { name: 'Glucophage', dose: '500 à 2000 mg/j' },
    { name: 'Metformine', dose: '500 à 2000 mg/j' },
    { name: 'Glucophage XR', dose: '500 à 2000 mg/j' },
    { name: 'Daonil', dose: '2,5 à 20 mg/j' },
    { name: 'Euglucon', dose: '2,5 à 20 mg/j' },
    { name: 'Glyben', dose: '2,5 à 20 mg/j' },
    { name: 'Diamicron', dose: '40 à 320 mg/j' },
    { name: 'Glide', dose: '40 à 320 mg/j' },
    { name: 'Amaryl', dose: '1 à 8 mg/j' },
    { name: 'Irys', dose: '1 à 8 mg/j' },
    { name: 'Glucotrol', dose: '5 à 20 mg/j' },
    { name: 'Novonorm', dose: '0,5 à 4 mg avant repas' },
    { name: 'Starlix', dose: '60 à 120 mg avant repas' },
    { name: 'Glucobay', dose: '50 à 100 mg 3 fois/j' },
    { name: 'Januvia', dose: '100 mg/j' },
    { name: 'Galvus', dose: '50 mg 2 fois/j ou 100 mg/j' },
    { name: 'Onglyza', dose: '2,5 à 5 mg/j' },
    { name: 'Glucovance', dose: '500/2,5 à 1000/5 mg/j' },
    { name: 'Glibomet', dose: '500/2,5 à 1000/5 mg/j' },
    { name: 'Amaryl-M', dose: '500/1 à 1000/2 mg/j' },
    { name: 'Janumet', dose: '50/500 à 100/1000 mg/j' }
];

interface MedicationModuleProps {
    profile: 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';
    onClose: () => void;
}

export default function MedicationModule({ profile, onClose }: MedicationModuleProps) {
    const isDiabetic = profile !== 'none';

    return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <Pressable onPress={onClose} style={styles.backBtn}>
                        <Ionicons name="close" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={styles.headerTitle}>{isDiabetic ? "Médicaments et insuline" : "Bien-être et compléments"}</Text>
                    <View style={{ width: 44 }} />
                </View>

                {isDiabetic ? (
                    <DiabeticFlow onClose={onClose} />
                ) : (
                    <NonDiabeticFlow onClose={onClose} />
                )}
            </SafeAreaView>
    );
}

const DiabeticFlow = ({ onClose }: { onClose: () => void }) => {
    const [mode, setMode] = useState<'main' | 'basal' | 'bolus' | 'pillbox'>('main');
    const [dossierCode, setDossierCode] = useState<string | null>(null);
    const [heatmap, setHeatmap] = useState<Record<string, string>>({});
    const [suggestion, setSuggestion] = useState('');
    const [bolusFeedback, setBolusFeedback] = useState<string | null>(null);
    const [isMedsModalVisible, setIsMedsModalVisible] = useState(false);

    // Form State
    const [insulinType, setInsulinType] = useState('Rapide');
    const [units, setUnits] = useState('');
    const [context, setContext] = useState('Déjeuner');
    const [preGlucose, setPreGlucose] = useState('');
    const [carbs, setCarbs] = useState('');
    const [site, setSite] = useState<string | null>(null);
    const [time, setTime] = useState(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));

    // Pillbox State
    const [traitements, setTraitements] = useState<Traitement[]>([]);
    const [selectedHistoryId, setSelectedHistoryId] = useState<number | null>(null);
    const [historyData, setHistoryData] = useState<any[]>([]);
    const [isHistoryModalVisible, setIsHistoryModalVisible] = useState(false);

    React.useEffect(() => {
        const load = async () => {
            const code = await getActiveDossierCode();
            setDossierCode(code);
            if (code) {
                const hm = await DiabetesService.getSiteHeatmap(code);
                setHeatmap(hm);
                const sug = await DiabetesService.getRecommendedInjectionSite(code);
                setSuggestion(sug);

                const t = await TreatmentService.getAllTraitements();
                setTraitements(t.filter(i => i.notes === 'DIABETE_AUTO'));

                // Fetch last bolus feedback
                const logs = await getInsulinLogs(5);
                const lastBolus = logs.find(l => l.type_insuline === 'bolus');
                if (lastBolus && lastBolus.glycemie_avant) {
                    const latestGlucose = await DiabetesService.getLatestGlucose(code);
                    if (latestGlucose) {
                        const feedback = DiabetesService.calculateBolusEfficacy(lastBolus as any, lastBolus.glycemie_avant, latestGlucose.value);
                        setBolusFeedback(feedback.message);
                    }
                }

                // Pre-fill latest glucose for new logs
                const latest = await DiabetesService.getLatestGlucose(code);
                if (latest) {
                    setPreGlucose(latest.value.toString());
                }
            }
        };
        load();
    }, []);

    const handleSaveInsulin = async (type: 'basale' | 'bolus') => {
        if (!units || !site || !dossierCode) {
            Alert.alert("Erreur", "Veuillez remplir les champs obligatoires (Dose et Site).");
            return;
        }

        const log: any = {
            code_dossier: dossierCode,
            type_insuline: type,
            nom_insuline: insulinType,
            unites: parseInt(units),
            site_injection: site,
            date_heure: new Date().toISOString(),
            contexte: type === 'bolus' ? context : undefined,
            glycemie_avant: preGlucose ? parseFloat(preGlucose) : undefined,
            glucides_estimes: carbs ? parseInt(carbs) : undefined,
            heure_injection: time
        };

        try {
            await saveInsulinLog(log);
            Alert.alert("Succès", "L'injection a été enregistrée.");
            setMode('main');
            // Refresh heatmap
            const hm = await DiabetesService.getSiteHeatmap(dossierCode);
            setHeatmap(hm);
        } catch (error) {
            Alert.alert("Erreur", "Impossible d'enregistrer l'injection.");
        }
    };

    const handleRecordPrise = async (id: number) => {
        try {
            await TreatmentService.recordPrise(id);
            // Fetch history for this medication
            const history = await getSuiviPrises(id);
            setHistoryData(history.sort((a, b) => new Date(b.date_prise).getTime() - new Date(a.date_prise).getTime()).slice(0, 10));
            setSelectedHistoryId(id);
            setIsHistoryModalVisible(true);
        } catch (error) {
            console.error("Error recording prise:", error);
            Alert.alert("Erreur", "Impossible d'enregistrer la prise.");
        }
    };

    const getSuiviPrises = async (idTraitement: number): Promise<any[]> => {
        // This is a local helper or import if possible, but TreatmentService.getAdherence uses it internally.
        // For now, I'll rely on a direct call if I can, but I should probably add it to TreatmentService.
        // Let's check TreatmentService again. It doesn't export getSuiviPrises.
        // I will import it from database directly if needed, or add to TreatmentService.
        // For now, I'll use a direct query if I can't find a better way.
        // Wait, I saw getSuiviPrises in database.ts. I'll import it.
        return await (await import('../../services/database')).getSuiviPrises(idTraitement);
    };

    const renderHeader = (title: string) => (
        <View style={styles.subHeader}>
            <Pressable onPress={() => setMode('main')} style={styles.miniBack}>
                <Ionicons name="arrow-back" size={20} color="#475569" />
            </Pressable>
            <Text style={styles.subHeaderTitle}>{title}</Text>
        </View>
    );

    if (mode === 'basal') {
        return (
            <ScrollView contentContainerStyle={styles.flowContainer}>
                {renderHeader("Insuline Basale (Lente)")}
                <View style={styles.formCard}>
                    <Text style={styles.fieldLabel}>Type d'insuline</Text>
                    <TextInput style={styles.input} value={insulinType} onChangeText={setInsulinType} placeholder="Ex: Lantus, Abasaglar" />

                    <Text style={styles.fieldLabel}>Dose (Unités)</Text>
                    <View style={styles.doseGrid}>
                        {[4, 8, 12, 16, 20, 24, 28, 32, 36, 40].map(d => (
                            <Pressable
                                key={d}
                                onPress={() => setUnits(d.toString())}
                                style={[styles.doseChip, units === d.toString() && styles.doseChipActive]}
                            >
                                <Text style={[styles.doseText, units === d.toString() && styles.doseTextActive]}>{d}</Text>
                            </Pressable>
                        ))}
                        <TextInput
                            style={[styles.input, { flex: 1, minWidth: 60, marginLeft: 8 }]}
                            value={units}
                            onChangeText={setUnits}
                            keyboardType="numeric"
                            placeholder="Autre"
                        />
                    </View>

                    <Text style={styles.fieldLabel}>Heure de l'injection</Text>
                    <TextInput style={styles.input} value={time} onChangeText={setTime} placeholder="HH:mm" />

                    <Text style={styles.fieldLabel}>Site d'injection</Text>
                    <View style={styles.sugBox}>
                        <Ionicons name="bulb" size={16} color="#0EA5E9" />
                        <Text style={styles.sugText}>Suggestion : {suggestion}</Text>
                    </View>
                    <InjectionSiteMap heatmap={heatmap} selectedSite={site} onSelectSite={setSite} />

                    <Pressable style={[styles.mainActionBtn, { backgroundColor: '#0EA5E9' }]} onPress={() => handleSaveInsulin('basale')}>
                        <Text style={styles.mainActionBtnText}>Enregistrer l'injection</Text>
                    </Pressable>
                </View>
            </ScrollView>
        );
    }

    if (mode === 'bolus') {
        return (
            <ScrollView contentContainerStyle={styles.flowContainer}>
                {renderHeader("Insuline Bolus (Rapide)")}
                <View style={styles.formCard}>
                    <Text style={styles.fieldLabel}>Contexte</Text>
                    <View style={styles.chipRow}>
                        {['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Collation', 'Correction'].map(c => (
                            <Pressable key={c} onPress={() => setContext(c)} style={[styles.chip, context === c && styles.chipActive]}>
                                <Text style={[styles.chipText, context === c && styles.chipTextActive]}>{c}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <View style={styles.row}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.fieldLabel}>Glycémie avant (g/L)</Text>
                            <TextInput style={styles.input} value={preGlucose} onChangeText={setPreGlucose} keyboardType="numeric" placeholder="0.00" />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.fieldLabel}>Glucides (g)</Text>
                            <TextInput style={styles.input} value={carbs} onChangeText={setCarbs} keyboardType="numeric" placeholder="0" />
                        </View>
                    </View>

                    <Text style={styles.fieldLabel}>Dose injectée (Unités)</Text>
                    <View style={styles.doseGrid}>
                        {[2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map(d => (
                            <Pressable
                                key={d}
                                onPress={() => setUnits(d.toString())}
                                style={[styles.doseChip, units === d.toString() && styles.doseChipActive]}
                            >
                                <Text style={[styles.doseText, units === d.toString() && styles.doseTextActive]}>{d}</Text>
                            </Pressable>
                        ))}
                        <TextInput
                            style={[styles.input, { flex: 1, minWidth: 60, marginLeft: 8 }]}
                            value={units}
                            onChangeText={setUnits}
                            keyboardType="numeric"
                            placeholder="Autre"
                        />
                    </View>

                    <Text style={styles.fieldLabel}>Site d'injection</Text>
                    <InjectionSiteMap heatmap={heatmap} selectedSite={site} onSelectSite={setSite} />

                    <Pressable style={[styles.mainActionBtn, { backgroundColor: '#DB2777' }]} onPress={() => handleSaveInsulin('bolus')}>
                        <Text style={styles.mainActionBtnText}>Valider le bolus</Text>
                    </Pressable>
                </View>
            </ScrollView>
        );
    }

    return (
        <>
            <ScrollView contentContainerStyle={styles.flowContainer}>
                <View style={styles.insulinSection}>
                    <View style={styles.insulinRow}>
                        <Pressable
                            style={({ pressed }) => [
                                styles.insulinCard,
                                { backgroundColor: pressed ? '#E0F2FE' : '#F0F9FF', borderColor: '#0EA5E9' }
                            ]}
                            onPress={() => setMode('basal')}
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Ionicons name="water" size={24} color="#0EA5E9" />
                                <View style={{ backgroundColor: '#0EA5E9', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                                    <Ionicons name="add" size={16} color="#FFF" />
                                </View>
                            </View>
                            <Text style={styles.insulinLabel}>Basale</Text>
                            <Text style={styles.insulinSub}>Maintien</Text>
                        </Pressable>
                        <Pressable
                            style={({ pressed }) => [
                                styles.insulinCard,
                                { backgroundColor: pressed ? '#FCE7F3' : '#FDF2F8', borderColor: '#DB2777' }
                            ]}
                            onPress={() => setMode('bolus')}
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Ionicons name="flash" size={24} color="#DB2777" />
                                <View style={{ backgroundColor: '#DB2777', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                                    <Ionicons name="add" size={16} color="#FFF" />
                                </View>
                            </View>
                            <Text style={styles.insulinLabel}>Bolus</Text>
                            <Text style={styles.insulinSub}>Repas</Text>
                        </Pressable>
                    </View>
                </View>

                <View style={styles.rotationCard}>
                    <View style={styles.pillboxHeader}>
                        <Ionicons name="body" size={22} color="#059669" />
                        <Text style={styles.pillboxTitle}>Rotation des sites</Text>
                    </View>
                    <Text style={styles.rotationDesc}>Votre dernière injection était au **{suggestion}**. Alterner les zones aide à préserver vos tissus.</Text>
                    <View style={styles.miniMap}>
                        <InjectionSiteMap heatmap={heatmap} selectedSite={null} onSelectSite={() => setMode('bolus')} />
                    </View>
                </View>

                <View style={styles.pillboxCard}>
                    <View style={styles.pillboxHeader}>
                        <Ionicons name="medical" size={22} color="#10B981" />
                        <Text style={styles.pillboxTitle}>Pilulier Intelligent</Text>
                    </View>

                    {traitements.length > 0 ? (
                        <View style={styles.pillsList}>
                            {traitements.map(t => (
                                <View key={t.id} style={styles.pillItem}>
                                    <View>
                                        <Text style={styles.pillName}>{t.nom_medicament} {t.dosage}</Text>
                                        <View style={styles.pillMoments}>
                                            {(t as any).moments && JSON.parse((t as any).moments).map((m: string) => (
                                                <View key={m} style={styles.momentBadge}>
                                                    <Text style={styles.momentBadgeText}>{m}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                    <Pressable style={styles.tookBtn} onPress={() => handleRecordPrise(t.id)}>
                                        <Text style={styles.tookBtnText}>C'est pris</Text>
                                    </Pressable>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.pillboxDesc}>Suivi simple de vos comprimés (Metformine, etc.).</Text>
                    )}

                    <Pressable style={styles.setupBtn} onPress={() => setIsMedsModalVisible(true)}>
                        <Text style={styles.setupBtnText}>+ Ajouter un médicament</Text>
                    </Pressable>
                </View>
            </ScrollView>
            {
                isHistoryModalVisible && (
                    <RNModal visible={isHistoryModalVisible} transparent animationType="fade">
                        <View style={styles.modalOverlay}>
                            <View style={styles.medsModal}>
                                <View style={styles.medsModalHeader}>
                                    <View>
                                        <Text style={styles.medsModalTitle}>Historique des prises</Text>
                                        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '700' }}>
                                            {traitements.find(t => t.id === selectedHistoryId)?.nom_medicament}
                                        </Text>
                                    </View>
                                    <Pressable onPress={() => setIsHistoryModalVisible(false)} style={{ padding: 8 }}>
                                        <Ionicons name="close" size={24} color="#1E293B" />
                                    </Pressable>
                                </View>
                                <ScrollView style={{ maxHeight: 300 }}>
                                    {historyData.length > 0 ? (
                                        historyData.map((item, idx) => (
                                            <View key={idx} style={styles.historyItem}>
                                                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                                                <View style={{ flex: 1, marginLeft: 12 }}>
                                                    <Text style={styles.historyDate}>
                                                        {new Date(item.date_prise).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                                                    </Text>
                                                    <Text style={styles.historyTime}>
                                                        À {new Date(item.date_prise).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                                    </Text>
                                                </View>
                                            </View>
                                        ))
                                    ) : (
                                        <Text style={{ textAlign: 'center', color: '#64748B', padding: 20 }}>Aucune prise enregistrée.</Text>
                                    )}
                                </ScrollView>
                                <Pressable
                                    onPress={() => setIsHistoryModalVisible(false)}
                                    style={{ marginTop: 20, backgroundColor: '#1E293B', padding: 14, borderRadius: 12, alignItems: 'center' }}
                                >
                                    <Text style={{ color: '#FFF', fontWeight: '800' }}>Fermer</Text>
                                </Pressable>
                            </View>
                        </View>
                    </RNModal>
                )
            }

            {
                isMedsModalVisible && (
                    <View style={styles.modalOverlay}>
                        <View style={styles.medsModal}>
                            <LinearGradient
                                colors={['#1E293B', '#334155']}
                                style={styles.medsModalHeader}
                            >
                                <View>
                                    <Text style={[styles.medsModalTitle, { color: '#FFF' }]}>Choisir un traitement</Text>
                                    <Text style={{ fontSize: 11, color: '#94A3B8', fontWeight: '700' }}>LISTE SPÉCIALISÉE DIABÈTE</Text>
                                </View>
                                <Pressable
                                    onPress={() => setIsMedsModalVisible(false)}
                                    style={{ padding: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8 }}
                                >
                                    <Ionicons name="close" size={20} color="#FFF" />
                                </Pressable>
                            </LinearGradient>

                            <ScrollView style={{ maxHeight: height * 0.6, paddingHorizontal: 16 }}>
                                {DIABETES_MEDS.map((med, idx) => (
                                    <Pressable
                                        key={idx}
                                        style={({ pressed }) => [
                                            styles.medOption,
                                            pressed && { backgroundColor: '#F1F5F9', borderRadius: 12 }
                                        ]}
                                        onPress={async () => {
                                            await TreatmentService.addTraitement({
                                                nom_medicament: med.name,
                                                dosage: med.dose,
                                                frequence_journaliere: 1,
                                                rappels: JSON.stringify(['08:00']),
                                                notes: 'DIABETE_AUTO',
                                                date_debut: new Date().toISOString()
                                            } as any);
                                            const updated = await TreatmentService.getAllTraitements();
                                            setTraitements(updated.filter(i => i.notes === 'DIABETE_AUTO'));
                                            setIsMedsModalVisible(false);
                                            Alert.alert("Ajouté", `${med.name} est maintenant dans votre pilulier.`);
                                        }}
                                    >
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}>
                                                <Ionicons name="medical" size={20} color="#3B82F6" />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.medName}>{med.name}</Text>
                                                <Text style={styles.medDose}>{med.dose}</Text>
                                            </View>
                                            <Ionicons name="add-circle" size={24} color="#CBD5E1" />
                                        </View>
                                    </Pressable>
                                ))}
                            </ScrollView>

                            <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                                <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', fontStyle: 'italic' }}>
                                    Note: Seuls ces médicaments apparaîtront ici.
                                </Text>
                            </View>
                        </View>
                    </View>
                )
            }
        </>
    );
};

const NonDiabeticFlow = ({ onClose }: { onClose: () => void }) => {
    const navigation = useNavigation<any>();

    const AdviceSection = ({ title, emoji, children }: { title: string, emoji: string, children: React.ReactNode }) => (
        <View style={styles.adviceSection}>
            <View style={styles.adviceHeader}>
                <Text style={styles.adviceEmoji}>{emoji}</Text>
                <Text style={styles.adviceTitle}>{title}</Text>
            </View>
            <View style={styles.adviceContent}>
                {children}
            </View>
        </View>
    );

    const AdviceItem = ({ text }: { text: string }) => (
        <View style={styles.adviceItemRow}>
            <View style={styles.adviceBullet} />
            <Text style={styles.adviceItemText}>{text}</Text>
        </View>
    );

    return (
        <ScrollView contentContainerStyle={styles.flowContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.welcomeBanner}>
                <LinearGradient colors={['#10B981', '#059669']} style={styles.welcomeGradient}>
                    <Ionicons name="leaf" size={40} color="rgba(255,255,255,0.3)" style={styles.welcomeIcon} />
                    <Text style={styles.welcomeTitle}>Pour une meilleure santé</Text>
                    <Text style={styles.welcomeSubtitle}>Conseils essentiels de prévention</Text>
                </LinearGradient>
            </View>

            <AdviceSection title="Alimentation équilibrée" emoji="1️⃣">
                <AdviceItem text="Favoriser les aliments naturels : légumes, fruits, céréales complètes, légumineuses." />
                <AdviceItem text="Limiter les sucres ajoutés et les produits ultra-transformés : sodas, snacks industriels, pâtisseries industrielles." />
                <AdviceItem text="Protéines variées : poissons, viandes maigres, œufs, tofu, légumineuses." />
                <AdviceItem text="Graisses saines : huile d’olive, avocat, noix, poissons gras." />
                <AdviceItem text="Hydratation régulière : boire de l’eau tout au long de la journée." />
            </AdviceSection>

            <View style={styles.simpleDivider} />

            <AdviceSection title="Activité physique régulière" emoji="2️⃣">
                <AdviceItem text="Bouger quotidiennement : marche rapide, vélo, danse, jardinage." />
                <AdviceItem text="Renforcement musculaire 2–3 fois par semaine : aide à maintenir la masse musculaire et la sensibilité à l’insuline." />
                <AdviceItem text="Petites pauses actives : lever toutes les heures si vous travaillez assis." />
            </AdviceSection>

            <View style={styles.simpleDivider} />

            <AdviceSection title="Gestion du stress et sommeil" emoji="3️⃣">
                <AdviceItem text="Dormir 7–9 heures par nuit pour réguler hormones et appétit." />
                <AdviceItem text="Techniques anti-stress : méditation, respiration profonde, yoga, activité créative." />
                <AdviceItem text="Limiter les écrans avant le coucher pour améliorer la qualité du sommeil." />
            </AdviceSection>

            <View style={styles.simpleDivider} />

            <AdviceSection title="Habitudes comportementales" emoji="4️⃣">
                <AdviceItem text="Éviter le tabac et limiter l’alcool : facteur de risque pour plusieurs maladies chroniques." />
                <AdviceItem text="Contrôle régulier de la santé : tension, poids, glycémie occasionnelle, cholestérol." />
                <AdviceItem text="Écouter son corps : fatigue excessive, soif intense ou perte de poids inexpliquée sont des signaux à ne pas ignorer." />
            </AdviceSection>

            <View style={styles.simpleDivider} />

            <AdviceSection title="Prévention et éducation" emoji="5️⃣">
                <AdviceItem text="Se former sur la nutrition et la santé : comprendre l’impact des aliments et du style de vie." />
                <AdviceItem text="Planifier ses repas et collations : éviter le grignotage compulsif." />
                <AdviceItem text="Maintenir un poids stable et un tour de taille sain : facteur clé de prévention du diabète et des maladies cardiovasculaires." />
            </AdviceSection>

            <View style={styles.astuceCard}>
                <View style={styles.astuceIconRow}>
                    <Ionicons name="bulb" size={24} color="#F59E0B" />
                    <Text style={styles.astuceTitle}>Astuce simple</Text>
                </View>
                <Text style={styles.astuceText}>
                    Faites un petit bilan chaque mois : poids, activité, sommeil, alimentation. Cela permet de rester conscient de votre style de vie et de corriger rapidement si nécessaire.
                </Text>
            </View>

            <View style={styles.nutritionistCard}>
                <Text style={styles.nutritionistText}>Besoin de conseils nutritionnels ? Prenez RDV ou parlez à un nutritionniste.</Text>
                <Pressable
                    style={styles.rdvBtn}
                    onPress={() => {
                        onClose();
                        navigation.navigate('ConsultationCategorie', { category: 'nutritionniste' });
                    }}
                >
                    <LinearGradient colors={['#3B82F6', '#2563EB']} style={styles.rdvGradient}>
                        <Ionicons name="calendar" size={18} color="#FFF" style={{ marginRight: 8 }} />
                        <Text style={styles.rdvBtnText}>Prendre RDV</Text>
                    </LinearGradient>
                </Pressable>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    // Generic Styles
    subHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    miniBack: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#E0F2FE', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    subHeaderTitle: { fontSize: 16, fontWeight: '800', color: '#475569' },
    formCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F1F5F9' },
    fieldLabel: { fontSize: 12, fontWeight: '800', color: '#64748B', marginBottom: 8, marginTop: 16 },
    input: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', fontSize: 14, fontWeight: '700', color: '#0F172A' },
    row: { flexDirection: 'row' },
    sugBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0F9FF', padding: 10, borderRadius: 10, marginTop: 4 },
    sugText: { fontSize: 11, color: '#0369A1', fontWeight: '700' },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#F1F5F9' },
    chipActive: { backgroundColor: '#1E293B' },
    chipText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
    chipTextActive: { color: '#FFF' },
    mainActionBtn: { padding: 16, borderRadius: 16, alignItems: 'center', marginTop: 32 },
    mainActionBtnText: { color: '#FFF', fontWeight: '900', fontSize: 15 },

    // Dose Selection
    doseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    doseChip: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    doseChipActive: { backgroundColor: '#1E293B', borderColor: '#1E293B' },
    doseText: { fontSize: 14, fontWeight: '800', color: '#475569' },
    doseTextActive: { color: '#FFF' },

    // Pillbox
    pillsList: { gap: 12, marginBottom: 16 },
    pillItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9' },
    pillName: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
    pillMoments: { flexDirection: 'row', gap: 4, marginTop: 4 },
    momentBadge: { backgroundColor: '#E0F2FE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    momentBadgeText: { fontSize: 9, color: '#0369A1', fontWeight: '700', textTransform: 'capitalize' },
    tookBtn: { backgroundColor: '#10B981', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
    tookBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },

    // Modal
    modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
    medsModal: { backgroundColor: '#FFF', width: width * 0.9, borderRadius: 24, padding: 20 },
    medsModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    medsModalTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B' },
    medOption: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    medName: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
    medDose: { fontSize: 13, color: '#64748B', fontWeight: '600', marginTop: 2 },

    // Original Styles (preserved/cleaned)
    container: { flex: 1, backgroundColor: '#F0F9FF' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E0F2FE' },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E0F2FE', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
    flowContainer: { padding: 24 },
    insulinSection: { marginBottom: 24 },
    insulinRow: { flexDirection: 'row', gap: 12 },
    insulinCard: { flex: 1, padding: 20, borderRadius: 24, borderWidth: 1.5 },
    insulinLabel: { fontSize: 14, fontWeight: '900', color: '#1E293B', marginTop: 12 },
    insulinSub: { fontSize: 11, color: '#64748B', fontWeight: '700', marginBottom: 4 },
    rotationCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24 },
    rotationDesc: { fontSize: 13, color: '#64748B', fontWeight: '600', marginBottom: 12, lineHeight: 18 },
    miniMap: { transform: [{ scale: 0.8 }], marginTop: -30, marginBottom: -40 },
    pillboxCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24 },
    pillboxHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
    pillboxTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
    pillboxDesc: { fontSize: 13, color: '#64748B', fontWeight: '600', marginBottom: 16 },
    setupBtn: { backgroundColor: '#F1F5F9', padding: 14, borderRadius: 12, alignItems: 'center' },
    setupBtnText: { color: '#475569', fontWeight: '800', fontSize: 14 },

    historyItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    historyDate: { fontSize: 14, fontWeight: '700', color: '#1E293B', textTransform: 'capitalize' },
    historyTime: { fontSize: 12, color: '#64748B', fontWeight: '600' },

    hydrationCard: { borderRadius: 32, overflow: 'hidden', marginBottom: 24 },
    hydrationGradient: { flexDirection: 'row', padding: 24 },
    hydrationTitle: { fontSize: 18, fontWeight: '900', color: '#0369A1' },
    hydrationDesc: { fontSize: 13, color: '#0369A1', fontWeight: '600', opacity: 0.8, marginTop: 4, marginBottom: 16 },
    waterGrid: { flexDirection: 'row', marginBottom: 16 },
    addWaterBtn: { backgroundColor: '#FFF', alignSelf: 'flex-start', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, elevation: 2 },
    addWaterBtnText: { color: '#0284C7', fontWeight: '900', fontSize: 14 },
    challengeCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24 },
    challengeBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFBEB', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#FEF3C7' },
    suppStack: { marginTop: 12, gap: 10, marginBottom: 16 },
    suppItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 14, borderRadius: 16, gap: 12 },
    suppName: { fontSize: 14, fontWeight: '700', color: '#1E293B', flex: 1 },
    checkPoint: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#10B981' },
    challItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
    challText: { fontSize: 14, fontWeight: '700', color: '#92400E' },
    screeningCardBlue: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF', padding: 20, borderRadius: 24, borderWidth: 1.5, borderColor: '#DBEAFE' },
    screeningTitleBlue: { fontSize: 15, fontWeight: '900', color: '#1E40AF' },
    screeningDescBlue: { fontSize: 13, color: '#1E40AF', fontWeight: '600', marginTop: 2 },
    sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
    supplementCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 32, marginBottom: 24 },
    supplementDesc: { fontSize: 13, color: '#64748B', fontWeight: '600', marginBottom: 16 },
    feedbackCard: { marginHorizontal: 0, marginBottom: 24, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#FECDD3' },
    feedbackGradient: { flexDirection: 'row', padding: 16, alignItems: 'center' },
    feedbackTitle: { fontSize: 12, fontWeight: '800', color: '#9F1239', textTransform: 'uppercase', letterSpacing: 1 },
    feedbackText: { fontSize: 14, fontWeight: '600', color: '#BE123C', marginTop: 2, lineHeight: 18 },

    // Wellness Advice Styles
    welcomeBanner: { borderRadius: 24, overflow: 'hidden', marginBottom: 25, elevation: 4, shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
    welcomeGradient: { padding: 25, position: 'relative' },
    welcomeIcon: { position: 'absolute', right: -10, bottom: -10 },
    welcomeTitle: { fontSize: 24, fontWeight: '900', color: '#FFF', letterSpacing: -0.5 },
    welcomeSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600', marginTop: 4 },
    adviceSection: { marginBottom: 15 },
    adviceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    adviceEmoji: { fontSize: 20, marginRight: 10 },
    adviceTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    adviceContent: { gap: 8 },
    adviceItemRow: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 4 },
    adviceBullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981', marginTop: 8, marginRight: 12 },
    adviceItemText: { flex: 1, fontSize: 15, color: '#475569', lineHeight: 22 },
    simpleDivider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 20, marginHorizontal: 10 },
    astuceCard: { backgroundColor: '#FFF7ED', borderRadius: 20, padding: 20, borderLeftWidth: 4, borderLeftColor: '#F59E0B', marginTop: 10, marginBottom: 25 },
    astuceIconRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
    astuceTitle: { fontSize: 16, fontWeight: '800', color: '#9A3412' },
    astuceText: { fontSize: 14, color: '#C2410C', lineHeight: 20, fontWeight: '600' },
    nutritionistCard: { backgroundColor: '#F0F9FF', borderRadius: 24, padding: 20, alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: '#BAE6FD' },
    nutritionistText: { fontSize: 15, color: '#0369A1', fontWeight: '700', textAlign: 'center', marginBottom: 15, lineHeight: 20 },
    rdvBtn: { width: '100%', borderRadius: 16, overflow: 'hidden', elevation: 2 },
    rdvGradient: { paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    rdvBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
