import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Switch,
    Pressable,
    ScrollView,
    Alert,
    TextInput,
    TouchableOpacity,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

type Props = NativeStackScreenProps<RootStackParamList, 'Security'>;

const SECURITY_SETTINGS_KEY = 'vitalia_security_settings';

export default function SecurityScreen({ navigation }: Props) {
    const [isSecurityEnabled, setIsSecurityEnabled] = useState(false);
    const [authType, setAuthType] = useState<'pin' | 'biometric'>('pin');
    const [hasBiometrics, setHasBiometrics] = useState(false);
    const [isSettingPin, setIsSettingPin] = useState(false);
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');

    useEffect(() => {
        loadSettings();
        checkBiometrics();
    }, []);

    const loadSettings = async () => {
        try {
            const settingsStr = await AsyncStorage.getItem(SECURITY_SETTINGS_KEY);
            if (settingsStr) {
                const settings = JSON.parse(settingsStr);
                setIsSecurityEnabled(settings.enabled);
                setAuthType(settings.type);
            }
        } catch (error) {
            console.error('Error loading security settings:', error);
        }
    };

    const checkBiometrics = async () => {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setHasBiometrics(hasHardware && isEnrolled);
    };

    const saveSettings = async (enabled: boolean, type: 'pin' | 'biometric') => {
        try {
            const settings = { enabled, type };
            await AsyncStorage.setItem(SECURITY_SETTINGS_KEY, JSON.stringify(settings));
        } catch (error) {
            console.error('Error saving security settings:', error);
        }
    };

    const toggleSecurity = async () => {
        if (!isSecurityEnabled) {
            // Enabling security
            if (authType === 'pin') {
                setIsSettingPin(true);
            } else {
                setIsSecurityEnabled(true);
                await saveSettings(true, 'biometric');
            }
        } else {
            // Disabling security
            setIsSecurityEnabled(false);
            await saveSettings(false, authType);
        }
    };

    const handleSavePin = async () => {
        if (pin.length !== 4) {
            Alert.alert('Erreur', 'Le code PIN doit contenir 4 chiffres.');
            return;
        }
        if (pin !== confirmPin) {
            Alert.alert('Erreur', 'Les codes PIN ne correspondent pas.');
            return;
        }

        try {
            await AsyncStorage.setItem('vitalia_user_pin', pin);
            setIsSecurityEnabled(true);
            setAuthType('pin');
            await saveSettings(true, 'pin');
            setIsSettingPin(false);
            setPin('');
            setConfirmPin('');
            Alert.alert('Succès', 'Votre code PIN a été configuré.');
        } catch (error) {
            Alert.alert('Erreur', 'Impossible de sauvegarder le code PIN.');
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Sécurité</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <View style={styles.section}>
                        <View style={styles.settingItem}>
                            <View style={styles.settingTextContainer}>
                                <Text style={styles.settingLabel}>Activer le verrouillage</Text>
                                <Text style={styles.settingSublabel}>Protéger l'accès à l'application</Text>
                            </View>
                            <Switch
                                value={isSecurityEnabled}
                                onValueChange={toggleSecurity}
                                trackColor={{ false: '#E2E8F0', true: '#039790' }}
                            />
                        </View>
                    </View>

                    {isSecurityEnabled && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Méthode de déverrouillage</Text>

                            <TouchableOpacity
                                style={[styles.typeItem, authType === 'pin' && styles.typeItemActive]}
                                onPress={() => {
                                    setAuthType('pin');
                                    saveSettings(true, 'pin');
                                }}
                            >
                                <View style={[styles.typeIcon, { backgroundColor: '#F0FDFA' }]}>
                                    <Ionicons name="apps-outline" size={24} color="#039790" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 15 }}>
                                    <Text style={styles.typeLabel}>Code PIN</Text>
                                    <Text style={styles.typeSublabel}>Utiliser un code à 4 chiffres</Text>
                                </View>
                                {authType === 'pin' && <Ionicons name="checkmark-circle" size={24} color="#039790" />}
                            </TouchableOpacity>

                            {hasBiometrics && (
                                <TouchableOpacity
                                    style={[styles.typeItem, authType === 'biometric' && styles.typeItemActive]}
                                    onPress={() => {
                                        setAuthType('biometric');
                                        saveSettings(true, 'biometric');
                                    }}
                                >
                                    <View style={[styles.typeIcon, { backgroundColor: '#EEF2FF' }]}>
                                        <Ionicons name="finger-print-outline" size={24} color="#6366F1" />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 15 }}>
                                        <Text style={styles.typeLabel}>Biométrie</Text>
                                        <Text style={styles.typeSublabel}>Empreinte ou reconnaissance faciale</Text>
                                    </View>
                                    {authType === 'biometric' && <Ionicons name="checkmark-circle" size={24} color="#039790" />}
                                </TouchableOpacity>
                            )}

                            {authType === 'pin' && (
                                <TouchableOpacity
                                    style={styles.changePinBtn}
                                    onPress={() => setIsSettingPin(true)}
                                >
                                    <Text style={styles.changePinText}>Modifier le code PIN</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </ScrollView>

                {isSettingPin && (
                    <View style={styles.modalOverlay}>
                        <View style={styles.pinModal}>
                            <Text style={styles.pinModalTitle}>Configurer votre PIN</Text>
                            <Text style={styles.pinModalSub}>Entrez un code à 4 chiffres</Text>

                            <TextInput
                                style={styles.pinInput}
                                keyboardType="numeric"
                                maxLength={4}
                                secureTextEntry
                                placeholder="Nouveau PIN"
                                value={pin}
                                onChangeText={setPin}
                            />

                            <TextInput
                                style={styles.pinInput}
                                keyboardType="numeric"
                                maxLength={4}
                                secureTextEntry
                                placeholder="Confirmer le PIN"
                                value={confirmPin}
                                onChangeText={setConfirmPin}
                            />

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={[styles.modalBtn, styles.modalBtnCancel]}
                                    onPress={() => {
                                        setIsSettingPin(false);
                                        if (!isSecurityEnabled) setPin('');
                                    }}
                                >
                                    <Text style={styles.modalBtnCancelText}>Annuler</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modalBtn, styles.modalBtnSave]}
                                    onPress={handleSavePin}
                                >
                                    <Text style={styles.modalBtnSaveText}>Enregistrer</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 15
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
    },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    scrollContent: { padding: 20 },
    section: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 20,
        marginBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8
    },
    sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15 },
    settingItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    settingTextContainer: { flex: 1 },
    settingLabel: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
    settingSublabel: { fontSize: 13, color: '#64748B', marginTop: 2 },
    typeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#F1F5F9',
        marginBottom: 10
    },
    typeItemActive: { borderColor: '#039790', backgroundColor: '#F0FDFA' },
    typeIcon: { width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    typeLabel: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
    typeSublabel: { fontSize: 12, color: '#64748B', marginTop: 2 },
    changePinBtn: { marginTop: 10, padding: 10, alignItems: 'center' },
    changePinText: { color: '#039790', fontWeight: '700', fontSize: 14 },
    modalOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        zIndex: 1000
    },
    pinModal: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        padding: 25,
        alignItems: 'center'
    },
    pinModalTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
    pinModalSub: { fontSize: 14, color: '#64748B', marginBottom: 25 },
    pinInput: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 16,
        padding: 16,
        fontSize: 18,
        textAlign: 'center',
        fontWeight: '700',
        marginBottom: 15
    },
    modalButtons: { flexDirection: 'row', gap: 15, marginTop: 10 },
    modalBtn: { flex: 1, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    modalBtnCancel: { backgroundColor: '#F1F5F9' },
    modalBtnSave: { backgroundColor: '#039790' },
    modalBtnCancelText: { color: '#475569', fontWeight: '800' },
    modalBtnSaveText: { color: '#FFFFFF', fontWeight: '800' },
});
