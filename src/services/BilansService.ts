import { getDBConnection, getActiveDossierCode } from './database';

export interface BilanPhysique {
    id: number;
    code_dossier: string;
    date_bilan: string;
    image_uri?: string;
    laboratoire?: string;
    commentaire_clinique?: string;
    statut: 'pending' | 'analysed' | 'error';
    notes_ia?: string;

    // ── NFS – Ligne Rouge ──────────────────────────────────────────────────────
    hemoglobine?: string;        // g/dL
    hematocrite?: string;        // %
    globules_rouges?: string;    // millions/mm³
    vgm?: string;                // fL
    tcmh?: string;               // pg
    ccmh?: string;               // %

    // ── NFS – Ligne Blanche ───────────────────────────────────────────────────
    globules_blancs?: string;    // mm³
    neutrophiles?: string;       // %
    lymphocytes?: string;        // %
    monocytes?: string;          // %
    eosinophiles?: string;       // %
    basophiles?: string;         // %

    // ── Plaquettes ────────────────────────────────────────────────────────────
    plaquettes?: string;         // mm³

    // ── Constantes Vitales ────────────────────────────────────────────────────
    tension_systolique?: string; // mmHg
    tension_diastolique?: string;// mmHg
    frequence_cardiaque?: string;// bpm
    saturation_o2?: string;      // %
    poids?: string;              // kg
    taille?: string;             // cm

    // ── Glycémie ──────────────────────────────────────────────────────────────
    glycemie_type?: string;      // 'Jeun' | 'Aléatoire' | 'HbA1c'
    glycemie_valeur?: string;    // mg/dL ou %

    // ── Bilan Lipidique ───────────────────────────────────────────────────────
    cholesterol_total?: string;  // mg/dL
    hdl?: string;                // mg/dL
    ldl?: string;                // mg/dL
    triglycerides?: string;      // mg/dL

    // ── ECG ───────────────────────────────────────────────────────────────────
    ecg_date?: string;
    ecg_centre?: string;
    ecg_indication?: string;
    ecg_resume?: string;
    ecg_conclusion?: string;     // 'Normal' | 'Trouble du rythme' | 'Hypertrophie' | 'Autre'
    ecg_anomalie?: string;       // '0' | '1' (boolean as string)
    ecg_urgence?: string;        // '0' | '1'

    // ── Mammographie ─────────────────────────────────────────────────────────
    mammo_date?: string;
    mammo_centre?: string;
    mammo_indication?: string;
    mammo_birads?: string;       // 0-5
    mammo_resume?: string;
    mammo_conclusion?: string;

    // ── Électrophorèse de l'Hémoglobine ─────────────────────────────────────
    electro_date?: string;
    electro_laboratoire?: string;
    electro_type?: string;       // 'AA' | 'AS' | 'SS' | 'SC' | 'Autre'
    electro_hba?: string;        // %
    electro_hbs?: string;        // %
    electro_hbf?: string;        // %
    electro_conseil_genetique?: string; // '0' | '1'

    // ── Hépatite ──────────────────────────────────────────────────────────────
    hepatite_date?: string;
    hepatite_centre?: string;
    hepatite_type?: string;      // 'B' | 'C'
    hepatite_hbsag?: string;     // 'Positif' | 'Négatif' | 'Non réalisé'
    hepatite_antihcv?: string;   // 'Positif' | 'Négatif' | 'Non réalisé'
    hepatite_commentaire?: string;
}

// ─── Sections descriptors used to render and prompt the AI ──────────────────
export interface BilanSection {
    key: string;
    title: string;
    emoji: string;
    fields: { key: keyof BilanPhysique; label: string; unit?: string; type?: 'text' | 'select'; options?: string[] }[];
}

export const BILAN_SECTIONS: BilanSection[] = [
    {
        key: 'nfs_rouge',
        title: 'NFS – Ligne rouge',
        emoji: '🔴',
        fields: [
            { key: 'hemoglobine', label: 'Hémoglobine', unit: 'g/dL' },
            { key: 'hematocrite', label: 'Hématocrite', unit: '%' },
            { key: 'globules_rouges', label: 'Globules rouges', unit: 'millions/mm³' },
            { key: 'vgm', label: 'VGM', unit: 'fL' },
            { key: 'tcmh', label: 'TCMH', unit: 'pg' },
            { key: 'ccmh', label: 'CCMH', unit: '%' },
        ],
    },
    {
        key: 'nfs_blanche',
        title: 'NFS – Ligne blanche',
        emoji: '⚪',
        fields: [
            { key: 'globules_blancs', label: 'Globules blancs totaux', unit: '/mm³' },
            { key: 'neutrophiles', label: 'Neutrophiles', unit: '%' },
            { key: 'lymphocytes', label: 'Lymphocytes', unit: '%' },
            { key: 'monocytes', label: 'Monocytes', unit: '%' },
            { key: 'eosinophiles', label: 'Éosinophiles', unit: '%' },
            { key: 'basophiles', label: 'Basophiles', unit: '%' },
        ],
    },
    {
        key: 'plaquettes',
        title: 'Plaquettes',
        emoji: '🟡',
        fields: [
            { key: 'plaquettes', label: 'Plaquettes', unit: '/mm³' },
        ],
    },
    {
        key: 'constantes',
        title: 'Constantes vitales',
        emoji: '🔵',
        fields: [
            { key: 'tension_systolique', label: 'Tension systolique', unit: 'cmHg' },
            { key: 'tension_diastolique', label: 'Tension diastolique', unit: 'cmHg' },
            { key: 'frequence_cardiaque', label: 'Fréquence cardiaque', unit: 'bpm' },
            { key: 'saturation_o2', label: 'Saturation O₂', unit: '%' },
            { key: 'poids', label: 'Poids', unit: 'kg' },
            { key: 'taille', label: 'Taille', unit: 'cm' },
        ],
    },
    {
        key: 'glycemie',
        title: 'Glycémie',
        emoji: '🟢',
        fields: [
            { key: 'glycemie_type', label: 'Type', type: 'select', options: ['À jeun', 'Aléatoire', 'HbA1c'] },
            { key: 'glycemie_valeur', label: 'Valeur', unit: 'mg/dL ou %' },
        ],
    },
    {
        key: 'lipides',
        title: 'Bilan lipidique',
        emoji: '🟡',
        fields: [
            { key: 'cholesterol_total', label: 'Cholestérol total', unit: 'mg/dL' },
            { key: 'hdl', label: 'HDL', unit: 'mg/dL' },
            { key: 'ldl', label: 'LDL', unit: 'mg/dL' },
            { key: 'triglycerides', label: 'Triglycérides', unit: 'mg/dL' },
        ],
    },
    {
        key: 'ecg',
        title: 'ECG',
        emoji: '🔴',
        fields: [
            { key: 'ecg_date', label: 'Date' },
            { key: 'ecg_centre', label: 'Centre' },
            { key: 'ecg_indication', label: 'Indication' },
            { key: 'ecg_resume', label: 'Résumé du compte rendu' },
            { key: 'ecg_conclusion', label: 'Conclusion', type: 'select', options: ['Normal', 'Trouble du rythme', 'Hypertrophie', 'Autre'] },
        ],
    },
    {
        key: 'mammographie',
        title: 'Mammographie',
        emoji: '🟣',
        fields: [
            { key: 'mammo_date', label: 'Date' },
            { key: 'mammo_centre', label: 'Centre' },
            { key: 'mammo_indication', label: 'Indication' },
            { key: 'mammo_birads', label: 'BI-RADS', type: 'select', options: ['0', '1', '2', '3', '4', '5'] },
            { key: 'mammo_resume', label: 'Résumé' },
            { key: 'mammo_conclusion', label: 'Conclusion' },
        ],
    },
    {
        key: 'electrophorese',
        title: 'Électrophorèse Hb',
        emoji: '🟠',
        fields: [
            { key: 'electro_date', label: 'Date' },
            { key: 'electro_laboratoire', label: 'Laboratoire' },
            { key: 'electro_type', label: 'Type', type: 'select', options: ['AA', 'AS', 'SS', 'SC', 'Autre'] },
            { key: 'electro_hba', label: 'HbA', unit: '%' },
            { key: 'electro_hbs', label: 'HbS', unit: '%' },
            { key: 'electro_hbf', label: 'HbF', unit: '%' },
        ],
    },
    {
        key: 'hepatite',
        title: 'Hépatite',
        emoji: '🟠',
        fields: [
            { key: 'hepatite_date', label: 'Date' },
            { key: 'hepatite_centre', label: 'Centre' },
            { key: 'hepatite_type', label: 'Type', type: 'select', options: ['B', 'C'] },
            { key: 'hepatite_hbsag', label: 'HBsAg', type: 'select', options: ['Positif', 'Négatif', 'Non réalisé'] },
            { key: 'hepatite_antihcv', label: 'Anti-HCV', type: 'select', options: ['Positif', 'Négatif', 'Non réalisé'] },
            { key: 'hepatite_commentaire', label: 'Commentaire' },
        ],
    },
];

// ─── AI prompt builder ───────────────────────────────────────────────────────
export function buildBilanAIPrompt(): string {
    return `Tu es un assistant médical. Analyse ce bilan de santé et extrais toutes les valeurs disponibles dans ce JSON strict (sans explication, seulement le JSON):
{
  "laboratoire": "nom du labo ou null",
  "commentaire_clinique": "résumé clinique global ou null",
  "hemoglobine": "valeur ou null", "hematocrite": "valeur ou null",
  "globules_rouges": "valeur ou null", "vgm": "valeur ou null", "tcmh": "valeur ou null", "ccmh": "valeur ou null",
  "globules_blancs": "valeur ou null", "neutrophiles": "valeur ou null",
  "lymphocytes": "valeur ou null", "monocytes": "valeur ou null",
  "eosinophiles": "valeur ou null", "basophiles": "valeur ou null",
  "plaquettes": "valeur ou null",
  "tension_systolique": "valeur ou null", "tension_diastolique": "valeur ou null",
  "frequence_cardiaque": "valeur ou null", "saturation_o2": "valeur ou null",
  "poids": "valeur ou null", "taille": "valeur ou null",
  "glycemie_type": "À jeun|Aléatoire|HbA1c ou null", "glycemie_valeur": "valeur ou null",
  "cholesterol_total": "valeur ou null", "hdl": "valeur ou null",
  "ldl": "valeur ou null", "triglycerides": "valeur ou null",
  "ecg_conclusion": "Normal|Trouble du rythme|Hypertrophie|Autre ou null",
  "ecg_resume": "texte ou null",
  "mammo_birads": "0-5 ou null", "mammo_resume": "texte ou null", "mammo_conclusion": "texte ou null",
  "electro_type": "AA|AS|SS|SC|Autre ou null",
  "electro_hba": "valeur ou null", "electro_hbs": "valeur ou null", "electro_hbf": "valeur ou null",
  "hepatite_type": "B|C ou null",
  "hepatite_hbsag": "Positif|Négatif|Non réalisé ou null",
  "hepatite_antihcv": "Positif|Négatif|Non réalisé ou null",
  "notes_ia": "résumé clinique en 3-4 phrases mentionnant les valeurs hors normes"
}`;
}

// ─── Database helpers ────────────────────────────────────────────────────────
export const BilansService = {
    getAllBilans: async (): Promise<BilanPhysique[]> => {
        const db = await getDBConnection();
        const dossierCode = await getActiveDossierCode();
        if (!dossierCode) return [];
        return db.getAllAsync<BilanPhysique>(
            'SELECT * FROM bilans_physiques WHERE code_dossier = ? ORDER BY date_bilan DESC',
            [dossierCode]
        );
    },

    getBilanById: async (id: number): Promise<BilanPhysique | null> => {
        const db = await getDBConnection();
        return db.getFirstAsync<BilanPhysique>('SELECT * FROM bilans_physiques WHERE id = ?', [id]);
    },

    saveBilan: async (data: Partial<BilanPhysique>): Promise<number> => {
        try {
            const db = await getDBConnection();
            const dossierCode = await getActiveDossierCode();
            if (!dossierCode) {
                console.warn('saveBilan: No dossier code found');
                return -1;
            }
            console.log('Executing INSERT for bilans_physiques with dossier:', dossierCode);
            const result = await db.runAsync(
                `INSERT INTO bilans_physiques (code_dossier, image_uri, statut) VALUES (?, ?, ?)`,
                [dossierCode, data.image_uri ?? null, data.statut || 'pending']
            );
            return result.lastInsertRowId as number;
        } catch (error) {
            console.error('saveBilan SQLite Error:', error);
            throw error;
        }
    },

    updateBilan: async (id: number, data: Partial<BilanPhysique>): Promise<void> => {
        try {
            const db = await getDBConnection();
            const keys = Object.keys(data).filter(k => k !== 'id' && k !== 'code_dossier' && k !== 'image_uri' && k !== 'statut');
            if (keys.length === 0) {
                console.log('updateBilan: No dynamic fields to update');
                return;
            }

            // Check which columns actually exist to avoid SQLite "no such column" errors
            const tableInfo = await db.getAllAsync<{ name: string }>('PRAGMA table_info(bilans_physiques)');
            const validColumns = tableInfo.map(c => c.name);
            const validKeys = keys.filter(k => validColumns.includes(k));

            if (validKeys.length === 0) {
                console.warn('updateBilan: None of the provided keys exist in the schema. Missing cols?', keys);
                return;
            }

            const setClause = validKeys.map(k => `${k} = ?`).join(', ');
            const values = validKeys.map(k => (data as any)[k] ?? null);

            console.log(`Executing UPDATE bilans_physiques SET ${setClause} WHERE id = ${id}`, values);
            await db.runAsync(
                `UPDATE bilans_physiques SET ${setClause} WHERE id = ?`,
                [...values, id]
            );
        } catch (error) {
            console.error('updateBilan SQLite Error:', error);
            throw error;
        }
    },

    deleteBilan: async (id: number): Promise<void> => {
        const db = await getDBConnection();
        await db.runAsync('DELETE FROM bilans_physiques WHERE id = ?', [id]);
    },
};
