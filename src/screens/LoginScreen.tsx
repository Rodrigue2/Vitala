import React, { useState, useMemo, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
    Dimensions,
    Alert,
    Animated,
    KeyboardAvoidingView,
    TouchableWithoutFeedback,
    Keyboard,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { verifyUserCredentials } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

const { width } = Dimensions.get('window');
const itemHeight = 70;
const visibleItems = 5;

const yearsRange = (() => {
    const cy = new Date().getFullYear();
    const res: number[] = [];
    for (let y = cy; y >= 1930; y--) res.push(y);
    return res;
})();

const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

function daysInMonth(year: number, monthIndex0: number) {
    return new Date(year, monthIndex0 + 1, 0).getDate();
}

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [showSecurityStep, setShowSecurityStep] = useState(false);
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);

    // Date of Birth state
    const today = useMemo(() => new Date(), []);
    const [day, setDay] = useState(today.getDate());
    const [month, setMonth] = useState(today.getMonth() + 1);
    const [year, setYear] = useState(today.getFullYear());
    const maxDay = useMemo(() => daysInMonth(year, month - 1), [year, month]);

    const shakeAnimation = useRef(new Animated.Value(0)).current;

    const triggerShake = () => {
        Animated.sequence([
            Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    const handleVerify = async () => {
        if (!phoneNumber.trim()) {
            Alert.alert("Erreur", "Veuillez entrer votre numéro de téléphone.");
            return;
        }

        setIsVerifying(true);
        const dob = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        const isValid = await verifyUserCredentials(phoneNumber, dob);

        if (isValid) {
            // Check if security is enabled
            const settingsStr = await AsyncStorage.getItem('vitalia_security_settings');
            if (settingsStr) {
                const settings = JSON.parse(settingsStr);
                if (settings.enabled) {
                    setShowSecurityStep(true);
                    if (settings.type === 'biometric') {
                        authenticateBiometric();
                    }
                } else {
                    loginSuccess();
                }
            } else {
                loginSuccess();
            }
        } else {
            Alert.alert("Échec de connexion", "Les informations saisies ne correspondent à aucun compte.");
        }
        setIsVerifying(false);
    };

    const authenticateBiometric = async () => {
        const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Authentification requise pour accéder à votre profil',
        });
        if (result.success) {
            loginSuccess();
        }
    };

    const handlePinInput = async (val: string) => {
        if (pin.length >= 4) return;
        const newPin = pin + val;
        setPin(newPin);
        if (newPin.length === 4) {
            const savedPin = await AsyncStorage.getItem('vitalia_user_pin');
            if (newPin === savedPin) {
                loginSuccess();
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

    const loginSuccess = async () => {
        await AsyncStorage.removeItem('vitala_user_logged_out');
        navigation.reset({
            index: 0,
            routes: [{ name: 'Home' }],
        });
    };

    if (showSecurityStep) {
        return (
            <View style={styles.container}>
                <LinearGradient colors={['#039790', '#02665E']} style={StyleSheet.absoluteFill} />
                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.securityContent}>
                        <Ionicons name="shield-checkmark" size={80} color="#FFF" />
                        <Text style={styles.securityTitle}>Sécurité</Text>
                        <Text style={styles.securitySub}>Veuillez déverrouiller votre profil</Text>

                        <Animated.View style={[styles.pinDots, { transform: [{ translateX: shakeAnimation }] }]}>
                            {[1, 2, 3, 4].map(i => (
                                <View key={i} style={[styles.dot, pin.length >= i && styles.dotFilled, error && styles.dotError]} />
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
                                        <Ionicons name="backspace-outline" size={32} color="#FFF" />
                                    ) : val === '' ? null : (
                                        <Text style={styles.numText}>{val}</Text>
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity style={styles.biometricBtn} onPress={authenticateBiometric}>
                            <Ionicons name="finger-print-outline" size={40} color="#FFF" />
                            <Text style={styles.biometricText}>Utiliser la biométrie</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <BackgroundOrbs />
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={[styles.title, { textAlign: 'center', flex: 1 }]}>Connexion</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView contentContainerStyle={[styles.scrollContent, { flexGrow: 1, justifyContent: 'center' }]}>
                    <View style={styles.card}>
                        <Text style={styles.label}>Numéro de téléphone</Text>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="call-outline" size={20} color="#64748B" />
                            <TextInput
                                style={styles.input}
                                placeholder="Ex: 0700000000"
                                keyboardType="phone-pad"
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                            />
                        </View>

                        <Text style={styles.label}>Date de naissance</Text>
                        <View style={styles.dobContainer}>
                            <View style={styles.dobBadge}>
                                <Text style={styles.dobText}>{day} {months[month - 1]} {year}</Text>
                            </View>

                            <View style={styles.pickerWrapper}>
                                <WheelPicker data={Array.from({ length: maxDay }, (_, i) => (i + 1).toString())} selected={day - 1} onChange={d => setDay(d + 1)} label="Jour" />
                                <WheelPicker data={months.map(m => m.substring(0, 3))} selected={month - 1} onChange={m => setMonth(m + 1)} label="Mois" />
                                <WheelPicker data={yearsRange.map(String)} selected={yearsRange.indexOf(year)} onChange={y => setYear(yearsRange[y])} label="Année" />
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.loginBtn}
                            onPress={handleVerify}
                            disabled={isVerifying}
                        >
                            <LinearGradient colors={['#039790', '#02665E']} style={styles.loginGradient}>
                                <Text style={styles.loginBtnText}>{isVerifying ? 'Vérification...' : 'Continuer'}</Text>
                                <Ionicons name="arrow-forward" size={20} color="#FFF" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const WheelPicker = ({ data, selected, onChange, label }: { data: string[], selected: number, onChange: (idx: number) => void, label: string }) => {
    const scrollRef = useRef<ScrollView>(null);

    React.useEffect(() => {
        // Sync scroll position when 'selected' changes externally
        scrollRef.current?.scrollTo({ y: selected * 40, animated: true });
    }, [selected]);

    return (
        <View style={styles.wheel}>
            <Text style={styles.wheelLabel}>{label}</Text>
            <View style={styles.wheelScrollContainer}>
                <View style={styles.wheelHighlight} pointerEvents="none" />
                <ScrollView
                    ref={scrollRef}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={40}
                    decelerationRate="fast"
                    nestedScrollEnabled={true}
                    onMomentumScrollEnd={(e) => {
                        const idx = Math.round(e.nativeEvent.contentOffset.y / 40);
                        if (idx !== selected) {
                            onChange(Math.max(0, Math.min(idx, data.length - 1)));
                        }
                    }}
                    contentContainerStyle={{ paddingVertical: 40 }}
                >
                    {data.map((item, i) => (
                        <View key={i} style={[styles.wheelItem, selected === i && styles.wheelItemSelected]}>
                            <Text style={[styles.wheelText, selected === i && styles.wheelTextSelected]}>{item}</Text>
                        </View>
                    ))}
                </ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    safeArea: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
    backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    title: { fontSize: 24, fontWeight: '900', color: '#0F172A', textAlign: 'center' },
    scrollContent: { padding: 20 },
    card: { backgroundColor: '#FFF', borderRadius: 30, padding: 25, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 15, elevation: 5 },
    label: { fontSize: 14, fontWeight: '700', color: '#64748B', marginBottom: 10, textAlign: 'center' },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 16,
        paddingHorizontal: 15,
        marginBottom: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2
    },
    input: { flex: 1, paddingVertical: 15, fontSize: 16, color: '#0F172A', textAlign: 'center' },
    dobContainer: { marginBottom: 30 },
    dobBadge: { backgroundColor: '#F0FDFA', alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 12, marginBottom: 15 },
    dobText: { color: '#039790', fontWeight: '800', fontSize: 16 },
    pickerWrapper: { flexDirection: 'row', justifyContent: 'space-between', height: 120, backgroundColor: '#F8FAFC', borderRadius: 20, padding: 10, overflow: 'hidden' },
    wheel: { flex: 1, alignItems: 'center' },
    wheelScrollContainer: { height: 120, width: '100%', position: 'relative', overflow: 'hidden' },
    wheelHighlight: {
        position: 'absolute',
        top: 40,
        left: 10,
        right: 10,
        height: 40,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#e2e8f0',
        backgroundColor: 'rgba(3, 151, 144, 0.05)',
        borderRadius: 8
    },
    wheelLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', marginBottom: 5 },
    wheelItem: { height: 40, justifyContent: 'center', alignItems: 'center' },
    wheelItemSelected: { transform: [{ scale: 1.2 }] },
    wheelText: { fontSize: 14, color: '#94A3B8', fontWeight: '600' },
    wheelTextSelected: { color: '#039790', fontWeight: '800' },
    loginBtn: { borderRadius: 18, overflow: 'hidden', marginTop: 10 },
    loginGradient: { paddingVertical: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
    loginBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
    // Security Styles
    securityContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
    securityTitle: { fontSize: 32, fontWeight: '900', color: '#FFF', marginTop: 20 },
    securitySub: { fontSize: 16, color: 'rgba(255,255,255,0.8)', marginBottom: 40 },
    pinDots: { flexDirection: 'row', gap: 20, marginBottom: 50 },
    dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#FFF' },
    dotFilled: { backgroundColor: '#FFF' },
    dotError: { backgroundColor: '#EF4444', borderColor: '#EF4444' },
    numpad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
    numButton: { width: '30%', height: 90, justifyContent: 'center', alignItems: 'center' },
    numText: { fontSize: 36, fontWeight: '700', color: '#FFF' },
    biometricBtn: { marginTop: 40, alignItems: 'center', gap: 10 },
    biometricText: { color: '#FFF', fontWeight: '700' },
});
