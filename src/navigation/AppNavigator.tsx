// navigation/AppNavigator.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import PharmacieScreen from '../screens/PharmacieScreen';
import PlanScreen from '../screens/PlanScreen';
import { ConsultationScreen } from '../screens';
import WalletScreen from '../screens/WalletScreen';
import DetailOrdonnanceScreen from '../screens/DetailOrdonnanceScreen';
import { RootStackParamList } from './types';
import { ConsultationCategorieScreen } from '../screens';
import SignupScreen from '../screens/SignupScreen';
import { OrdonnancesScreen, TraitementScreen, GrossesseScreen, AntecedentScreen } from '../screens';
import ConversationScreen from '../screens/ConversationScreen';
import ConsultationSearchScreen from '../screens/ConsultationSearchScreen';
import ConsultationCallScreen from '../screens/ConsultationCallScreen';
import SuiviTraitementScreen from '../screens/SuiviTraitementScreen';
import HistoriqueRendezVousScreen from '../screens/HistoriqueRendezVousScreen';
import DetailRendezVousScreen from '../screens/DetailRendezVousScreen';
import DepositScreen from '../screens/DepositScreen';
import VaccinScreen from '../screens/VaccinScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Home">
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: "Inscription" }} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Plan" component={PlanScreen} />
  <Stack.Screen name="Consultation" component={ConsultationScreen} />
  <Stack.Screen name="ConsultationCategorie" component={ConsultationCategorieScreen} />
      <Stack.Screen name="Ordonnance" component={OrdonnancesScreen} options={{ title: 'Ordonnances' }} />
      <Stack.Screen name="Traitement" component={TraitementScreen} options={{ title: 'Traitements' }} />
      <Stack.Screen name="Grossesse" component={GrossesseScreen} options={{ title: 'Suivi de grossesse' }} />
      <Stack.Screen name="Antecedent" component={AntecedentScreen} options={{ title: 'Antécédents familial' }} />
      <Stack.Screen name="Pharmacie" component={PharmacieScreen} />
      <Stack.Screen name="Wallet" component={WalletScreen} />
      <Stack.Screen
        name="DetailOrdonnance"
        component={DetailOrdonnanceScreen}
        options={{ title: "Détails de l'ordonnance" }}
      />
      <Stack.Screen name="Conversation" component={ConversationScreen} />
      <Stack.Screen name="ConsultationSearch" component={ConsultationSearchScreen} />
      <Stack.Screen name="ConsultationCall" component={ConsultationCallScreen} />
      <Stack.Screen name="SuiviTraitement" component={SuiviTraitementScreen} />
      <Stack.Screen name="HistoriqueRendezVous" component={HistoriqueRendezVousScreen} />
      <Stack.Screen name="DetailRendezVous" component={DetailRendezVousScreen} />
      <Stack.Screen name="Deposit" component={DepositScreen} />
      <Stack.Screen name="Vaccin" component={VaccinScreen} options={{ title: 'Carnet de Vaccination' }} />
    </Stack.Navigator>
  );
}

export default AppNavigator;
