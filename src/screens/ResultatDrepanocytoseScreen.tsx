import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ScrollView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { evaluateHBRisk } from '../services/database';

const { width } = Dimensions.get('window');

export default function ResultatDrepanocytoseScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();

    // Récupération des paramètres passés par la navigation
    const { monType, partenaireType, monNom, partenaireNom } = route.params || {};

    const resultat = useMemo(() => {
        if (!monType || !partenaireType) return "Données incomplètes";
        return evaluateHBRisk(monType, partenaireType);
    }, [monType, partenaireType]);

    // Détermination dynamique du niveau d'alerte selon les mots-clés de l'évaluation
    const alertLevel = useMemo(() => {
        const text = resultat.toLowerCase();
        if (text.includes('obligatoire') || text.includes('assurée') || text.includes('très élevé') || text.includes('haut risque') || text.includes('indispensable')) {
            return 'danger';
        }
        if (text.includes('recommandé') || text.includes('conseillée') || text.includes('moyen')) {
            return 'warning';
        }
        return 'safe';
    }, [resultat]);

    const getAlertColor = () => {
        switch (alertLevel) {
            case 'danger': return ['#EF4444', '#B91C1C'];
            case 'warning': return ['#F59E0B', '#B45309'];
            default: return ['#10B981', '#047857'];
        }
    };

    const getAlertIcon = () => {
        switch (alertLevel) {
            case 'danger': return 'warning';
            case 'warning': return 'alert-circle';
            default: return 'checkmark-circle';
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar style="dark" />
            {/* Header simple */}
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </Pressable>
                <Text style={styles.headerTitle}>Compatibilité Génétique</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Comparatif Visuel */}
                <View style={styles.compareContainer}>
                    <View style={styles.profileCard}>
                        <Text style={styles.profileLabel}>Patient 1</Text>
                        <Text style={styles.profileType} numberOfLines={1}>{monNom || 'Vous'}</Text>
                        <Text style={styles.profileSub}>Électrophorèse HB</Text>
                    </View>

                    <View style={styles.compareIcon}>
                        <Ionicons name="git-compare" size={24} color="#CBD5E1" />
                    </View>

                    <View style={styles.profileCard}>
                        <Text style={styles.profileLabel}>Patient 2</Text>
                        <Text style={styles.profileType} numberOfLines={1}>{partenaireNom || 'Partenaire'}</Text>
                        <Text style={styles.profileSub}>Électrophorèse HB</Text>
                    </View>
                </View>

                {/* Résultat Principal */}
                <LinearGradient
                    colors={getAlertColor() as [string, string]}
                    style={styles.resultCard}
                >
                    <View style={styles.resultHeader}>
                        <Ionicons name={getAlertIcon()} size={28} color="#FFF" />
                        <Text style={styles.resultTitle}>
                            {alertLevel === 'danger' ? 'Risque Élevé' :
                                alertLevel === 'warning' ? 'Attention Requise' : 'Risque Faible / Nul'}
                        </Text>
                    </View>
                    <View style={styles.resultBody}>
                        <Text style={styles.resultText}>
                            {resultat}
                        </Text>
                    </View>
                </LinearGradient>

                {/* Explication technique */}
                <View style={styles.infoSection}>
                    <Text style={styles.infoTitle}>Que signifie ce résultat ?</Text>
                    <Text style={styles.infoText}>
                        La drépanocytose est une maladie génétique liée à l'hémoglobine.
                        Le cumul des allèles (S ou C) des deux parents détermine le pourcentage
                        de chance que l'enfant naisse porteur sain ou malade.
                    </Text>
                    {alertLevel !== 'safe' && (
                        <View style={styles.actionBox}>
                            <Ionicons name="medical" size={20} color="#039790" />
                            <Text style={styles.actionText}>
                                Prenez rendez-vous avec un conseiller génétique ou un hématologue pour discuter de ces probabilités.
                            </Text>
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9'
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center'
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
        flex: 1,
        textAlign: 'center',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    compareContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    profileCard: {
        flex: 1,
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    profileLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 10,
    },
    profileType: {
        fontSize: 18,
        fontWeight: '900',
        color: '#039790',
        marginBottom: 5,
        textAlign: 'center'
    },
    profileSub: {
        fontSize: 12,
        color: '#94A3B8',
        textAlign: 'center'
    },
    compareIcon: {
        width: 40,
        alignItems: 'center',
    },
    resultCard: {
        borderRadius: 24,
        padding: 24,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 15,
        elevation: 6,
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        gap: 12,
    },
    resultTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#FFF',
    },
    resultBody: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        padding: 16,
        borderRadius: 16,
    },
    resultText: {
        fontSize: 16,
        color: '#FFF',
        lineHeight: 24,
        fontWeight: '500',
    },
    infoSection: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
    },
    infoTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 10,
    },
    infoText: {
        fontSize: 14,
        color: '#475569',
        lineHeight: 22,
        marginBottom: 16,
    },
    actionBox: {
        flexDirection: 'row',
        backgroundColor: '#F0FDF4',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#DCFCE7',
        alignItems: 'flex-start',
        gap: 12,
    },
    actionText: {
        flex: 1,
        fontSize: 13,
        color: '#166534',
        fontWeight: '500',
        lineHeight: 20,
    }
});
