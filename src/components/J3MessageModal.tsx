import React, { useMemo, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Pressable, ScrollView } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ProfileV2 } from '../utils/HealthScoreV2';

export function generateJ3Message(p: ProfileV2, score: number, age_delta: number, findrisc: number) {
    const has_hta = p.maladie_perso.includes("hypertension");
    const has_diabete = p.maladie_perso.includes("diabete") || p.maladie_perso.includes("diabète");
    const fam_hta = p.antecedents.includes("hypertension");
    const fam_diabete = p.antecedents.includes("diabete") || p.antecedents.includes("diabète");
    const fam_cardio = p.antecedents.includes("cardiaque");
    
    // Safely calculate BMI, avoid Infinity
    const hauteurM = (p.taille > 0 ? p.taille : 170) / 100;
    const imc = p.poids / (hauteurM ** 2);
    
    const surpoids = imc >= 27;
    const risque_diabete = findrisc >= 7;
    const age_coeur_eleve = age_delta >= 8;
    const non_suivi = p.suivi_pro === "non" || !p.suivi_pro;
    const suivi_regulier = p.suivi_pro === "oui_regulierement";
    
    const actTypeMult = ({ aucune: 0, marche: 30, sport_modere: 45, sport_intense: 60 } as any)[p.activite_type] || 30;
    const min_act = p.activite_jours * actTypeMult;
    const inactif = min_act < 75;

    let parcours = "general";
    if (has_hta && (surpoids || fam_diabete || has_diabete)) parcours = "mixte";
    else if (has_hta) parcours = "hta";
    else if (has_diabete || (surpoids && fam_diabete)) parcours = "diabete";
    else if (fam_hta || fam_cardio || fam_diabete) parcours = "prevention";
    else if (surpoids) parcours = "poids";

    const mesures: string[] = [];
    if (has_hta || fam_hta || age_coeur_eleve || score < 65) mesures.push("tension");
    if (has_diabete || fam_diabete || risque_diabete || surpoids || has_hta) mesures.push("glycemie");
    if (imc >= 25) mesures.push("poids");

    const messages: any = {
        mixte: {
            accroche: age_coeur_eleve
                ? `Ton cœur a ${age_delta} ans de plus que toi.`
                : `Ton profil montre deux signaux que je ne peux pas ignorer.`,
            corps: has_hta && surpoids
                ? `Tu as de l'hypertension et ton IMC de ${imc.toFixed(1)} indique un surpoids. Ces deux facteurs s'amplifient mutuellement — chaque kilo en trop fait monter ta tension, et ta tension fragilise ton métabolisme.`
                : `L'hypertension et les antécédents familiaux de diabète dans ton profil forment une combinaison qui mérite un suivi structuré.`,
            action: `Pour construire ton programme 90 jours, j'ai besoin de ta tension et de ta glycémie à jeun. Ces deux mesures me permettront de calibrer exactement tes missions.`,
            cta: "Je vais pour le programme",
            urgence: score < 55 ? "haute" : "normale",
            parcours_label: "Programme Mixte HTA + Métabolique",
        },
        hta: {
            accroche: non_suivi
                ? `Tu as de l'hypertension et tu n'es pas suivi médicalement.`
                : `Tu gères ton hypertension — continuons à la surveiller ensemble.`,
            corps: non_suivi
                ? `L'hypertension non contrôlée est la première cause d'AVC évitables. Sans mesure régulière, il est impossible de savoir si ta tension est dans la cible. C'est maintenant qu'on agit.`
                : `${suivi_regulier ? "Ton suivi médical régulier est une très bonne chose." : "Un suivi plus régulier renforcerait ton contrôle tensionnel."} Avec un programme adapté, tu peux viser une tension stable sans augmenter tes médicaments.`,
            action: `Prends ta tension ce soir. Ce chiffre va déterminer l'intensité de ton programme HTA sur 90 jours.`,
            cta: "Saisir ma tension",
            urgence: non_suivi ? "haute" : "normale",
            parcours_label: "Parcours HTA 90 jours",
        },
        diabete: {
            accroche: has_diabete
                ? `Tu gères ton diabète — construisons un programme adapté.`
                : `Avec tes antécédents familiaux et ton profil, le risque diabète mérite une attention sérieuse.`,
            corps: has_diabete
                ? `Le diabète se gère au quotidien. Un programme structuré sur 90 jours peut stabiliser ta glycémie et réduire tes besoins en traitement — c'est documenté cliniquement.`
                : `Ton score FINDRISC de ${findrisc} indique un risque de développer un diabète. La bonne nouvelle : ce risque est réversible avec les bons ajustements.`,
            action: `Mesure ta glycémie à jeun demain matin. Ce chiffre est la base de tout ton programme.`,
            cta: "Saisir ma glycémie",
            urgence: has_diabete ? "haute" : "normale",
            parcours_label: "Parcours Diabète / Métabolique",
        },
        prevention: {
            accroche: fam_cardio
                ? `Avec des antécédents cardiovasculaires familiaux, la prévention précoce change tout.`
                : `Ton profil familial mérite une surveillance proactive — pas dans 10 ans, maintenant.`,
            corps: `${fam_hta && fam_diabete
                    ? "L'hypertension et le diabète touchent ta famille proche."
                    : fam_hta
                        ? "L'hypertension est présente dans ta famille proche."
                        : "Des pathologies cardiovasculaires sont présentes dans ta famille proche."
                } Tu n'as pas ces maladies aujourd'hui — et c'est exactement le bon moment pour s'assurer que ça reste ainsi.`,
            action: `Pour établir ta baseline et détecter tout signal précoce, j'ai besoin de ta tension et de ta glycémie.`,
            cta: "Établir ma baseline santé",
            urgence: "normale",
            parcours_label: "Programme Prévention Active",
        },
        poids: {
            accroche: `Ton IMC de ${imc.toFixed(1)} et ton rythme d'activité méritent qu'on construise quelque chose de solide.`,
            corps: inactif
                ? `Tu fais moins de 75 minutes d'activité par semaine, et ton IMC est au-dessus de la zone optimale. Ces deux facteurs augmentent progressivement ton risque cardiovasculaire — même sans symptômes aujourd'hui.`
                : `Ton activité physique est présente, c'est une bonne base. Un programme ciblé sur l'alimentation et l'optimisation de ton activité peut faire la différence en 90 jours.`,
            action: `Pèse-toi demain matin à jeun et enregistre. C'est le point de départ officiel de ton programme.`,
            cta: "Démarrer mon programme",
            urgence: "normale",
            parcours_label: "Programme Équilibre Métabolique",
        },
        general: {
            accroche: score >= 75
                ? `Ton profil est encourageant. Construisons un programme pour aller encore plus loin.`
                : `Super départ dans Vitalia. Maintenant on va personnaliser vraiment ton programme.`,
            corps: score >= 75
                ? `Tu n'as pas de pathologie identifiée et ton mode de vie est globalement correct. Pour optimiser ton score santé et prévenir les risques futurs, un programme ciblé sera plus efficace que des missions génériques.`
                : `Ton score de ${score} sur 100 montre qu'il y a des leviers concrets à activer. Un programme personnalisé basé sur des données réelles sera bien plus efficace.`,
            action: `Pour personnaliser ton programme, j'ai besoin de tes constantes de base.`,
            cta: "Personnaliser mon programme",
            urgence: "faible",
            parcours_label: "Programme Bien-être 90 jours",
        },
    };

    const msg = messages[parcours];
    return { parcours, message: msg, mesures, urgence: msg.urgence, age_delta, imc: parseFloat(imc.toFixed(1)), findrisc, score };
}

const URGENCE_STYLE: Record<string, any> = {
    haute: { bg: "#fee2e2", border: "#fca5a5", badge_bg: "#dc2626", badge: "Urgent", color: "#b91c1c" },
    normale: { bg: "#fef3c7", border: "#fde68a", badge_bg: "#d97706", badge: "Recommandé", color: "#92400e" },
    faible: { bg: "#eff6ff", border: "#bfdbfe", badge_bg: "#1d4ed8", badge: "Optionnel", color: "#1e40af" },
};


interface J3MessageModalProps {
    visible: boolean;
    onClose: () => void;
    onAction: (mesures: string[]) => void;
    profile: ProfileV2 | null;
    score: number;
    age_delta: number;
    findrisc: number;
    firstName?: string;
}

export const J3MessageModal = ({ visible, onClose, onAction, profile, score, age_delta, findrisc, firstName = "Vous" }: J3MessageModalProps) => {
    
    const result = useMemo(() => {
        if (!profile) return null;
        return generateJ3Message(profile, score, age_delta, findrisc);
    }, [profile, score, age_delta, findrisc]);

    if (!visible || !result || !profile) return null;

    const ust = URGENCE_STYLE[result.urgence] || URGENCE_STYLE.normale;
    
    // For Native we need to import RN stuff directly inside this file context, but we pretend react-scale-ruler does it.
    // Actually we will import from 'react-native'
    const RN = require('react-native');
    const { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Animated } = RN;

    const renderHighlightedText = (text: string) => {
        if (!text) return null;
        const parts = text.split(/(tension|glycémie|glycemie|hypertension|programme|90 jours|90jours)/gi);
        return parts.map((part, i) => {
            const lower = part.toLowerCase();
            const isOrange = lower === 'tension' || lower === 'glycémie' || lower === 'glycemie' || lower === 'hypertension';
            const isBoldBlack = lower === 'programme' || lower === '90 jours' || lower === '90jours';
            
            if (isOrange) {
                return (
                    <Text key={i} style={{ color: '#F97316', fontWeight: 'bold' }}>
                        {part}
                    </Text>
                );
            }
            if (isBoldBlack) {
                return (
                    <Text key={i} style={{ color: '#000000', fontWeight: 'bold' }}>
                        {part}
                    </Text>
                );
            }
            return part;
        });
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <BlurView intensity={20} style={RN.StyleSheet.absoluteFill} />
            <View style={localStyles.overlay}>
                <View style={localStyles.container}>
                    {/* Urgence Badge Area */}
                    <View style={[localStyles.badgeContainer, { backgroundColor: ust.bg, borderBottomColor: ust.border }]}>
                        <Text style={localStyles.badgeContext}>Jour 1 · Programme à venir</Text>
                        <View style={[localStyles.badgeBox, { backgroundColor: ust.badge_bg }]}>
                            <Text style={localStyles.badgeText}>{ust.badge}</Text>
                        </View>
                    </View>

                    {/* Header */}
                    <View style={localStyles.header}>
                        <View style={localStyles.avatarBox}>
                            <Text style={localStyles.avatarText}>🤖</Text>
                        </View>
                        <View>
                            <Text style={localStyles.doctorName}>Dr. Esdras</Text>
                            <View style={localStyles.statusRow}>
                                <View style={localStyles.statusDot} />
                                <Text style={localStyles.statusText}>EN LIGNE · Analyse complète</Text>
                            </View>
                        </View>
                    </View>

                    <ScrollView style={localStyles.body} showsVerticalScrollIndicator={false}>
                        <Text style={localStyles.accroche}>{renderHighlightedText(result.message.accroche)}</Text>
                        <Text style={localStyles.corps}>{renderHighlightedText(result.message.corps)}</Text>
                        
                        <View style={localStyles.divider} />
                        
                        <Text style={localStyles.actionText}>{renderHighlightedText(result.message.action)}</Text>


                        <View style={localStyles.programBox}>
                            <Text style={localStyles.programPre}>Programme proposé</Text>
                            <Text style={localStyles.programLabel}>{result.message.parcours_label}</Text>
                        </View>
                    </ScrollView>

                    <View style={localStyles.footer}>
                        <TouchableOpacity 
                            style={localStyles.ctaButton}
                            onPress={() => onAction(result.mesures)}
                        >
                            <Text style={localStyles.ctaText}>→ {result.message.cta}</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity style={localStyles.laterButton} onPress={onClose}>
                            <Text style={localStyles.laterText}>Plus tard</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

// Assuming process is running React Native
import { StyleSheet as RNStyleSheet } from 'react-native';

const localStyles = RNStyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20
    },
    container: {
        width: '100%',
        backgroundColor: '#FFF',
        borderRadius: 24,
        overflow: 'hidden',
        maxHeight: '85%'
    },
    badgeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    badgeContext: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '600'
    },
    badgeBox: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12
    },
    badgeText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '800'
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 10
    },
    avatarBox: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: '#0D9E8A',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12
    },
    avatarText: {
        fontSize: 24
    },
    doctorName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 2
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#0D9E8A',
        marginRight: 6
    },
    statusText: {
        fontSize: 11,
        color: '#0D9E8A',
        fontWeight: '700',
        letterSpacing: 0.5
    },
    body: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20
    },
    accroche: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111827',
        lineHeight: 24,
        letterSpacing: -0.5,
        marginBottom: 12
    },
    corps: {
        fontSize: 14,
        color: '#374151',
        lineHeight: 22,
        marginBottom: 16
    },
    divider: {
        height: 1,
        backgroundColor: '#F3F4F6',
        marginVertical: 16
    },
    actionText: {
        fontSize: 13,
        color: '#6B7280',
        lineHeight: 20,
        fontStyle: 'italic',
        marginBottom: 20
    },
    mesuresContainer: {
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20
    },
    mesuresTitle: {
        fontSize: 11,
        color: '#9CA3AF',
        fontWeight: '800',
        letterSpacing: 1,
        marginBottom: 12
    },
    mesureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12
    },
    mesureIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12
    },
    mesureLabel: {
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 2
    },
    mesureSub: {
        fontSize: 11,
        color: '#9CA3AF'
    },
    programBox: {
        backgroundColor: '#E6F7F5',
        borderWidth: 1,
        borderColor: '#B2E8E2',
        borderRadius: 16,
        padding: 16,
        marginBottom: 10
    },
    programPre: {
        fontSize: 11,
        color: '#0D9E8A',
        opacity: 0.8,
        marginBottom: 4
    },
    programLabel: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0D9E8A'
    },
    footer: {
        padding: 20,
        paddingTop: 0
    },
    ctaButton: {
        backgroundColor: '#0D9E8A',
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
        shadowColor: '#0D9E8A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
        marginBottom: 12
    },
    ctaText: {
        color: '#FFF',
        fontSize: 15,
        fontWeight: '800'
    },
    laterButton: {
        paddingVertical: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 16
    },
    laterText: {
        color: '#9CA3AF',
        fontSize: 13,
        fontWeight: '700'
    }
});
