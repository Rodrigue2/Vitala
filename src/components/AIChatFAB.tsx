import React from 'react';
import { StyleSheet, TouchableOpacity, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

interface AIChatFABProps {
    onPress: () => void;
}

export const AIChatFAB: React.FC<AIChatFABProps> = ({ onPress }) => {
    const navigation = useNavigation();
    // We'll use a listener to check if we are on 'Home' because useRoute might be undefined outside of screens
    // However, simpler is to just pass the visible state from App.tsx or handle route name check there.
    // For now, let's assume we render it conditionally in App.tsx.

    return (
        <TouchableOpacity
            style={styles.fab}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <Ionicons name="chatbubbles" size={24} color="#fff" />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    fab: {
        position: 'absolute',
        bottom: 80,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#059669', // Emerald 600
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
            },
            android: {
                elevation: 5,
            },
            default: { // For web or other platforms, use shadow properties
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
            }
        }),
        zIndex: 999,
    },
});
