// App.tsx

import React, { useState } from 'react';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { Animated, StyleSheet, View, Text, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';

// AI Components
import { AIProvider } from './src/context/AIContext';
import { initDatabase, checkIfProfileExists } from './src/services/database';
import { ProactiveNotificationTrigger } from './src/components/ProactiveNotificationTrigger';
import AsyncStorage from '@react-native-async-storage/async-storage';

import HomeScreen from './src/screens/HomeScreen';
import Home1Screen from './src/screens/Home1Screen';
import NotificationScreen from './src/screens/NotificationScreen';
import PlanScreen from './src/screens/PlanScreen';
import PharmacieScreen from './src/screens/PharmacieScreen';
import PassScreen from './src/screens/PassScreen';
import DetailOrdonnanceScreen from './src/screens/DetailOrdonnanceScreen';
import DepositScreen from './src/screens/DepositScreen';
import OrdonnanceScreen from './src/screens/OrdonnancesScreen';
import TraitementScreen from './src/screens/TraitementScreen';
import GrossesseScreen from './src/screens/GrossesseScreen';
import AntecedentScreen from './src/screens/AntecedentScreen';
import AddBilanScreen from './src/screens/AddBilanScreen';
import ComparatifBilanScreen from './src/screens/ComparatifBilanScreen';
import SuiviTraitementScreen from './src/screens/SuiviTraitementScreen';
import HistoriqueRendezVousScreen from './src/screens/HistoriqueRendezVousScreen';
import DetailRendezVousScreen from './src/screens/DetailRendezVousScreen';
import ConsultationScreen from './src/screens/ConsultationScreen';
import BodyPartSelectionScreen from './src/screens/BodyPartSelectionScreen';
import SymptomSelectionScreen from './src/screens/SymptomSelectionScreen';
import ConsultationCategorieScreen from './src/screens/ConsultationCategorieScreen';
import ConsultationCallScreen from './src/screens/ConsultationCallScreen';
import ConsultationSearchScreen from './src/screens/ConsultationSearchScreen';
import SignupScreen from './src/screens/SignupScreen';
import PreventionHomeScreen from './src/screens/PreventionHomeScreen';
import SymptomCheckScreen from './src/screens/SymptomCheckScreen';
import VaccinScreen from './src/screens/VaccinScreen';
import ConversationScreen from './src/screens/ConversationScreen';
import ConstantesScreen from './src/screens/ConstantesScreen';
import ActiviteScreen from './src/screens/ActiviteScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import SubscriptionScreen from './src/screens/SubscriptionScreen';
import AVCPreventionScreen from './src/screens/AVCPreventionScreen';
import DiabetePreventionScreen from './src/screens/DiabetePreventionScreen';
import CancerPreventionScreen from './src/screens/CancerPreventionScreen';
import CancerDashboardScreen from './src/screens/CancerDashboardScreen';
import CancerRiskCalculatorScreen from './src/screens/CancerRiskCalculatorScreen';
import CancerExamHistoryScreen from './src/screens/CancerExamHistoryScreen';
import CancerRadiologyScreen from './src/screens/CancerRadiologyScreen';
import HTAPreventionScreen from './src/screens/HTAPreventionScreen';
import ConsultationBookingScreen from './src/screens/ConsultationBookingScreen';
import SecurityScreen from './src/screens/SecurityScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PrivacyScreen from './src/screens/PrivacyScreen';
import {
  ProstatePreventionScreen,
  ProstateAssessmentScreen,
  ProstateRecommendationsScreen,
  ProstatePlanScreen,
  ProstateTrackingScreen,
  MealEvaluationScreen,
  AlphaVitalityScreen,
  MedicamentSearchScreen,
  FAQScreen,
  ConsultationMotifScreen,
  DestressScreen,
  RelaxationExerciseScreen,
  PsychologyAssessmentScreen,
  PsychologySevenDayScreen,
  MedicalFolderHubScreen,
  DiseaseRiskScreen,
  VitaliaProgramsScreen,
  PsychologyProgramsHubScreen,
  AllServicesHubScreen,
  PsychologyFourteenDayScreen,
  PsychologyThirtyDayScreen,
} from './src/screens';


import AuthSelectionScreen from './src/screens/AuthSelectionScreen';
import LoginScreen from './src/screens/LoginScreen';
import HospitalMapScreen from './src/screens/HospitalMapScreen';
import DocumentGalleryScreen from './src/screens/DocumentGalleryScreen';
import PharmacySelectionScreen from './src/screens/PharmacySelectionScreen';
import PharmacyOrderTrackingScreen from './src/screens/PharmacyOrderTrackingScreen';
import { SecurityLockOverlay } from './src/components/SecurityLockOverlay';
import EquilibreDashboardScreen from './src/screens/EquilibreDashboardScreen';

import { BackgroundOrbs } from './src/components/BackgroundOrbs';
import { RootStackParamList } from './src/navigation/types';
import SuiviGrossesseScreen from './src/screens/SuiviGrossesseScreen';
import ResultatDrepanocytoseScreen from './src/screens/ResultatDrepanocytoseScreen';
import { QuickNavigationOverlay, QuickNavigationOverlayRef } from './src/components/QuickNavigationOverlay';
import { OverlayProvider } from './src/context/OverlayContext';

const PHARMA_MODULE = ['Pharmacie', 'DetailOrdonnance', 'Ordonnance', 'PharmacySelection', 'PharmacyOrderTracking'];
const CONSULTATION_MODULE = [
  'Consultation', 'ConsultationCategorie', 'ConsultationSearch', 'ConsultationCall', 'ConsultationBooking', 
  'BodyPartSelection', 'SymptomSelection', 'SymptomCheck',
  'Grossesse', 'SuiviGrossesse', 'Vaccin', 'Traitement', 'AddBilanScreen', 'SuiviTraitement', 'ResultatDrepanocytose',
  'Antecedent', 'HistoriqueRendezVous', 'DetailRendezVous', 'PreventionHome', 'AVCPrevention', 'DiabetePrevention',
  'CancerDashboard', 'CancerRiskCalculator', 'CancerPrevention', 'CancerExamHistory', 'CancerRadiology',
  'HTAPrevention', 'HTAMesures', 'HTAFramingham', 'HTASuivi', 'HTAMedications',
  'ProstatePrevention', 'ProstateAssessment', 'ProstateRecommendations', 'ProstatePlan', 'ProstateTracking',
  'Constantes', 'Activite', 'ConsultationCall', 'AddBilanScreen', 'ComparatifBilanScreen', 
  'ResultatDrepanocytose', 'Conversation', 'HospitalMap', 'DocumentGallery', 'MealEvaluation',
  'AlphaVitality', 'EquilibreDashboard'
];

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const splashOpacity = React.useRef(new Animated.Value(1)).current;
  const splashScale = React.useRef(new Animated.Value(0.9)).current;
  const splashTranslateY = React.useRef(new Animated.Value(20)).current;
  const subtextOpacity = React.useRef(new Animated.Value(0)).current;
  const auraRotate = React.useRef(new Animated.Value(0)).current;
  const auraOpacity = React.useRef(new Animated.Value(0)).current;

  const [dbInitialized, setDbInitialized] = useState(false);
  const [initialRoute, setInitialRoute] = useState<string | null>(null);
  const [currentRouteName, setCurrentRouteName] = useState<string | undefined>();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  
  const quickNavRef = React.useRef<QuickNavigationOverlayRef>(null);
  const prevRouteRef = React.useRef<string | undefined>(undefined);
  const stackSizeRef = React.useRef<number>(0);

  React.useEffect(() => {
    const setup = async () => {
      try {
        await initDatabase();
      } catch (e) {
        console.error("❌ DB Init Error:", e);
      } finally {
        // Déterminer l'écran initial après l'init DB
        try {
          const isLoggedOut = await AsyncStorage.getItem('vitala_user_logged_out');
          const hasProfile = await checkIfProfileExists();
          
          if (isLoggedOut === 'true' || !hasProfile) {
            setInitialRoute('Onboarding');
          } else {
            setInitialRoute('Home');
          }
        } catch (e) {
          setInitialRoute('Onboarding'); // Fallback safe
        }
        setDbInitialized(true);
      }
    };
    setup();

    // Entrance Sequence
    Animated.stagger(400, [
      Animated.parallel([
        Animated.timing(splashScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(splashScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(splashTranslateY, { toValue: 0, duration: 1000, useNativeDriver: true }),
        Animated.timing(auraOpacity, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ]),
      Animated.timing(subtextOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
    ]).start();

    // Aura Rotation Loop
    Animated.loop(
      Animated.timing(auraRotate, { toValue: 1, duration: 8000, useNativeDriver: true })
    ).start();

    // Pulse Loop for Logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(splashScale, { toValue: 1.05, duration: 2000, useNativeDriver: true }),
        Animated.timing(splashScale, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // Handle Splash Hiding
  React.useEffect(() => {
    if (dbInitialized) {
      const timer = setTimeout(() => {
        Animated.timing(splashOpacity, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: Platform.OS !== 'web'
        }).start();
      }, 2500); // Wait for animations + base delay
      return () => clearTimeout(timer);
    }
  }, [dbInitialized]);

  return (
    <OverlayProvider showFn={() => quickNavRef.current?.show()}>
      <AIProvider>
        <StatusBar style="dark" translucent backgroundColor="transparent" />
      <ProactiveNotificationTrigger />
      {(dbInitialized && initialRoute) ? (
        <NavigationContainer
          ref={navigationRef}
          onStateChange={() => {
            const state = navigationRef.getRootState();
            const currentRoute = navigationRef.getCurrentRoute()?.name;
            const currentStackSize = state?.routes.length || 0;
            
            // Détection du bouton "Retour"
              if (currentRoute && stackSizeRef.current > 0) {
                // Détecter un retour en arrière (diminution de la taille de la pile)
                if (currentStackSize < stackSizeRef.current && prevRouteRef.current) {
                  const wasInTargetModule = 
                    PHARMA_MODULE.includes(prevRouteRef.current) || 
                    CONSULTATION_MODULE.includes(prevRouteRef.current);
                  
                  const isDestinationRoot = currentRoute === 'Home' || currentRoute === 'InteractiveOnboarding';

                  console.log(`🧭 [QUICK-NAV] Back detected from ${prevRouteRef.current} to ${currentRoute}. wasInTargetModule: ${wasInTargetModule}, isDestinationRoot: ${isDestinationRoot}`);

                  if (wasInTargetModule && !isDestinationRoot) {
                    if (quickNavRef.current) {
                        console.log('🚀 [QUICK-NAV] Calling show()');
                        quickNavRef.current.show();
                    } else {
                        console.warn('⚠️ [QUICK-NAV] quickNavRef.current is null!');
                    }
                  }
                }
              }
            
            setCurrentRouteName(currentRoute);
            prevRouteRef.current = currentRoute;
            stackSizeRef.current = currentStackSize;
          }}
        >
          <Stack.Navigator
            initialRouteName={initialRoute as any}
            screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
          >
            <Stack.Screen name="InteractiveOnboarding" component={HomeScreen} />
            <Stack.Screen name="Home" component={Home1Screen} />
            <Stack.Screen name="Notification" component={NotificationScreen} />
            <Stack.Screen name="Plan" component={SubscriptionScreen} />
            <Stack.Screen name="Consultation" component={ConsultationScreen} />
            <Stack.Screen name="BodyPartSelection" component={BodyPartSelectionScreen} />
            <Stack.Screen name="SymptomSelection" component={SymptomSelectionScreen} />
            <Stack.Screen name="ConsultationCategorie" component={ConsultationCategorieScreen} />
            <Stack.Screen name="ConsultationSearch" component={ConsultationSearchScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="ConsultationCall" component={ConsultationCallScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Pharmacie" component={PharmacieScreen} />
            <Stack.Screen name="MedicamentSearch" component={MedicamentSearchScreen} />
            <Stack.Screen name="Pass" component={PassScreen} />
            <Stack.Screen name="DetailOrdonnance" component={DetailOrdonnanceScreen} />
            <Stack.Screen name="Deposit" component={DepositScreen} />
            <Stack.Screen name="Ordonnance" component={OrdonnanceScreen} />
            <Stack.Screen name="Traitement" component={TraitementScreen} />
            <Stack.Screen name="AddBilanScreen" component={AddBilanScreen} />
            <Stack.Screen name="ComparatifBilanScreen" component={ComparatifBilanScreen} />
            <Stack.Screen name="SuiviTraitement" component={SuiviTraitementScreen} />
            <Stack.Screen name="Grossesse" component={GrossesseScreen} />
            <Stack.Screen name="SuiviGrossesse" component={SuiviGrossesseScreen} />
            <Stack.Screen name="ResultatDrepanocytose" component={ResultatDrepanocytoseScreen} />
            <Stack.Screen name="HistoriqueRendezVous" component={HistoriqueRendezVousScreen} />
            <Stack.Screen name="DetailRendezVous" component={DetailRendezVousScreen} />
            <Stack.Screen name="Antecedent" component={AntecedentScreen} />
            <Stack.Screen name="PreventionHome" component={PreventionHomeScreen} />
            <Stack.Screen name="SymptomCheck" component={SymptomCheckScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen name="Vaccin" component={VaccinScreen} options={{ title: 'Carnet médical' }} />
            <Stack.Screen name="Conversation" component={ConversationScreen} />
            <Stack.Screen name="Constantes" component={ConstantesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Activite" component={ActiviteScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AVCPrevention" component={AVCPreventionScreen} />
            <Stack.Screen name="DiabetePrevention" component={DiabetePreventionScreen} />
            <Stack.Screen name="CancerDashboard" component={CancerDashboardScreen} />
            <Stack.Screen name="CancerRiskCalculator" component={CancerRiskCalculatorScreen} />
            <Stack.Screen name="CancerPrevention" component={CancerPreventionScreen} />
            <Stack.Screen name="CancerExamHistory" component={CancerExamHistoryScreen} />
            <Stack.Screen name="CancerRadiology" component={CancerRadiologyScreen} />
            <Stack.Screen name="HTAPrevention" component={HTAPreventionScreen} />
            <Stack.Screen name="ProstatePrevention" component={ProstatePreventionScreen} />
            <Stack.Screen name="ProstateAssessment" component={ProstateAssessmentScreen} />
            <Stack.Screen name="ProstateRecommendations" component={ProstateRecommendationsScreen} />
            <Stack.Screen name="ProstatePlan" component={ProstatePlanScreen} />
            <Stack.Screen name="ProstateTracking" component={ProstateTrackingScreen} />
            <Stack.Screen name="PsychologyAssessment" component={PsychologyAssessmentScreen} />
            <Stack.Screen name="PsychologySevenDay" component={PsychologySevenDayScreen} />
            <Stack.Screen name="ConsultationBooking" component={ConsultationBookingScreen} />
            <Stack.Screen name="ConsultationMotif" component={ConsultationMotifScreen} />

            <Stack.Screen name="HospitalMap" component={HospitalMapScreen} />
            <Stack.Screen name="DocumentGallery" component={DocumentGalleryScreen} options={{ headerShown: false }} />
            <Stack.Screen name="MealEvaluation" component={MealEvaluationScreen} options={{ headerShown: false }} />
            <Stack.Screen name="PharmacySelection" component={PharmacySelectionScreen} options={{ headerShown: false }} />
            <Stack.Screen name="PharmacyOrderTracking" component={PharmacyOrderTrackingScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Security" component={SecurityScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AuthSelection" component={AuthSelectionScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AlphaVitality" component={AlphaVitalityScreen} options={{ headerShown: false }} />
            <Stack.Screen name="FAQ" component={FAQScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Destress" component={DestressScreen} options={{ headerShown: false }} />
            <Stack.Screen name="RelaxationExercise" component={RelaxationExerciseScreen} options={{ headerShown: false }} />
            <Stack.Screen name="EquilibreDashboard" component={EquilibreDashboardScreen} options={{ headerShown: false }} />
            <Stack.Screen name="MedicalFolderHub" component={MedicalFolderHubScreen} options={{ headerShown: false }} />
            <Stack.Screen name="DiseaseRisk" component={DiseaseRiskScreen} options={{ headerShown: false }} />
            <Stack.Screen name="VitaliaPrograms" component={VitaliaProgramsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="PsychologyProgramsHub" component={PsychologyProgramsHubScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AllServicesHub" component={AllServicesHubScreen} options={{ headerShown: false }} />
            <Stack.Screen name="PsychologyFourteenDay" component={PsychologyFourteenDayScreen} options={{ headerShown: false }} />
            <Stack.Screen name="PsychologyThirtyDay" component={PsychologyThirtyDayScreen} options={{ headerShown: false }} />
          </Stack.Navigator>

        </NavigationContainer>
      ) : (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
      )}
      <SecurityLockOverlay currentRouteName={currentRouteName} />
      <QuickNavigationOverlay ref={quickNavRef} navigation={navigationRef} />


      {/* Splash overlay */}
      <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: splashOpacity, pointerEvents: 'none', backgroundColor: '#FFFFFF' }]}>
        <BackgroundOrbs />

        {/* Aura Glow */}
        <Animated.View style={[
          styles.splashAura,
          {
            opacity: auraOpacity,
            transform: [
              { rotate: auraRotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
              { scale: 1.5 }
            ]
          }
        ]}>
          <LinearGradient
            colors={['#03979008', 'transparent', '#03979015']}
            style={{ flex: 1, borderRadius: 200 }}
          />
        </Animated.View>

        <Animated.View style={[
          StyleSheet.absoluteFillObject,
          styles.splashCenter,
          { transform: [{ scale: splashScale }, { translateY: splashTranslateY }] }
        ]}>
          <View style={styles.logoIconBox}>
            <Ionicons name="fitness" size={48} color="#039790" />
          </View>
          <Text style={styles.splashText}>VITALIA</Text>
          <Animated.Text style={[styles.splashSubtext, { opacity: subtextOpacity }]}>
            Assistant médical IA intelligent
          </Animated.Text>
        </Animated.View>
      </Animated.View>
      </AIProvider>
    </OverlayProvider>
  );
}

const styles = StyleSheet.create({
  splashCenter: { alignItems: 'center', justifyContent: 'center' },
  splashAura: {
    position: 'absolute',
    width: 300,
    height: 300,
    top: '50%',
    left: '50%',
    marginTop: -150,
    marginLeft: -150,
    borderRadius: 150,
    borderWidth: 1,
    borderColor: '#03979005'
  },
  logoIconBox: {
    width: 100,
    height: 100,
    borderRadius: 35,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#039790',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5
  },
  splashText: { color: '#039790', fontSize: 44, fontWeight: '900', letterSpacing: 10, textShadowColor: 'rgba(3, 151, 144, 0.1)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 10 },
  splashSubtext: { color: '#64748B', fontSize: 16, opacity: 0.8, marginTop: 15, fontWeight: '600', letterSpacing: 1 },
});

