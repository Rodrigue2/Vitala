import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    SafeAreaView,
    Platform,
    Pressable
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'BodyPartSelection'>;

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 4;
const ITEM_WIDTH = (width - 60) / COLUMN_COUNT;

const BODY_PARTS = [
    { id: 'head', label: 'Tête', icon: 'person-outline', color: '#3B82F6' },
    { id: 'eye', label: 'Yeux', icon: 'eye-outline', color: '#6366F1' },
    { id: 'ear', label: 'Oreilles', icon: 'ear-outline', color: '#8B5CF6' },
    { id: 'mouth', label: 'Dents', icon: 'medical-outline', color: '#EC4899' },
    { id: 'heart', label: 'Cœur', icon: 'heart-outline', color: '#EF4444' },
    { id: 'lungs', label: 'Respiration', icon: 'thermometer-outline', color: '#F59E0B' },
    { id: 'stomach', label: 'Ventre', icon: 'fitness-outline', color: '#10B981' },
    { id: 'back', label: 'Dos', icon: 'body-outline', color: '#064E3B' },
    { id: 'arm', label: 'Bras', icon: 'walk-outline', color: '#0EA5E9' },
    { id: 'hand', label: 'Mains', icon: 'hand-left-outline', color: '#14B8A6' },
    { id: 'leg', label: 'Jambes', icon: 'footsteps-outline', color: '#826AFB' },
    { id: 'foot', label: 'Pieds', icon: 'trail-sign-outline', color: '#94A3B8' },
    { id: 'skin', label: 'Peau', icon: 'color-palette-outline', color: '#D946EF' },
    { id: 'bone', label: 'Os', icon: 'barcode-outline', color: '#475569' },
    { id: 'kidney', label: 'Reins', icon: 'flask-outline', color: '#0F766E' },
    { id: 'liver', label: 'Foie', icon: 'beaker-outline', color: '#03665E' },
    { id: 'bladder', label: 'Santé hom', icon: 'water-outline', color: '#2563EB' },
    { id: 'reproductive', label: 'Santé fem', icon: 'woman-outline', color: '#DB2777' },
    { id: 'pediatrie', label: 'Enfant', icon: 'happy-outline', color: '#FBBF24' },
    { id: 'general', label: 'Général', icon: 'medkit-outline', color: '#10B981' },
];

const BodyPartSelectionScreen = ({ navigation }: Props) => {
    const handleSelectPart = (partId: string) => {
        const part = BODY_PARTS.find(p => p.id === partId);
        navigation.navigate('SymptomSelection', { 
            bodyPartId: partId, 
            bodyPartLabel: part?.label || 'Zone inconnue' 
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <LinearGradient
                colors={['#FFFFFF', '#F0FDFA']}
                style={StyleSheet.absoluteFillObject}
            />
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.headerRow}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <View style={styles.headerText}>
                        <Text style={styles.title}>Touchez là où vous avez mal</Text>
                        <Text style={styles.subtitle}>Sélectionnez la zone concernée pour mieux vous orienter</Text>
                    </View>
                </View>

                <View style={styles.grid}>
                    {BODY_PARTS.map((part) => (
                        <TouchableOpacity
                            key={part.id}
                            style={styles.gridItem}
                            onPress={() => handleSelectPart(part.id)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.iconContainer, { borderColor: part.color + '40', backgroundColor: part.color + '10' }]}>
                                <Ionicons name={part.icon as any} size={28} color={part.color} />
                                <View style={styles.redDot} />
                            </View>
                            <Text style={styles.label} numberOfLines={1}>{part.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity 
                    style={styles.skipButton}
                    onPress={() => navigation.navigate('Consultation' as any)}
                >
                    <Text style={styles.skipButtonText}>Choisir par spécialité</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 30,
        marginTop: Platform.OS === 'android' ? 50 : 20,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 14,
        color: '#64748B',
        lineHeight: 18,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    gridItem: {
        width: ITEM_WIDTH,
        alignItems: 'center',
        marginBottom: 25,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        position: 'relative',
    },
    redDot: {
        position: 'absolute',
        top: 2,
        right: 2,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#EF4444',
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
        textAlign: 'center',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    skipButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        borderRadius: 16,
        backgroundColor: '#0D9488',
        ...Platform.select({
            ios: {
                shadowColor: '#0D9488',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
            },
            android: {
                elevation: 6,
            },
            web: {
                boxShadow: '0 4px 20px rgba(13, 148, 136, 0.4)'
            }
        }),
    },
    skipButtonText: {
        fontSize: 16,
        fontWeight: '800',
        color: '#FFFFFF',
        marginRight: 10,
    },
});

export default BodyPartSelectionScreen;
