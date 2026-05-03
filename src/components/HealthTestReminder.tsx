import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Dimensions, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

interface HealthTestReminderProps {
    visible: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const HealthTestReminder = ({ visible, onClose, onConfirm }: HealthTestReminderProps) => {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                <Pressable style={styles.dimmer} onPress={onClose} />
                
                <View style={styles.card}>
                    <LinearGradient
                        colors={['#039790', '#02665E']}
                        style={styles.headerIcon}
                    >
                        <Ionicons name="sparkles" size={40} color="#FFF" />
                    </LinearGradient>

                    <View style={styles.content}>
                        <Text style={styles.title}>Optimisez votre prise en charge</Text>
                        <Text style={styles.message}>
                            Pour vous offrir un accompagnement personnalisé et précis, nous vous recommandons fortement de réaliser votre bilan de santé (60 secondes).{"\n\n"}
                            <Text style={{ fontWeight: 'bold', color: '#039790' }}>La plupart de nos utilisateurs commencent par ce test</Text>
                        </Text>

                        <TouchableOpacity 
                            style={styles.confirmBtn}
                            onPress={onConfirm}
                        >
                            <LinearGradient
                                colors={['#039790', '#02665E']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.btnGradient}
                            >
                                <Text style={styles.btnText}>Faire le test maintenant</Text>
                                <Ionicons name="arrow-forward" size={18} color="#FFF" />
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={styles.closeBtn}
                            onPress={onClose}
                        >
                            <Text style={styles.closeText}>Plus tard</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    dimmer: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    card: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: '#FFF',
        borderRadius: 32,
        overflow: 'hidden',
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
    },
    headerIcon: {
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 24,
        alignItems: 'center',
    },
    title: {
        fontSize: 22,
        fontWeight: '900',
        color: '#0F172A',
        textAlign: 'center',
        marginBottom: 12,
    },
    message: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    confirmBtn: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 12,
    },
    btnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 8,
    },
    btnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    closeBtn: {
        paddingVertical: 12,
    },
    closeText: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '700',
    },
});
