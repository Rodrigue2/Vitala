import React, { useEffect } from 'react';
import { useAI } from '../context/AIContext';
import { useNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';

export const ProactiveNotificationTrigger: React.FC = () => {
    const { setNotification, activeNotification } = useAI();

    useEffect(() => {
        // Simulation: Send a proactive message after 5 seconds of app launch
        const timer = setTimeout(() => {
            if (!activeNotification) {
                setNotification(
                    "Dr Esdras: Avez-vous bien dormi ? 🌙",
                    10000,
                    "J'aimerais parler de mon sommeil. Dr Esdras, pourquoi me demandez-vous cela ?"
                );
            }
        }, 5000);

        return () => clearTimeout(timer);
    }, []);

    return null; // This component doesn't render anything
};
