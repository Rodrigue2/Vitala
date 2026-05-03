import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

type DiabeteProfile = 'none' | 'prediabete' | 't1d' | 't2d' | 'gestational';

type Advice = {
    title: string;
    text: string;
    icon: any;
    colors: [string, string];
    textColor: string;
};

interface Props {
    profile: DiabeteProfile;
    lastValue?: number;
    lastMoment?: string;
}

const getAdvice = (profile: DiabeteProfile, value?: number, moment?: string): Advice => {
    // 1. Contextual Advice (Based on last reading)
    if (value !== undefined) {
        // Critical alerts (Emergency)
        if (value < 0.60 || value > 3.00) {
            return {
                title: "Alerte Critique 🚨",
                text: value < 0.60 ? "Hypoglycémie sévère. Ressucrez-vous immédiatement !" : "Hyperglycémie sévère. Consultez un médecin en urgence.",
                icon: "alert-circle",
                colors: ['#FEF2F2', '#FEE2E2'],
                textColor: '#B91C1C'
            };
        }

        // Prevention Profile Specific Context
        if (profile === 'none') {
            const isPostMeal = moment?.includes('apres_repas');

            if (isPostMeal) {
                if (value >= 2.00) {
                    return {
                        title: "Suspicion de Diabète 🔴",
                        text: "Votre taux après repas est très élevé. Veuillez consulter un médecin pour un test de confirmation et un bilan complet.",
                        icon: "warning",
                        colors: ['#FEF2F2', '#FEE2E2'],
                        textColor: '#B91C1C'
                    };
                }
                if (value >= 1.40) {
                    return {
                        title: "Alerte : Pic de Glycémie ⚠️",
                        text: "Votre taux dépasse la norme après repas (1.40 g/L). Pensez à marcher 15 min après manger pour aider votre corps.",
                        icon: "alert",
                        colors: ['#FFFBEB', '#FEF3C7'],
                        textColor: '#B45309'
                    };
                }
                return {
                    title: "Excellente Réponse ✅",
                    text: "Votre corps gère parfaitement le sucre après ce repas. Votre santé métabolique est excellente !",
                    icon: "checkmark-circle",
                    colors: ['#F0FDF4', '#DCFCE7'],
                    textColor: '#15803D'
                };
            } else {
                // Fasting / Other
                if (value >= 1.26) {
                    return {
                        title: "Suspicion de Diabète 🔴",
                        text: "Votre taux est très élevé pour un état à jeun. Veuillez consulter un médecin pour un test de confirmation.",
                        icon: "warning",
                        colors: ['#FEF2F2', '#FEE2E2'],
                        textColor: '#B91C1C'
                    };
                }
                if (value >= 1.10) {
                    return {
                        title: "Alerte : Prédiabète ? ⚠️",
                        text: "Ce taux à jeun indique un risque potentiel. Confirmez demain matin et privilégiez une alimentation riche en fibres.",
                        icon: "alert",
                        colors: ['#FFFBEB', '#FEF3C7'],
                        textColor: '#B45309'
                    };
                }
                if (value >= 0.70 && value < 1.10) {
                    return {
                        title: "Glycémie Excellente ✅",
                        text: "Votre taux à jeun est parfait. Continuez vos bonnes habitudes pour maintenir votre santé !",
                        icon: "checkmark-circle",
                        colors: ['#F0FDF4', '#DCFCE7'],
                        textColor: '#15803D'
                    };
                }
            }
        }

        /* 
        if (value < 0.70) {
            return {
                title: "Hypoglycémie détectée",
                text: "Appliquez la règle des 15 : prenez 15g de sucre (3 morceaux ou 1 jus), attendez 15 min, et recontrôlez.",
                icon: "warning",
                colors: ['#FEF2F2', '#FEE2E2'],
                textColor: '#DC2626'
            };
        }
        */
        if (value > 2.50) {
            return {
                title: "Hyperglycémie importante",
                text: "Hydratez-vous abondamment. Si vous avez des douleurs abdominales ou nausées, consultez rapidement.",
                icon: "water",
                colors: ['#FFF7ED', '#FFEDD5'],
                textColor: '#C2410C'
            };
        }
        if (value > 1.80 && profile !== 'none') {
            return {
                title: "Pic de glycémie",
                text: "Une marche de 15-20 min maintenant peut aider à faire redescendre votre taux rapidement.",
                icon: "walk",
                colors: ['#F0FDFA', '#CCFBF1'],
                textColor: '#0F766E'
            };
        }
    }

    // 2. Profile Specific Advice (General)
    switch (profile) {
        case 'gestational':
            return {
                title: "Diabète Gestationnel",
                text: "Fractionnez vos repas : 3 repas légers et 3 collations pour éviter les pics après manger.",
                icon: "nutrition",
                colors: ['#FDF2F8', '#FCE7F3'],
                textColor: '#BE185D'
            };
        case 'prediabete':
            return {
                title: "Objectif Rémission",
                text: "Perdre 5 à 7% de votre poids actuel peut suffire à retarder ou éviter le diabète de type 2.",
                icon: "fitness",
                colors: ['#ECFEFF', '#CFFAFE'],
                textColor: '#0891B2'
            };
        case 't1d':
        case 't2d':
            return {
                title: "Soins des pieds",
                text: "Examinez vos pieds chaque soir. Une petite blessure non sentie peut s'aggraver rapidement.",
                icon: "body",
                colors: ['#F0FDF4', '#DCFCE7'],
                textColor: '#15803D'
            };
        case 'none':
        default:
            return {
                title: "Prévention Active",
                text: "L'activité physique augmente la sensibilité à l'insuline. Visez 30 min de marche rapide par jour.",
                icon: "flash",
                colors: ['#F8FAFC', '#F1F5F9'],
                textColor: '#475569'
            };
    }
};

export default function DiabetesEducationCard({ profile, lastValue, lastMoment }: Props) {
    const advice = getAdvice(profile, lastValue, lastMoment);
    const navigation = useNavigation<any>();

    const showRDV = advice.title.includes("Prédiabète") || 
                   advice.title.includes("Suspicion de Diabète") || 
                   advice.title.includes("Alerte Critique") ||
                   advice.title.includes("Hyperglycémie importante");

    const isNonDiabeticAlert = profile === 'none' && lastValue !== undefined && lastValue >= 1.1;

    return (
        <LinearGradient
            colors={advice.colors}
            style={styles.container}
        >
            <View style={styles.header}>
                <Ionicons name={advice.icon} size={24} color={advice.textColor} />
                <Text style={[styles.title, { color: advice.textColor }]}>{advice.title}</Text>
            </View>

            {!isNonDiabeticAlert && showRDV && (
                <TouchableOpacity
                    style={[styles.rdvBtn, { backgroundColor: advice.textColor }]}
                    onPress={() => navigation.navigate('ConsultationCategorie', { category: 'diabetologue' })}
                >
                    <Text style={styles.rdvBtnText}>Prendre RDV</Text>
                    <Ionicons name="calendar-outline" size={18} color="#FFF" />
                </TouchableOpacity>
            )}

            {isNonDiabeticAlert && lastValue >= 1.1 && lastValue <= 2.0 && (
                <View style={{ gap: 10, marginBottom: 12 }}>
                    <TouchableOpacity
                        style={[styles.rdvBtn, { backgroundColor: 'transparent', borderWidth: 2, borderColor: advice.textColor, marginBottom: 0, elevation: 0, shadowOpacity: 0 }]}
                        onPress={() => navigation.navigate('EquilibreDashboard')}
                    >
                        <Text style={[styles.rdvBtnText, { color: advice.textColor }]}>Retour à l'équilibre</Text>
                        <Ionicons name="fitness" size={18} color={advice.textColor} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.rdvBtn, { backgroundColor: advice.textColor, marginBottom: 0 }]}
                        onPress={() => navigation.navigate('ConsultationCategorie', { category: 'diabetologue' })}
                    >
                        <Text style={styles.rdvBtnText}>Téléconsultation</Text>
                        <Ionicons name="videocam-outline" size={18} color="#FFF" />
                    </TouchableOpacity>
                </View>
            )}

            {isNonDiabeticAlert && lastValue > 2.0 && (
                <View style={{ gap: 10, marginBottom: 12 }}>
                    <TouchableOpacity
                        style={[styles.rdvBtn, { backgroundColor: advice.textColor, marginBottom: 0 }]}
                        onPress={() => navigation.navigate('ConsultationCategorie', { category: 'diabetologue' })}
                    >
                        <Text style={styles.rdvBtnText}>Téléconsultation</Text>
                        <Ionicons name="videocam-outline" size={18} color="#FFF" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.rdvBtn, { backgroundColor: 'transparent', borderWidth: 2, borderColor: advice.textColor, marginBottom: 0, elevation: 0, shadowOpacity: 0 }]}
                        onPress={() => navigation.navigate('ConsultationCategorie', { category: 'diabetologue' })}
                    >
                        <Text style={[styles.rdvBtnText, { color: advice.textColor }]}>RDV en clinique</Text>
                        <Ionicons name="business" size={18} color={advice.textColor} />
                    </TouchableOpacity>
                </View>
            )}

            <Text style={[styles.text, { color: advice.textColor }]}>
                {advice.text}
            </Text>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 24,
        marginTop: 24,
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 8,
    },
    title: {
        fontSize: 16,
        fontWeight: '800',
    },
    text: {
        fontSize: 14,
        fontWeight: '500',
        lineHeight: 22,
        opacity: 0.9,
    },
    rdvBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 14,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3
    },
    rdvBtnText: {
        color: '#FFF',
        fontSize: 15,
        fontWeight: '900',
    }
});
