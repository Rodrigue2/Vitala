import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

const ConstantesScreen = ({ navigation }: any) => {
    const [selectedMetric, setSelectedMetric] = useState<string | null>(null);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [newValue, setNewValue] = useState('');

    // Dummy data for vital signs
    const vitals = [
        {
            id: 'poids',
            title: 'Poids',
            value: '72.5',
            unit: 'kg',
            change: '-0.5 kg',
            status: 'normal',
            icon: 'scale-outline',
            color: ['#F472B6', '#DB2777'],
            history: [73.5, 73.2, 73.0, 72.8, 72.5],
            lastUpdate: 'Aujourd\'hui',
        },
        {
            id: 'tension',
            title: 'Tension',
            value: '12/8',
            unit: 'cmHg',
            change: 'Stable',
            status: 'normal',
            icon: 'heart-circle-outline',
            color: ['#60A5FA', '#2563EB'],
            history: [11.8, 12.2, 11.9, 12.1, 12.0], // Systolic only for simple chart
            lastUpdate: 'Hier',
        },
        {
            id: 'bpm',
            title: 'Fréquence Cardiaque',
            value: '72',
            unit: 'bpm',
            change: '+2 bpm',
            status: 'normal',
            icon: 'pulse-outline',
            color: ['#F87171', '#DC2626'],
            history: [68, 70, 75, 71, 72],
            lastUpdate: 'Il y a 2h',
        },
        {
            id: 'temp',
            title: 'Température',
            value: '36.6',
            unit: '°C',
            change: 'Normal',
            status: 'normal',
            icon: 'thermometer-outline',
            color: ['#FBBF24', '#D97706'],
            history: [36.5, 36.7, 36.6, 36.5, 36.6],
            lastUpdate: 'Ce matin',
        },
        {
            id: 'spo2',
            title: 'Oxygène (SpO2)',
            value: '98',
            unit: '%',
            change: 'Excellent',
            status: 'good',
            icon: 'water-outline',
            color: ['#34D399', '#059669'],
            history: [99, 98, 97, 99, 98],
            lastUpdate: 'Hier',
        },
        {
            id: 'glyc',
            title: 'Glycémie',
            value: '0.90',
            unit: 'g/L',
            change: 'A jeun',
            status: 'normal',
            icon: 'analytics-outline',
            color: ['#A78BFA', '#7C3AED'],
            history: [0.92, 0.89, 0.91, 0.88, 0.90],
            lastUpdate: '2 jours',
        },
        {
            id: 'blood',
            title: 'Groupe Sanguin',
            value: 'O+',
            unit: '',
            change: 'Compatible',
            status: 'normal',
            icon: 'water',
            color: ['#EF4444', '#B91C1C'],
            history: [],
            lastUpdate: 'Permanent',
        },
        {
            id: 'imc',
            title: 'IMC',
            value: '22.5',
            unit: 'kg/m²',
            change: 'Normal',
            status: 'good',
            icon: 'body-outline',
            color: ['#10B981', '#059669'],
            history: [23, 22.8, 22.6, 22.5, 22.5],
            lastUpdate: 'Aujourd\'hui',
        },
        {
            id: 'health_score',
            title: 'Score Santé',
            value: '92',
            unit: '/100',
            change: '+2 pts',
            status: 'good',
            icon: 'ribbon-outline',
            color: ['#8B5CF6', '#6D28D9'],
            history: [88, 89, 90, 91, 92],
            lastUpdate: 'Hebdomadaire',
        },
    ];

    const renderMetricCard = (item: any) => (
        <TouchableOpacity
            key={item.id}
            style={styles.cardContainer}
            onPress={() => {
                setSelectedMetric(item.id);
                setIsModalVisible(true);
            }}
        >
            <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                    <View style={[styles.iconContainer, { backgroundColor: item.color[0] + '20' }]}>
                        <Ionicons name={item.icon} size={24} color={item.color[1]} />
                    </View>
                    <View style={styles.trendBadge}>
                        <Ionicons name="trending-up" size={12} color={item.status === 'good' ? '#10B981' : '#64748B'} />
                    </View>
                </View>

                <Text style={styles.metricValue}>
                    {item.value} <Text style={styles.metricUnit}>{item.unit}</Text>
                </Text>
                <Text style={styles.metricTitle}>{item.title}</Text>

                <View style={styles.footerRow}>
                    <Text style={styles.changeText}>{item.change}</Text>
                    <Text style={styles.dateText}>{item.lastUpdate}</Text>
                </View>

                {/* Mini Graph Placeholder */}
                <View style={styles.miniGraph}>
                    {item.history.map((val: number, index: number) => {
                        const height = (val / (Math.max(...item.history) * 1.1)) * 30;
                        return (
                            <View
                                key={index}
                                style={[
                                    styles.graphBar,
                                    {
                                        height: height,
                                        backgroundColor: index === item.history.length - 1 ? item.color[1] : '#E2E8F0'
                                    }
                                ]}
                            />
                        );
                    })}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Mes Constantes</Text>
                    <TouchableOpacity style={styles.addButton} onPress={() => setIsModalVisible(true)}>
                        <Ionicons name="add" size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent}>

                    {/* Summary Card */}
                    <LinearGradient
                        colors={['#4F46E5', '#7C3AED']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.summaryCard}
                    >
                        <View style={styles.summaryContent}>
                            <View>
                                <Text style={styles.summaryLabel}>État Général</Text>
                                <Text style={styles.summaryTitle}>Excellente Santé</Text>
                            </View>
                            <View style={styles.summaryBadge}>
                                <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
                                <Text style={styles.summaryBadgeText}>98%</Text>
                            </View>
                        </View>
                        <View style={styles.summaryFooter}>
                            <Text style={styles.summaryFooterText}>Dernière analyse complète: Hier</Text>
                        </View>
                    </LinearGradient>

                    <Text style={styles.sectionTitle}>Métriques Suivies</Text>

                    <View style={styles.grid}>
                        {vitals.map(renderMetricCard)}
                    </View>

                </ScrollView>
            </SafeAreaView>

            {/* Add Metric Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={isModalVisible}
                onRequestClose={() => setIsModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <BlurView intensity={20} style={StyleSheet.absoluteFill} />
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Nouvelle Mesure</Text>
                            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Valeur</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Ex: 72"
                                keyboardType="numeric"
                                value={newValue}
                                onChangeText={setNewValue}
                            />
                        </View>

                        <TouchableOpacity style={styles.saveButton} onPress={() => setIsModalVisible(false)}>
                            <Text style={styles.saveButtonText}>Enregistrer</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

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
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1E293B',
        fontFamily: 'System',
    },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4F46E5',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    summaryCard: {
        borderRadius: 24,
        padding: 20,
        marginBottom: 32,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
    },
    summaryContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    summaryLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    summaryTitle: {
        color: '#FFFFFF',
        fontSize: 24,
        fontWeight: '800',
    },
    summaryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        gap: 6,
    },
    summaryBadgeText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 14,
    },
    summaryFooter: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.2)',
        paddingTop: 16,
    },
    summaryFooterText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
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
        justifyContent: 'space-between',
    },
    cardContainer: {
        width: (width - 56) / 2,
        backgroundColor: 'rgba(255,255,255,0.7)',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 2,
        marginBottom: 0,
    },
    cardContent: {
        flex: 1,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    trendBadge: {
        // padding: 4,
        // backgroundColor: '#F0FDF4',
        // borderRadius: 8,
    },
    metricValue: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 2,
    },
    metricUnit: {
        fontSize: 14,
        fontWeight: '500',
        color: '#64748B',
    },
    metricTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
        marginBottom: 8,
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    changeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
    },
    dateText: {
        fontSize: 10,
        color: '#94A3B8',
    },
    miniGraph: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        height: 30,
        gap: 4,
    },
    graphBar: {
        flex: 1,
        borderRadius: 2,
        minHeight: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        minHeight: 300,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 32,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1E293B',
    },
    inputContainer: {
        marginBottom: 24,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F1F5F9',
        borderRadius: 16,
        padding: 16,
        fontSize: 18,
        color: '#1E293B',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    saveButton: {
        backgroundColor: '#4F46E5',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 4,
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
});

export default ConstantesScreen;
