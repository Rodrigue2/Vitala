import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Alert,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { PharmacyService, Ordonnance } from '../services/PharmacyService';
import { LinearGradient } from 'expo-linear-gradient';
import SecurityService from '../services/SecurityService';
import * as ImagePicker from 'expo-image-picker';

const { width, height } = Dimensions.get('window');

const OrdonnancesScreen = () => {
  const navigation = useNavigation<any>();
  const [ordonnances, setOrdonnances] = useState<Ordonnance[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const ordData = await PharmacyService.getAllOrdonnances();
    setOrdonnances(ordData);
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const handleScanOrdonnance = () => {
    Alert.alert(
      "Scanner une ordonnance",
      "Veuillez choisir une option",
      [
        { text: "Prendre une photo", onPress: () => takePhoto() },
        { text: "Importer depuis la galerie", onPress: () => pickImage() },
        { text: "Annuler", style: "cancel" }
      ]
    );
  };

  const processImage = async (imageUri: string) => {
    await PharmacyService.addOrdonnanceScanee(imageUri);
    loadData();
    Alert.alert("Succès", "Votre ordonnance a été ajoutée avec succès !");
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission requise", "Nous avons besoin de la permission d'accéder à votre caméra.");
      return;
    }
    SecurityService.setSkipNextLock(true);
    let result = await ImagePicker.launchCameraAsync({ allowsEditing: false, quality: 0.7 });
    if (!result.canceled && result.assets && result.assets[0].uri) {
      processImage(result.assets[0].uri);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission requise", "Nous avons besoin de la permission d'accéder à vos photos.");
      return;
    }
    SecurityService.setSkipNextLock(true);
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.7,
    });
    if (!result.canceled && result.assets && result.assets[0].uri) {
      processImage(result.assets[0].uri);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#F8FAFC', '#F1F5F9']}
        style={StyleSheet.absoluteFillObject}
      />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>

        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </Pressable>
          <Text style={styles.screenTitle}>Pharmacie & Ordonnances</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* BLOC PHARMACIE PREMIUM (FIXED) */}
        <View style={styles.heroContainer}>
          <LinearGradient
            colors={['#1E3A8A', '#1E40AF', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBlock}
          >
            <View style={styles.deco1} />
            <View style={styles.deco2} />

            <Text style={styles.heroTitle}>Pharmacie</Text>
            <Text style={styles.heroSubtitle}>Médicaments · Ordonnances · Livraison</Text>

            <Pressable onPress={() => navigation.navigate('MedicamentSearch')} style={styles.searchBar}>
              <View style={styles.searchIconBg}>
                <Ionicons name="search" size={18} color="#2563EB" />
              </View>
              <Text style={styles.searchPlaceholder}>Trouvez votre médicament en 30s</Text>
              <Ionicons name="chevron-forward" size={16} color="#94A3B8" style={{ marginRight: 12 }} />
            </Pressable>

            <View style={styles.actionsRow}>
              <Pressable style={styles.actionBtnPrimary} onPress={handleScanOrdonnance}>
                <View style={styles.actionIconBg}>
                  <Ionicons name="camera" size={20} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.actionBtnTitle}>Scanner</Text>
                  <Text style={styles.actionBtnSub}>Ordonnance</Text>
                </View>
              </Pressable>

              <Pressable style={styles.actionBtnSecondary} onPress={() => navigation.navigate('Pharmacie')}>
                <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Ionicons name="location" size={20} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.actionBtnTitle}>Pharmacies</Text>
                  <Text style={styles.actionBtnSub}>Proches</Text>
                </View>
              </Pressable>
            </View>
          </LinearGradient>
        </View>

          {/* HISTORIQUE (TITLE FIXED) */}
          <View style={styles.historyFixedHeader}>
            <Text style={styles.sectionTitleHeader}>Historique des Ordonnances</Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
            <View style={styles.historyListContent}>
              {loading ? (
                <Text style={{ textAlign: 'center', marginTop: 40, color: '#64748B' }}>Chargement...</Text>
              ) : ordonnances.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconBg}>
                  <Ionicons name="folder-open-outline" size={36} color="#CBD5E1" />
                </View>
                <Text style={styles.emptyText}>Aucune ordonnance</Text>
                <Text style={styles.emptySubText}>Scannez ou importez une ordonnance pour commencer</Text>
              </View>
            ) : (
              ordonnances.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => navigation.navigate('DetailOrdonnance', { id: item.id })}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
                >
                  <View style={styles.cardLeft}>
                    {item.image_uri ? (
                      <Image source={{ uri: item.image_uri }} style={styles.docIconImage} />
                    ) : (
                      <LinearGradient colors={['#EFF6FF', '#DBEAFE']} style={styles.docIcon}>
                        <Ionicons name="document-text" size={22} color="#2563EB" />
                      </LinearGradient>
                    )}
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      Ordonnance #{item.code_ordonnance?.slice(-6) || item.id}
                    </Text>
                    <Text style={styles.cardSub}>Dr. {item.medecin || 'Inconnu'}</Text>
                    <View style={styles.cardDateRow}>
                      <Ionicons name="calendar-outline" size={11} color="#94A3B8" />
                      <Text style={styles.cardDate}>
                        {new Date(item.date_creation || Date.now()).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.cardRight}>
                    <LinearGradient colors={['#2563EB', '#1D4ED8']} style={styles.openBtn}>
                      <Text style={styles.openBtnText}>Ouvrir</Text>
                      <Ionicons name="chevron-forward" size={13} color="#FFF" />
                    </LinearGradient>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default OrdonnancesScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
  },
  backButton: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  screenTitle: { fontSize: 16, fontWeight: '800', color: '#2563EB' },

  heroContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  heroBlock: {
    borderRadius: 28,
    padding: 24,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#1E3A8A', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.3, shadowRadius: 20 },
      android: { elevation: 10 },
    }),
  },
  deco1: {
    position: 'absolute', width: 180, height: 180,
    borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.05)',
    top: -50, right: -50,
  },
  deco2: {
    position: 'absolute', width: 120, height: 120,
    borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -30, left: -20,
  },




  heroTitle: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: -1, marginBottom: 4 },
  heroSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '500', marginBottom: 20 },

  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16, height: 52, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 10, elevation: 4,
  },
  searchIconBg: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center', justifyContent: 'center',
    marginLeft: 8, marginRight: 10,
  },
  searchPlaceholder: { color: '#94A3B8', fontSize: 13, fontWeight: '500', flex: 1 },

  actionsRow: { flexDirection: 'row', gap: 12 },
  actionBtnPrimary: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  actionBtnSecondary: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  actionIconBg: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  actionBtnTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  actionBtnSub: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '500', marginTop: 1 },

  historyFixedHeader: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 10, backgroundColor: '#F8FAFC' },
  historyListContent: { paddingHorizontal: 24, paddingTop: 5 },
  sectionTitleHeader: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 5 },

  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20, padding: 14,
    marginBottom: 12,
    borderWidth: 1, borderColor: '#F1F5F9',
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 12 },
      android: { elevation: 2 },
    }),
  },
  cardLeft: { marginRight: 14 },
  docIcon: {
    width: 50, height: 50, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  docIconImage: { width: 50, height: 50, borderRadius: 16 },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 3 },
  cardSub: { fontSize: 13, color: '#64748B', fontWeight: '500', marginBottom: 4 },
  cardDateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardDate: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  cardRight: { alignItems: 'flex-end' },
  openBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 12, gap: 4,
  },
  openBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  emptyState: { alignItems: 'center', marginTop: 40, marginBottom: 40 },
  emptyIconBg: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: '#F8FAFC',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#475569', marginBottom: 6 },
  emptySubText: { fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 },
});
