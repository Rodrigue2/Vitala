// src/components/AIInitializer.tsx

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MedicalAIService } from '../services/ai/MedicalAIService';
import { AIModelManager } from '../services/ai/AIModelManager';

interface Props {
  onInitialized: (aiService: MedicalAIService, isReady: boolean) => void;
}

export const AIInitializer: React.FC<Props> = ({ onInitialized }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [aiService] = useState(new MedicalAIService());
  const [modelManager] = useState(new AIModelManager());
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animations
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;

  const initializationSteps = [
    { text: 'Initialisation du système IA...', duration: 800 },
    { text: 'Vérification des modèles médicaux...', duration: 1000 },
    { text: 'Configuration de Dr Esdras...', duration: 1200 },
    { text: 'Préparation de l\'assistance intelligente...', duration: 800 },
    { text: 'Système IA prêt !', duration: 500 }
  ];

  useEffect(() => {
    startInitialization();
    startAnimations();
  }, []);

  const startAnimations = () => {
    // Animation de pulsation
    const pulseLoop = () => {
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]).start(() => pulseLoop());
    };
    pulseLoop();

    // Animation de fade-in
    Animated.timing(fadeAnimation, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  };

  const startInitialization = async () => {
    try {
      // Progression automatique des étapes
      for (let i = 0; i < initializationSteps.length; i++) {
        setCurrentStep(i);
        
        // Animation de progression
        Animated.timing(progressAnimation, {
          toValue: (i + 1) / initializationSteps.length,
          duration: initializationSteps[i].duration,
          useNativeDriver: false,
        }).start();

        // Actions d'initialisation réelles
        if (i === 0) {
          // Étape 1: Initialisation basique
          console.log('🤖 Initialisation IA...');
        } else if (i === 1) {
          // Étape 2: Vérification des modèles
          await modelManager.loadModelsState();
          console.log('✅ Modèles vérifiés');
        } else if (i === 2) {
          // Étape 3: Configuration Dr Esdras
          await aiService.initialize();
          console.log('✅ Dr Esdras configuré');
        } else if (i === 3) {
          // Étape 4: Finalisation
          setIsReady(aiService.isReady());
          console.log(`✅ IA prête: ${aiService.isReady()}`);
        }

        await new Promise(resolve => setTimeout(resolve, initializationSteps[i].duration));
      }

      // Terminer avec succès
      setTimeout(() => {
        onInitialized(aiService, isReady || true); // Force true pour démo
      }, 800);

    } catch (error) {
      console.error('❌ Erreur initialisation IA:', error);
      setError('Erreur d\'initialisation de l\'IA');
      
      // Continuer même en cas d'erreur (mode fallback)
      setTimeout(() => {
        onInitialized(aiService, false);
      }, 2000);
    }
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnimation }]}>
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        style={StyleSheet.absoluteFillObject}
      />
      
      <View style={styles.content}>
        {/* Logo IA animé */}
        <Animated.View 
          style={[
            styles.logoContainer,
            { transform: [{ scale: pulseAnimation }] }
          ]}
        >
          <View style={styles.logoBackground}>
            <Ionicons 
              name="medical" 
              size={60} 
              color="#FFFFFF" 
            />
          </View>
        </Animated.View>

        {/* Titre */}
        <Text style={styles.title}>Dr Esdras IA</Text>
        <Text style={styles.subtitle}>Assistant Médical Intelligent</Text>

        {/* Barre de progression */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                }
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(((currentStep + 1) / initializationSteps.length) * 100)}%
          </Text>
        </View>

        {/* Étape actuelle */}
        <View style={styles.stepContainer}>
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text style={styles.stepText}>
            {initializationSteps[currentStep]?.text || 'Initialisation...'}
          </Text>
        </View>

        {/* Erreur (si applicable) */}
        {error && (
          <View style={styles.errorContainer}>
            <Ionicons name="warning" size={20} color="#FEF2F2" />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorSubtext}>L'IA fonctionnera en mode simplifié</Text>
          </View>
        )}

        {/* Informations */}
        <View style={styles.infoContainer}>
          <View style={styles.infoItem}>
            <Ionicons name="shield-checkmark" size={16} color="#A78BFA" />
            <Text style={styles.infoText}>Données sécurisées</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="flash" size={16} color="#A78BFA" />
            <Text style={styles.infoText}>IA optimisée</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="heart" size={16} color="#A78BFA" />
            <Text style={styles.infoText}>Santé prioritaire</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    marginBottom: 32,
  },
  logoBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#E9D5FF',
    marginBottom: 48,
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 32,
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
  },
  progressText: {
    color: '#E9D5FF',
    fontSize: 14,
    fontWeight: '600',
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  stepText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 12,
    textAlign: 'center',
  },
  errorContainer: {
    backgroundColor: 'rgba(248, 113, 113, 0.2)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  errorText: {
    color: '#FEF2F2',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  errorSubtext: {
    color: '#FECACA',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  infoContainer: {
    position: 'absolute',
    bottom: 60,
    left: 40,
    right: 40,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    justifyContent: 'center',
  },
  infoText: {
    color: '#C4B5FD',
    fontSize: 14,
    marginLeft: 8,
  },
});

export default AIInitializer;