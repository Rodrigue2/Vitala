import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import * as Location from 'expo-location';
import { saveActivitePhysique, getActivitesPhysiques, ActivitePhysique } from '../services/database';

const { width } = Dimensions.get('window');

const ActiviteScreen = ({ navigation }: any) => {
    const [history, setHistory] = React.useState<ActivitePhysique[]>([]);
    const [isTracking, setIsTracking] = React.useState(false);
    const [duration, setDuration] = React.useState(0);
    const [distance, setDistance] = React.useState(0);
    const [calories, setCalories] = React.useState(0);
    const [selectedType, setSelectedType] = React.useState<'Marche' | 'Course' | 'Velo'>('Marche');
    const [locSubscription, setLocSubscription] = React.useState<Location.LocationSubscription | null>(null);
    // useRef instead of useState to avoid stale closure in GPS callback
    const lastLocRef = React.useRef<Location.LocationObject | null>(null);
    const distanceRef = React.useRef(0);
    const caloriesRef = React.useRef(0);
    const selectedTypeRef = React.useRef(selectedType);

    React.useEffect(() => { selectedTypeRef.current = selectedType; }, [selectedType]);

    React.useEffect(() => {
        loadHistory();
    }, []);

    React.useEffect(() => {
        let interval: any;
        if (isTracking) {
            interval = setInterval(() => {
                setDuration(d => d + 1);
            }, 1000);
        } else {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [isTracking]);

    const loadHistory = async () => {
        const data = await getActivitesPhysiques();
        setHistory(data);
    };

    const startTracking = async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            alert('Permission de localisation refusée');
            return;
        }

        // Reset refs and state
        distanceRef.current = 0;
        caloriesRef.current = 0;
        lastLocRef.current = null;
        setDuration(0);
        setDistance(0);
        setCalories(0);
        setIsTracking(true);

        const sub = await Location.watchPositionAsync(
            {
                accuracy: Location.Accuracy.High,
                distanceInterval: 5,
            },
            (location) => {
                // Use refs to avoid stale closure - always have latest values
                if (lastLocRef.current) {
                    const d = getDistance(
                        lastLocRef.current.coords.latitude,
                        lastLocRef.current.coords.longitude,
                        location.coords.latitude,
                        location.coords.longitude
                    );
                    const kcalPerKm = selectedTypeRef.current === 'Course' ? 80 : selectedTypeRef.current === 'Velo' ? 30 : 60;
                    distanceRef.current = +(distanceRef.current + d).toFixed(3);
                    caloriesRef.current = Math.floor(caloriesRef.current + d * kcalPerKm);
                    setDistance(distanceRef.current);
                    setCalories(caloriesRef.current);
                }
                lastLocRef.current = location;
            }
        );
        setLocSubscription(sub);
    };

    const durationRef = React.useRef(0);
    React.useEffect(() => { durationRef.current = duration; }, [duration]);

    const stopTracking = async () => {
        setIsTracking(false);
        if (locSubscription) {
            locSubscription.remove();
            setLocSubscription(null);
        }

        // Save if session lasted at least 5 seconds (works on web + mobile)
        const finalDuration = durationRef.current;
        if (finalDuration >= 5) {
            await saveActivitePhysique({
                type_activite: selectedTypeRef.current,
                distance: distanceRef.current,
                duree: finalDuration,
                calories: caloriesRef.current
            });
            await loadHistory();
        }
    };

    const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371; // Radius of the earth in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h > 0 ? h + ':' : ''}${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
    };

    const weeklyData = [
        { day: 'L', value: 45, label: 'Lun' },
        { day: 'M', value: 65, label: 'Mar' },
        { day: 'M', value: 30, label: 'Mer' },
        { day: 'J', value: 85, label: 'Jeu' },
        { day: 'V', value: 55, label: 'Ven' },
        { day: 'S', value: 90, label: 'Sam' },
        { day: 'D', value: 40, label: 'Dim' },
    ];

    // Show last session data when not tracking, or live values during tracking
    const lastSession = history.length > 0 ? history[0] : null;
    const stepsPerKm = selectedType === 'Course' ? 1500 : 1300;
    const estimatedSteps = Math.round(distance * stepsPerKm);
    const lastSessionSteps = lastSession ? Math.round(lastSession.distance * stepsPerKm) : 0;

    const stats = [
        {
            id: 1,
            title: 'Pas',
            value: isTracking
                ? (estimatedSteps > 0 ? estimatedSteps.toLocaleString('fr-FR') : '0')
                : (lastSessionSteps > 0 ? lastSessionSteps.toLocaleString('fr-FR') : '0'),
            target: '',
            icon: 'walk',
            color: ['#F97316', '#EA580C'],
        },
        {
            id: 2,
            title: 'Calories',
            value: isTracking ? calories : (lastSession ? lastSession.calories : 0),
            target: 'kcal',
            icon: 'flame',
            color: ['#EF4444', '#DC2626'],
        },
        {
            id: 3,
            title: 'Distance',
            value: isTracking
                ? Math.round(distance * 1000)
                : (lastSession ? Math.round(lastSession.distance * 1000) : 0),
            target: 'm',
            icon: 'location',
            color: ['#3B82F6', '#2563EB'],
        },
        {
            id: 4,
            title: 'Durée',
            value: isTracking ? formatTime(duration) : (lastSession ? formatTime(lastSession.duree) : '00:00'),
            target: '',
            icon: 'time',
            color: ['#8B5CF6', '#7C3AED'],
        },
    ];

    const maxVal = Math.max(...weeklyData.map(d => d.value));

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={styles.safeArea}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Activité Hebdomadaire</Text>
                    <TouchableOpacity style={styles.menuButton}>
                        <Ionicons name="calendar-outline" size={24} color="#1E293B" />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent}>

                    {/* Main Chart Card */}
                    <View style={styles.chartCard}>
                        <View style={styles.chartHeader}>
                            <Text style={styles.chartTitle}>Aperçu de la semaine</Text>
                            <Text style={styles.chartSubtitle}>24 Jan - 30 Jan</Text>
                        </View>

                        <View style={styles.chartContainer}>
                            {weeklyData.map((item, index) => {
                                const height = (item.value / maxVal) * 120;
                                return (
                                    <View key={index} style={styles.barGroup}>
                                        <View style={styles.barTrack}>
                                            <LinearGradient
                                                colors={item.value > 60 ? ['#F97316', '#EF4444'] : ['#CBD5E1', '#94A3B8']}
                                                style={[styles.barFill, { height: height || 10 }]}
                                            />
                                        </View>
                                        <Text style={styles.dayLabel}>{item.day}</Text>
                                    </View>
                                );
                            })}
                        </View>
                    </View>

                    {/* Stats Grid */}
                    <Text style={styles.sectionTitle}>{isTracking ? 'En direct' : 'Résumé du jour'}</Text>
                    <View style={styles.grid}>
                        {stats.map((stat) => (
                            <View key={stat.id} style={styles.statCard}>
                                <View style={[styles.iconContainer, { backgroundColor: stat.color[0] + '20' }]}>
                                    <Ionicons name={stat.icon as any} size={24} color={stat.color[1]} />
                                </View>
                                <View>
                                    <Text style={styles.statValue}>{stat.value}</Text>
                                    <Text style={styles.statTarget}>{stat.target}</Text>
                                </View>
                                <Text style={styles.statTitle}>{stat.title}</Text>
                            </View>
                        ))}
                    </View>

                    {/* Tracker Controls */}
                    <View style={styles.trackerCard}>
                        {!isTracking ? (
                            <>
                                <View style={styles.typeSelector}>
                                    {(['Marche', 'Course', 'Velo'] as const).map(t => (
                                        <TouchableOpacity
                                            key={t}
                                            onPress={() => setSelectedType(t)}
                                            style={[styles.typeBtn, selectedType === t && styles.typeBtnActive]}
                                        >
                                            <Text style={[styles.typeBtnText, selectedType === t && styles.typeBtnTextActive]}>{t}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <TouchableOpacity onPress={startTracking} style={styles.startBtn}>
                                    <LinearGradient colors={['#F97316', '#EA580C']} style={styles.startGradient}>
                                        <Ionicons name="play" size={24} color="#FFF" />
                                        <Text style={styles.startText}>Commencer</Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <TouchableOpacity onPress={stopTracking} style={styles.stopBtn}>
                                <LinearGradient colors={['#EF4444', '#DC2626']} style={styles.startGradient}>
                                    <Ionicons name="stop" size={24} color="#FFF" />
                                    <Text style={styles.startText}>Terminer</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Activity List */}
                    <Text style={styles.sectionTitle}>Historique Récent</Text>
                    {history.length > 0 ? (
                        history.map((activity, idx) => (
                            <TouchableOpacity key={idx} style={styles.activityRow}>
                                <View style={styles.activityInfo}>
                                    <View style={[styles.activityIcon, { backgroundColor: activity.type_activite === 'Course' ? '#EF4444' : activity.type_activite === 'Velo' ? '#3B82F6' : '#F97316' }]}>
                                        <Ionicons name={activity.type_activite === 'Velo' ? "bicycle-outline" : "walk-outline"} size={20} color="#FFFFFF" />
                                    </View>
                                    <View>
                                        <Text style={styles.activityName}>{activity.type_activite} • {activity.distance} km</Text>
                                        <Text style={styles.activityTime}>
                                            {activity.date_heure ? new Date(activity.date_heure).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Récemment'}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.activityStats}>{formatTime(activity.duree)}</Text>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>Aucune activité enregistrée</Text>
                        </View>
                    )}

                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    menuButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1E293B',
        fontFamily: 'System',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    chartCard: {
        backgroundColor: 'rgba(255,255,255,0.8)',
        borderRadius: 24,
        padding: 24,
        marginBottom: 32,
        borderWidth: 1,
        borderColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
        elevation: 4,
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    chartSubtitle: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '500',
    },
    chartContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        height: 150,
    },
    barGroup: {
        alignItems: 'center',
        gap: 8,
    },
    barTrack: {
        width: 8,
        height: 120,
        backgroundColor: '#F1F5F9',
        borderRadius: 4,
        justifyContent: 'flex-end',
    },
    barFill: {
        width: '100%',
        borderRadius: 4,
    },
    dayLabel: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 16,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 32,
    },
    statCard: {
        width: (width - 56) / 2,
        backgroundColor: 'rgba(255,255,255,0.7)',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    statValue: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
    },
    statTarget: {
        fontSize: 12,
        color: '#94A3B8',
        marginBottom: 4,
    },
    statTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    activityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 1,
    },
    activityInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    activityIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#F97316',
        justifyContent: 'center',
        alignItems: 'center',
    },
    activityName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1E293B',
    },
    activityTime: {
        fontSize: 12,
        color: '#94A3B8',
    },
    trackerCard: {
        marginBottom: 32,
    },
    typeSelector: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 16,
    },
    typeBtn: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        paddingVertical: 12,
        borderRadius: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    typeBtnActive: {
        backgroundColor: '#F97316',
        borderColor: '#F97316',
    },
    typeBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#64748B',
    },
    typeBtnTextActive: {
        color: '#FFFFFF',
    },
    startBtn: {
        borderRadius: 24,
        overflow: 'hidden',
        shadowColor: '#F97316',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 6,
    },
    startGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
        gap: 12,
    },
    startText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '800',
    },
    stopBtn: {
        borderRadius: 24,
        overflow: 'hidden',
        shadowColor: '#EF4444',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 6,
    },
    activityStats: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
    emptyContainer: {
        alignItems: 'center',
        padding: 40,
    },
    emptyText: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '500',
    },
});

export default ActiviteScreen;
