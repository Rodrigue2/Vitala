import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    TouchableOpacity,
    Image,
    Alert,
    Dimensions,
    ActivityIndicator,
    Platform,
    Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { saveRadiologyEntry, getRadiologyHistory, deleteRadiologyEntry, RadiologyEntry } from '../services/database';
import SecurityService from '../services/SecurityService';

const { width } = Dimensions.get('window');

export default function CancerRadiologyScreen() {
    const navigation = useNavigation();
    const [history, setHistory] = useState<RadiologyEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    // New entry state
    const [newEntry, setNewEntry] = useState<{
        type: 'mammographie' | 'echographie';
        image_uri: string | null;
        notes: string;
    }>({
        type: 'mammographie',
        image_uri: null,
        notes: ''
    });

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        setLoading(true);
        try {
            const data = await getRadiologyHistory(5);
            setHistory(data);
        } catch (error) {
            console.error('Error loading radiology history:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePickImage = async (useCamera: boolean) => {
        try {
            let result;
            if (useCamera) {
                SecurityService.setSkipNextLock(true);
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert('Permission refusée', 'L\'accès à la caméra est requis.');
                    return;
                }
                result = await ImagePicker.launchCameraAsync({
                    mediaTypes: ImagePicker.MediaTypeOptions.Images,
                    allowsEditing: false,
                    quality: 0.7,
                });
            } else {
                SecurityService.setSkipNextLock(true);
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert('Permission refusée', 'L\'accès à la galerie est requis.');
                    return;
                }
                result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ImagePicker.MediaTypeOptions.Images,
                    allowsEditing: false,
                    quality: 0.7,
                });
            }

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const uri = result.assets[0].uri;
                setSaving(true);

                try {
                    await saveRadiologyEntry({
                        date_examen: new Date().toISOString(),
                        type: newEntry.type,
                        image_uri: uri,
                        notes: newEntry.notes
                    });

                    Alert.alert('Succès', 'Examen enregistré avec succès.');
                    setModalVisible(false);
                    setNewEntry({ type: 'mammographie', image_uri: null, notes: '' });
                    loadHistory();
                } catch (saveErr) {
                    console.error('Error auto-saving radiology:', saveErr);
                    Alert.alert('Erreur', 'Impossible d\'enregistrer l\'examen.');
                } finally {
                    setSaving(false);
                }
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Erreur', 'Impossible de récupérer l\'image.');
        }
    }; const handleDelete = async (id: number) => {
        Alert.alert(
            'Supprimer l\'examen',
            'Êtes-vous sûr de vouloir supprimer cet examen ? Cette action est irréversible.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteRadiologyEntry(id);
                            loadHistory();
                        } catch (error) {
                            Alert.alert('Erreur', 'Impossible de supprimer l\'examen.');
                        }
                    }
                }
            ]
        );
    };

    const renderHistoryItem = (item: RadiologyEntry) => (
        <View key={item.id} style={styles.historyCard}>
            <View style={styles.cardHeader}>
                <View style={styles.headerLeft}>
                    <View style={[styles.typeBadge, { backgroundColor: item.type === 'mammographie' ? '#FDF2F8' : '#EFF6FF' }]}>
                        <Text style={[styles.typeBadgeText, { color: item.type === 'mammographie' ? '#DB2777' : '#2563EB' }]}>
                            {item.type === 'mammographie' ? 'Mammographie' : 'Échographie'}
                        </Text>
                    </View>
                    <Text style={styles.dateText}>
                        {new Date(item.date_examen).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                        })}
                    </Text>
                </View>
                <TouchableOpacity onPress={() => item.id && handleDelete(item.id)} style={styles.deleteBtn}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                </TouchableOpacity>
            </View>

            <TouchableOpacity activeOpacity={0.9} onPress={() => setPreviewImage(item.image_uri)}>
                <Image source={{ uri: item.image_uri }} style={styles.cardImage} resizeMode="cover" />
                <View style={styles.zoomIcon}>
                    <Ionicons name="expand-outline" size={20} color="#FFFFFF" />
                </View>
            </TouchableOpacity>

            {item.notes ? (
                <Text style={styles.cardNotes} numberOfLines={2}>{item.notes}</Text>
            ) : null}
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <LinearGradient colors={['#FDF2F8', '#FFFFFF']} style={styles.header}>
                <View style={styles.headerTop}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#DB2777" />
                    </Pressable>
                    <Text style={styles.headerTitle}>Radiologie Mammaire</Text>
                    <View style={{ width: 40 }} />
                </View>
                <Text style={styles.headerSubtitle}>Suivi de vos examens d'imagerie</Text>
            </LinearGradient>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.infoBox}>
                    <Ionicons name="information-circle-outline" size={20} color="#DB2777" />
                    <Text style={styles.infoText}>
                        Gardez une trace de vos 5 dernières mammographies ou échographies pour un suivi optimal.
                    </Text>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Historique récent</Text>
                    <Text style={styles.limitLabel}>{history.length}/5</Text>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color="#DB2777" style={{ marginTop: 40 }} />
                ) : history.length > 0 ? (
                    history.map(renderHistoryItem)
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="images-outline" size={64} color="#FBCFE8" />
                        <Text style={styles.emptyText}>Aucun examen enregistré</Text>
                        <Text style={styles.emptySubtext}>Commencez par ajouter votre dernier résultat.</Text>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            <Pressable
                style={styles.fab}
                onPress={() => setModalVisible(true)}
            >
                <LinearGradient
                    colors={['#DB2777', '#BE185D']}
                    style={styles.fabGradient}
                >
                    <Ionicons name="add" size={32} color="#FFFFFF" />
                </LinearGradient>
            </Pressable>

            {/* Add Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Ajouter un examen</Text>
                            <Pressable onPress={() => setModalVisible(false)} style={styles.modalClose}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.label}>Type d'examen</Text>
                            <View style={styles.typeSelector}>
                                <Pressable
                                    style={[styles.typeOption, newEntry.type === 'mammographie' && styles.typeOptionActive]}
                                    onPress={() => setNewEntry(prev => ({ ...prev, type: 'mammographie' }))}
                                >
                                    <Ionicons
                                        name="fitness-outline"
                                        size={20}
                                        color={newEntry.type === 'mammographie' ? '#DB2777' : '#64748B'}
                                    />
                                    <Text style={[styles.typeOptionText, newEntry.type === 'mammographie' && styles.typeOptionTextActive]}>
                                        Mammographie
                                    </Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.typeOption, newEntry.type === 'echographie' && styles.typeOptionActive]}
                                    onPress={() => setNewEntry(prev => ({ ...prev, type: 'echographie' }))}
                                >
                                    <Ionicons
                                        name="pulse-outline"
                                        size={20}
                                        color={newEntry.type === 'echographie' ? '#DB2777' : '#64748B'}
                                    />
                                    <Text style={[styles.typeOptionText, newEntry.type === 'echographie' && styles.typeOptionTextActive]}>
                                        Échographie
                                    </Text>
                                </Pressable>
                            </View>

                            <Text style={styles.label}>Action</Text>
                            {saving ? (
                                <View style={styles.loadingContainer}>
                                    <ActivityIndicator size="large" color="#DB2777" />
                                    <Text style={styles.loadingText}>Enregistrement en cours...</Text>
                                </View>
                            ) : (
                                <View style={styles.imageButtons}>
                                    <Pressable
                                        style={styles.imagePickerBtn}
                                        onPress={() => handlePickImage(true)}
                                    >
                                        <Ionicons name="camera" size={32} color="#DB2777" />
                                        <Text style={styles.imageBtnText}>Prendre photo & Enregistrer</Text>
                                    </Pressable>
                                    <View style={{ width: 15 }} />
                                    <Pressable
                                        style={styles.imagePickerBtn}
                                        onPress={() => handlePickImage(false)}
                                    >
                                        <Ionicons name="image" size={32} color="#DB2777" />
                                        <Text style={styles.imageBtnText}>Galerie & Enregistrer</Text>
                                    </Pressable>
                                </View>
                            )}

                            <View style={{ height: 30 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Preview Modal */}
            <Modal
                visible={!!previewImage}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setPreviewImage(null)}
            >
                <View style={styles.previewModalOverlay}>
                    <TouchableOpacity
                        style={styles.previewCloseBtn}
                        onPress={() => setPreviewImage(null)}
                    >
                        <Ionicons name="close" size={30} color="#FFFFFF" />
                    </TouchableOpacity>
                    {previewImage && (
                        <Image
                            source={{ uri: previewImage }}
                            style={styles.fullImage}
                            resizeMode="contain"
                        />
                    )}
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { padding: 20, paddingTop: 10, borderBottomWidth: 1, borderBottomColor: '#FDF2F8' },
    headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#DB2777', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '700', color: '#1E293B' },
    headerSubtitle: { fontSize: 14, color: '#64748B', marginTop: 8, textAlign: 'center' },
    scrollContent: { padding: 20 },
    infoBox: { flexDirection: 'row', backgroundColor: '#FFF5F7', padding: 12, borderRadius: 12, marginBottom: 25, alignItems: 'center' },
    infoText: { flex: 1, fontSize: 13, color: '#9D174D', marginLeft: 10, lineHeight: 18 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B' },
    limitLabel: { fontSize: 14, fontWeight: '600', color: '#DB2777', backgroundColor: '#FDF2F8', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    historyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, marginBottom: 20, padding: 16, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    deleteBtn: { padding: 4 },
    typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    typeBadgeText: { fontSize: 12, fontWeight: '600' },
    dateText: { fontSize: 14, color: '#64748B', fontWeight: '500' },
    cardImage: { width: '100%', height: 200, borderRadius: 12, backgroundColor: '#F8FAFC' },
    zoomIcon: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20, padding: 8 },
    cardNotes: { fontSize: 14, color: '#475569', marginTop: 12, fontStyle: 'italic' },
    emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60, paddingHorizontal: 40 },
    emptyText: { fontSize: 18, fontWeight: '600', color: '#64748B', marginTop: 15 },
    emptySubtext: { fontSize: 14, color: '#94A3B8', textAlign: 'center', marginTop: 8 },
    fab: { position: 'absolute', bottom: 30, right: 30, width: 64, height: 64, borderRadius: 32, shadowColor: '#DB2777', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
    fabGradient: { flex: 1, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
    modalTitle: { fontSize: 20, fontWeight: '700', color: '#1E293B' },
    modalClose: { padding: 4 },
    label: { fontSize: 16, fontWeight: '600', color: '#475569', marginBottom: 12 },
    typeSelector: { flexDirection: 'row', marginBottom: 25 },
    typeOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, marginRight: 10 },
    typeOptionActive: { borderColor: '#DB2777', backgroundColor: '#FFF5F7' },
    typeOptionText: { fontSize: 14, fontWeight: '600', color: '#64748B', marginLeft: 8 },
    typeOptionTextActive: { color: '#DB2777' },
    imageButtons: { flexDirection: 'row' },
    imagePickerBtn: { flex: 1, backgroundColor: '#FDF2F8', borderRadius: 16, padding: 20, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: '#FBCFE8' },
    imageBtnText: { fontSize: 12, fontWeight: '600', color: '#DB2777', marginTop: 8, textAlign: 'center' },
    loadingContainer: { alignItems: 'center', justifyContent: 'center', padding: 30, backgroundColor: '#FFF5F7', borderRadius: 16 },
    loadingText: { marginTop: 15, fontSize: 14, color: '#DB2777', fontWeight: '600' },
    // Preview Styles
    previewModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
    previewCloseBtn: { position: 'absolute', top: 50, right: 20, zIndex: 10, padding: 10 },
    fullImage: { width: '100%', height: '80%' }
});
