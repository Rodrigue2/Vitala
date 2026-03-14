import React from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const ActivityBlock = ({
    onPress,
    steps = 0,
    goal = 8000,
    distance = 0,
    calories = 0
}: {
    onPress?: () => void,
    steps?: number,
    goal?: number,
    distance?: number,
    calories?: number
}) => {
    const progress = Math.min(steps / goal, 1);
    const rotation = -45 + (progress * 180); // Simple calculation for the ring

    return (
        <View style={styles.card}>
            <View style={styles.headerRow}>
                <Ionicons name="stats-chart" size={20} color="#039790" />
                <Text style={styles.headerTitle}>Vitalia protection</Text>
            </View>

            {/* Circular Progress Section */}
            <View style={styles.progressContainer}>
                <View style={styles.circleOuter}>
                    <View style={styles.ringBase} />
                    <View style={[
                        styles.progressRing,
                        {
                            borderTopColor: '#039790',
                            borderRightColor: '#039790',
                            transform: [{ rotate: `${rotation}deg` }]
                        }
                    ]} />

                    <View style={styles.circleInner}>
                        <Text style={styles.progressQuote}>
                            {progress >= 1 ? 'Objectif atteint !' : 'C\'est presque fait !'}
                        </Text>
                        <Text style={styles.stepCount}>{steps.toLocaleString('fr-FR')}</Text>
                        <Text style={styles.stepLabel}>pas</Text>
                        <View style={styles.statComparison}>
                            <Ionicons name="trending-up" size={16} color="#10B981" />
                            <Text style={[styles.comparisonText, { color: '#10B981' }]}>Objectif: {goal.toLocaleString('fr-FR')}</Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
                <LinearGradient colors={['#F0FDFA', '#CCFBF1']} style={styles.statItem}>
                    <Ionicons name="navigate" size={18} color="#0D9488" />
                    <Text style={styles.statValue}>{distance.toFixed(2)} km</Text>
                    <Text style={styles.statLabel}>Distance</Text>
                </LinearGradient>
                <LinearGradient colors={['#FFF1F2', '#FFE4E6']} style={styles.statItem}>
                    <Ionicons name="flame" size={18} color="#E11D48" />
                    <Text style={styles.statValue}>{calories} kcal</Text>
                    <Text style={styles.statLabel}>Calories</Text>
                </LinearGradient>
            </View>


            {/* Premium CTA */}
            <Pressable onPress={onPress}>
                <LinearGradient
                    colors={['#039790', '#02665E']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.premiumBtn}
                >
                    <Ionicons name="star" size={18} color="#FFF" />
                    <Text style={styles.premiumBtnText}>Détails de l'activité</Text>
                </LinearGradient>
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(255,255,255,0.85)',
        borderRadius: 32,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.1,
        shadowRadius: 24,
        elevation: 8,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.6)',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 24,
    },
    headerTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#475569',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    progressContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    circleOuter: {
        width: 180,
        height: 180,
        borderRadius: 90,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ringBase: {
        position: 'absolute',
        width: 170,
        height: 170,
        borderRadius: 85,
        borderWidth: 10,
        borderColor: '#F1F5F9',
    },
    progressRing: {
        position: 'absolute',
        width: 170,
        height: 170,
        borderRadius: 85,
        borderWidth: 10,
        borderColor: 'transparent',
        transform: [{ rotate: '-45deg' }],
    },
    circleInner: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    progressQuote: {
        fontSize: 12,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 4,
    },
    stepCount: {
        fontSize: 34,
        fontWeight: '900',
        color: '#0F172A',
    },
    stepLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    statComparison: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#F0FDFA',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    comparisonText: {
        fontSize: 11,
        fontWeight: '700',
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 16,
        borderRadius: 20,
        gap: 4,
    },
    statValue: {
        fontSize: 16,
        fontWeight: '800',
        color: '#1E293B',
    },
    statLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '500',
    },
    premiumBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 18,
        gap: 8,
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    premiumBtnText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '800',
    }
});

export default ActivityBlock;
