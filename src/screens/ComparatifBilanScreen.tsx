import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BilansService, BilanPhysique, BILAN_SECTIONS } from '../services/BilansService';
import { RootStackParamList } from '../navigation/types';
import Constants from 'expo-constants';

type ComparatifRouteProp = RouteProp<RootStackParamList, 'ComparatifBilanScreen'>;

export default function ComparatifBilanScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<ComparatifRouteProp>();

    const [loading, setLoading] = useState(true);
    const [currentBilan, setCurrentBilan] = useState<BilanPhysique | null>(null);
    const [previousBilan, setPreviousBilan] = useState<BilanPhysique | null>(null);
    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const allBilans = await BilansService.getAllBilans();
            // Find current
            const current = allBilans.find(b => b.id === route.params.bilanId);
            if (!current) {
                Alert.alert('Erreur', 'Bilan introuvable.');
                navigation.goBack();
                return;
            }
            setCurrentBilan(current);

            // Find previous (the one right before chronologically)
            const previous = allBilans.find(b =>
                b.id !== current.id && new Date(b.date_bilan) < new Date(current.date_bilan)
            );

            if (previous) {
                setPreviousBilan(previous);
                await generateAIComparison(current, previous);
            } else {
                setAiAnalysis("Aucun bilan précédent disponible pour effectuer une comparaison.");
            }

        } catch (error) {
            console.error("Error loading bilans for comparison", error);
            Alert.alert('Erreur', 'Impossible de charger les données pour la comparaison.');
        } finally {
            setLoading(false);
        }
    };

    const generateAIComparison = async (current: BilanPhysique, previous: BilanPhysique) => {
        const GROQ_KEY: string =
            (Constants.expoConfig?.extra?.groqApiKey as string) ||
            (process.env.GROQ_API_KEY as string) ||
            '';

        if (!GROQ_KEY) {
            setAiAnalysis("L'analyse IA est momentanément indisponible (Clé manquante). Vous pouvez quand même comparer les valeurs ci-dessous.");
            return;
        }

        try {
            // Only extract non-null fields to save tokens
            const cleanObj = (obj: any) => Object.fromEntries(Object.entries(obj).filter(([_, v]) => v != null && v !== ''));

            const prompt = `Tu es un expert médical (Dr. Esdras) spécialisé en prévention santé. 
Analyse l'évolution entre ce bilan précédent et ce bilan actuel. 
Rédige un commentaire concis et chaleureux (3-4 phrases maximum) adressé au patient.
Mentionne spécifiquement les paramètres qui s'améliorent et ceux qui se dégradent (ex: Glycémie, Cholestérol, Tension).
Termine par un appel à l'action très court l'encourageant à consulter les plans de prévention pour stabiliser sa santé.

Bilan Précédent (Date: ${previous.date_bilan}):
${JSON.stringify(cleanObj(previous))}

Bilan Actuel (Date: ${current.date_bilan}):
${JSON.stringify(cleanObj(current))}`;

            const payload = {
                model: 'llama3-8b-8192', // Fast model for text
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 300
            };

            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${GROQ_KEY}`,
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error('Groq API Error');

            const data = await response.json();
            setAiAnalysis(data.choices?.[0]?.message?.content || "Analyse indisponible.");
        } catch (e) {
            console.warn("Comparison AI unavailable (Groq API):", e);
            setAiAnalysis("L'analyse automatique est momentanément indisponible. Vous pouvez quand même comparer les valeurs ci-dessous.");
        }
    };

    const navigateToPrevention = () => {
        navigation.navigate('PreventionHome');
    };

    if (loading) {
        return (
            <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#039790" />
                <Text style={{ marginTop: 16, color: '#64748B' }}>Analyse comparative en cours...</Text>
            </View>
        );
    }

    if (!currentBilan) return null;

    return (
        <View style={s.container}>
            <SafeAreaView style={{ flex: 1 }}>
                {/* Header */}
                <View style={s.headerRow}>
                    <Pressable onPress={() => navigation.goBack()} style={s.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={s.headerTitle}>Comparatif Bilan</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

                    {/* Insights Card */}
                    <LinearGradient
                        colors={['#0F766E', '#0D9488']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={s.insightCard}
                    >
                        <View style={s.insightHeader}>
                            <Ionicons name="analytics" size={24} color="#CCFBF1" />
                            <Text style={s.insightTitle}>Analyse Dr. Esdras</Text>
                        </View>

                        {aiAnalysis ? (
                            <Text style={s.insightText}>{aiAnalysis}</Text>
                        ) : (
                            <ActivityIndicator color="#CCFBF1" style={{ alignSelf: 'flex-start' }} />
                        )}

                        <Pressable style={s.ctaBtn} onPress={navigateToPrevention}>
                            <Text style={s.ctaBtnText}>Accéder à la Prévention</Text>
                            <Ionicons name="arrow-forward" size={16} color="#0F766E" />
                        </Pressable>
                    </LinearGradient>

                    {/* Table Header */}
                    <View style={s.tableHeader}>
                        <View style={{ flex: 2 }}><Text style={s.tableColHeader}>Paramètre</Text></View>
                        <View style={{ flex: 1, alignItems: 'center' }}>
                            <Text style={s.tableColDate}>Précédent</Text>
                            <Text style={s.tableColSub}>{previousBilan ? new Date(previousBilan.date_bilan).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : '-'}</Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'center' }}>
                            <Text style={s.tableColDate}>Actuel</Text>
                            <Text style={[s.tableColSub, { color: '#039790' }]}>{new Date(currentBilan.date_bilan).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</Text>
                        </View>
                    </View>

                    {/* Comparison Rows */}
                    {!previousBilan ? (
                        <View style={s.emptyBox}>
                            <Ionicons name="document-text-outline" size={32} color="#CBD5E1" />
                            <Text style={s.emptyText}>Il vous faut au moins deux bilans pour voir l'évolution détaillée paramètre par paramètre.</Text>
                        </View>
                    ) : (
                        BILAN_SECTIONS.map((section) => {
                            // Only show rows where at least one bilan has data
                            const relevantFields = section.fields.filter(f => {
                                const valC = currentBilan[f.key as keyof BilanPhysique];
                                const valP = previousBilan[f.key as keyof BilanPhysique];
                                return (valC != null && valC !== '') || (valP != null && valP !== '');
                            });

                            if (relevantFields.length === 0) return null;

                            return (
                                <View key={section.key} style={s.sectionBlock}>
                                    <Text style={s.sectionLabel}>{section.emoji} {section.title}</Text>

                                    {relevantFields.map(f => {
                                        const valCurrent = currentBilan[f.key as keyof BilanPhysique] as string;
                                        const valPrev = previousBilan[f.key as keyof BilanPhysique] as string;

                                        // Simple heuristic for UI trend (green if went down, red if up? It's complex medically, so we just show arrows)
                                        const cNum = parseFloat(valCurrent);
                                        const pNum = parseFloat(valPrev);

                                        let trendIcon = null;
                                        let trendColor = '#64748B';

                                        if (!isNaN(cNum) && !isNaN(pNum)) {
                                            if (cNum > pNum) {
                                                trendIcon = 'arrow-up';
                                                trendColor = '#EF4444'; // Red (often bad)
                                            } else if (cNum < pNum) {
                                                trendIcon = 'arrow-down';
                                                trendColor = '#10B981'; // Green (often good)
                                            } else {
                                                trendIcon = 'remove';
                                            }
                                        }

                                        return (
                                            <View key={f.key as string} style={s.row}>
                                                <View style={{ flex: 2 }}>
                                                    <Text style={s.rowLbl}>{f.label}</Text>
                                                    <Text style={s.rowUnit}>{f.unit || ''}</Text>
                                                </View>
                                                <View style={{ flex: 1, alignItems: 'center' }}>
                                                    <Text style={s.rowValOld}>{valPrev || '-'}</Text>
                                                </View>
                                                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                                    <Text style={s.rowValNew}>{valCurrent || '-'}</Text>
                                                    {trendIcon && <Ionicons name={trendIcon as any} size={12} color={trendColor} />}
                                                </View>
                                            </View>
                                        );
                                    })}
                                </View>
                            );
                        })
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

    insightCard: {
        borderRadius: 20,
        padding: 20,
        marginBottom: 24,
        shadowColor: '#0F766E', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 8,
    },
    insightHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
    insightTitle: { color: '#CCFBF1', fontSize: 18, fontWeight: '800' },
    insightText: { color: '#FFF', fontSize: 15, lineHeight: 24, marginBottom: 20 },

    ctaBtn: { backgroundColor: '#CCFBF1', flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, gap: 8 },
    ctaBtnText: { color: '#0F766E', fontWeight: '800', fontSize: 14 },

    tableHeader: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFF', borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    tableColHeader: { fontSize: 13, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' },
    tableColDate: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
    tableColSub: { fontSize: 11, color: '#94A3B8', marginTop: 2, fontWeight: '600' },

    sectionBlock: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F1F5F9' },
    sectionLabel: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 12 },

    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
    rowLbl: { fontSize: 14, color: '#334155', fontWeight: '500' },
    rowUnit: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
    rowValOld: { fontSize: 14, color: '#64748B', fontWeight: '600' },
    rowValNew: { fontSize: 15, color: '#039790', fontWeight: '800' },

    emptyBox: { alignItems: 'center', padding: 40, backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
    emptyText: { marginTop: 12, textAlign: 'center', color: '#64748B', lineHeight: 22 },
});
