import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MEAL_PROGRAMS, calculateHabitImpact, HabitImpactInput, OptimizationModule, PortionSize } from '../../utils/metabolicLogic';

const { width } = Dimensions.get('window');

interface HabitImpactModuleProps {
    visible: boolean;
    onClose: () => void;
    onSave: (data: any) => Promise<void>;
    profile: 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';
    bmi: number;
    findrisc: number;
    mealType: 'petit-déjeuner' | 'déjeuner' | 'dîner' | 'collation';
    lastGlucose?: number;
}

export default function HabitImpactModule({ visible, onClose, onSave, profile, bmi, findrisc, mealType, lastGlucose }: HabitImpactModuleProps) {
    const [step, setStep] = useState(1);

    // Form State
    const [repas, setRepas] = useState<string | null>(null);
    const [portion, setPortion] = useState<'normale' | 'grande' | 'très grande'>('normale');
    const [boisson, setBoisson] = useState<any>(null);
    const [activite, setActivite] = useState<any>(null);
    const [heure, setHeure] = useState<any>(null);

    const isLastStep = step === 6;

    const result = useMemo(() => {
        if (!isLastStep) return null;

        return calculateHabitImpact({
            mealContext: mealType,
            repas_type: repas || '',
            portion,
            boisson: boisson || 'eau',
            activite_apres_repas: activite || 'repos',
            heure_repas: heure || (mealType === 'petit-déjeuner' ? '<8h' : mealType === 'déjeuner' ? '<13h' : mealType === 'dîner' ? '<19h' : '15-17h'),
            imc: bmi,
            score_findrisc: findrisc,
            prediabete: profile === 'prediabete',
            lastGlucose
        });
    }, [isLastStep, repas, portion, boisson, activite, heure, bmi, findrisc, profile, mealType, lastGlucose]);

    const resetState = () => {
        setStep(1);
        setRepas(null);
        setPortion('normale');
        setBoisson(null);
        setActivite(null);
        setHeure(null);
    };

    const handleNext = () => {
        if ((mealType === 'petit-déjeuner' || mealType === 'collation') && step === 1) {
            setStep(3); // Skip portion
        } else if (mealType === 'collation' && step === 4) {
            setStep(6); // Skip Heure du repas
        } else {
            setStep(s => s + 1);
        }
    };

    const handlePrev = () => {
        if ((mealType === 'petit-déjeuner' || mealType === 'collation') && step === 3) {
            setStep(1);
        } else if (mealType === 'collation' && step === 6) {
            setStep(4); // Skip Heure du repas
        } else {
            setStep(s => Math.max(1, s - 1));
        }
    };

    const handleFinalSave = async () => {
        if (result) {
            await onSave({
                type_repas: repas,
                portion,
                boisson,
                activite_apres_repas: activite,
                heure_repas: heure,
                cg_totale: result.cg_totale,
                score_stabilite: result.score_stabilite,
                statut: result.statut,
                mealContext: mealType
            });
            resetState();
            onClose();
        }
    };

    const getMenusForType = () => {
        const allPrograms = Object.values(MEAL_PROGRAMS);
        if (mealType === 'petit-déjeuner') return allPrograms.slice(0, 10);
        if (mealType === 'déjeuner') return allPrograms.slice(10, 25);
        if (mealType === 'dîner') {
            // Include both the new lunch/dinner menus (11-25) AND the existing dinner-only menus
            return [...allPrograms.slice(10, 25), ...allPrograms.slice(25, 35)];
        }
        if (mealType === 'collation') return allPrograms.slice(35, 50);
        return [];
    };

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <StepLayout
                        title={`1️⃣ ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`}
                        subtitle={
                            mealType === 'petit-déjeuner' ? "Qu’as-tu pris ce matin ?" :
                                mealType === 'déjeuner' ? "Qu’as-tu mangé au déjeuner ?" :
                                    mealType === 'dîner' ? "Qu’as-tu mangé ce soir ?" :
                                        "Qu’as-tu pris comme collation ?"
                        }
                    >
                        {getMenusForType().map((prog, i) => (
                            <OptionCard
                                key={prog.title}
                                label={prog.title}
                                desc={`Impact : ${prog.impact} | ${prog.desc}`}
                                selected={repas === prog.title}
                                onPress={() => setRepas(prog.title)}
                                icon={mealType === 'petit-déjeuner' ? 'sunny-outline' : mealType === 'déjeuner' ? 'restaurant-outline' : mealType === 'dîner' ? 'moon-outline' : 'cafe-outline'}
                                iconColor={prog.impact.includes('élevée') ? '#EF4444' : prog.impact.includes('modérée') ? '#F59E0B' : '#10B981'}
                            />
                        ))}
                    </StepLayout>
                );
            case 2:
                // Only for Lunch/Dinner
                return (
                    <StepLayout title="2️⃣ Portion" subtitle="Quelle était la taille de ta portion ?">
                        <Text style={styles.miniLabel}>Choisis une taille :</Text>
                        <View style={styles.portionContainer}>
                            {(['normale', 'grande', 'très grande'] as PortionSize[]).map(p => (
                                <Pressable
                                    key={p}
                                    style={[styles.portionBtn, portion === p && styles.portionBtnActive]}
                                    onPress={() => setPortion(p)}
                                >
                                    <Text style={[styles.portionText, portion === p && styles.portionTextActive]}>
                                        {p.charAt(0).toUpperCase() + p.slice(1)}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                        <View style={{ marginTop: 32, padding: 20, backgroundColor: '#F8FAFC', borderRadius: 20, borderStyle: 'dashed', borderWidth: 1, borderColor: '#CBD5E1' }}>
                            <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '800', textTransform: 'uppercase', marginBottom: 12 }}>Rappel :</Text>
                            <Text style={{ fontSize: 14, color: '#475569', fontWeight: '600', lineHeight: 22 }}>
                                Une portion "grande" ou "très grande" augmente significativement la charge glycémique, même pour un repas équilibré.
                            </Text>
                        </View>
                    </StepLayout>
                );
            case 3:
                return (
                    <StepLayout title="3️⃣ Boissons" subtitle={`Quelle boisson as-tu prise ${mealType === 'petit-déjeuner' ? 'ce matin' : 'pendant le repas'} ?`}>
                        <OptionCard
                            label="Eau"
                            desc="CG 0 | Stabilisateur"
                            selected={boisson === 'eau'}
                            onPress={() => setBoisson('eau')}
                            icon="water-outline"
                            iconColor="#3B82F6"
                        />
                        <OptionCard
                            label="Thé / Café sans sucre"
                            desc="CG 0 | Pas d'impact"
                            selected={boisson === 'thé/café sans sucre'}
                            onPress={() => setBoisson('thé/café sans sucre')}
                            icon="cafe-outline"
                            iconColor="#92400E"
                        />
                        <OptionCard
                            label="Jus naturel sucré"
                            desc="Bissap, gingembre, ananas... CG 15-18"
                            selected={boisson === 'jus naturel'}
                            onPress={() => setBoisson('jus naturel')}
                            icon="color-filter-outline"
                            iconColor="#F97316"
                        />
                        <OptionCard
                            label="Soda 33cl"
                            desc="CG 20 | Charge élevée"
                            selected={boisson === 'soda 33cl'}
                            onPress={() => setBoisson('soda 33cl')}
                            icon="wine-outline"
                            iconColor="#EF4444"
                        />
                        <OptionCard
                            label="Soda 50cl"
                            desc="CG 25 | Charge très élevée"
                            selected={boisson === 'soda 50cl'}
                            onPress={() => setBoisson('soda 50cl')}
                            icon="disc-outline"
                            iconColor="#B91C1C"
                        />
                    </StepLayout>
                );
            case 4:
                return (
                    <StepLayout title="4️⃣ Activité après repas" subtitle={`Qu'as-tu fait après ton ${mealType} ?`}>
                        <OptionCard
                            label="Marche 15–20 min"
                            desc="Réduction CG : -20 %"
                            selected={activite === 'marche 15-20 min'}
                            onPress={() => setActivite('marche 15-20 min')}
                            icon="walk-outline"
                            iconColor="#10B981"
                        />
                        <OptionCard
                            label="Activité modérée 30 min"
                            desc="Ménage, escaliers... Réduction : -30%"
                            selected={activite === 'activité modérée 30 min'}
                            onPress={() => setActivite('activité modérée 30 min')}
                            icon="fitness-outline"
                            iconColor="#059669"
                        />
                        <OptionCard
                            label="Repos"
                            desc="Sieste, bureau, canapé (Impact neutre)"
                            selected={activite === 'repos'}
                            onPress={() => setActivite('repos')}
                            icon="bed-outline"
                            iconColor="#94A3B8"
                        />
                    </StepLayout>
                );
            case 5:
                return (
                    <StepLayout title="5️⃣ Heure du repas" subtitle="À quelle heure as-tu mangé ?">
                        {mealType === 'petit-déjeuner' ? (
                            <>
                                <OptionCard
                                    label="Avant 8h"
                                    desc="Score : +0 point"
                                    selected={heure === '<8h'}
                                    onPress={() => setHeure('<8h')}
                                    icon="time-outline"
                                    iconColor="#10B981"
                                />
                                <OptionCard
                                    label="Entre 8h et 10h"
                                    desc="Score : +1 point"
                                    selected={heure === '8-10h'}
                                    onPress={() => setHeure('8-10h')}
                                    icon="time-outline"
                                    iconColor="#F59E0B"
                                />
                                <OptionCard
                                    label="Après 10h"
                                    desc="Score : +2 points"
                                    selected={heure === '>10h'}
                                    onPress={() => setHeure('>10h')}
                                    icon="time-outline"
                                    iconColor="#EF4444"
                                />
                            </>
                        ) : mealType === 'déjeuner' ? (
                            <>
                                <OptionCard
                                    label="Avant 13h"
                                    selected={heure === '<13h'}
                                    onPress={() => setHeure('<13h')}
                                    icon="time-outline"
                                    iconColor="#10B981"
                                />
                                <OptionCard
                                    label="Entre 13h et 15h"
                                    selected={heure === '13-15h'}
                                    onPress={() => setHeure('13-15h')}
                                    icon="time-outline"
                                    iconColor="#F59E0B"
                                />
                                <OptionCard
                                    label="Après 15h"
                                    selected={heure === '>15h'}
                                    onPress={() => setHeure('>15h')}
                                    icon="time-outline"
                                    iconColor="#EF4444"
                                />
                            </>
                        ) : (
                            <>
                                <OptionCard
                                    label="Avant 19h"
                                    selected={heure === '<19h'}
                                    onPress={() => setHeure('<19h')}
                                    icon="time-outline"
                                    iconColor="#10B981"
                                />
                                <OptionCard
                                    label="Entre 19h et 21h"
                                    selected={heure === '19-21h'}
                                    onPress={() => setHeure('19-21h')}
                                    icon="time-outline"
                                    iconColor="#F59E0B"
                                />
                                <OptionCard
                                    label="Après 21h"
                                    selected={heure === '>21h'}
                                    onPress={() => setHeure('>21h')}
                                    icon="time-outline"
                                    iconColor="#EF4444"
                                />
                            </>
                        )}
                    </StepLayout>
                );
            case 6:
                return (
                    <ScrollView contentContainerStyle={styles.resultContainer}>
                        <View style={styles.resultHeader}>
                            <Text style={styles.title}>6️⃣ Résultat instantané</Text>
                        </View>

                        <View style={[styles.scoreCard, { shadowColor: result?.statutColor }]}>
                            <View style={[styles.scoreCircle, { borderColor: result?.statutColor }]}>
                                <Text style={[styles.scoreVal, { color: result?.statutColor }]}>{result?.score_sante}</Text>
                                <Text style={styles.scoreLab}>Qualité Nutri</Text>
                            </View>

                            <View style={[styles.badge, { backgroundColor: result?.statutColor + '20' }]}>
                                <Text style={[styles.badgeText, { color: result?.statutColor }]}>{result?.statut.toUpperCase()}</Text>
                            </View>

                            <View style={styles.statsRow}>
                                <View style={styles.statBox}>
                                    <Text style={styles.statLabel}>Charge Glycémique</Text>
                                    <Text style={styles.statValue}>{result?.cg_totale}</Text>
                                </View>
                                <View style={styles.statBox}>
                                    <Text style={styles.statLabel}>Projection HbA1c</Text>
                                    <Text style={[styles.statValue, { color: result?.statutColor }]}>{result?.impact_hba1c}</Text>
                                </View>
                            </View>
                        </View>

                        {/* Peak Prediction Card */}
                        <View style={styles.predictionCard}>
                            <View style={styles.predictionHeader}>
                                <Text style={styles.predictionTitle}>PRÉDICTION DU PIC</Text>
                                <View style={[styles.picBadge, { backgroundColor: result?.pic_status === 'excellent' ? '#10B981' : result?.pic_status === 'acceptable' ? '#F59E0B' : '#EF4444' }]}>
                                    <Text style={styles.picBadgeText}>{result?.pic_label?.toUpperCase()}</Text>
                                </View>
                            </View>
                            <View style={styles.predictionBody}>
                                <Text style={styles.predictionValue}>{result?.prediction_pic} <Text style={styles.predictionUnit}>g/L</Text></Text>
                                <Text style={styles.predictionDesc}>Valeur estimée 1h30 après le repas</Text>
                            </View>
                        </View>


                        <Pressable style={styles.finalBtn} onPress={handleFinalSave}>
                            <Text style={styles.finalBtnText}>Terminer l’évaluation</Text>
                        </Pressable>
                    </ScrollView>
                );
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={false}>
            <SafeAreaView style={styles.container}>
                <View style={styles.navBar}>
                    {step > 1 && !isLastStep && (
                        <Pressable onPress={handlePrev} style={styles.navBtn}>
                            <Ionicons name="arrow-back" size={24} color="#64748B" />
                        </Pressable>
                    )}
                    <View style={styles.progressContainer}>
                        <View style={[styles.progressBar, { width: `${(step / 6) * 100}%` }]} />
                    </View>
                    <Pressable onPress={onClose} style={styles.navBtn}>
                        <Ionicons name="close" size={24} color="#64748B" />
                    </Pressable>
                </View>

                {renderStep()}

                {!isLastStep && (
                    <View style={styles.footer}>
                        <Pressable
                            style={[styles.nextBtn, !canGoNext(step, { repas, boisson, activite, heure, mealType }) && styles.nextBtnDisabled]}
                            onPress={handleNext}
                            disabled={!canGoNext(step, { repas, boisson, activite, heure, mealType })}
                        >
                            <Text style={styles.nextBtnText}>Suivant</Text>
                            <Ionicons name="arrow-forward" size={20} color="#FFF" />
                        </Pressable>
                    </View>
                )}
            </SafeAreaView>
        </Modal>
    );
}

const canGoNext = (step: number, state: any) => {
    if (step === 1) return state.repas !== null;
    if (step === 2) return state.mealType === 'petit-déjeuner' ? true : true; // Portions are selectable by default or optional? Actually portion has default 'normale'.
    if (step === 3) return state.boisson !== null;
    if (step === 4) return state.activite !== null;
    if (step === 5) return state.heure !== null;
    return true;
};

const StepLayout = ({ title, subtitle, children }: any) => (
    <ScrollView contentContainerStyle={styles.stepContainer}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.optionsList}>
            {children}
        </View>
    </ScrollView>
);

const OptionCard = ({ label, desc, selected, onPress, icon, iconColor }: any) => (
    <Pressable
        style={[styles.optionCard, selected && styles.optionCardActive]}
        onPress={onPress}
    >
        <View style={[styles.iconBox, { backgroundColor: iconColor + '15' }]}>
            <Ionicons name={icon} size={24} color={iconColor} />
        </View>
        <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>{label}</Text>
            {desc && <Text style={styles.optionDesc}>{desc}</Text>}
        </View>
        <Ionicons
            name={selected ? "checkmark-circle" : "ellipse-outline"}
            size={24}
            color={selected ? "#10B981" : "#E2E8F0"}
        />
    </Pressable>
);

import { SafeAreaView } from 'react-native-safe-area-context';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
    navBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFF' },
    progressContainer: { flex: 1, height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, overflow: 'hidden' },
    progressBar: { height: '100%', backgroundColor: '#6366F1' },

    stepContainer: { padding: 24, paddingBottom: 40 },
    title: { fontSize: 26, fontWeight: '900', color: '#0F172A', marginBottom: 12 },
    subtitle: { fontSize: 17, color: '#64748B', fontWeight: '600', marginBottom: 32, lineHeight: 24 },

    optionsList: { gap: 16 },
    optionCard: { flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: '#FFF', borderRadius: 24, borderWidth: 2, borderColor: '#F1F5F9' },
    optionCardActive: { borderColor: '#10B981', backgroundColor: '#F0FDF4' },
    iconBox: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    optionLabel: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    optionLabelActive: { color: '#065F46' },
    optionDesc: { fontSize: 14, color: '#64748B', fontWeight: '600', marginTop: 4, lineHeight: 20 },

    miniLabel: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', marginTop: 24, marginBottom: 12 },
    portionContainer: { flexDirection: 'row', gap: 8 },
    portionBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 14, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#F1F5F9' },
    portionBtnActive: { backgroundColor: '#F0FDF4', borderColor: '#10B981' },
    portionText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
    portionTextActive: { color: '#065F46', fontWeight: '800' },

    footer: { padding: 24, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#6366F1', padding: 18, borderRadius: 20, gap: 8 },
    nextBtnDisabled: { backgroundColor: '#CBD5E1' },
    nextBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },

    // Result Styles
    resultContainer: { padding: 24, paddingBottom: 40 },
    resultHeader: { marginBottom: 24 },
    scoreCard: { backgroundColor: '#FFF', borderRadius: 32, padding: 32, alignItems: 'center', elevation: 10, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, marginBottom: 24 },
    scoreCircle: { width: 140, height: 140, borderRadius: 70, borderWidth: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
    scoreVal: { fontSize: 42, fontWeight: '900' },
    scoreLab: { fontSize: 14, color: '#64748B', fontWeight: '700' },
    badge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, marginBottom: 24 },
    badgeText: { fontWeight: '900', fontSize: 14 },
    statsRow: { flexDirection: 'row', width: '100%', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 24 },
    statBox: { flex: 1, alignItems: 'center' },
    statLabel: { fontSize: 11, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 },
    statValue: { fontSize: 18, fontWeight: '900', color: '#1E293B' },

    tipCard: { backgroundColor: '#EFF6FF', borderRadius: 24, padding: 24, marginBottom: 32 },
    tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    tipTitle: { fontSize: 16, fontWeight: '900', color: '#1E40AF' },
    tipMsg: { fontSize: 14, color: '#1E3A8A', lineHeight: 22, fontWeight: '600' },
    gainBadge: { alignSelf: 'flex-start', backgroundColor: '#DBEAFE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, marginTop: 16 },
    gainText: { color: '#2563EB', fontWeight: '800', fontSize: 12 },

    finalBtn: { backgroundColor: '#0F172A', padding: 20, borderRadius: 20, alignItems: 'center' },
    finalBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },

    // Prediction Card Styles
    predictionCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 24, marginBottom: 24, borderLeftWidth: 6, borderLeftColor: '#6366F1', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    predictionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    predictionTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', letterSpacing: 1 },
    picBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    picBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
    predictionBody: { alignItems: 'flex-start' },
    predictionValue: { fontSize: 32, fontWeight: '900', color: '#1E293B' },
    predictionUnit: { fontSize: 16, color: '#64748B', fontWeight: '700' },
    predictionDesc: { fontSize: 14, color: '#64748B', fontWeight: '600', marginTop: 4 },
});
