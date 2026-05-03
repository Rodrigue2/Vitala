import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Platform,
    LayoutAnimation,
    UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Props = NativeStackScreenProps<RootStackParamList, 'FAQ'>;

const FAQ_DATA = [
    {
        category: "Généralités",
        questions: [
            {
                id: 1,
                q: "Pourquoi utiliser Vitalia plutôt qu’une pharmacie classique ?",
                a: "Avec Vitalia, vous :\n• évitez les déplacements inutiles\n• trouvez rapidement vos médicaments\n• prenez rendez-vous en quelques secondes\n• accédez à des consultations facilement\n• bénéficiez d’un suivi et de conseils de prévention\n\n👉 Gain de temps + meilleure prise en charge santé"
            },
            {
                id: 2,
                q: "Est-ce que Vitalia est vraiment utile au quotidien ?",
                a: "Oui. Vitalia vous accompagne pour :\n• vos urgences (trouver un médicament rapidement)\n• vos consultations médicales\n• vos rendez-vous réguliers\n• la prévention (éviter les maladies avant qu’elles arrivent)\n\n👉 Ce n’est pas une app occasionnelle, c’est un outil de santé quotidien"
            }
        ]
    },
    {
        category: "⚡ Rapidité & simplicité",
        questions: [
            {
                id: 3,
                q: "Combien de temps ça prend pour envoyer une ordonnance ?",
                a: "Moins d’une minute :\n• prenez une photo\n• choisissez une pharmacie\n• envoyez\n\n👉 Traitement rapide ou redirection automatique"
            },
            {
                id: 4,
                q: "Est-ce que je vais vraiment gagner du temps ?",
                a: "Oui. Vitalia vous évite :\n• de faire plusieurs pharmacies\n• d’attendre inutilement\n• de chercher un médecin disponible\n\n👉 Tout est centralisé dans une seule application"
            }
        ]
    },
    {
        category: "🧑⚕️ Consultations & rendez-vous",
        questions: [
            {
                id: 5,
                q: "Puis-je vraiment consulter un médecin facilement ?",
                a: "Oui. Avec Vitalia :\n• vous trouvez un professionnel disponible\n• vous prenez rendez-vous immédiatement\n• vous pouvez consulter en clinique ou à distance\n\n👉 Plus besoin de chercher pendant des heures"
            },
            {
                id: 6,
                q: "Est-ce compliqué de prendre un rendez-vous ?",
                a: "Non. En quelques clics :\n• choisissez un médecin ou une clinique\n• sélectionnez un créneau\n• confirmez\n\n👉 C’est aussi simple que commander un trajet"
            },
            {
                id: 7,
                q: "Vais-je oublier mes rendez-vous ?",
                a: "Non. Vitalia vous envoie des rappels automatiques pour :\n• vos consultations\n• vos traitements\n• vos contrôles médicaux\n\n👉 Zéro oubli = meilleure santé"
            }
        ]
    },
    {
        category: "🛡️ Prévention",
        questions: [
            {
                id: 8,
                q: "En quoi Vitalia m’aide à rester en bonne santé ?",
                a: "Vitalia ne sert pas seulement à soigner, mais à éviter les problèmes :\n• rappels de bilans\n• alertes de dépistage\n• conseils personnalisés\n\n👉 Vous prenez le contrôle de votre santé"
            },
            {
                id: 9,
                q: "Est-ce que Vitalia peut vraiment faire la différence ?",
                a: "Oui. La plupart des maladies deviennent graves par manque de suivi.\nVitalia vous aide à :\n• détecter tôt\n• agir rapidement\n• éviter les complications\n\n👉 Moins de risques, moins de dépenses, plus de sérénité"
            }
        ]
    },
    {
        category: "💳 Abonnement",
        questions: [
            {
                id: 10,
                q: "Pourquoi prendre l’abonnement Vitalia ?",
                a: "L’abonnement vous permet de :\n• payer moins cher vos soins\n• accéder plus facilement aux consultations\n• bénéficier d’avantages en pharmacie et en clinique\n• profiter de services de prévention avancés\n\n👉 Vous économisez sur le long terme"
            },
            {
                id: 11,
                q: "Est-ce rentable de s’abonner ?",
                a: "Oui. Une seule consultation ou traitement peut déjà coûter plus cher que l’abonnement mensuel.\nVitalia vous aide à :\n• réduire vos dépenses\n• éviter les urgences coûteuses\n• mieux anticiper vos soins"
            },
            {
                id: 12,
                q: "Puis-je couvrir toute ma famille ?",
                a: "Oui. Un seul abonnement peut couvrir plusieurs personnes.\n\n👉 Protection familiale simple et accessible"
            },
            {
                id: 13,
                q: "Et si je n’utilise pas souvent les services ?",
                a: "Même sans usage fréquent, vous bénéficiez :\n• de la couverture santé\n• des rappels de prévention\n• de la tranquillité d’esprit\n\n👉 Vous êtes protégé en permanence"
            }
        ]
    },
    {
        category: "💊 Médicaments & pharmacies",
        questions: [
            {
                id: 14,
                q: "Vais-je trouver mes médicaments facilement ?",
                a: "Oui. Vitalia :\n• identifie rapidement les pharmacies disponibles\n• redirige votre demande si nécessaire\n\n👉 Moins de stress, plus d’efficacité"
            },
            {
                id: 15,
                q: "Les pharmacies sont-elles fiables ?",
                a: "Oui. Toutes les pharmacies partenaires sont vérifiées."
            }
        ]
    },
    {
        category: "🔐 Confiance & sécurité",
        questions: [
            {
                id: 16,
                q: "Puis-je faire confiance à Vitalia ?",
                a: "Oui. Vitalia :\n• travaille avec des professionnels de santé\n• protège vos données médicales\n• sécurise vos échanges\n\n👉 Votre santé et vos données sont prioritaires"
            }
        ]
    },
    {
        category: "🧠 Objections fréquentes",
        questions: [
            {
                id: 17,
                q: "J’hésite encore, pourquoi devrais-je essayer ?",
                a: "Parce que Vitalia vous permet dès aujourd’hui :\n• de gagner du temps\n• de mieux vous soigner\n• de protéger votre famille\n• d’éviter des dépenses inutiles\n\n👉 Vous n’avez rien à perdre, mais beaucoup à gagner"
            },
            {
                id: 18,
                q: "Et si j’ai un problème ?",
                a: "Un support est disponible directement dans l’application pour vous accompagner."
            }
        ]
    }
];

const FAQItem = ({ question, answer, isOpen, onToggle }: { question: string, answer: string, isOpen: boolean, onToggle: () => void }) => {
    return (
        <View style={[styles.faqCard, isOpen && styles.faqCardOpen]}>
            <TouchableOpacity 
                style={styles.faqHeader} 
                onPress={onToggle}
                activeOpacity={0.7}
            >
                <Text style={[styles.faqQuestion, isOpen && styles.faqQuestionOpen]}>{question}</Text>
                <Ionicons 
                    name={isOpen ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color={isOpen ? "#039790" : "#64748B"} 
                />
            </TouchableOpacity>
            {isOpen && (
                <View style={styles.faqAnswerContainer}>
                    <Text style={styles.faqAnswer}>{answer}</Text>
                </View>
            )}
        </View>
    );
};

export default function FAQScreen({ navigation }: Props) {
    const [openId, setOpenId] = useState<number | null>(null);

    const toggleItem = (id: number) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setOpenId(openId === id ? null : id);
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Centre d'aide</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView 
                    showsVerticalScrollIndicator={false} 
                    contentContainerStyle={styles.scrollContent}
                >
                    <View style={styles.introBox}>
                        <Text style={styles.introTitle}>📱 FAQ – Vitalia</Text>
                        <Text style={styles.introSubtitle}>Tout ce qu'il faut savoir pour prendre le contrôle de votre santé.</Text>
                    </View>

                    {FAQ_DATA.map((section, sIdx) => (
                        <View key={sIdx} style={styles.section}>
                            <Text style={styles.sectionTitle}>{section.category}</Text>
                            {section.questions.map((item) => (
                                <FAQItem 
                                    key={item.id}
                                    question={item.q}
                                    answer={item.a}
                                    isOpen={openId === item.id}
                                    onToggle={() => toggleItem(item.id)}
                                />
                            ))}
                        </View>
                    ))}

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Vous ne trouvez pas votre réponse ?</Text>
                        <TouchableOpacity style={styles.supportBtn}>
                            <LinearGradient
                                colors={['#039790', '#02665E']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.supportGradient}
                            >
                                <Ionicons name="chatbubble-ellipses" size={20} color="#FFF" />
                                <Text style={styles.supportBtnText}>Contacter le support</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
    backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, borderWidth: 1, borderColor: '#F1F5F9' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    scrollContent: { padding: 20, paddingBottom: 60 },
    introBox: { marginBottom: 30, alignItems: 'center' },
    introTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A', textAlign: 'center' },
    introSubtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', marginTop: 8, lineHeight: 20, paddingHorizontal: 20 },
    section: { marginBottom: 25 },
    sectionTitle: { fontSize: 13, fontWeight: '900', color: '#94A3B8', marginLeft: 10, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1.5 },
    faqCard: { backgroundColor: '#FFFFFF', borderRadius: 20, marginBottom: 12, borderWidth: 1.2, borderColor: 'rgba(15, 23, 42, 0.08)', overflow: 'hidden' },
    faqCardOpen: { borderColor: '#03979030', backgroundColor: '#F0FDFA50' },
    faqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
    faqQuestion: { flex: 1, fontSize: 15, fontWeight: '700', color: '#334155', marginRight: 10, lineHeight: 20 },
    faqQuestionOpen: { color: '#039790' },
    faqAnswerContainer: { paddingHorizontal: 18, paddingBottom: 18, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.03)', paddingTop: 12 },
    faqAnswer: { fontSize: 14, color: '#64748B', lineHeight: 22, fontWeight: '500' },
    footer: { marginTop: 20, alignItems: 'center', padding: 20, backgroundColor: '#F8FAFC', borderRadius: 30, borderWidth: 1, borderColor: '#F1F5F9' },
    footerText: { fontSize: 14, color: '#64748B', marginBottom: 16, fontWeight: '600' },
    supportBtn: { width: '100%', borderRadius: 18, overflow: 'hidden' },
    supportGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 10 },
    supportBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
