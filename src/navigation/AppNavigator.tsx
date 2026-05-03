// navigation/AppNavigator.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import Home1Screen from '../screens/Home1Screen';
import NotificationScreen from '../screens/NotificationScreen';
import PharmacieScreen from '../screens/PharmacieScreen';
import PlanScreen from '../screens/PlanScreen';
import WalletScreen from '../screens/PassScreen';
import DetailOrdonnanceScreen from '../screens/DetailOrdonnanceScreen';
import SignupScreen from '../screens/SignupScreen';
import VaccinScreen from '../screens/VaccinScreen';
import PreventionHomeScreen from '../screens/PreventionHomeScreen';
import SymptomCheckScreen from '../screens/SymptomCheckScreen';
import ConversationScreen from '../screens/ConversationScreen';
import ConsultationSearchScreen from '../screens/ConsultationSearchScreen';
import ConsultationCallScreen from '../screens/ConsultationCallScreen';
import SuiviTraitementScreen from '../screens/SuiviTraitementScreen';
import HistoriqueRendezVousScreen from '../screens/HistoriqueRendezVousScreen';
import DetailRendezVousScreen from '../screens/DetailRendezVousScreen';
import DepositScreen from '../screens/DepositScreen';
import AVCPreventionScreen from '../screens/AVCPreventionScreen';
import DiabetePreventionScreen from '../screens/DiabetePreventionScreen';
import CancerPreventionScreen from '../screens/CancerPreventionScreen';
import HTAPreventionScreen from '../screens/HTAPreventionScreen';
import HTAMesuresScreen from '../screens/HTAMesuresScreen';
import HTAFraminghamScreen from '../screens/HTAFraminghamScreen';
import HTASuiviTab from '../components/hta/HTASuiviTab';
import HTAMedicationsTab from '../components/hta/HTAMedicationsTab';
import SecurityScreen from '../screens/SecurityScreen';
import AlphaVitalityScreen from '../screens/AlphaVitalityScreen';
import DestressScreen from '../screens/DestressScreen';

import {
  OrdonnancesScreen,
  TraitementScreen,
  GrossesseScreen,
  AntecedentScreen,
  ConstantesScreen,
  ActiviteScreen,
  ConsultationScreen,
  BodyPartSelectionScreen,
  SymptomSelectionScreen,
  ConsultationCategorieScreen,
  SubscriptionScreen,
  SettingsScreen,
  ProfileScreen,
  PrivacyScreen,
  ConsultationBookingScreen,
  HospitalMapScreen,
  DocumentGalleryScreen,
  ProstatePlanScreen,
  ProstateTrackingScreen,
  ProstateAssessmentScreen,
  ProstatePreventionScreen,
  ProstateRecommendationsScreen,
  MealEvaluationScreen,
  MedicamentSearchScreen,
  FAQScreen,
  ConsultationMotifScreen,
  PsychologySevenDayScreen,
  MedicalFolderHubScreen,
  DiseaseRiskScreen,
  PsychologyFourteenDayScreen,
  EquilibreDashboardScreen,
} from '../screens';


import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Home">
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: "Inscription" }} />
      <Stack.Screen name="InteractiveOnboarding" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Home" component={Home1Screen} options={{ headerShown: false }} />
      <Stack.Screen name="Notification" component={NotificationScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Plan" component={PlanScreen} />
      <Stack.Screen name="Consultation" component={ConsultationScreen} />
      <Stack.Screen name="BodyPartSelection" component={BodyPartSelectionScreen} options={{ title: 'Touchez là où vous avez mal' }} />
      <Stack.Screen name="SymptomSelection" component={SymptomSelectionScreen} options={{ title: 'Symptômes' }} />
      <Stack.Screen name="ConsultationCategorie" component={ConsultationCategorieScreen} />
      <Stack.Screen name="Ordonnance" component={OrdonnancesScreen} options={{ title: 'Ordonnances' }} />
      <Stack.Screen name="Traitement" component={TraitementScreen} options={{ title: 'Traitements' }} />
      <Stack.Screen name="Grossesse" component={GrossesseScreen} options={{ title: 'Grossesse et Cycle' }} />
      <Stack.Screen name="Antecedent" component={AntecedentScreen} options={{ title: 'Antécédents familial' }} />
      <Stack.Screen name="Pharmacie" component={PharmacieScreen} />
      <Stack.Screen name="MedicamentSearch" component={MedicamentSearchScreen} />
      <Stack.Screen name="Pass" component={WalletScreen} />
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
      <Stack.Screen name="Vaccin" component={VaccinScreen} options={{ title: 'Carnet médical' }} />
      <Stack.Screen name="PreventionHome" component={PreventionHomeScreen} />
      <Stack.Screen name="SymptomCheck" component={SymptomCheckScreen} />
      <Stack.Screen name="CancerPrevention" component={CancerPreventionScreen} />
      <Stack.Screen name="AVCPrevention" component={AVCPreventionScreen} />
      <Stack.Screen name="DiabetePrevention" component={DiabetePreventionScreen} />
      <Stack.Screen name="HTAPrevention" component={HTAPreventionScreen} />
      <Stack.Screen name="HTAMesures" component={HTAMesuresScreen} />
      <Stack.Screen name="HTAFramingham" component={HTAFraminghamScreen} />
      <Stack.Screen name="HTASuivi" component={HTASuiviTab} />
      <Stack.Screen name="HTAMedications" component={HTAMedicationsTab} />
      <Stack.Screen name="ProstatePrevention" component={ProstatePreventionScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ProstateAssessment" component={ProstateAssessmentScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ProstateRecommendations" component={ProstateRecommendationsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ProstatePlan" component={ProstatePlanScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ProstateTracking" component={ProstateTrackingScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Constantes" component={ConstantesScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Activite" component={ActiviteScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Security" component={SecurityScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ConsultationMotif" component={ConsultationMotifScreen} options={{ title: 'Motif de consultation', headerShown: false }} />
      <Stack.Screen name="ConsultationBooking" component={ConsultationBookingScreen} />

      <Stack.Screen name="HospitalMap" component={HospitalMapScreen} options={{ title: 'Hôpital le plus proche' }} />
      <Stack.Screen name="DocumentGallery" component={DocumentGalleryScreen} options={{ headerShown: false }} />
      <Stack.Screen name="MealEvaluation" component={MealEvaluationScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AlphaVitality" component={AlphaVitalityScreen} options={{ headerShown: false }} />
      <Stack.Screen name="FAQ" component={FAQScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Destress" component={DestressScreen} options={{ headerShown: false }} />
      <Stack.Screen name="PsychologySevenDay" component={PsychologySevenDayScreen} options={{ headerShown: false }} />
      <Stack.Screen name="MedicalFolderHub" component={MedicalFolderHubScreen} options={{ headerShown: false }} />
      <Stack.Screen name="DiseaseRisk" component={DiseaseRiskScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EquilibreDashboard" component={EquilibreDashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="PsychologyFourteenDay" component={PsychologyFourteenDayScreen} options={{ headerShown: false }} />

    </Stack.Navigator>
  );
}

export default AppNavigator;
