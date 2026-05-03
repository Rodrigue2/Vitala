import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { HealthEngineService } from '../services/HealthEngineService';

const { width } = Dimensions.get('window');

export default function VitaliaProgramsScreen() {
    const navigation = useNavigation<any>();

    const [activePrograms, setActivePrograms] = React.useState<any[]>([]);

    const checkActivePrograms = async () => {
        try {
            const res7 = await AsyncStorage.getItem('@psychology_7day_completed');
            const res14 = await AsyncStorage.getItem('@psychology_14day_completed');
            const res30 = await AsyncStorage.getItem('@psychology_30day_completed');
            const equilibreStarted = await AsyncStorage.getItem('@equilibre_program_started');
            
            const foundActive: any[] = [];

            // Check Equilibre
            if (equilibreStarted === 'true') {
                const currentDay = await HealthEngineService.getCurrentDay();
                if (currentDay <= 90) {
                    foundActive.push({ 
                        id: 'equilibre', 
                        label: 'Programme Équilibre', 
                        currentDay, 
                        totalDays: 90, 
                        color: '#10B981', 
                        route: 'EquilibreDashboard' 
                    });
                }
            }

            // Check Psychology (Only one active at a time usually, but let's check all)
            const psych7 = res7 ? JSON.parse(res7) : [];
            const psych14 = res14 ? JSON.parse(res14) : [];
            const psych30 = res30 ? JSON.parse(res30) : [];

            if (psych30.some((d: any) => d)) {
                const count = psych30.filter((d: boolean) => d).length;
                if (count < 30) foundActive.push({ id: 'psych_30', label: 'Mental 30 jrs', currentDay: count + 1, totalDays: 30, color: '#8B5CF6', route: 'PsychologyThirtyDay' });
            } else if (psych14.some((d: any) => d)) {
                const count = psych14.filter((d: boolean) => d).length;
                if (count < 14) foundActive.push({ id: 'psych_14', label: 'Mental 14 jrs', currentDay: count + 1, totalDays: 14, color: '#8B5CF6', route: 'PsychologyFourteenDay' });
            } else if (psych7.some((d: any) => d)) {
                const count = psych7.filter((d: boolean) => d).length;
                if (count < 7) foundActive.push({ id: 'psych_7', label: 'Mental 7 jrs', currentDay: count + 1, totalDays: 7, color: '#8B5CF6', route: 'PsychologySevenDay' });
            }

            setActivePrograms(foundActive);
        } catch (e) {
            console.error(e);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            checkActivePrograms();
        }, [])
    );

    const programs = [
        { 
            id: 'equilibre', 
            label: 'Programme Équilibre', 
            sub: 'Équilibre métabolique & 90 jours', 
            icon: 'fitness', 
            color: '#10B981', 
            route: 'EquilibreDashboard' 
        },
        { 
            id: 'psycho', 
            label: 'Programme Psychologie', 
            sub: 'Soutien & Bien-être mental (7J)', 
            icon: 'heart', 
            color: '#8B5CF6', 
            route: 'PsychologyProgramsHub' 
        }
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Custom Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.headerTitle}>Programme Vitalia</Text>
                        <Text style={styles.headerSub}>Mes parcours de santé & défis</Text>
                    </View>
                    <View style={styles.folderIcon}>
                        <Ionicons name="sparkles" size={20} color="#4F46E5" />
                    </View>
                </View>

                {/* Grid */}
                <View style={styles.grid}>
                    {programs.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            style={[
                                styles.gridItem,
                                {
                                    backgroundColor: '#FFFFFF',
                                    shadowColor: '#94A3B8',
                                    shadowOpacity: 0.18,
                                    shadowRadius: 20,
                                    shadowOffset: { width: 0, height: 12 },
                                    borderWidth: 1,
                                    borderColor: item.color + '25',
                                    borderRadius: 28,
                                    height: 170,
                                    width: width - 40, // Full width for programs for a more premium look
                                    elevation: 8
                                }
                            ]}
                            onPress={() => item.route && navigation.navigate(item.route as any)}
                        >
                            <LinearGradient
                                colors={['#FFFFFF', `${item.color}06`]}
                                style={StyleSheet.absoluteFillObject}
                            />
                            <Ionicons
                                name={item.icon as any}
                                size={120}
                                color={item.color}
                                style={[
                                    styles.gridWatermark,
                                    {
                                        right: -20,
                                        bottom: -10,
                                        opacity: 0.1,
                                        transform: [{ rotate: '-15deg' }]
                                    }
                                ]}
                            />
                            <View style={[styles.gridContent, { padding: 24, flexDirection: 'row', alignItems: 'center' }]}>
                                <View style={[
                                    styles.gridIconCircle,
                                    { 
                                        backgroundColor: item.color + '18',
                                        width: 60, height: 60, borderRadius: 20,
                                        borderWidth: 1, borderColor: item.color + '40',
                                        justifyContent: 'center', alignItems: 'center'
                                    }
                                ]}>
                                    <Ionicons name={item.icon as any} size={32} color={item.color} />
                                </View>
                                <View style={{ flex: 1, marginLeft: 20 }}>
                                    <Text style={styles.gridTitleText}>{item.label}</Text>
                                    <Text style={styles.gridSubtitleText}>{item.sub}</Text>
                                </View>
                                <Ionicons
                                    name="chevron-forward"
                                    size={24}
                                    color="#CBD5E1"
                                />
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                {activePrograms.length > 0 && (
                    <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
                        <Text style={[styles.headerTitle, { fontSize: 18, marginBottom: 16 }]}>Vos programmes en cours</Text>
                        <View style={{ gap: 16 }}>
                            {activePrograms.map((program) => (
                                <TouchableOpacity
                                    key={program.id}
                                    style={[
                                        styles.gridItem,
                                        {
                                            backgroundColor: '#FFFFFF',
                                            shadowColor: program.color,
                                            shadowOpacity: 0.15,
                                            shadowRadius: 15,
                                            shadowOffset: { width: 0, height: 8 },
                                            borderWidth: 1.5,
                                            borderColor: program.color + '40',
                                            borderRadius: 24,
                                            padding: 20,
                                            width: width - 40,
                                            elevation: 6
                                        }
                                    ]}
                                    onPress={() => navigation.navigate(program.route as any)}
                                >
                                    <LinearGradient
                                        colors={['#FFFFFF', `${program.color}08`]}
                                        style={StyleSheet.absoluteFillObject}
                                    />
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: program.color + '15', justifyContent: 'center', alignItems: 'center' }}>
                                                <Ionicons name={program.id === 'equilibre' ? 'fitness' : 'heart'} size={24} color={program.color} />
                                            </View>
                                            <View>
                                                <Text style={[styles.gridTitleText, { fontSize: 16, marginBottom: 2 }]}>{program.label}</Text>
                                                <Text style={[styles.gridSubtitleText, { color: program.color }]}>Progression Active</Text>
                                            </View>
                                        </View>
                                        <View style={{ backgroundColor: program.color + '20', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 }}>
                                            <Text style={{ color: program.color, fontWeight: '900', fontSize: 12 }}>
                                                Jour {program.currentDay} / {program.totalDays}
                                            </Text>
                                        </View>
                                    </View>
                                    
                                    {/* Progress Bar */}
                                    <View style={{ marginTop: 20 }}>
                                        <View style={{ height: 8, backgroundColor: program.color + '15', borderRadius: 4, overflow: 'hidden' }}>
                                            <View 
                                                style={{ 
                                                    height: '100%', 
                                                    backgroundColor: program.color, 
                                                    width: `${(program.currentDay / program.totalDays) * 100}%`,
                                                    borderRadius: 4
                                                }} 
                                            />
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {/* Info Box */}
                <View style={styles.infoBox}>
                    <LinearGradient colors={['#F8FAFF', '#F1F5F9']} style={styles.infoGradient}>
                        <Ionicons name="gift-outline" size={24} color="#4F46E5" />
                        <Text style={styles.infoText}>
                            Complétez vos programmes pour débloquer de nouveaux badges et améliorer votre score de santé.
                        </Text>
                    </LinearGradient>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, gap: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 2 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A' },
    headerSub: { fontSize: 14, color: '#64748B' },
    folderIcon: { marginLeft: 'auto', width: 44, height: 44, borderRadius: 22, backgroundColor: '#E0E7FF', alignItems: 'center', justifyContent: 'center' },
    
    grid: { paddingHorizontal: 20, gap: 16, marginTop: 10 },
    gridItem: { overflow: 'hidden', position: 'relative' },
    gridWatermark: { position: 'absolute', zIndex: 0 },
    gridContent: { flex: 1, zIndex: 1 },
    gridIconCircle: {},
    gridTitleText: { color: '#0F172A', fontWeight: '900', fontSize: 18, marginBottom: 4 },
    gridSubtitleText: { color: '#64748B', fontSize: 13, fontWeight: '700' },

    infoBox: { padding: 20, marginTop: 20 },
    infoGradient: { padding: 20, borderRadius: 20, flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    infoText: { flex: 1, fontSize: 14, color: '#475569', fontStyle: 'italic', lineHeight: 20 },
});
