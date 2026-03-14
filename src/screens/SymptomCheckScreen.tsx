import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const StepHeader = ({ step, totalSteps, title }: { step: number; totalSteps: number; title: string }) => (
    <View style={styles.stepHeader}>
        <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(step / totalSteps) * 100}%` }]} />
        </View>
        <Text style={styles.headerTitle}>{title}</Text>
    </View>
);

export default function SymptomCheckScreen() {
    const navigation = useNavigation<any>();
    const [step, setStep] = useState(1);
    const [symptom, setSymptom] = useState<string | null>(null);
    const [details, setDetails] = useState<string | null>(null);

    // Step 1: Initial Symptom
    const renderStep1 = () => (
        <View style={styles.stepContainer}>
            <StepHeader step={1} totalSteps={3} title="Quel symptôme remarques-tu ?" />

            <View style={styles.grid}>
                {[
                    { key: 'masse', label: 'Masse ou boule', icon: 'ellipse-outline' },
                    { key: 'douleur', label: 'Douleur', icon: 'flash-outline' },
                    { key: 'aspect', label: 'Changement d\'aspect', icon: 'water-outline' },
                    { key: 'autre', label: 'Autre', icon: 'add-outline' },
                ].map((item) => (
                    <Pressable
                        key={item.key}
                        onPress={() => setSymptom(item.key)}
                        style={[
                            styles.optionCard,
                            symptom === item.key && styles.optionCardSelected
                        ]}
                    >
                        <View style={[
                            styles.iconCircle,
                            symptom === item.key ? { backgroundColor: '#fff' } : { backgroundColor: '#FCE7F3' }
                        ]}>
                            <Ionicons
                                name={item.icon as any}
                                size={24}
                                color={symptom === item.key ? '#F43F5E' : '#F43F5E'}
                            />
                        </View>
                        <Text style={[
                            styles.optionLabel,
                            symptom === item.key && styles.optionLabelSelected
                        ]}>{item.label}</Text>
                    </Pressable>
                ))}
            </View>

            <Pressable
                style={[styles.nextBtn, !symptom && styles.disabledBtn]}
                disabled={!symptom}
                onPress={() => setStep(2)}
            >
                <Text style={styles.nextBtnText}>Suivant</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
            </Pressable>
        </View>
    );

    // Step 2: Details (Specific for 'masse' for this demo)
    const renderStep2 = () => (
        <View style={styles.stepContainer}>
            <Pressable onPress={() => setStep(1)} style={styles.backLink}>
                <Ionicons name="arrow-back" size={16} color="#666" />
                <Text style={{ color: '#666' }}>Retour</Text>
            </Pressable>

            <StepHeader step={2} totalSteps={3} title={symptom === 'masse' ? "La masse est-elle mobile ou fixe ?" : "Détails du symptôme"} />

            {symptom === 'masse' ? (
                <View style={styles.verticalList}>
                    {['Mobile (bouge sous le doigt)', 'Fixe / attachée'].map((opt) => (
                        <Pressable
                            key={opt}
                            onPress={() => setDetails(opt)}
                            style={[
                                styles.listOption,
                                details === opt && styles.listOptionSelected
                            ]}
                        >
                            <View style={[
                                styles.radioCircle,
                                details === opt && styles.radioCircleSelected
                            ]}>
                                {details === opt && <View style={styles.radioInner} />}
                            </View>
                            <Text style={[
                                styles.listLabel,
                                details === opt && styles.listLabelSelected
                            ]}>{opt}</Text>
                        </Pressable>
                    ))}
                </View>
            ) : (
                <View style={{ padding: 20 }}>
                    <Text style={styles.placeholderText}>Pour cette démo, le chemin détaillé est implémenté pour "Masse/Boule".</Text>
                    <Pressable onPress={() => setDetails('Autre')} style={[styles.listOption, styles.listOptionSelected, { marginTop: 20 }]}>
                        <Text style={styles.listLabelSelected}>Continuer</Text>
                    </Pressable>
                </View>
            )}

            <Pressable
                style={[styles.nextBtn, !details && styles.disabledBtn]}
                disabled={!details}
                onPress={() => setStep(3)}
            >
                <Text style={styles.nextBtnText}>Voir l'analyse</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
            </Pressable>
        </View>
    );

    // Step 3: Result
    const renderStep3 = () => {
        const isHighRisk = symptom === 'masse' && details === 'Fixe / attachée';

        return (
            <View style={styles.stepContainer}>
                <View style={styles.headerSpacer} />

                <View style={[
                    styles.resultCard,
                    isHighRisk ? { backgroundColor: '#FFF1F2' } : { backgroundColor: '#ECFDF5' }
                ]}>
                    <View style={styles.resultHeader}>
                        <Ionicons
                            name={isHighRisk ? "warning" : "checkmark-circle"}
                            size={48}
                            color={isHighRisk ? "#F43F5E" : "#10B981"}
                        />
                        <Text style={styles.resultTitle}>
                            {isHighRisk ? "Cela mérite un contrôle" : "Rassurant"}
                        </Text>
                    </View>

                    <Text style={styles.resultDesc}>
                        {isHighRisk
                            ? "Vous avez détecté une masse fixe. Bien que cela puisse être bénin, il est recommandé de consulter un médecin pour un examen clinique."
                            : "D'après vos réponses, cela ne semble pas présenter de signes d'alarme immédiats. Continuez de surveiller."
                        }
                    </Text>
                </View>

                {isHighRisk && (
                    <View style={styles.actionContainer}>
                        <Pressable style={styles.actionBtnPrimary}>
                            <Text style={styles.actionBtnText}>Prendre un RDV (7-15j)</Text>
                        </Pressable>

                        <Pressable style={styles.actionBtnSecondary}>
                            <Text style={styles.actionBtnTextSecondary}>Télécharger ordonnance imagerie</Text>
                        </Pressable>
                    </View>
                )}

                <Pressable onPress={() => navigation.navigate('PreventionHome')} style={styles.homeLink}>
                    <Text style={styles.homeLinkText}>Retour à l'accueil Prévention</Text>
                </Pressable>

                {/* Risk Badge at bottom like in design */}
                <View style={[
                    styles.riskBadge,
                    { backgroundColor: isHighRisk ? '#F43F5E' : '#10B981' }
                ]}>
                    <Text style={styles.riskBadgeText}>
                        Risque détecté : {isHighRisk ? 'Élevé' : 'Faible'}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    stepContainer: {
        flex: 1,
        padding: 24,
    },
    stepHeader: {
        marginBottom: 32,
        alignItems: 'center',
    },
    progressBar: {
        width: 60,
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
        marginBottom: 16,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#F43F5E',
        borderRadius: 2,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1F2937',
        textAlign: 'center',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        justifyContent: 'center',
    },
    optionCard: {
        width: (width - 48 - 16) / 2,
        aspectRatio: 1,
        backgroundColor: '#FFF0F5',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    optionCardSelected: {
        backgroundColor: '#F43F5E',
        borderColor: '#F43F5E',
    },
    iconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    optionLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#374151',
        textAlign: 'center',
    },
    optionLabelSelected: {
        color: '#fff',
    },
    nextBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F43F5E',
        paddingVertical: 16,
        borderRadius: 16,
        marginTop: 'auto',
        gap: 8,
    },
    disabledBtn: {
        opacity: 0.5,
    },
    nextBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    backLink: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        gap: 4,
    },
    verticalList: {
        gap: 12,
    },
    listOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#fff',
    },
    listOptionSelected: {
        borderColor: '#F43F5E',
        backgroundColor: '#FFF0F5',
    },
    radioCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#9CA3AF',
        marginRight: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioCircleSelected: {
        borderColor: '#F43F5E',
    },
    radioInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#F43F5E',
    },
    listLabel: {
        fontSize: 18,
        color: '#374151',
        fontWeight: '500',
    },
    listLabelSelected: {
        color: '#F43F5E',
        fontWeight: '700',
    },
    placeholderText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
    },
    headerSpacer: {
        height: 48,
    },
    resultCard: {
        padding: 24,
        borderRadius: 24,
        marginBottom: 32,
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 16,
    },
    resultTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1F2937',
        flex: 1,
    },
    resultDesc: {
        fontSize: 16,
        lineHeight: 24,
        color: '#4B5563',
    },
    actionContainer: {
        gap: 12,
    },
    actionBtnPrimary: {
        backgroundColor: '#F43F5E',
        paddingVertical: 18,
        borderRadius: 16,
        alignItems: 'center',
    },
    actionBtnSecondary: {
        backgroundColor: '#F3F4F6',
        paddingVertical: 18,
        borderRadius: 16,
        alignItems: 'center',
    },
    actionBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    actionBtnTextSecondary: {
        color: '#374151',
        fontSize: 16,
        fontWeight: '700',
    },
    homeLink: {
        marginTop: 24,
        alignItems: 'center',
    },
    homeLinkText: {
        color: '#6B7280',
        fontSize: 14,
        textDecorationLine: 'underline',
    },
    riskBadge: {
        position: 'absolute',
        bottom: 24,
        left: 24,
        right: 24,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    riskBadgeText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
