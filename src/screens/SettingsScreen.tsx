import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Switch,
    Platform,
    Pressable,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const SECURITY_SETTINGS_KEY = 'vitalia_security_settings';

export default function SettingsScreen({ navigation }: Props) {
    const [isSecurityActive, setIsSecurityActive] = useState(false);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            loadSecurityStatus();
        });
        return unsubscribe;
    }, [navigation]);

    const loadSecurityStatus = async () => {
        try {
            const settingsStr = await AsyncStorage.getItem(SECURITY_SETTINGS_KEY);
            if (settingsStr) {
                const settings = JSON.parse(settingsStr);
                setIsSecurityActive(settings.enabled);
            }
        } catch (error) {
            console.error('Error loading security status:', error);
        }
    };

    const handleInsuranceCard = () => {
        navigation.navigate('DocumentGallery', { documentType: 'insurance_card' });
    };

    const SettingItem = ({ icon, label, sublabel, color, onPress, rightElement }: any) => (
        <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.7}>
            <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={22} color={color} />
            </View>
            <View style={styles.itemText}>
                <Text style={styles.itemLabel}>{label}</Text>
                {sublabel && <Text style={styles.itemSublabel}>{sublabel}</Text>}
            </View>
            {rightElement || <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Paramètres</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Compte & Profil</Text>
                        <View style={styles.card}>
                            <SettingItem
                                icon="person-outline"
                                label="Mon Profil"
                                sublabel="Gérer vos informations personnelles"
                                color="#039790"
                                onPress={() => navigation.navigate('Profile')}
                            />
                            <View style={styles.divider} />
                            <SettingItem
                                icon="notifications-outline"
                                label="Notifications"
                                sublabel="Gérer vos alertes et rappels"
                                color="#3B82F6"
                                onPress={() => { }}
                            />
                        </View>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Sécurité & Confidentialité</Text>
                        <View style={styles.card}>
                            <SettingItem
                                icon="finger-print-outline"
                                label="Sécurité"
                                sublabel={isSecurityActive ? "Verrouillage actif" : "Accès par code ou biométrie"}
                                color="#8B5CF6"
                                onPress={() => navigation.navigate('Security')}
                            />
                            <View style={styles.divider} />
                            <SettingItem
                                icon="card-outline"
                                label="Carte d'assurance"
                                sublabel="Recto / Verso"
                                color="#D946EF"
                                onPress={handleInsuranceCard}
                            />
                            <View style={styles.divider} />
                            <SettingItem
                                icon="shield-checkmark-outline"
                                label="Données & Confidentialité"
                                color="#10B981"
                                onPress={() => navigation.navigate('Privacy')}
                            />
                        </View>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Aide & Support</Text>
                        <View style={styles.card}>
                            <SettingItem
                                icon="help-circle-outline"
                                label="Centre d'aide"
                                color="#64748B"
                                onPress={() => navigation.navigate('FAQ')}
                            />
                            <View style={styles.divider} />
                            <SettingItem
                                icon="chatbubble-ellipses-outline"
                                label="Contacter le support"
                                color="#64748B"
                                onPress={() => { }}
                            />
                        </View>
                    </View>

                    <TouchableOpacity
                        style={styles.logoutButton}
                        onPress={async () => {
                            try {
                                await AsyncStorage.setItem('vitala_user_logged_out', 'true');
                                navigation.reset({
                                    index: 0,
                                    routes: [{ name: 'Onboarding' as any }],
                                });
                            } catch (e) {
                                console.error('Error during logout:', e);
                                navigation.reset({
                                    index: 0,
                                    routes: [{ name: 'Onboarding' as any }],
                                });
                            }
                        }}
                    >
                        <Ionicons name="log-out-outline" size={20} color="#EF4444" />
                        <Text style={styles.logoutText}>Déconnexion</Text>
                    </TouchableOpacity>

                    <Text style={styles.versionText}>Vitalia v1.0.2 - Premium</Text>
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
    scrollContent: { padding: 20, paddingBottom: 40 },
    section: { marginBottom: 25 },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#64748B', marginLeft: 10, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
    card: { backgroundColor: '#FFFFFF', borderRadius: 24, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
    item: { flexDirection: 'row', alignItems: 'center', padding: 15 },
    iconContainer: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    itemText: { flex: 1, marginLeft: 15 },
    itemLabel: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
    itemSublabel: { fontSize: 13, color: '#64748B', marginTop: 2 },
    divider: { height: 1, backgroundColor: '#F1F5F9', marginLeft: 65 },
    logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF2F2', padding: 16, borderRadius: 20, marginTop: 10 },
    logoutText: { color: '#EF4444', fontWeight: '800', marginLeft: 10, fontSize: 16 },
    versionText: { textAlign: 'center', color: '#94A3B8', fontSize: 12, marginTop: 30, fontWeight: '600' },
});
