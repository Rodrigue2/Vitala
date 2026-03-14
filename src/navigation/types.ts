
export type ConsultationCategory = 'generaliste' | 'gynecologue' | 'pediatrie' | 'dentiste' | 'cardiologue' | 'diabetologue' | 'nutritionniste' | 'psychologue' | 'generaliste_autre' | 'ophtalmologie' | 'orl' | 'gastro' | 'neurologie' | 'pneumologie' | 'endocrinologie' | 'urologie' | 'rhumatologie' | 'psychiatrie' | 'interne' | 'nephrologie' | 'hematologie' | 'oncologie' | 'chirurgie' | 'radiologie' | 'dermatologie';

export type RootStackParamList = {
  InteractiveOnboarding: undefined;
  Home: undefined; // Anciennement Home1 (Premium Dashboard)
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
  Consultation: undefined;
  ConsultationCategorie: { category: ConsultationCategory };
  ConsultationSearch: {
    category: ConsultationCategory;
    dateKey: string;
    hour: string;
    doctor?: { name: string; specialty: string; image?: number };
  };
  ConsultationCall: {
    category: ConsultationCategory;
    dateKey: string;
    hour: string;
    doctor: { name: string; specialty: string; image?: number };
  };
  ConsultationBooking: {
    doctor: { name: string; specialty: string; image?: number };
    category: ConsultationCategory;
  };
  Pharmacie: undefined;
  Pass: undefined;
  DetailOrdonnance: { id: number };
  Deposit: undefined;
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
};
