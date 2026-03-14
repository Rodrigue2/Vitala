import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Privacy'>;

const Section = ({ title, content, children }: { title?: string, content?: string, children?: React.ReactNode }) => (
    <View style={styles.section}>
        {title && <Text style={styles.sectionTitle}>{title}</Text>}
        {content && <Text style={styles.sectionContent}>{content}</Text>}
        {children}
    </View>
);

const BulletPoint = ({ text }: { text: string }) => (
    <View style={styles.bulletRow}>
        <View style={styles.bullet} />
        <Text style={styles.bulletText}>{text}</Text>
    </View>
);

const Divider = () => <View style={styles.divider} />;

export default function PrivacyScreen({ navigation }: Props) {
    return (
        <View style={styles.container}>
            <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Dossier Juridique</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.mainTitleContainer}>
                        <Text style={styles.mainTitle}>DOSSIER FONCTIONNEL ET JURIDIQUE</Text>
                        <Text style={styles.appName}>Application de Santé – Vitalia</Text>
                    </View>

                    <Divider />

                    <Section title="1. Présentation de l’application">
                        <Text style={styles.sectionContent}>
                            Vitalia est une application mobile de prévention et de suivi de santé permettant aux utilisateurs de surveiller leurs paramètres médicaux, d’adopter de meilleures habitudes de vie et de se connecter avec des professionnels de santé.
                        </Text>
                        <Text style={styles.sectionContent}>
                            L’objectif de l’application est de faciliter l’accès à la prévention, au suivi des maladies chroniques et à l’accompagnement médical grâce aux outils numériques.
                        </Text>
                        <Text style={[styles.sectionContent, { fontWeight: '700', marginTop: 10 }]}>Vitalia s’adresse notamment :</Text>
                        <BulletPoint text="aux personnes souhaitant améliorer leur santé" />
                        <BulletPoint text="aux personnes à risque de maladies chroniques" />
                        <BulletPoint text="aux patients atteints de diabète ou d’hypertension" />
                        <BulletPoint text="aux familles souhaitant suivre leur santé" />
                    </Section>

                    <Divider />

                    <Section title="2. Objectifs du service" content="L’application vise à :">
                        <BulletPoint text="améliorer la prévention des maladies chroniques" />
                        <BulletPoint text="aider les utilisateurs à comprendre leurs indicateurs de santé" />
                        <BulletPoint text="faciliter l’accès à un médecin" />
                        <BulletPoint text="encourager les comportements favorables à la santé" />
                        <BulletPoint text="réduire les complications liées aux maladies chroniques" />
                    </Section>

                    <Divider />

                    <Section title="3. Fonctionnalités principales">
                        <Text style={styles.subHeader}>3.1 Suivi des paramètres de santé</Text>
                        <Text style={styles.sectionContent}>Les utilisateurs peuvent enregistrer :</Text>
                        <BulletPoint text="glycémie" />
                        <BulletPoint text="tension artérielle" />
                        <BulletPoint text="poids" />
                        <BulletPoint text="activité physique" />
                        <BulletPoint text="alimentation" />
                        <BulletPoint text="médicaments" />

                        <Text style={[styles.sectionContent, { marginTop: 10 }]}>L’application génère :</Text>
                        <BulletPoint text="des courbes d’évolution" />
                        <BulletPoint text="des alertes de prévention" />
                        <BulletPoint text="des analyses simples compréhensibles" />
                    </Section>

                    <Section>
                        <Text style={styles.subHeader}>3.2 Module de prévention santé</Text>
                        <Text style={styles.sectionContent}>Vitalia intègre un module de prévention destiné à réduire les risques de maladies. Ce module propose :</Text>
                        <BulletPoint text="conseils nutritionnels" />
                        <BulletPoint text="recommandations d’activité physique" />
                        <BulletPoint text="éducation sur le diabète et l’hypertension" />
                        <BulletPoint text="évaluation des facteurs de risque" />
                        <BulletPoint text="suivi des habitudes de vie" />
                        <Text style={[styles.sectionContent, { marginTop: 5 }]}>Les utilisateurs reçoivent des recommandations adaptées à leur profil.</Text>
                    </Section>

                    <Section>
                        <Text style={styles.subHeader}>3.3 Programme de prévention du diabète</Text>
                        <Text style={styles.sectionContent}>Le programme inclut :</Text>
                        <BulletPoint text="évaluation du risque" />
                        <BulletPoint text="conseils alimentaires" />
                        <BulletPoint text="gestion de la charge glycémique" />
                        <BulletPoint text="recommandations d’activité physique" />
                        <BulletPoint text="suivi de la glycémie" />
                        <Text style={[styles.sectionContent, { fontWeight: '700', marginTop: 10 }]}>L’objectif est de :</Text>
                        <BulletPoint text="prévenir l’apparition du diabète" />
                        <BulletPoint text="améliorer le contrôle glycémique" />
                        <BulletPoint text="réduire les complications" />
                    </Section>

                    <Section>
                        <Text style={styles.subHeader}>3.4 Alertes et sécurité santé</Text>
                        <Text style={styles.sectionContent}>L’application peut détecter certaines valeurs à risque (Exemples : glycémie trop élevée/basse, tension élevée).</Text>
                        <Text style={[styles.sectionContent, { marginTop: 5 }]}>Dans ces cas, l’utilisateur reçoit :</Text>
                        <BulletPoint text="une alerte" />
                        <BulletPoint text="une conduite à tenir" />
                        <BulletPoint text="une recommandation de consulter un professionnel de santé" />
                    </Section>

                    <Divider />

                    <Section title="4. Mise en relation avec les médecins">
                        <Text style={styles.sectionContent}>Vitalia permet aux utilisateurs d’entrer en contact avec des professionnels de santé.</Text>
                        <Text style={styles.subHeader}>4.1 Objectif</Text>
                        <Text style={styles.sectionContent}>Faciliter l’accès rapide à un avis médical et améliorer le suivi des patients.</Text>
                        <Text style={styles.subHeader}>4.2 Services possibles</Text>
                        <BulletPoint text="partager leurs données de santé" />
                        <BulletPoint text="demander un avis médical" />
                        <BulletPoint text="prendre un rendez-vous" />
                        <BulletPoint text="recevoir des recommandations médicales" />
                        <Text style={styles.subHeader}>4.3 Partage des données avec les médecins</Text>
                        <Text style={styles.sectionContent}>Le partage de données est possible uniquement avec le consentement de l’utilisateur et avec un professionnel de santé autorisé. L’utilisateur contrôle totalement ce partage.</Text>
                    </Section>

                    <Divider />

                    <Section title="5. Protection des données personnelles">
                        <Text style={styles.sectionContent}>Vitalia accorde une importance majeure à la confidentialité des données. Les données de santé sont considérées comme sensibles et bénéficient d’un niveau élevé de protection.</Text>
                    </Section>

                    <Divider />

                    <Section title="6. Données collectées">
                        <Text style={[styles.sectionContent, { fontWeight: '700' }]}>Données personnelles</Text>
                        <BulletPoint text="nom, âge, sexe, contact" />
                        <Text style={[styles.sectionContent, { fontWeight: '700', marginTop: 10 }]}>Données de santé</Text>
                        <BulletPoint text="glycémie, tension, poids, traitements, alimentation, activité physique" />
                        <Text style={[styles.sectionContent, { fontWeight: '700', marginTop: 10 }]}>Données techniques</Text>
                        <BulletPoint text="appareil, version de l'application, données de connexion" />
                    </Section>

                    <Divider />

                    <Section title="7. Utilisation des données">
                        <Text style={styles.sectionContent}>Les données sont utilisées uniquement pour :</Text>
                        <BulletPoint text="assurer le suivi de santé" />
                        <BulletPoint text="fournir des recommandations personnalisées" />
                        <BulletPoint text="générer des alertes de prévention" />
                        <BulletPoint text="améliorer les services de l’application" />
                        <Text style={[styles.sectionContent, { marginTop: 10, fontStyle: 'italic' }]}>Les données personnelles ne sont jamais vendues.</Text>
                    </Section>

                    <Divider />

                    <Section title="8. Sécurité des données">
                        <BulletPoint text="chiffrement des données" />
                        <BulletPoint text="serveurs sécurisés" />
                        <BulletPoint text="accès limité aux données" />
                        <BulletPoint text="audits réguliers de sécurité" />
                    </Section>

                    <Divider />

                    <Section title="9. Droits des utilisateurs">
                        <Text style={styles.sectionContent}>Chaque utilisateur peut consulter, modifier, télécharger ses données ou supprimer son compte. La suppression du compte entraîne la suppression des données associées.</Text>
                    </Section>

                    <Divider />

                    <Section title="10. Consentement pour les données de santé">
                        <Text style={styles.sectionContent}>Lors de la création du compte, l’utilisateur doit accepter explicitement le traitement de ses données de santé dans le cadre du suivi proposé par l’application. Le consentement peut être retiré à tout moment.</Text>
                    </Section>

                    <Divider />

                    <Section title="11. Responsabilité médicale">
                        <Text style={styles.sectionContent}>Vitalia est un outil de suivi et de prévention santé. L’application ne remplace pas une consultation, un diagnostic ou un traitement prescrit. Les décisions médicales doivent toujours être prises avec un professionnel qualifié.</Text>
                    </Section>

                    <Divider />

                    <Section title="12. Gestion des urgences">
                        <Text style={styles.sectionContent}>Vitalia n’est pas un service d’urgence médicale. En cas de situation grave, l’utilisateur doit contacter immédiatement un service médical, consulter un professionnel ou se rendre dans un établissement de santé.</Text>
                    </Section>

                    <Divider />

                    <Section title="13. Utilisation responsable">
                        <Text style={styles.sectionContent}>Les utilisateurs doivent fournir des informations exactes et ne pas détourner les fonctionnalités. Tout usage frauduleux peut entraîner la suspension du compte.</Text>
                    </Section>

                    <Divider />

                    <Section title="14. Vision du projet">
                        <Text style={styles.sectionContent}>Vitalia vise à transformer la santé numérique en améliorant la prévention, facilitant l’accès aux soins et renforçant l’éducation sanitaire pour créer une plateforme fiable et sécurisée.</Text>
                    </Section>

                    <View style={styles.footer}>
                        <Ionicons name="shield-checkmark" size={40} color="#10B981" style={{ opacity: 0.2, marginBottom: 10 }} />
                        <Text style={styles.footerText}>© 2026 Vitalia - Votre santé, notre priorité.</Text>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
    backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    scrollContent: { padding: 25, paddingBottom: 60 },
    mainTitleContainer: { marginBottom: 30, alignItems: 'center' },
    mainTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A', textAlign: 'center', letterSpacing: -0.5 },
    appName: { fontSize: 14, fontWeight: '700', color: '#10B981', marginTop: 5, textTransform: 'uppercase' },
    section: { marginBottom: 20 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 12 },
    sectionContent: { fontSize: 15, color: '#475569', lineHeight: 22, textAlign: 'justify' },
    subHeader: { fontSize: 15, fontWeight: '800', color: '#1E293B', marginTop: 15, marginBottom: 8 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 10, marginVertical: 3 },
    bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981', marginTop: 8, marginRight: 10 },
    bulletText: { flex: 1, fontSize: 15, color: '#475569', lineHeight: 22 },
    divider: { height: 1.5, backgroundColor: '#E2E8F0', marginVertical: 25, borderRadius: 1 },
    footer: { marginTop: 40, alignItems: 'center', opacity: 0.6 },
    footerText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
});
