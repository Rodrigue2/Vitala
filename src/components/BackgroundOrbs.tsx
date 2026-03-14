import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const BackgroundOrbs = () => {
    const orbPulse = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(orbPulse, {
                    toValue: 1.1,
                    duration: 4000,
                    useNativeDriver: true,
                }),
                Animated.timing(orbPulse, {
                    toValue: 1,
                    duration: 4000,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    return (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            {/* Background Gradient */}
            <LinearGradient
                colors={['#FFFFFF', '#FDF2F8', '#F0FDFA', '#F8FAFC']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Abstract Orbs */}
            <Animated.View style={[styles.orb, { top: -40, right: -60, backgroundColor: '#03979020', width: 250, height: 250, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { top: 200, left: -80, backgroundColor: '#EC489915', width: 300, height: 300, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { bottom: 150, right: -40, backgroundColor: '#F59E0B10', width: 220, height: 220, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { bottom: -50, left: 20, backgroundColor: '#3B82F615', width: 280, height: 280, transform: [{ scale: orbPulse }] }]} />
        </View>
    );
};

export const BlurOrbs = () => {
    const orbPulse = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(orbPulse, {
                    toValue: 1.1,
                    duration: 4000,
                    useNativeDriver: true,
                }),
                Animated.timing(orbPulse, {
                    toValue: 1,
                    duration: 4000,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    return (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#0F172A', opacity: 0.8 }]} />
            <Animated.View style={[styles.orb, { top: -40, right: -60, backgroundColor: '#03979030', width: 250, height: 250, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { top: 200, left: -80, backgroundColor: '#EC489920', width: 300, height: 300, transform: [{ scale: orbPulse }] }]} />
            <Animated.View style={[styles.orb, { bottom: 150, right: -40, backgroundColor: '#F59E0B15', width: 220, height: 220, transform: [{ scale: orbPulse }] }]} />
        </View>
    );
};

const styles = StyleSheet.create({
    orb: {
        borderRadius: 999,
        position: 'absolute',
        opacity: 0.6,
        // @ts-ignore - 'filter' works on web/some react-native versions but usually ignored on native without special handling. 
        // For native blurring, one would typically use BlurView, but keeping this simple for now as per original code.
    },
});
