import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { FraminghamResult } from '../../services/FraminghamService';

interface Props {
    result: FraminghamResult | null;
    missingData: boolean;
    onActivatePlan?: () => void;
}

export default function FraminghamCard({ result, missingData, onActivatePlan }: Props) {
    const navigation = useNavigation<any>();

    if (missingData || !result) {
        return (
            <View style={styles.card}>
                <View style={styles.iconContainer}>
                    <Ionicons name="analytics" size={32} color="#94A3B8" />
                </View>
                <Text style={styles.title}>Score de Framingham</Text>
                <Text style={styles.desc}>
                    Veuillez remplir vos informations (âge, sexe, cholestérol, etc.) pour évaluer votre risque cardiovasculaire dans les 10 prochaines années.
                </Text>
            </View>
        );
    }

    const getColors = () => {
        switch (result.riskLevel) {
            case 'eleve': return ['#FEF2F2', '#FEE2E2', '#EF4444', '#B91C1C'];
            case 'modere': return ['#FFFBEB', '#FEF3C7', '#F59E0B', '#B45309'];
            default: return ['#F0FDF4', '#DCFCE7', '#10B981', '#047857'];
        }
    };

    const [bg1, bg2, iconColor, textColor] = getColors();

    return (
        <LinearGradient colors={[bg1, bg2]} style={[styles.card, { borderColor: iconColor + '30', borderWidth: 1 }]}>
            <View style={styles.header}>
                <View style={[styles.iconContainerBg, { backgroundColor: iconColor + '20' }]}>
                    <Ionicons name="heart-half" size={24} color={iconColor} />
                </View>
                <Text style={[styles.title, { color: textColor }]}>Risque cardiovasculaire dans les 10 prochaines années</Text>
            </View>

            <View style={styles.scoreContainer}>
                <Text style={[styles.scoreValue, { color: iconColor }]}>{result.riskPercent}%</Text>
                <Text style={styles.scoreLevel}>
                    Risque {result.riskLevel.toUpperCase()}
                </Text>
            </View>

            <View style={styles.recsContainer}>
                <Text style={[styles.recsTitle, { color: textColor }]}>Recommandations :</Text>
                {result.recommendations.map((rec, idx) => (
                    <View key={idx} style={styles.recItem}>
                        <Ionicons name="checkmark-circle" size={16} color={iconColor} style={{ marginTop: 2 }} />
                        <Text style={[styles.recText, { color: textColor }]}>{rec}</Text>
                    </View>
                ))}
            </View>

            {(result.riskLevel === 'modere' || result.riskLevel === 'eleve') && (
                <View style={styles.premiumCtaCard}>
                    <LinearGradient
                        colors={[iconColor, iconColor + 'DD']}
                        style={styles.premiumCtaGradient}
                    >
                        <View style={styles.premiumCtaContent}>
                            <View style={styles.premiumCtaIconWrap}>
                                <Ionicons name="sparkles" size={24} color="#FFF" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.premiumCtaTitle}>RETOUR À L'ÉQUILIBRE</Text>
                                <Text style={styles.premiumCtaDesc}>
                                    Prends en mains ta tension artérielle et évite les complications telles que l'AVC en suivant notre programme équilibre
                                </Text>
                            </View>
                        </View>
                        <Pressable 
                            style={styles.premiumCtaBtn}
                            onPress={() => navigation.navigate('EquilibreDashboard')}
                        >
                            <Text style={styles.premiumCtaBtnText}>Lancer le programme</Text>
                            <Ionicons name="arrow-forward" size={18} color={iconColor} />
                        </Pressable>
                    </LinearGradient>
                </View>
            )}



            {/* Follow-up activation removed for moderate/high risk as requested */}
            {/* 
            {result.riskLevel !== 'faible' && (
                <View style={[styles.ctaBox, { backgroundColor: iconColor + '10', borderColor: iconColor + '30' }]}>
                    <Text style={[styles.ctaText, { color: textColor }]}>
                        Activez un plan Vitalia pour un meilleur suivi afin de réduire votre risque.
                    </Text>
                    <Pressable 
                        style={[styles.ctaBtn, { backgroundColor: iconColor }]}
                        onPress={() => onActivatePlan && onActivatePlan()}
                    >
                        <Text style={styles.ctaBtnText}>Activer mon suivi</Text>
                        <Ionicons name="arrow-forward" size={16} color="#fff" />
                    </Pressable>
                </View>
            )}
            */}

        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    card: {
        padding: 24,
        borderRadius: 24,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        marginBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16
    },
    iconContainerBg: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        marginBottom: 20
    },
    title: {
        fontSize: 16,
        fontWeight: '800',
        flex: 1
    },
    desc: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22
    },
    scoreContainer: {
        alignItems: 'center',
        marginBottom: 24,
        backgroundColor: '#fff',
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    scoreValue: {
        fontSize: 48,
        fontWeight: '900',
    },
    scoreLevel: {
        fontSize: 14,
        fontWeight: '800',
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginTop: 4
    },
    recsContainer: {
        width: '100%',
        backgroundColor: 'rgba(255,255,255,0.6)',
        padding: 16,
        borderRadius: 16,
    },
    recsTitle: {
        fontSize: 14,
        fontWeight: '800',
        marginBottom: 12
    },
    recItem: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 8,
        alignItems: 'flex-start'
    },
    recText: {
        fontSize: 13,
        fontWeight: '600',
        flex: 1,
        lineHeight: 20
    },
    ctaBox: {
        width: '100%',
        marginTop: 20,
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderStyle: 'dashed',
        alignItems: 'center',
    },
    ctaText: {
        fontSize: 14,
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 20
    },
    ctaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 14,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
    },
    ctaBtnText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '900'
    },
    premiumCtaCard: {
        width: '100%',
        marginTop: 20,
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
    },
    premiumCtaGradient: {
        padding: 20,
    },
    premiumCtaContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 16,
    },
    premiumCtaIconWrap: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    premiumCtaTitle: {
        fontSize: 12,
        fontWeight: '900',
        color: 'rgba(255,255,255,0.8)',
        letterSpacing: 1.5,
        marginBottom: 4,
    },
    premiumCtaDesc: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFF',
        lineHeight: 20,
    },
    premiumCtaBtn: {
        backgroundColor: '#FFF',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    premiumCtaBtnText: {
        fontSize: 14,
        fontWeight: '900',
    }
});


