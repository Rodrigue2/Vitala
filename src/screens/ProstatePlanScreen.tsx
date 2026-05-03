import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const PLAN_DATA = [
  {
    jour: 1,
    titre: "Hydratation optimale",
    objectif: "Améliorer la fonction urinaire et la santé générale de la prostate",
    actions: ["Boire 1,5–2 L d’eau", "Limiter café, thé et alcool"],
    rappel: "09:00 matin",
    suivi: false
  },
  {
    jour: 2,
    titre: "Alimentation protectrice",
    objectif: "Réduire les risques de problèmes prostatiques",
    actions: ["Ajouter légumes verts et tomates (lycopène)", "Réduire viande rouge et aliments transformés"],
    rappel: "12:00 midi",
    suivi: false
  },
  {
    jour: 3,
    titre: "Activité physique",
    objectif: "Stimuler circulation et équilibre hormonal",
    actions: ["30 minutes de marche, course légère ou sport doux", "Prendre les escaliers au lieu de l’ascenseur"],
    rappel: "17:00 après-midi",
    suivi: false
  },
  {
    jour: 4,
    titre: "Santé urinaire",
    objectif: "Améliorer la vidange de la vessie et réduire la nycturie",
    actions: ["Pratiquer la double miction (uriner, attendre 10s, uriner à nouveau)", "Faire des exercices du plancher pelvien (3 séries de 10)"],
    rappel: "19:00 soir",
    suivi: false
  },
  {
    jour: 5,
    titre: "Sexualité & prostate",
    objectif: "Maintenir un fonctionnement prostatique optimal",
    actions: ["Éjaculation régulière (physiologique)", "Respecter le rythme naturel du corps"],
    rappel: "20:00 soir",
    suivi: false
  },
  {
    jour: 6,
    titre: "Surveillance des symptômes",
    objectif: "Détecter précocement tout signe anormal",
    actions: ["Noter fréquence urination, jet faible, nycturie", "Surveiller sang dans l’urine ou douleurs persistantes"],
    rappel: "21:00 soir",
    suivi: false
  },
  {
    jour: 7,
    titre: "Bilan & plan futur",
    objectif: "Évaluer progrès et décider des actions suivantes",
    actions: ["Vérifier actions des jours précédents (score 0–7)", "Si symptômes persistants → proposer RDV PSA / téléconsultation", "Continuer les modules prévention"],
    rappel: "18:00 soir",
    suivi: false
  }
];

export default function ProstatePlanScreen() {
    const navigation = useNavigation<any>();
    const [planState, setPlanState] = useState<any>([]);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        loadPlanState();
    }, []);

    const loadPlanState = async () => {
        try {
            const saved = await AsyncStorage.getItem('prostate_7day_plan');
            if (saved) {
                setPlanState(JSON.parse(saved));
            } else {
                setPlanState(PLAN_DATA);
            }
        } catch (e) {
            setPlanState(PLAN_DATA);
        }
    };

    useEffect(() => {
        if (planState.length > 0) {
            const completed = planState.filter((d: any) => d.suivi).length;
            setProgress(completed / 7);
            AsyncStorage.setItem('prostate_7day_plan', JSON.stringify(planState));
        }
    }, [planState]);

    const toggleDay = (index: number) => {
        const newState = [...planState];
        newState[index].suivi = !newState[index].suivi;
        setPlanState(newState);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.headerTitle}>Plan 7 jours</Text>
                    <Text style={styles.headerSub}>Prostate Santé</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                <View style={styles.progressCard}>
                    <View style={styles.progressHeader}>
                        <Text style={styles.progressTitle}>Votre Progression</Text>
                        <Text style={styles.progressPercentage}>{Math.round(progress * 100)}%</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
                    </View>
                    <Text style={styles.progressCaption}>{planState.filter((d: any) => d.suivi).length} jours sur 7 complétés</Text>
                </View>

                {planState.map((day: any, idx: number) => (
                    <TouchableOpacity 
                        key={idx}
                        activeOpacity={0.8}
                        onPress={() => toggleDay(idx)}
                        style={[styles.dayCard, day.suivi && styles.dayCardCompleted]}
                    >
                        <View style={styles.dayHeader}>
                            <View style={[styles.dayBadge, day.suivi && styles.dayBadgeCompleted]}>
                                <Text style={styles.dayBadgeText}>JOUR {day.jour}</Text>
                            </View>
                            {day.suivi && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                        </View>
                        
                        <Text style={styles.dayTitle}>{day.titre}</Text>
                        <Text style={styles.dayObjective}>{day.objectif}</Text>
                        
                        <View style={styles.divider} />
                        
                        <View style={styles.actionsList}>
                            {day.actions.map((action: string, aidx: number) => (
                                <View key={aidx} style={styles.actionItem}>
                                    <View style={[styles.bullet, day.suivi && styles.bulletCompleted]} />
                                    <Text style={styles.actionText}>{action}</Text>
                                </View>
                            ))}
                        </View>

                        <View style={styles.dayFooter}>
                            <View style={styles.reminderBox}>
                                <Ionicons name="notifications-outline" size={16} color="#64748B" />
                                <Text style={styles.reminderText}>{day.rappel}</Text>
                            </View>
                            {day.jour === 7 && (
                                <TouchableOpacity 
                                    style={styles.rdvBtn}
                                    onPress={() => navigation.navigate('ConsultationCategorie', { category: 'urologie' })}
                                >
                                    <Text style={styles.rdvBtnText}>Planifier RDV</Text>
                                    <Ionicons name="calendar-outline" size={14} color="#fff" />
                                </TouchableOpacity>
                            )}
                        </View>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B', fontWeight: '600' },
    
    progressCard: { margin: 20, backgroundColor: '#fff', padding: 20, borderRadius: 24, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10 },
    progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    progressTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    progressPercentage: { fontSize: 18, fontWeight: '900', color: '#3B82F6' },
    progressBarBg: { height: 10, backgroundColor: '#EFF6FF', borderRadius: 5, overflow: 'hidden' },
    progressBarFill: { height: '100%', backgroundColor: '#3B82F6', borderRadius: 5 },
    progressCaption: { fontSize: 13, color: '#64748B', marginTop: 10, fontWeight: '600' },
    
    dayCard: { marginHorizontal: 20, marginBottom: 16, backgroundColor: '#fff', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F1F5F9', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8 },
    dayCardCompleted: { borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' },
    dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    dayBadge: { backgroundColor: '#3B82F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    dayBadgeCompleted: { backgroundColor: '#10B981' },
    dayBadgeText: { color: '#fff', fontSize: 11, fontWeight: '900' },
    dayTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
    dayObjective: { fontSize: 13, color: '#64748B', lineHeight: 18, marginBottom: 12 },
    divider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 12 },
    actionsList: { gap: 8, marginBottom: 16 },
    actionItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3B82F6' },
    bulletCompleted: { backgroundColor: '#10B981' },
    actionText: { fontSize: 14, color: '#475569', fontWeight: '600', flex: 1 },
    dayFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    reminderBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    reminderText: { fontSize: 12, color: '#64748B', fontWeight: '700' },
    rdvBtn: { backgroundColor: '#F43F5E', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
    rdvBtnText: { color: '#fff', fontSize: 11, fontWeight: '800' }
});
