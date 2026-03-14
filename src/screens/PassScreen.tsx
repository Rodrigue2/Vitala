import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Platform,
    Dimensions,
    Modal,
    ActivityIndicator,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import QRCode from 'react-native-qrcode-svg';
import { getPatientProfile, updateMedicalProfile, getHBTypeByDossier, evaluateHBRisk } from '../services/database';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'Pass'>;

const PassScreen = ({ navigation }: Props) => {
    const [profile, setProfile] = useState<any>(null);
    const [isScannerVisible, setIsScannerVisible] = useState(false);
    const [scanned, setScanned] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();
    const [isTypeVisible, setIsTypeVisible] = useState(false);
    const [isTypeModalVisible, setIsTypeModalVisible] = useState(false);
    const bloodTypes = ['AA', 'AS', 'SS', 'AC', 'SC'];

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        const p = await getPatientProfile();
        setProfile(p);
    };

    const handleUpdateType = async (type: string) => {
        try {
            await updateMedicalProfile('electrophorese_hb', type);
            setProfile({ ...profile, electrophorese_hb: type });
            setIsTypeModalVisible(false);
            Alert.alert("Succès", "Le type d'électrophorèse a été mis à jour.");
        } catch (error) {
            console.error("Erreur lors de la mise à jour du type:", error);
            Alert.alert("Erreur", "Impossible de mettre à jour le type.");
        }
    };

    const openScanner = async () => {
        if (!permission?.granted) {
            const { status } = await requestPermission();
            if (status !== 'granted') {
                Alert.alert("Permission requise", "L'accès à la caméra est nécessaire pour scanner un Pass.");
                return;
            }
        }
        setScanned(false);
        setIsScannerVisible(true);
    };

    const handleBarcodeScanned = async ({ type, data }: any) => {
        setScanned(true);
        setIsScannerVisible(false);

        const monType = profile?.electrophorese_hb;
        if (!monType) {
            Alert.alert(
                "Profil Incomplet",
                "Vous devez renseigner votre type d'électrophorèse HB avant de pouvoir vérifier une compatibilité.",
                [
                    { text: "Annuler", style: "cancel" },
                    { text: "Renseigner", onPress: () => setIsTypeModalVisible(true) }
                ]
            );
            return;
        }

        // Nouvelle logique de parse : le QR code contient "DOSSIER_CODE|HB_TYPE"
        const [scannedDossier, scannedHb] = data.split('|');
        const dossierCode = scannedDossier || data;

        if (dossierCode === profile?.code_dossier) {
            Alert.alert("Erreur", "Vous ne pouvez pas scanner votre propre pass.");
            return;
        }

        // Récupérer le type du partenaire : priorité à la donnée du QR sinon DB
        let partenaireType = scannedHb;
        if (!partenaireType) {
            partenaireType = await getHBTypeByDossier(dossierCode);
        }

        if (!partenaireType) {
            Alert.alert(
                "Donnée manquante",
                "Le partenaire scanné n'a pas encore renseigné son type d'électrophorèse HB. Demandez-lui de le faire dans son Pass Vitalia.",
                [{ text: "OK" }]
            );
            return;
        }

        // Navigation vers la nouvelle page de résultat
        navigation.navigate('ResultatDrepanocytose', {
            monType: monType,
            partenaireType: partenaireType,
            monNom: profile?.prenom || 'Moi',
            partenaireNom: scannedHb ? (data.split('|')[2] || 'Partenaire') : 'Partenaire'
        });
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />

            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 100 }}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.headerSubtitle}>Identité Numérique</Text>
                            <Text style={styles.headerTitle}>Pass Vitalia</Text>
                        </View>
                        <Pressable
                            onPress={() => navigation.navigate('Notification')}
                            style={styles.headerIconBtn}
                        >
                            <Ionicons name="notifications-outline" size={24} color="#334155" />
                        </Pressable>
                    </View>

                    {/* Pass Card */}
                    <View style={styles.passContainer}>
                        <LinearGradient
                            colors={['#039790', '#02665E']}
                            style={styles.passCard}
                        >
                            <View style={styles.passHeader}>
                                <View style={styles.brandRow}>
                                    <View style={styles.logoCircle}>
                                        <Ionicons name="shield-checkmark" size={20} color="#039790" />
                                    </View>
                                    <Text style={styles.brandName}>VITALIA PASS</Text>
                                </View>
                                <View style={styles.statusBadge}>
                                    <Text style={styles.statusText}>ACTIF</Text>
                                </View>
                            </View>

                            <Pressable style={styles.qrContainer} onPress={openScanner}>
                                <View style={styles.qrWrapper}>
                                    <QRCode
                                        value={profile?.code_dossier ? `${profile.code_dossier}|${profile.electrophorese_hb || ''}|${profile.prenom || ''}` : 'VITALIA-PENDING'}
                                        size={width * 0.5}
                                        color="#0F172A"
                                        backgroundColor="white"
                                        quietZone={10}
                                    />
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 15, gap: 5 }}>
                                    <Ionicons name="scan" size={16} color="rgba(255,255,255,0.8)" />
                                    <Text style={styles.qrInstructions}>Toucher pour scanner un pass</Text>
                                </View>
                            </Pressable>

                            <View style={styles.passFooter}>
                                <View style={styles.patientInfo}>
                                    <Text style={styles.infoLabel}>PATIENT</Text>
                                    <Text style={styles.infoValue}>{profile?.nom || 'Chargement...'}</Text>
                                </View>
                                <View style={styles.patientInfo}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Text style={styles.infoLabel}>ÉLECTROPHORÈSE HB</Text>
                                        <Pressable onPress={() => setIsTypeVisible(!isTypeVisible)} hitSlop={10}>
                                            <Ionicons name={isTypeVisible ? "eye-off-outline" : "eye-outline"} size={14} color="rgba(255,255,255,0.6)" />
                                        </Pressable>
                                    </View>
                                    <Pressable onPress={() => isTypeVisible && setIsTypeModalVisible(true)}>
                                        <Text style={[styles.infoValue, isTypeVisible && !profile?.electrophorese_hb && { textDecorationLine: 'underline', color: 'rgba(255,255,255,0.8)' }]}>
                                            {isTypeVisible ? (profile?.electrophorese_hb || 'À renseigner') : '***'}
                                        </Text>
                                    </Pressable>
                                </View>
                            </View>
                        </LinearGradient>

                        {/* Decoration */}
                        <View style={styles.cardHoleLeft} />
                        <View style={styles.cardHoleRight} />
                    </View>

                    {/* Details Section */}
                    <View style={styles.infoSection}>
                        <Text style={styles.sectionTitle}>Informations d'urgence</Text>

                        <View style={styles.emergencyInfoBox}>
                            <View style={styles.emergencyIconBox}>
                                <Ionicons name="warning" size={24} color="#F59E0B" />
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                                <Text style={styles.emergencyText}>
                                    Protégez vos futurs enfants de la drépanocytose.
                                </Text>
                                <Text style={styles.emergencySubtext}>
                                    Un simple test d’électrophorèse de l’hémoglobine peut faire toute la différence.{'\n'}
                                    Scannez le QR code de votre partenaire pour vérifier votre compatibilité génétique. 💛
                                </Text>
                            </View>
                        </View>

                        <View style={styles.securityNote}>
                            <Ionicons name="lock-closed-outline" size={16} color="#64748B" />
                            <Text style={styles.securityText}>
                                Vos données sont chiffrées. Seuls les professionnels de santé autorisés peuvent scanner ce code.
                            </Text>
                        </View>
                    </View>

                </ScrollView>

                {/* Bottom Nav (Consistent with Home1) */}
                <View style={styles.bottomNav}>
                    <Pressable onPress={() => navigation.navigate('Home')} style={styles.navButton}>
                        <Ionicons name="home-outline" size={20} color="#6B7280" />
                        <Text style={styles.navItem}>Home</Text>
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate('Plan')} style={styles.navButton}>
                        <Ionicons name="ribbon-outline" size={20} color="#6B7280" />
                        <Text style={styles.navItem}>Plans</Text>
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate('Pharmacie')} style={styles.navButton}>
                        <Ionicons name="medkit-outline" size={20} color="#6B7280" />
                        <Text style={styles.navItem}>Pharma</Text>
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate('Pass')} style={styles.navButton}>
                        <Ionicons name="qr-code" size={20} color="#039790" />
                        <Text style={[styles.navItem, { color: '#039790', fontWeight: 'bold' }]}>
                            Pass
                        </Text>
                    </Pressable>
                </View>
            </SafeAreaView>

            {/* Modal Sélection Type HB */}
            <Modal
                visible={isTypeModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setIsTypeModalVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setIsTypeModalVisible(false)}
                >
                    <Pressable style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Type d'électrophorèse HB</Text>
                            <Pressable onPress={() => setIsTypeModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </Pressable>
                        </View>

                        <View style={styles.typeGrid}>
                            {bloodTypes.map((type) => (
                                <Pressable
                                    key={type}
                                    style={[
                                        styles.typeCard,
                                        profile?.electrophorese_hb === type && styles.typeCardSelected
                                    ]}
                                    onPress={() => handleUpdateType(type)}
                                >
                                    <Text style={[
                                        styles.typeText,
                                        profile?.electrophorese_hb === type && styles.typeTextSelected
                                    ]}>{type}</Text>
                                    {profile?.electrophorese_hb === type && (
                                        <Ionicons name="checkmark-circle" size={20} color="#039790" style={{ position: 'absolute', top: 8, right: 8 }} />
                                    )}
                                </Pressable>
                            ))}
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Modal Scanner QR Code */}
            <Modal
                visible={isScannerVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsScannerVisible(false)}
            >
                <View style={styles.scannerModalContainer}>
                    <View style={styles.scannerHeader}>
                        <Text style={styles.scannerTitle}>Scanner un Pass</Text>
                        <Pressable onPress={() => setIsScannerVisible(false)} style={styles.closeScannerBtn}>
                            <Ionicons name="close" size={24} color="#FFF" />
                        </Pressable>
                    </View>

                    <View style={styles.cameraContainer}>
                        {isScannerVisible && (
                            <CameraView
                                style={StyleSheet.absoluteFillObject}
                                facing="back"
                                onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                                barcodeScannerSettings={{
                                    barcodeTypes: ["qr"],
                                }}
                            />
                        )}
                        <View style={styles.scannerOverlay}>
                            <View style={styles.scannerTarget} />
                        </View>
                    </View>
                    <Text style={styles.scannerFooterText}>Placez le QR Code dans le cadre</Text>
                </View>
            </Modal>
        </View>
    );
};

export default PassScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        marginTop: 10,
        marginBottom: 20,
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#0F172A',
    },
    headerIconBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
    },

    passContainer: {
        paddingHorizontal: 24,
        marginBottom: 30,
        alignItems: 'center',
    },
    passCard: {
        width: '100%',
        borderRadius: 30,
        padding: 24,
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    passHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 30,
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    logoCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    brandName: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
    },
    statusBadge: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
    },
    statusText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '800',
    },
    qrContainer: {
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 20,
        padding: 20,
        marginBottom: 30,
    },
    qrWrapper: {
        padding: 15,
        backgroundColor: '#FFF',
        borderRadius: 15,
    },
    qrInstructions: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        marginTop: 15,
        fontWeight: '600',
    },
    passFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    patientInfo: {
        gap: 4,
    },
    infoLabel: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1,
    },
    infoValue: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },

    infoSection: {
        paddingHorizontal: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 16,
    },
    emergencyInfoBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#FFFBEB',
        borderRadius: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#FEF3C7',
    },
    emergencyIconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FEF3C7',
        justifyContent: 'center',
        alignItems: 'center',
    },
    emergencyText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#D97706',
        marginBottom: 4,
    },
    emergencySubtext: {
        fontSize: 12,
        color: '#92400E',
        lineHeight: 18,
    },
    securityNote: {
        flexDirection: 'row',
        gap: 10,
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        padding: 12,
        borderRadius: 15,
    },
    securityText: {
        flex: 1,
        fontSize: 11,
        color: '#64748B',
        lineHeight: 16,
    },

    cardHoleLeft: {
        position: 'absolute',
        left: 12,
        top: '60%',
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FFF',
    },
    cardHoleRight: {
        position: 'absolute',
        right: 12,
        top: '60%',
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FFF',
    },

    bottomNav: {
        position: 'absolute',
        bottom: 20,
        left: 16,
        right: 16,
        height: 75,
        backgroundColor: '#FFFFFF',
        borderRadius: 32,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 10,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        paddingHorizontal: 30,
    },
    navButton: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    navItem: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 4,
    },

    // Modal Selection Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    typeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    typeCard: {
        width: '30%',
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    typeCardSelected: {
        backgroundColor: '#F0FDF4',
        borderColor: '#039790',
    },
    typeText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#475569',
    },
    typeTextSelected: {
        color: '#039790',
    },

    // Scanner Styles
    scannerModalContainer: {
        flex: 1,
        backgroundColor: '#000',
    },
    scannerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 50 : 20,
        paddingBottom: 20,
        backgroundColor: 'rgba(0,0,0,0.8)',
        zIndex: 10,
    },
    scannerTitle: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '700',
    },
    closeScannerBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cameraContainer: {
        flex: 1,
        position: 'relative',
    },
    scannerOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    scannerTarget: {
        width: 250,
        height: 250,
        borderWidth: 2,
        borderColor: '#039790',
        backgroundColor: 'transparent',
        borderRadius: 20,
    },
    scannerFooterText: {
        color: '#FFF',
        fontSize: 14,
        textAlign: 'center',
        paddingVertical: 30,
        backgroundColor: 'rgba(0,0,0,0.8)',
    },
});
