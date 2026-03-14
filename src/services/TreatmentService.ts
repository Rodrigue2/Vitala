import { saveTraitement, getTraitements, saveSuiviPrise, getSuiviPrises, updateTraitement, getDBConnection } from './database';

export interface Traitement {
    id: number;
    nom_medicament: string;
    dosage: string;
    frequence_journaliere: number;
    rappels: string[]; // ['08:00', '20:00']
    moments?: string[]; // ['matin', 'midi', 'soir']
    frequence_texte?: string; // '1 fois/jour'
    notes: string;
    statut: 'actif' | 'suspendu' | 'termine';
    date_debut?: string; // ISO Date string
    duree_jours?: number; // Number of treatment days
}

export const TreatmentService = {
    /**
     * Récupère tous les traitements actifs du patient
     */
    getAllTraitements: async (): Promise<Traitement[]> => {
        const raw = await getTraitements();
        return raw.map(t => ({
            ...t,
            rappels: t.rappels ? JSON.parse(t.rappels) : []
        }));
    },

    /**
     * Ajoute un nouveau traitement
     */
    addTraitement: async (data: Omit<Traitement, 'id' | 'statut'>) => {
        return await saveTraitement(data);
    },

    /**
     * Récupère un traitement par son ID
     */
    getTraitementById: async (id: number): Promise<Traitement | null> => {
        const db = await getDBConnection();
        try {
            const t = await db.getFirstAsync<any>('SELECT * FROM traitements WHERE id = ?', [id]);
            if (!t) return null;
            return {
                ...t,
                rappels: t.rappels ? JSON.parse(t.rappels) : []
            };
        } catch (error) {
            console.error('Error fetching treatment by id:', error);
            return null;
        }
    },

    /**
     * Enregistre une prise de médicament
     */
    recordPrise: async (idTraitement: number, statut: 'pris' | 'oublie' = 'pris') => {
        return await saveSuiviPrise(idTraitement, statut);
    },

    /**
     * Calcule l'adhérence d'un traitement (Pourcentage de prises effectuées)
     */
    getAdherence: async (idTraitement: number): Promise<number> => {
        const prises = await getSuiviPrises(idTraitement);
        if (prises.length === 0) return 100;
        const total = prises.length;
        const effectuees = prises.filter(p => p.statut_prise === 'pris').length;
        return Math.round((effectuees / total) * 100);
    },

    /**
     * Met à jour un traitement existant
     */
    updateTraitement: async (id: number, data: any) => {
        return await updateTraitement(id, data);
    }
};
