// App.tsx

import React, { useState } from 'react';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { Animated, StyleSheet, View, Text, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// AI Components
import { AIProvider } from './src/context/AIContext';
import { AIChatFAB } from './src/components/AIChatFAB';
import { AIChatBottomSheet } from './src/components/AIChatBottomSheet';
import { initDatabase } from './src/services/database';
import { ProactiveNotificationTrigger } from './src/components/ProactiveNotificationTrigger';

import HomeScreen from './src/screens/HomeScreen';
import PlanScreen from './src/screens/PlanScreen';
import PharmacieScreen from './src/screens/PharmacieScreen';
import WalletScreen from './src/screens/WalletScreen';
import DetailOrdonnanceScreen from './src/screens/DetailOrdonnanceScreen';
import DepositScreen from './src/screens/DepositScreen';
import OrdonnanceScreen from './src/screens/OrdonnancesScreen';
import TraitementScreen from './src/screens/TraitementScreen';
import GrossesseScreen from './src/screens/GrossesseScreen';
import AntecedentScreen from './src/screens/AntecedentScreen';
import SuiviTraitementScreen from './src/screens/SuiviTraitementScreen';
import HistoriqueRendezVousScreen from './src/screens/HistoriqueRendezVousScreen';
import DetailRendezVousScreen from './src/screens/DetailRendezVousScreen';
import ConsultationScreen from './src/screens/ConsultationScreen';
import ConsultationCategorieScreen from './src/screens/ConsultationCategorieScreen';
import ConsultationCallScreen from './src/screens/ConsultationCallScreen';
import ConsultationSearchScreen from './src/screens/ConsultationSearchScreen';
import SignupScreen from './src/screens/SignupScreen';
import VaccinScreen from './src/screens/VaccinScreen';
import ConversationScreen from './src/screens/ConversationScreen';

import { RootStackParamList } from './src/navigation/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const splashOpacity = React.useRef(new Animated.Value(1)).current;
  const [isChatVisible, setIsChatVisible] = useState(false);
  const [currentRouteName, setCurrentRouteName] = useState<string | undefined>('Home');
  const navigationRef = useNavigationContainerRef<RootStackParamList>();

  React.useEffect(() => {
    initDatabase(); // Initialize SQLite DB
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, { toValue: 0, duration: 800, useNativeDriver: Platform.OS !== 'web' }).start();
    }, 1500); // Splash screen normal
    return () => clearTimeout(timer);
  }, []);

  return (
    <AIProvider>
      <ProactiveNotificationTrigger />
      <NavigationContainer
        ref={navigationRef}
        onStateChange={() => {
          setCurrentRouteName(navigationRef.getCurrentRoute()?.name);
        }}
      >
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Plan" component={PlanScreen} />
          <Stack.Screen name="Consultation" component={ConsultationScreen} />
          <Stack.Screen name="ConsultationCategorie" component={ConsultationCategorieScreen} />
          <Stack.Screen name="ConsultationSearch" component={ConsultationSearchScreen} options={{ animation: 'fade' }} />
          <Stack.Screen name="ConsultationCall" component={ConsultationCallScreen} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="Pharmacie" component={PharmacieScreen} />
          <Stack.Screen name="Wallet" component={WalletScreen} />
          <Stack.Screen name="DetailOrdonnance" component={DetailOrdonnanceScreen} />
          <Stack.Screen name="Deposit" component={DepositScreen} />
          <Stack.Screen name="Ordonnance" component={OrdonnanceScreen} />
          <Stack.Screen name="Traitement" component={TraitementScreen} />
          <Stack.Screen name="SuiviTraitement" component={SuiviTraitementScreen} />
          <Stack.Screen name="Grossesse" component={GrossesseScreen} />
          <Stack.Screen name="HistoriqueRendezVous" component={HistoriqueRendezVousScreen} />
          <Stack.Screen name="DetailRendezVous" component={DetailRendezVousScreen} />
          <Stack.Screen name="Antecedent" component={AntecedentScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen name="Vaccin" component={VaccinScreen} options={{ title: 'Carnet de Vaccination' }} />
          <Stack.Screen name="Conversation" component={ConversationScreen} />
        </Stack.Navigator>
      </NavigationContainer>

      {/* Global Chat Floating Action Button - Now allowed on Home for easier access */}
      {currentRouteName !== 'Conversation' && (
        <AIChatFAB
          onPress={() => setIsChatVisible(true)}
          isTabScreen={['Plan', 'Pharmacie', 'Wallet', 'Home'].includes(currentRouteName || '')}
        />
      )}

      {/* Global Chat Bottom Sheet */}
      <AIChatBottomSheet
        visible={isChatVisible}
        onClose={() => setIsChatVisible(false)}
      />

      {/* Splash overlay */}
      <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: splashOpacity, pointerEvents: 'none' }]}>
        <LinearGradient colors={["#238f89ff", "#034b42ff"]} style={StyleSheet.absoluteFillObject} />
        <View style={[StyleSheet.absoluteFillObject, styles.splashCenter]}>
          <Text style={styles.splashText}>Medicare</Text>
          <Text style={styles.splashSubtext}>Assistant médical IA embarqué</Text>
        </View>
      </Animated.View>
    </AIProvider>
  );
}

const styles = StyleSheet.create({
  splashCenter: { alignItems: 'center', justifyContent: 'center' },
  splashText: { color: '#fff', fontSize: 28, fontWeight: '900', letterSpacing: 0.5 },
  splashSubtext: { color: '#fff', fontSize: 14, opacity: 0.8, marginTop: 8 },
});

