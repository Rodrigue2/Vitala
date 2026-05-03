import { Platform } from 'react-native';
import { getDBConnection, getOrdonnanceDetails } from './database';
import { Pharmacy } from '../types';
import * as Location from 'expo-location';

// New types for Ordonnance flow
export interface Ordonnance {
    id: number;
    code_ordonnance: string;
    medecin: string;
    date_creation: string; // ISO String
    statut: 'active' | 'archived' | 'en_cours' | 'termine';
    image_uri?: string; // Ajouté pour ordonnances scannées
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

// Jours fériés fixes (Côte d'Ivoire) - format "MM-DD"
const JOURS_FERIES = ['01-01', '01-15', '04-01', '05-01', '08-07', '08-15', '11-01', '11-15', '12-25'];

export interface PharmacyStatus {
    isOpen: boolean;
    label: string;
    reason: 'vitalia' | 'horaire' | 'ferme_semaine' | 'ferme_samedi' | 'ferme_dimanche' | 'ferme_ferie';
}

export const checkPharmacyStatus = (pharma: any): PharmacyStatus => {
    // Priorité 1 : Vitalia Active → Toujours ouvert 24/7 (Connecté via interface)
    if (!!pharma.is_vitalia_active) {
        return { isOpen: true, label: 'Partenaire Vitalia', reason: 'vitalia' };
    }

    const now = new Date();
    const day = now.getDay(); // 0=Dim, 1=Lun, ..., 6=Sam
    const hour = now.getHours();
    const min = now.getMinutes();
    const monthDay = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    // Priorité 2 : Jour férié → fermé
    if (JOURS_FERIES.includes(monthDay)) {
        return { isOpen: false, label: 'Fermé (Jour férié)', reason: 'ferme_ferie' };
    }

    // Priorité 3 : Dimanche → fermé
    if (day === 0) {
        return { isOpen: false, label: 'Fermé (Dimanche)', reason: 'ferme_dimanche' };
    }

    // Priorité 4 : Samedi → fermeture à 12h30
    if (day === 6) {
        const isOpen = hour < 12 || (hour === 12 && min < 30);
        return {
            isOpen,
            label: isOpen ? 'Ouvert jusqu\'à 12h30' : 'Fermé (Ouv. Lun 8h)',
            reason: isOpen ? 'horaire' : 'ferme_samedi'
        };
    }

    // Priorité 5 : Lundi–Vendredi → fermeture à 20h00
    const isOpen = hour < 20;
    return {
        isOpen,
        label: isOpen ? `Ouvert jusqu'à 20h00` : 'Fermé (Ouv. 8h00)',
        reason: isOpen ? 'horaire' : 'ferme_semaine'
    };
};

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
     * Ajoute une ordonnance scannée
     */
    addOrdonnanceScanee: async (imageUri: string): Promise<boolean> => {
        const db = await getDBConnection();
        try {
            const codeOrdonnance = `SCN-${Date.now()}`;
            await db.runAsync(
                `INSERT INTO ordonnances (code_ordonnance, statut, image_uri) VALUES (?, ?, ?)`,
                [codeOrdonnance, 'en_cours', imageUri]
            );
            return true;
        } catch (error) {
            console.error('Error inserting scanned ordonnance:', error);
            return false;
        }
    },

    /**
     * Crée une ordonnance virtuelle via l'automédication
     */
    createAutoOrdonnance: async (medicaments: { nom: string, forme: string, prix_estime?: string }[]): Promise<number | null> => {
        const db = await getDBConnection();
        try {
            // Import dynamically to avoid circular dependencies if any, otherwise import at top.
            // Since it's imported at top we use it. Wait, I should add it to top imports.
            const { getPatientProfile } = require('./database');
            const profile = await getPatientProfile();
            const nomPatient = profile ? `${profile.nom} ${profile.prenom}` : 'Patient non renseigné';
            
            const codeOrdonnance = `AUTO-${Date.now()}`;
            
            // Insert into ordonnances
            const result = await db.runAsync(
                `INSERT INTO ordonnances (code_ordonnance, medecin, patient_nom, statut) VALUES (?, ?, ?, ?)`,
                [codeOrdonnance, 'Automédication', nomPatient, 'nouveau']
            );
            
            const newOrdonnanceId = result.lastInsertRowId;
            
            // Insert each medicament into ordonnance_details
            for (const med of medicaments) {
                await db.runAsync(
                    `INSERT INTO ordonnance_details (code_ordonnance, nom_medicament, dosage) VALUES (?, ?, ?)`,
                    [codeOrdonnance, med.nom, med.forme]
                );
            }
            
            return newOrdonnanceId;
        } catch (error) {
            console.error('Error creating auto ordonnance:', error);
            return null;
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
    /**
     * Récupère la ville à partir des coordonnées GPS
     */
    getCityFromCoords: async (lat: number, lon: number): Promise<string | null> => {
        try {
            const result = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
            if (result.length > 0) {
                return result[0].city || result[0].subregion || null;
            }
            return null;
        } catch (error) {
            console.error('Error reverse geocoding:', error);
            return null;
        }
    },
};
