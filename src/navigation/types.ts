
export type ConsultationCategory = 'generaliste' | 'gynecologue' | 'pediatrie' | 'dentiste' | 'cardiologue' | 'diabetologue' | 'nutritionniste' | 'psychologue' | 'generaliste_autre' | 'ophtalmologie' | 'orl' | 'gastro' | 'neurologie' | 'pneumologie' | 'endocrinologie' | 'urologie' | 'rhumatologie' | 'psychiatrie' | 'interne' | 'nephrologie' | 'hematologie' | 'oncologie' | 'chirurgie' | 'radiologie' | 'dermatologie';

export type RootStackParamList = {
  InteractiveOnboarding: undefined;
  Home: { triggerHealthTest?: boolean } | undefined; // Anciennement Home1 (Premium Dashboard)
  Notification: undefined;
  Plan: undefined;
  Signup: undefined;
  Traitement: undefined;
  AddBilanScreen: { initialData?: any; imageUri?: string } | undefined;
  ComparatifBilanScreen: { bilanId: number };
  SuiviTraitement: { id: number; nom: string; detail?: string };
  Grossesse: undefined;
  SuiviGrossesse: undefined;
  ResultatDrepanocytose: { monType: string; partenaireType: string; monNom?: string; partenaireNom?: string };
  HistoriqueRendezVous: { items?: Array<{ id: number; date: string; note: string }> };
  DetailRendezVous: { id: number; date: string; note?: string };
  Antecedent: undefined;
  BodyPartSelection: undefined;
  SymptomSelection: { bodyPartId: string; bodyPartLabel: string };
  Consultation: { triageResult?: any };
  ConsultationMotif: { category: ConsultationCategory };
  ConsultationCategorie: { category: ConsultationCategory; motif?: string };
  HospitalMap: undefined;
  ConsultationSearch: {
    category: ConsultationCategory;
    dateKey: string;
    hour: string;
    doctor?: { nom: string; prenom: string; specialite: string; clinique?: string; note?: number; recommandations?: number; image_uri?: string };
    motif?: string;
    withRadar?: boolean;
  };

  ConsultationCall: {
    category: ConsultationCategory;
    dateKey: string;
    hour: string;
    doctor: { nom: string; prenom: string; specialite: string; note?: number; recommandations?: number; image_uri?: string };
  };
  ConsultationBooking: {
    doctor: { nom: string; prenom: string; specialite: string; note?: number; recommandations?: number; image_uri?: string };
    category: ConsultationCategory;
    motif?: string;
  };

  Pharmacie: undefined;
  MedicamentSearch: undefined;
  Pass: undefined;
  DetailOrdonnance: { id: number };
  Deposit: undefined;
  DocumentGallery: { documentType: 'ordonnance' | 'insurance_card', mode?: 'view' | 'select', ordonnanceId?: string | number };
  PharmacySelection: { ordonnanceId: string | number, insuranceId?: string };
  PharmacyOrderTracking: { 
    ordonnanceId: string | number; 
    pharmacyId: number; 
    pharmacyName: string; 
    pharmacyLocation?: string; 
    pharmacyAddress?: string;
    pharmacyLat?: number;
    pharmacyLon?: number;
    insuranceId?: string; 
  };
  Ordonnance: undefined;
  Conversation: { initialQuestion?: string; initialResponse?: string } | undefined;
  Vaccin: undefined;
  PreventionHome: undefined;
  SymptomCheck: undefined;
  CancerRiskCalculator: undefined;
  CancerDashboard: undefined;
  CancerPrevention: undefined;
  CancerExamHistory: undefined;
  CancerRadiology: undefined;
  AVCPrevention: undefined;
  DiabetePrevention: undefined;
  HTAPrevention: undefined;
  HTAMesures: undefined;
  HTAFramingham: undefined;
  HTASuivi: undefined;
  HTAMedications: undefined;
  ProstatePrevention: undefined;
  ProstateAssessment: undefined;
  ProstateRecommendations: undefined;
  ProstatePlan: undefined;
  ProstateTracking: undefined;
  PsychologyAssessment: undefined;
  Constantes: undefined;
  Activite: undefined;
  Onboarding: undefined;
  Subscription: undefined;
  Settings: undefined;
  Profile: undefined;
  Security: undefined;
  Privacy: undefined;
  AuthSelection: undefined;
  Login: undefined;
  MealEvaluation: undefined;
  AlphaVitality: undefined;
  FAQ: undefined;
  Destress: undefined;
  RelaxationExercise: { type: string; title: string };
  EquilibreDashboard: undefined;
  PsychologySevenDay: undefined;
  MedicalFolderHub: undefined;
  DiseaseRisk: undefined;
  VitaliaPrograms: undefined;
  PsychologyProgramsHub: undefined;
  AllServicesHub: undefined;
  PsychologyFourteenDay: undefined;
  PsychologyThirtyDay: undefined;
};

