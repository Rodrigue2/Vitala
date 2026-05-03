import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    AppState,
    TextInput,
    Animated,
    Dimensions,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { LinearGradient } from 'expo-linear-gradient';
import SecurityService from '../services/SecurityService';

const { width, height } = Dimensions.get('window');
const SECURITY_SETTINGS_KEY = 'vitalia_security_settings';
const BYPASS_ROUTES = ['Onboarding', 'AuthSelection', 'Login', 'Signup'];

export const SecurityLockOverlay = ({ currentRouteName }: { currentRouteName?: string }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [authType, setAuthType] = useState<'pin' | 'biometric'>('pin');
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);
    const shakeAnimation = useRef(new Animated.Value(0)).current;
    const fadeAnimation = useRef(new Animated.Value(0)).current;
    const appState = useRef(AppState.currentState);

    useEffect(() => {
        checkSecurity();

        const subscription = AppState.addEventListener('change', nextAppState => {
            if (nextAppState === 'background' || nextAppState === 'inactive') {
                SecurityService.onBackground();
            }

            if (
                appState.current.match(/inactive|background/) &&
                nextAppState === 'active'
            ) {
                const duration = SecurityService.getBackgroundDurationInSeconds();
                console.log(`🛡️ [SECURITY] App returned to active after ${duration.toFixed(1)}s`);
                
                // Si on a été dehors moins de 60s, on ignore le verrouillage
                if (duration > 60) {
                    checkSecurity();
                } else {
                    console.log('🛡️ [SECURITY] Grace period active (<60s), skipping lock.');
                    // On vérifie quand même si on doit reset le skipNextLock au cas où
                    SecurityService.shouldSkipAndReset();
                }

                SecurityService.clearBackgroundTimestamp();
            }
            appState.current = nextAppState;
        });

        return () => {
            subscription.remove();
        };
    }, []);

    const checkSecurity = async () => {
        try {
            // Bypass for certain routes
            if (currentRouteName && BYPASS_ROUTES.includes(currentRouteName)) {
                console.log(`🛡️ [SECURITY] Bypassing lock for route: ${currentRouteName}`);
                return;
            }

            if (SecurityService.shouldSkipAndReset()) {
                console.log('🛡️ [SECURITY] Bypassing lock as requested.');
                return;
            }

            const settingsStr = await AsyncStorage.getItem(SECURITY_SETTINGS_KEY);
            if (settingsStr) {
                const settings = JSON.parse(settingsStr);
                if (settings.enabled) {
                    setIsVisible(true);
                    setAuthType(settings.type);
                    setPin('');
                    setError(false);

                    Animated.timing(fadeAnimation, {
                        toValue: 1,
                        duration: 300,
                        useNativeDriver: true,
                    }).start();

                    if (settings.type === 'biometric') {
                        authenticateBiometric();
                    }
                }
            }
        } catch (error) {
            console.error('Error checking security:', error);
        }
    };

    const authenticateBiometric = async () => {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Authentification requise',
                fallbackLabel: 'Utiliser le code PIN',
            });

            if (result.success) {
                unlock();
            } else {
                setAuthType('pin');
            }
        } catch (error) {
            setAuthType('pin');
        }
    };

    const unlock = () => {
        Animated.timing(fadeAnimation, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start(() => {
            setIsVisible(false);
            setPin('');
        });
    };

    const handlePinInput = async (value: string) => {
        if (pin.length >= 4) return;

        const newPin = pin + value;
        setPin(newPin);

        if (newPin.length === 4) {
            const savedPin = await AsyncStorage.getItem('vitalia_user_pin');
            if (newPin === savedPin) {
                unlock();
            } else {
                setError(true);
                triggerShake();
                setTimeout(() => {
                    setPin('');
                    setError(false);
                }, 500);
            }
        }
    };

    const triggerShake = () => {
        Animated.sequence([
            Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    if (!isVisible) return null;

    return (
        <Modal visible={isVisible} transparent animationType="none">
            <Animated.View style={[styles.container, { opacity: fadeAnimation }]}>
                <LinearGradient colors={['#039790', '#02665E']} style={StyleSheet.absoluteFill} />

                <View style={styles.content}>
                    <View style={styles.logoContainer}>
                        <Ionicons name="shield-checkmark" size={60} color="#FFFFFF" />
                        <Text style={styles.title}>Vitalia Sécurité</Text>
                        <Text style={styles.subtitle}>
                            {authType === 'biometric' ? 'Utilisez la biométrie' : 'Entrez votre code PIN'}
                        </Text>
                    </View>

                    <Animated.View style={[styles.pinDots, { transform: [{ translateX: shakeAnimation }] }]}>
                        {[1, 2, 3, 4].map(i => (
                            <View
                                key={i}
                                style={[
                                    styles.dot,
                                    pin.length >= i && styles.dotFilled,
                                    error && styles.dotError
                                ]}
                            />
                        ))}
                    </Animated.View>

                    <View style={styles.numpad}>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'back'].map((val, idx) => (
                            <TouchableOpacity
                                key={idx}
                                style={styles.numButton}
                                onPress={() => {
                                    if (val === 'back') setPin(pin.slice(0, -1));
                                    else if (val !== '') handlePinInput(val.toString());
                                }}
                            >
                                {val === 'back' ? (
                                    <Ionicons name="backspace-outline" size={28} color="#FFFFFF" />
                                ) : val === '' ? null : (
                                    <Text style={styles.numText}>{val}</Text>
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>

                    {authType === 'pin' && (
                        <TouchableOpacity
                            style={styles.biometricSwitch}
                            onPress={authenticateBiometric}
                        >
                            <Ionicons name="finger-print-outline" size={32} color="#FFFFFF" />
                            <Text style={styles.biometricText}>Utiliser la biométrie</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </Animated.View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { width: '100%', alignItems: 'center', paddingHorizontal: 40 },
    logoContainer: { alignItems: 'center', marginBottom: 50 },
    title: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', marginTop: 15 },
    subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)', marginTop: 8 },
    pinDots: { flexDirection: 'row', gap: 20, marginBottom: 50 },
    dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#FFFFFF' },
    dotFilled: { backgroundColor: '#FFFFFF' },
    dotError: { borderColor: '#EF4444', backgroundColor: '#EF4444' },
    numpad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: '100%' },
    numButton: { width: '30%', height: 80, justifyContent: 'center', alignItems: 'center' },
    numText: { fontSize: 32, fontWeight: '600', color: '#FFFFFF' },
    biometricSwitch: { marginTop: 30, alignItems: 'center', gap: 10 },
    biometricText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
