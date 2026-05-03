import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    Platform,
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

const DestressScreen = ({ navigation }: any) => {
    
    const menuItems = [
        {
            id: 'calm_now',
            title: 'Se calmer maintenant',
            icon: 'sparkles',
            emoji: '✨',
            color: '#7C3AED',
            sub: 'Respiration + relâchement + esprit (3 min 45)',
            action: () => navigation.navigate('RelaxationExercise', { type: 'calm_now', title: 'Se calmer maintenant' }),
        },
        {
            id: 'reset',
            title: 'Reset mental',
            icon: 'brain',
            emoji: '🧠',
            color: '#8B5CF6',
            sub: 'Lâcher-prise immédiat (4:30 min)',
            action: () => navigation.navigate('RelaxationExercise', { type: 'mental_reset', title: 'Reset mental' }),
        },
        {
            id: 'body',
            title: 'Détendre mon corps',
            icon: 'fitness',
            emoji: '🧘',
            color: '#10B981',
            sub: 'Scan corporel express (5 min)',
            action: () => navigation.navigate('RelaxationExercise', { type: 'body_scan', title: 'Détendre mon corps' }),
        },
        {
            id: 'meditation',
            title: 'Méditation guidée',
            icon: 'leaf',
            emoji: '🌿',
            color: '#065F46',
            sub: 'Session de pleine conscience (10 min)',
            action: () => navigation.navigate('RelaxationExercise', { type: 'meditation', title: 'Méditation guidée' }),
        },
        {
            id: 'visual',
            title: 'Visualisation apaisante',
            icon: 'sunny',
            emoji: '🌅',
            color: '#F59E0B',
            sub: 'Voyage mental immersif',
            action: () => navigation.navigate('RelaxationExercise', { type: 'visualization', title: 'Visualisation apaisante' }),
        },
    ];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            
            {/* Background immersif */}
            <LinearGradient
                colors={['#0F172A', '#1E1B4B', '#312E81']}
                style={StyleSheet.absoluteFillObject}
            />
            
            {/* Dégradés d'ambiance dynamiques */}
            <View style={[styles.orb, { top: -50, right: -50, backgroundColor: '#4F46E5', opacity: 0.2 }]} />
            <View style={[styles.orb, { bottom: -100, left: -100, backgroundColor: '#065F46', opacity: 0.15 }]} />

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity 
                        onPress={() => navigation.goBack()}
                        style={styles.backButton}
                    >
                        <Ionicons name="chevron-back" size={28} color="#FFF" />
                    </TouchableOpacity>
                    <View style={styles.titleContainer}>
                        <Text style={styles.headerTitle}>Se calmer maintenant</Text>
                        <View style={styles.titleAccent} />
                    </View>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView 
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <Text style={styles.introText}>
                        Choisissez une technique pour retrouver votre calme et apaiser votre esprit.
                    </Text>

                    <View style={styles.menuGrid}>
                        {menuItems.map((item, index) => (
                            <TouchableOpacity
                                key={item.id}
                                activeOpacity={0.8}
                                style={styles.menuCardWrapper}
                                onPress={item.action}
                            >
                                <BlurView intensity={20} tint="dark" style={styles.menuCard}>
                                    <View style={[styles.iconBox, { backgroundColor: item.color + '25' }]}>
                                        <Text style={styles.emoji}>{item.emoji}</Text>
                                    </View>
                                    <View style={styles.cardContent}>
                                        <Text style={styles.cardTitle}>{item.title}</Text>
                                        <Text style={styles.cardSub}>{item.sub}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.3)" />
                                </BlurView>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={styles.visualisationFooter}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
                            style={styles.footerGradient}
                        >
                            <Ionicons name="sparkles" size={20} color="#F59E0B" />
                            <Text style={styles.footerText}>Visualisation apaisante activée</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

export default DestressScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    orb: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    titleContainer: {
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -0.5,
    },
    titleAccent: {
        width: 40,
        height: 3,
        backgroundColor: '#039790',
        borderRadius: 2,
        marginTop: 4,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    introText: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.7)',
        textAlign: 'center',
        marginBottom: 30,
        lineHeight: 22,
        paddingHorizontal: 20,
    },
    menuGrid: {
        gap: 16,
    },
    menuCardWrapper: {
        borderRadius: 24,
        overflow: 'hidden',
    },
    menuCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 24,
    },
    iconBox: {
        width: 54,
        height: 54,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    emoji: {
        fontSize: 24,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: '#FFF',
        marginBottom: 4,
    },
    cardSub: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.5)',
        fontWeight: '600',
    },
    visualisationFooter: {
        marginTop: 40,
        borderRadius: 20,
        overflow: 'hidden',
        alignSelf: 'center',
    },
    footerGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    footerText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 10,
    },
});
