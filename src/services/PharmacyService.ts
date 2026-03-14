import { Platform } from 'react-native';
import { getDBConnection, getOrdonnanceDetails } from './database';
import { Pharmacy } from '../types';

// New types for Ordonnance flow
export interface Ordonnance {
    id: number;
    code_ordonnance: string;
    medecin: string;
    date_creation: string; // ISO String
    statut: 'active' | 'archived' | 'en_cours' | 'termine';
    // In a real app, we would join with details here
}

export interface OrdonnanceDetail {
    id: number;
    code_ordonnance: string;
    nom_medicament: string;
    dosage: string;
    posologie: string;
    duree: string;
    instructions: string;
    prix: number;
}

export const PharmacyService = {
    /**
     * Récupère toutes les pharmacies
     */
    getAllPharmacies: async (): Promise<Pharmacy[]> => {
        const db = await getDBConnection();
        try {
            const result = await db.getAllAsync<Pharmacy>('SELECT * FROM pharmacies ORDER BY designation ASC');
            return result;
        } catch (error) {
            console.error('Error fetching pharmacies:', error);
            return [];
        }
    },

    /**
     * Recherche des pharmacies
     */
    searchPharmacies: async (query: string): Promise<Pharmacy[]> => {
        const db = await getDBConnection();
        const searchQuery = `%${query}%`;
        try {
            const result = await db.getAllAsync<Pharmacy>(
                `SELECT * FROM pharmacies 
         WHERE designation LIKE ? OR commune LIKE ? OR quartier LIKE ? 
         ORDER BY designation ASC`,
                [searchQuery, searchQuery, searchQuery]
            );
            return result;
        } catch (error) {
            console.error('Error searching pharmacies:', error);
            return [];
        }
    },

    /**
     * Récupère la dernière ordonnance active (Simulée pour démo)
     */
    getLastOrdonnance: async (): Promise<Ordonnance | null> => {
        const db = await getDBConnection();
        try {
            const result = await db.getFirstAsync<Ordonnance>('SELECT * FROM ordonnances ORDER BY id DESC LIMIT 1');
            return result;
        } catch (error) {
            console.error('Error fetching ordonnance:', error);
            return null;
        }
    },

    /**
     * Récupère toutes les ordonnances
     */
    getAllOrdonnances: async (): Promise<Ordonnance[]> => {
        const db = await getDBConnection();
        try {
            const result = await db.getAllAsync<Ordonnance>('SELECT * FROM ordonnances ORDER BY date_creation DESC');
            console.log('[PharmacyService] getAllOrdonnances result:', result);
            return result;
        } catch (error) {
            console.error('Error fetching all ordonnances:', error);
            return [];
        }
    },

    /**
   * Crée une demande de prix pour une pharmacie donnée (En-tête seulement)
   * Le détail sera rempli par la pharmacie lors de la réponse (Dashboard)
   */
    createDemandePrix: async (codeOrdonnance: string, codePharmacie: string): Promise<boolean> => {
        const db = await getDBConnection();
        try {
            // 1. Create the Demand Header only
            const dateHeure = new Date().toISOString();
            await db.runAsync(
                `INSERT INTO demande_prix_pharmacie (code_ordonnance, code_pharmacie, date_heure, statut) VALUES (?, ?, ?, ?)`,
                [codeOrdonnance, codePharmacie, dateHeure, 'envoyee']
            );

            return true;
        } catch (error) {
            console.error('Error creating demande prix:', error);
            return false;
        }
    },

    /**
   * DEBUG: Récupère toutes les demandes pour vérification
   */
    getAllDemandes: async (): Promise<any[]> => {
        const db = await getDBConnection();
        try {
            if (Platform.OS === 'web') {
                // Hack for web mock access if needed, but standard query should work with my mock
                const result = await db.getAllAsync('SELECT * FROM demande_prix_pharmacie');
                return result;
            }
            const results = await db.getAllAsync('SELECT * FROM demande_prix_pharmacie');
            return results;
        } catch (error) {
            console.error('Error fetching demands:', error);
            return [];
        }
    },

    /**
     * Récupère une ordonnance par son ID
     */
    getOrdonnanceById: async (id: number): Promise<Ordonnance | null> => {
        const db = await getDBConnection();
        try {
            return await db.getFirstAsync<Ordonnance>('SELECT * FROM ordonnances WHERE id = ?', [id]);
        } catch (error) {
            console.error('Error fetching ordonnance by id:', error);
            return null;
        }
    },

    /**
     * Récupère les détails d'une ordonnance
     */
    getOrdonnanceDetails: async (codeOrdonnance: string): Promise<OrdonnanceDetail[]> => {
        try {
            return await getOrdonnanceDetails(codeOrdonnance);
        } catch (error) {
            console.error('Error fetching details:', error);
            return [];
        }
    },
};
