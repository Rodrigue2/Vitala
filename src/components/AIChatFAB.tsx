import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, Animated, Platform, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAI } from '../context/AIContext';

interface AIChatFABProps {
    onPress: () => void;
    isTabScreen?: boolean;
}

const HELP_MESSAGES = [
    "Besoin d'aide ?",
    "Dr Esdras est là",
    "Une question ?",
    "Parlons santé !",
];

export const AIChatFAB: React.FC<AIChatFABProps> = ({ onPress, isTabScreen = false }) => {
    const breathingAnimation = useRef(new Animated.Value(1)).current;
    const bubbleOpacity = useRef(new Animated.Value(0)).current;
    const bubbleTranslateX = useRef(new Animated.Value(15)).current;
    const notificationPulse = useRef(new Animated.Value(1)).current;

    const [currentMsgIndex, setCurrentMsgIndex] = useState(0);
    const { activeNotification, clearNotification } = useAI();

    const handlePress = () => {
        if (activeNotification) {
            clearNotification();
        }
        onPress();
    };

    useEffect(() => {
        // Main breathing loop
        const breathingLoop = () => {
            Animated.sequence([
                Animated.timing(breathingAnimation, {
                    toValue: 1.1,
                    duration: 2000,
                    useNativeDriver: Platform.OS !== 'web',
                }),
                Animated.timing(breathingAnimation, {
                    toValue: 1,
                    duration: 2000,
                    useNativeDriver: Platform.OS !== 'web',
                }),
            ]).start(() => breathingLoop());
        };
        breathingLoop();

        // Message cycling logic
        const cycleMessages = async () => {
            // Wait before starting the first time
            await new Promise(resolve => setTimeout(resolve, 1500));

            while (true) {
                // Skip cycle if there's an active notification
                // Note: This while loop won't see activeNotification updates easily 
                // but for simple help messages it's fine.

                // 1. Slide In
                Animated.parallel([
                    Animated.timing(bubbleOpacity, {
                        toValue: 1,
                        duration: 600,
                        useNativeDriver: Platform.OS !== 'web',
                    }),
                    Animated.spring(bubbleTranslateX, {
                        toValue: 0,
                        tension: 40,
                        friction: 6,
                        useNativeDriver: Platform.OS !== 'web',
                    }),
                ]).start();

                // 2. Wait
                await new Promise(resolve => setTimeout(resolve, 4000));

                // 3. Slide Out
                Animated.parallel([
                    Animated.timing(bubbleOpacity, {
                        toValue: 0,
                        duration: 500,
                        useNativeDriver: Platform.OS !== 'web',
                    }),
                    Animated.timing(bubbleTranslateX, {
                        toValue: -15,
                        duration: 500,
                        useNativeDriver: Platform.OS !== 'web',
                    }),
                ]).start();

                // 4. Wait for animation to finish
                await new Promise(resolve => setTimeout(resolve, 600));

                // 5. Change message index and reset position for next entry
                setCurrentMsgIndex(prev => (prev + 1) % HELP_MESSAGES.length);
                bubbleTranslateX.setValue(15);
            }
        };

        cycleMessages();
    }, []);

    // Notification pulse & force-in effect
    useEffect(() => {
        if (activeNotification) {
            // Pulse animation for notification
            const pulse = () => {
                Animated.sequence([
                    Animated.timing(notificationPulse, { toValue: 1.05, duration: 400, useNativeDriver: true }),
                    Animated.timing(notificationPulse, { toValue: 1, duration: 400, useNativeDriver: true }),
                ]).start(() => {
                    if (activeNotification) pulse();
                });
            };
            pulse();

            // Force bubble in
            Animated.parallel([
                Animated.timing(bubbleOpacity, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: Platform.OS !== 'web',
                }),
                Animated.spring(bubbleTranslateX, {
                    toValue: 0,
                    tension: 50,
                    friction: 7,
                    useNativeDriver: Platform.OS !== 'web',
                }),
            ]).start();
        }
    }, [activeNotification]);

    return (
        <View style={[
            styles.container,
            { bottom: isTabScreen ? 110 : 35 }
        ]}>
            {/* Help Bubble */}
            <Animated.View
                style={[
                    styles.bubble,
                    {
                        opacity: bubbleOpacity,
                        transform: [
                            { translateX: bubbleTranslateX },
                            { scale: activeNotification ? notificationPulse : 1 }
                        ],
                        backgroundColor: activeNotification ? '#F0FDFA' : 'rgba(255, 255, 255, 0.98)',
                        borderColor: activeNotification ? '#0D9488' : 'rgba(13, 148, 136, 0.15)',
                    },
                ]}
            >
                <Text style={[
                    styles.bubbleText,
                    activeNotification ? { color: '#0D9488', fontWeight: '800' } : null
                ]}>
                    {activeNotification || HELP_MESSAGES[currentMsgIndex]}
                </Text>
                <View style={[
                    styles.triangle,
                    activeNotification ? { borderLeftColor: '#F0FDFA' } : null
                ]} />
            </Animated.View>

            {/* Dr Esdras FAB */}
            <TouchableOpacity
                onPress={handlePress}
                activeOpacity={0.85}
            >
                <Animated.View
                    style={[
                        styles.fab,
                        {
                            transform: [{ scale: breathingAnimation }],
                        },
                    ]}
                >
                    <LinearGradient
                        colors={['#0D9488', '#0F766E', '#115E59']} // Teal palette
                        style={styles.gradient}
                    >
                        <Ionicons name="sparkles" size={26} color="#fff" />
                        <View style={styles.glow} />
                    </LinearGradient>
                </Animated.View>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        right: 24,
        zIndex: 999,
        flexDirection: 'row',
        alignItems: 'center',
    },
    bubble: {
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 18,
        marginRight: 10,
        borderWidth: 1.5,
        borderColor: 'rgba(13, 148, 136, 0.15)', // Light Teal border
        ...Platform.select({
            ios: {
                shadowColor: '#0D9488',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
            },
            android: {
                elevation: 4,
            },
            default: {
                // @ts-ignore
                boxShadow: '0 4px 8px rgba(13, 148, 136, 0.15)',
            }
        }),
    },
    bubbleText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#0F766E', // Teal 700
    },
    triangle: {
        position: 'absolute',
        right: -6,
        top: '50%',
        marginTop: -6,
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: 6,
        borderRightWidth: 0,
        borderBottomWidth: 6,
        borderTopWidth: 6,
        borderLeftColor: 'rgba(255, 255, 255, 0.98)',
    },
    fab: {
        width: 60,
        height: 60,
        borderRadius: 30,
        ...Platform.select({
            ios: {
                shadowColor: '#0D9488',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.4,
                shadowRadius: 12,
            },
            android: {
                elevation: 8,
            },
            default: {
                // @ts-ignore
                boxShadow: '0 6px 12px rgba(13, 148, 136, 0.4)',
            }
        }),
    },
    gradient: {
        flex: 1,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    glow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 30,
        borderWidth: 1.5,
        borderColor: '#ffffff30',
        opacity: 0.4,
    }
});
