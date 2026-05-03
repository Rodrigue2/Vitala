import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';

const { width } = Dimensions.get('window');

/**
 * Interface pour la référence du composant QuickNavigationOverlay
 */
export interface QuickNavigationOverlayRef {
    show: () => void;
    hide: () => void;
}

/**
 * Composant d'overlay pour la navigation rapide
 * Apparaît temporairement pour permettre un retour facile vers les modules principaux
 */
export const QuickNavigationOverlay = forwardRef<QuickNavigationOverlayRef, { navigation?: any }>((props, ref) => {
    const [isVisible, setIsVisible] = useState(false);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const navigation = props.navigation;

    useImperativeHandle(ref, () => ({
        show: () => {
            console.log('显示 QuickNavigationOverlay');
            if (timerRef.current) clearTimeout(timerRef.current);
            setIsVisible(true);
            
            // Animation d'entrée
            Animated.parallel([
                Animated.timing(fadeAnim, { 
                    toValue: 1, 
                    duration: 300, 
                    useNativeDriver: true 
                }),
                Animated.spring(slideAnim, { 
                    toValue: 0, 
                    tension: 60, 
                    friction: 10, 
                    useNativeDriver: true 
                }),
            ]).start();

            // Auto-hide après 1,5 secondes
            timerRef.current = setTimeout(() => {
                hideMenu();
            }, 1500);
        },
        hide: () => {
            hideMenu();
        }
    }));

    const hideMenu = () => {
        Animated.parallel([
            Animated.timing(fadeAnim, { 
                toValue: 0, 
                duration: 400, 
                useNativeDriver: true 
            }),
            Animated.timing(slideAnim, { 
                toValue: 30, 
                duration: 400, 
                useNativeDriver: true 
            }),
        ]).start(() => {
            setIsVisible(false);
            if (timerRef.current) clearTimeout(timerRef.current);
        });
    };

    const handleNavigate = (route: keyof RootStackParamList) => {
        hideMenu();
        navigation.navigate(route);
    };

    if (!isVisible) return null;

    return (
        <Animated.View 
            style={[
                styles.container, 
                { 
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }]
                }
            ]}
        >
            <View style={styles.bottomNav}>
                <TouchableOpacity 
                    style={styles.navItem} 
                    onPress={() => handleNavigate('Home')}
                    activeOpacity={0.7}
                >
                    <View style={[styles.navIconContainer, { backgroundColor: '#F0FDFA' }]}>
                        <Ionicons name="home" size={24} color="#039790" />
                    </View>
                    <Text style={[styles.navLabel, { color: '#039790', fontWeight: '800' }]}>Accueil</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.navItem} 
                    onPress={() => handleNavigate('Plan')}
                    activeOpacity={0.7}
                >
                    <View style={styles.navIconContainer}>
                        <Ionicons name="ribbon-outline" size={24} color="#64748B" />
                    </View>
                    <Text style={styles.navLabel}>Plan</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.navItem} 
                    onPress={() => handleNavigate('Pharmacie')}
                    activeOpacity={0.7}
                >
                    <View style={styles.navIconContainer}>
                        <Ionicons name="medkit-outline" size={24} color="#64748B" />
                    </View>
                    <Text style={styles.navLabel}>Pharma</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.navItem} 
                    onPress={() => handleNavigate('Pass')}
                    activeOpacity={0.7}
                >
                    <View style={styles.navIconContainer}>
                        <Ionicons name="qr-code-outline" size={24} color="#64748B" />
                    </View>
                    <Text style={styles.navLabel}>Pass</Text>
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
});

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 30,
        left: 16,
        right: 16,
        zIndex: 10000,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.2,
                shadowRadius: 20,
            },
            android: {
                elevation: 20,
            },
        }),
    },
    bottomNav: {
        height: 85,
        backgroundColor: '#FFFFFF',
        borderRadius: 35,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        paddingHorizontal: 15,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 70,
    },
    navIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    navLabel: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
});
