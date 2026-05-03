// Basic Pharmacy Type
export interface Pharmacy {
    id: number;
    code_pharmacie: string;
    designation: string;
    ville: string;
    commune: string;
    quartier: string;
    contacts?: string;
    localisation?: string;
    lat?: number;
    lon?: number;
}

// Nouvelle structure Ordonnance
export interface Ordonnance {
    id: number;
    code_ordonnance: string;
    medecin: string;
    date_creation: string; // ISO String
    statut: 'active' | 'archived';
}

// Nouvelle structure Demande de Prix
export interface DemandePrix {
    id: number;
    code_ordonnance: string;
    code_pharmacie: string;
    date_heure: string; // ISO String
    statut: 'envoyee' | 'repondu' | 'annulee';
}

// Détail des médicaments demandés
export interface DetailDemande {
    id: number;
    id_demande_prix_pharmacie: number;
    designation_medicament: string;
    quantite: number;
    prix?: number; // Rempli par le pharmacien
}
