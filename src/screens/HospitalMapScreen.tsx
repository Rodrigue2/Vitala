import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import * as Location from 'expo-location';
import { CLINIQUES_SEED_DATA } from '../data/cliniques_data';
import SecurityService from '../services/SecurityService';

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    // Haversine formula
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
};

const HospitalMapScreen = ({ navigation }: any) => {
    const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        (async () => {
            try {
                let { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    setErrorMsg('Permission de localisation refusée');
                    setLoading(false);
                    return;
                }

                let location = await Location.getCurrentPositionAsync({});
                setUserLocation(location);
            } catch (e) {
                console.error(e);
                setErrorMsg('Erreur lors de la localisation');
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const hospitals = [...CLINIQUES_SEED_DATA].map(h => {
        let distance = null;
        if (userLocation) {
            distance = calculateDistance(
                userLocation.coords.latitude,
                userLocation.coords.longitude,
                h.latitude,
                h.longitude
            );
        }
        return { ...h, distance };
    }).sort((a, b) => {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
    });

    const openMaps = (lat: number, lon: number, label: string) => {
        const url = Platform.select({
            ios: `maps:0,0?q=${label}@${lat},${lon}`,
            android: `geo:0,0?q=${lat},${lon}(${label})`,
            web: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
        });
        SecurityService.setSkipNextLock(true);
        if (url) Linking.openURL(url);
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#0F172A" />
                    </Pressable>
                    <Text style={styles.headerTitle}>Hôpital le plus proche</Text>
                </View>

                {loading ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color="#039790" />
                        <Text style={styles.loadingText}>Localisation en cours...</Text>
                    </View>
                ) : (
                    <ScrollView contentContainerStyle={styles.list}>
                        {errorMsg && (
                            <View style={styles.errorBanner}>
                                <Ionicons name="warning" size={20} color="#991B1B" />
                                <Text style={styles.errorText}>{errorMsg}</Text>
                            </View>
                        )}
                        {hospitals.map((h, i) => (
                            <View key={i} style={styles.card}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.iconBox}>
                                        <Ionicons name="business" size={24} color="#039790" />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.hospitalName}>{h.nom}</Text>
                                        <Text style={styles.hospitalArea}>{h.commune}, {h.quartier}</Text>
                                    </View>
                                    {h.distance !== null && (
                                        <View style={styles.distanceBadge}>
                                            <Text style={styles.distanceText}>{h.distance.toFixed(1)} km</Text>
                                        </View>
                                    )}
                                </View>
                                <Text style={styles.hospitalDesc}>{h.description}</Text>
                                <View style={styles.cardActions}>
                                    <Pressable 
                                        style={styles.actionBtn}
                                        onPress={() => {
                                            SecurityService.setSkipNextLock(true);
                                            Linking.openURL(`tel:${h.contacts}`);
                                        }}
                                    >
                                        <Ionicons name="call" size={18} color="#039790" />
                                        <Text style={styles.actionBtnText}>Appeler</Text>
                                    </Pressable>
                                    <Pressable 
                                        style={[styles.actionBtn, styles.primaryAction]}
                                        onPress={() => openMaps(h.latitude, h.longitude, h.nom)}
                                    >
                                        <Ionicons name="map" size={18} color="#FFF" />
                                        <Text style={[styles.actionBtnText, { color: '#FFF' }]}>Itinéraire</Text>
                                    </Pressable>
                                </View>
                            </View>
                        ))}
                    </ScrollView>
                )}
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, paddingBottom: 12 },
    backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 16, fontSize: 14, color: '#64748B', fontWeight: '600' },
    list: { padding: 24, gap: 16 },
    card: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    iconBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#F0FDFA', justifyContent: 'center', alignItems: 'center' },
    hospitalName: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    hospitalArea: { fontSize: 12, color: '#64748B', marginTop: 2 },
    distanceBadge: { backgroundColor: '#F0FDFA', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    distanceText: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
    hospitalDesc: { fontSize: 14, color: '#64748B', lineHeight: 20, marginBottom: 20 },
    cardActions: { flexDirection: 'row', gap: 12 },
    actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: '#039790' },
    primaryAction: { backgroundColor: '#039790' },
    actionBtnText: { fontSize: 14, fontWeight: '700', color: '#039790' },
    errorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', padding: 12, borderRadius: 12, marginBottom: 8, gap: 8 },
    errorText: { color: '#991B1B', fontSize: 13, fontWeight: '600' }
});

export default HospitalMapScreen;
