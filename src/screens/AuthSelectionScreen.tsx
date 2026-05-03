import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { StatusBar } from 'expo-status-bar';
import { InfoModal } from '../components/InfoModal';
import { CGU_TEXT, PRIVACY_TEXT } from '../constants/legalText';
import { checkIfProfileExists } from '../services/database';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'AuthSelection'>;

export default function AuthSelectionScreen({ navigation }: Props) {
    // Info Modal state
    const [infoModalVisible, setInfoModalVisible] = React.useState(false);
    const [infoModalTitle, setInfoModalTitle] = React.useState('');
    const [infoModalContent, setInfoModalContent] = React.useState('');

    const handleLogin = () => {
        navigation.navigate('Login');
    };

    const handleSignup = async () => {
        console.log('🔄 [AUTH] handleSignup starting...');
        try {
            const exists = await checkIfProfileExists();
            console.log('🔄 [AUTH] Profile exists:', exists);
            if (exists) {
                Alert.alert(
                    "Profil Existant",
                    "Un profil local semble déjà exister. Si vous créez un nouveau profil, l'ancien ne sera plus visible ici.\n\nVoulez-vous continuer ?",
                    [
                        { text: "Me connecter", onPress: () => navigation.navigate('Login') },
                        {
                            text: "Continuer l'inscription", onPress: () => {
                                console.log('🔄 [AUTH] Navigating to Signup (destructive choice)');
                                navigation.navigate('Signup');
                            }, style: 'destructive'
                        },
                        { text: "Annuler", style: 'cancel' }
                    ]
                );
            } else {
                console.log('🔄 [AUTH] Navigating to Signup...');
                navigation.navigate('Signup');
            }
        } catch (error) {
            console.error('❌ [AUTH] Error in handleSignup:', error);
            // Fallback navigation
            navigation.navigate('Signup');
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <BackgroundOrbs />

            <SafeAreaView style={styles.safeArea}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <View style={styles.logoContainer}>
                            <LinearGradient
                                colors={['#039790', '#02665E']}
                                style={styles.logoGradient}
                            >
                                <Ionicons name="fitness" size={50} color="#FFF" />
                            </LinearGradient>
                        </View>
                        <Text style={styles.appName}>VITALIA</Text>
                        <Text style={styles.tagline}>Votre santé, notre priorité intelligente.</Text>
                    </View>

                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.primaryButton}
                            activeOpacity={0.8}
                            onPress={handleSignup}
                        >
                            <LinearGradient
                                colors={['#039790', '#02665E']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.buttonGradient}
                            >
                                <Text style={styles.primaryButtonText}>S'inscrire</Text>
                                <Ionicons name="person-add-outline" size={22} color="#FFF" />
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.secondaryButton}
                            activeOpacity={0.7}
                            onPress={handleLogin}
                        >
                            <Text style={styles.secondaryButtonText}>Se connecter</Text>
                            <Ionicons name="log-in-outline" size={20} color="#039790" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            En continuant, vous acceptez nos{" "}
                            <Text
                                style={styles.footerLink}
                                onPress={() => {
                                    setInfoModalTitle('Conditions d’utilisation');
                                    setInfoModalContent(CGU_TEXT);
                                    setInfoModalVisible(true);
                                }}
                            >
                                Conditions d'Utilisation
                            </Text> et notre{" "}
                            <Text
                                style={styles.footerLink}
                                onPress={() => {
                                    setInfoModalTitle('Politique de confidentialité');
                                    setInfoModalContent(PRIVACY_TEXT);
                                    setInfoModalVisible(true);
                                }}
                            >
                                Politique de Confidentialité
                            </Text>.
                        </Text>
                    </View>
                </View>
            </SafeAreaView>

            <InfoModal
                visible={infoModalVisible}
                onClose={() => setInfoModalVisible(false)}
                title={infoModalTitle}
                content={infoModalContent}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    safeArea: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 30,
        justifyContent: 'space-between',
        paddingVertical: 50,
    },
    header: {
        alignItems: 'center',
        marginTop: 20,
    },
    logoContainer: {
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
        marginBottom: 20,
    },
    logoGradient: {
        width: 100,
        height: 100,
        borderRadius: 35,
        justifyContent: 'center',
        alignItems: 'center',
    },
    appName: {
        fontSize: 32,
        fontWeight: '900',
        color: '#039790',
        letterSpacing: 4,
    },
    tagline: {
        fontSize: 16,
        color: '#64748B',
        marginTop: 10,
        textAlign: 'center',
        fontWeight: '500',
    },
    actions: {
        gap: 16,
    },
    primaryButton: {
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
    },
    buttonGradient: {
        paddingVertical: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '800',
    },
    secondaryButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 18,
        borderRadius: 20,
        gap: 10,
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    secondaryButtonText: {
        color: '#039790',
        fontSize: 18,
        fontWeight: '800',
    },
    footer: {
        alignItems: 'center',
    },
    footerText: {
        fontSize: 12,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 18,
    },
    footerLink: {
        color: '#039790',
        fontWeight: '700',
    },
});
