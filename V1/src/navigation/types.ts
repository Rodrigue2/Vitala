
export type RootStackParamList = {
  Home: undefined;
  Plan: undefined;
  Signup: undefined;
  Traitement: undefined;
  SuiviTraitement: { id: number; nom: string; detail?: string };
  Grossesse: undefined;
  HistoriqueRendezVous: { items: Array<{ id: number; date: string; note: string }> };
  DetailRendezVous: { id: number; date: string; note?: string };
  Antecedent: undefined;
  Consultation: undefined;
  ConsultationCategorie: { category: 'generaliste' | 'gynecologue' | 'pediatrie' | 'dentiste' | 'cardiologue' | 'diabetologue' };
  ConsultationSearch: {
    category: 'generaliste' | 'gynecologue' | 'pediatrie' | 'dentiste' | 'cardiologue' | 'diabetologue';
    dateKey: string;
    hour: string;
    doctor: { name: string; specialty: string; image?: number };
  };
  ConsultationCall: { 
    category: 'generaliste' | 'gynecologue' | 'pediatrie' | 'dentiste' | 'cardiologue' | 'diabetologue';
    dateKey: string;
    hour: string;
    doctor: { name: string; specialty: string; image?: number };
  };
  Pharmacie: undefined;
  Wallet: undefined;
  DetailOrdonnance: { id: number };
  Deposit: undefined;
  Ordonnance: undefined;
  Conversation: undefined;
  Vaccin: undefined;
};
