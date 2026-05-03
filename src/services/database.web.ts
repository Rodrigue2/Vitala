import { PHARMACIES_SEED_DATA } from '../data/pharmacies_data';
import { CLINIQUES_SEED_DATA } from '../data/cliniques_data';

// Interface comparable to SQLite.SQLiteDatabase for our usage
interface IDatabase {
    execAsync: (sql: string) => Promise<void>;
    runAsync: (sql: string, args?: any[]) => Promise<any>;
    getAllAsync: <T>(sql: string, args?: any[]) => Promise<T[]>;
    getFirstAsync: <T>(sql: string, args?: any[]) => Promise<T | null>;
}

// --- Mock DB for Web ---
class MockWebDatabase implements IDatabase {
    private qrcode: any[] = [];
    private dossier_medical: any[] = [];
    private patient: any[] = [];
    private utilisateur: any[] = [];
    private pharmacies: any[] = [];
    private ordonnances: any[] = [];
    private demande_prix_pharmacie: any[] = [];
    private detail_demande: any[] = [];
    private ordonnance_details: any[] = [];
    private traitements: any[] = [];
    private suivi_prises: any[] = [];
    private historique_scores: any[] = [];
    private cliniques: any[] = [];

    constructor() {
        // Seed pharmacies
        this.pharmacies = [...PHARMACIES_SEED_DATA].map((p, index) => ({ id: index + 1, ...p }));

        // Seed a Mock Prescription (Ordonnance)
        this.ordonnances = [
            {
                id: 1,
                code_ordonnance: 'ORD-2024-001',
                medecin: 'Dr. Esdras',
                date_creation: new Date(Date.now() - 3600000).toISOString(),
                statut: 'active'
            },
            {
                id: 2,
                code_ordonnance: 'ORD-2024-002',
                medecin: 'Dr. Assamoi',
                date_creation: new Date(Date.now() - 86400000).toISOString(),
                statut: 'archived'
            }
        ];
        // Seed cliniques
        this.cliniques = [...CLINIQUES_SEED_DATA].map((c, index) => ({ id: index + 1, statut: 'actif', ...c }));

        console.log('🌐 Web Mock DB initialized with seed data.');
    }

    async execAsync(sql: string): Promise<void> {
        // No-op for CREATE TABLE etc on web mock
        return Promise.resolve();
    }

    async runAsync(sql: string, args: any[] = []): Promise<any> {
        // Mock handling for INSERTs
        if (sql.includes('INSERT INTO demande_prix_pharmacie')) {
            const newDemand = {
                id: this.demande_prix_pharmacie.length + 1,
                code_ordonnance: args[0],
                code_pharmacie: args[1],
                date_heure: args[2],
                statut: args[3]
            };
            this.demande_prix_pharmacie.push(newDemand);
            return { lastInsertRowId: newDemand.id };
        }

        if (sql.includes('INSERT INTO detail_demande')) {
            const newDetail = {
                id: this.detail_demande.length + 1,
                id_demande_prix_pharmacie: args[0],
                designation_medicament: args[1],
                quantite: args[2],
                prix: args[3]
            };
            this.detail_demande.push(newDetail);
            return { lastInsertRowId: newDetail.id };
        }

        if (sql.includes('INSERT INTO utilisateur')) {
            this.utilisateur.push({ id: this.utilisateur.length + 1, ...args });
            return { lastInsertRowId: this.utilisateur.length };
        }

        if (sql.includes('INSERT INTO patient')) {
            const newP = { id: this.patient.length + 1, ...args };
            this.patient.push(newP);
            return { lastInsertRowId: newP.id };
        }

        if (sql.includes('INSERT INTO ordonnance_details')) {
            const newDet = { id: this.ordonnance_details.length + 1, code_ordonnance: args[0], nom_medicament: args[1], dosage: args[2], posologie: args[3], duree: args[4], instructions: args[5], prix: args[6] };
            this.ordonnance_details.push(newDet);
            return { lastInsertRowId: newDet.id };
        }

        if (sql.includes('INSERT INTO traitements')) {
            const newT = {
                id: this.traitements.length + 1,
                code_dossier: args[0],
                nom_medicament: args[1],
                dosage: args[2],
                frequence_journaliere: args[3],
                rappels: args[4],
                notes: args[5],
                date_debut: args[6] || new Date().toISOString(),
                duree_jours: args[7] || 7,
                statut: 'actif',
                moments: args[8] || '[]',
                frequence_texte: args[9] || ''
            };
            this.traitements.push(newT);
            return { lastInsertRowId: newT.id };
        }

        if (sql.includes('INSERT INTO suivi_prises')) {
            const newS = { id: this.suivi_prises.length + 1, id_traitement: args[0], date_prise: new Date().toISOString(), statut_prise: args[2] };
            this.suivi_prises.push(newS);
            return { lastInsertRowId: newS.id };
        }

        return { lastInsertRowId: 0 };
    }

    async getAllAsync<T>(sql: string, args: any[] = []): Promise<T[]> {
        console.log('[MockWebDB] getAllAsync sql:', sql);
        if (sql.includes('FROM pharmacies')) {
            let result = this.pharmacies;
            if (sql.includes('LIKE')) {
                const query = (args[0] || '').replace(/%/g, '').toLowerCase();
                result = result.filter(p =>
                    p.designation.toLowerCase().includes(query) ||
                    p.commune.toLowerCase().includes(query) ||
                    p.quartier.toLowerCase().includes(query)
                );
            }
            return result as T[];
        }

        if (sql.includes('FROM ordonnances')) {
            return this.ordonnances as T[];
        }

        if (sql.includes('FROM utilisateur')) {
            return this.utilisateur as T[];
        }
        if (sql.includes('FROM patient')) {
            return this.patient as T[];
        }
        if (sql.includes('FROM dossier_medical')) {
            return this.dossier_medical as T[];
        }
        if (sql.includes('FROM demande_prix_pharmacie')) {
            return this.demande_prix_pharmacie as T[];
        }
        if (sql.includes('FROM ordonnance_details')) {
            return this.ordonnance_details.filter(d => d.code_ordonnance === args[0]) as T[];
        }
        if (sql.includes('FROM traitements')) {
            return this.traitements.filter(t => t.code_dossier === args[0]) as T[];
        }
        if (sql.includes('FROM suivi_prises')) {
            return this.suivi_prises.filter(s => s.id_traitement === args[0]) as T[];
        }
        if (sql.includes('FROM historique_scores')) {
            return this.historique_scores.filter(h => h.code_dossier === args[0]) as T[];
        }
        if (sql.includes('FROM cliniques')) {
            return this.cliniques.filter(c => c.statut === 'actif') as T[];
        }

        return [];
    }

    async getFirstAsync<T>(sql: string, args?: any[]): Promise<T | null> {
        if (sql.includes('COUNT')) {
            if (sql.includes('FROM ordonnances')) return { count: this.ordonnances.length } as any;
            if (sql.includes('FROM pharmacies')) return { count: this.pharmacies.length } as any;
            return { count: 0 } as any;
        }

        if (sql.includes('FROM ordonnances')) {
            if (sql.includes('WHERE id = ?') && args) {
                const id = args[0];
                return this.ordonnances.find(o => o.id === id) as T || null;
            }
            if (sql.includes('ORDER BY')) {
                return this.ordonnances[0] as T;
            }
        }
        return null;
    }
}

// Singleton instance
let db: IDatabase | null = null;

export const getDBConnection = async (): Promise<IDatabase> => {
    if (!db) {
        console.log('[MockWebDB] Creating new MockWebDatabase instance');
        db = new MockWebDatabase();
    }
    return db;
};

export const initDatabase = async () => {
    // Just ensure connection is ready
    await getDBConnection();

    // Seed a default profile for web preview if none exists
    const existingProfile = localStorage.getItem('vitala_patient_profile');
    if (!existingProfile) {
        const defaultProfile = {
            nom: 'Dally',
            prenom: 'Mia',
            sexe: 'Féminin',
            age: 28,
            poids: 65,
            taille: 168,
            groupeSanguin: 'O+',
            code_dossier: 'DOS-WEB-DEMO-123',
            health_score: 85,
            date_creation: new Date().toISOString()
        };
        localStorage.setItem('vitala_patient_profile', JSON.stringify(defaultProfile));
        localStorage.setItem('vitala_active_dossier', 'DOS-WEB-DEMO-123');
        localStorage.setItem('user_profile_local', JSON.stringify(defaultProfile)); // Consistency
        console.log('🌱 [Web Mock] Default patient profile seeded.');
    }

    console.log('🌐 Web Database initialized (Mock)');
};

export const checkIfProfileExists = async (): Promise<boolean> => {
    try {
        const profile = localStorage.getItem('vitala_patient_profile');
        return !!profile;
    } catch {
        return false;
    }
};

export interface PatientProfileData {
    nom: string;
    prenom: string;
    telephone?: string;
    sexe: string;
    date_de_naissance?: string; // Format YYYY-MM-DD
    age: number;
    poids: number;
    taille: number;
    groupeSanguin?: string;
    glycemie?: string;
    langue?: string;
}

export const createFullPatientProfile = async (data: PatientProfileData) => {
    // Mock implementation for Web / Preview
    console.log('🌐 [Web Mock] createFullPatientProfile called with:', data);

    // Simulate DB delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Simulate generation
    const uniqueId = Date.now().toString(36);
    const dossierCode = `DOS-WEB-${uniqueId.toUpperCase()}`;
    const qrcodeStr = `VITALIA-WEB-${uniqueId.toUpperCase()}`;

    const profile = {
        ...data,
        code_dossier: dossierCode,
        qrcode: qrcodeStr,
        health_score: 92, // Default for new profile
        date_creation: new Date().toISOString()
    };

    localStorage.setItem('vitala_patient_profile', JSON.stringify(profile));
    localStorage.setItem('vitala_active_dossier', dossierCode);

    console.log('✅ [Web Mock] Patient profile created!');
    return { success: true, dossierCode, qrcode: qrcodeStr };
};

export const getPatientProfile = async (): Promise<any | null> => {
    try {
        const raw = localStorage.getItem('vitala_patient_profile');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

export const updateMedicalProfile = async (field: string, value: any): Promise<void> => {
    try {
        const profile = await getPatientProfile();
        if (profile) {
            profile[field] = value;
            localStorage.setItem('vitala_patient_profile', JSON.stringify(profile));
            console.log(`✅ [Web] Profile updated: ${field} = ${value}`);
        }
    } catch (e) {
        console.error('❌ [Web] Error updating profile:', e);
    }
};

export const updateHealthScore = async (score: number): Promise<void> => {
    await updateMedicalProfile('health_score', score);
};

export const saveHealthScoreHistory = async (data: {
    score_global: number,
    score_heart_age: number,
    s_mode_vie: number,
    s_risques: number,
    s_mental: number,
    s_prevention: number,
    facteurs_faibles: string[],
    answers: any,
    composants?: any,
    date_test?: string
}): Promise<void> => {
    try {
        const codeDossier = await getActiveDossierCode();
        const raw = localStorage.getItem('vitala_health_history_' + codeDossier);
        const existing = raw ? JSON.parse(raw) : [];
        const newEntry = {
            ...data,
            id: Date.now(),
            code_dossier: codeDossier,
            date_test: data.date_test || new Date().toISOString(),
            composants: data.composants // Ensure components are saved
        };
        localStorage.setItem('vitala_health_history_' + codeDossier, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] Health history saved');
        await updateHealthScore(data.score_global);
    } catch (e) {
        console.error('❌ [Web] Error saving health history:', e);
    }
};

export const getHealthScoreHistory = async (): Promise<any[]> => {
    try {
        const codeDossier = await getActiveDossierCode();
        const raw = localStorage.getItem('vitala_health_history_' + codeDossier);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

export const updatePatientLanguage = async (langue: string): Promise<void> => {
    localStorage.setItem('vitala_user_lang', langue);
    await updateMedicalProfile('langue', langue);
};

export const getPatientLanguage = async (): Promise<string> => {
    return localStorage.getItem('vitala_user_lang') || 'fr';
};

// ──────────────────────────────────────────────
// Activites Physiques (Web - localStorage)
// ──────────────────────────────────────────────

export interface ActivitePhysique {
    id?: number;
    type_activite: string;
    distance: number;
    duree: number;
    calories: number;
    date_heure?: string;
}

const ACTIVITES_KEY = 'vitala_activites_physiques';

export const saveActivitePhysique = async (data: ActivitePhysique): Promise<void> => {
    try {
        const existing = await getActivitesPhysiques();
        const newEntry: ActivitePhysique = {
            ...data,
            id: Date.now(),
            date_heure: new Date().toISOString()
        };
        localStorage.setItem(ACTIVITES_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] Activity saved:', newEntry);
    } catch (e) {
        console.error('❌ [Web] Error saving activity:', e);
    }
};

export const getActivitesPhysiques = async (): Promise<ActivitePhysique[]> => {
    try {
        const raw = localStorage.getItem(ACTIVITES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

// ──────────────────────────────────────────────
// Helpers pour GrossesseScreen (Web stubs)
// ──────────────────────────────────────────────

export const getActiveDossierCode = async (): Promise<string | null> => {
    return localStorage.getItem('vitala_active_dossier') || 'WEB-DEMO';
};

export const saveDailyCycleLog = async (data: any): Promise<void> => {
    try {
        localStorage.setItem('vitala_cycle_' + data.date_jour, JSON.stringify(data));
    } catch { /* noop */ }
};

export const getDailyCycleLogs = async (): Promise<any[]> => {
    try {
        const logs: any[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('vitala_cycle_')) {
                const v = localStorage.getItem(k);
                if (v) logs.push(JSON.parse(v));
            }
        }
        return logs;
    } catch { return []; }
};

export const saveDailyPregnancyLog = async (data: any): Promise<void> => {
    try {
        localStorage.setItem('vitala_preg_' + data.date_jour, JSON.stringify(data));
    } catch { /* noop */ }
};

export const getDailyPregnancyLogs = async (): Promise<any[]> => {
    try {
        const logs: any[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('vitala_preg_')) {
                const v = localStorage.getItem(k);
                if (v) logs.push(JSON.parse(v));
            }
        }
        return logs;
    } catch { return []; }
};

// ──────────────────────────────────────────────
// Antécédents Médicaux (Web - localStorage)
// ──────────────────────────────────────────────

export interface AntecedentItem {
    id?: number;
    categorie: string;
    nom: string;
    detail?: string;
    suivi?: string;
    date_heure?: string;
}

const ANTECEDENTS_KEY = 'vitala_antecedents';

export const saveAntecedent = async (data: AntecedentItem): Promise<void> => {
    try {
        const existing = await getAntecedents();
        const newEntry: AntecedentItem = {
            ...data,
            id: Date.now(),
            date_heure: new Date().toISOString()
        };
        localStorage.setItem(ANTECEDENTS_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('[Web] Antecedent saved:', newEntry.nom);
    } catch (e) {
        console.error('[Web] Error saving antecedent:', e);
    }
};

export const getAntecedents = async (): Promise<AntecedentItem[]> => {
    try {
        const raw = localStorage.getItem(ANTECEDENTS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
};

// ──────────────────────────────────────────────
// Hypertension (HTA) (Web - localStorage)
// ──────────────────────────────────────────────

export interface HTALogEntry {
    id?: number;
    systolique: number;
    diastolique: number;
    pouls?: number;
    moment?: string;
    measurements?: string; // JSON string
    statut?: string;
    date_heure?: string;
}

const HTA_LOGS_KEY = 'vitala_hta_logs';
const HTA_PROFIL_KEY = 'vitala_hta_profil';

export const saveHTALog = async (data: HTALogEntry): Promise<void> => {
    try {
        const existing = await getHTALogs();
        const newEntry: HTALogEntry = {
            ...data,
            id: Date.now(),
            date_heure: new Date().toISOString()
        };
        localStorage.setItem(HTA_LOGS_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] HTA log saved:', newEntry);
    } catch (e) {
        console.error('❌ [Web] Error saving HTA log:', e);
    }
};

export const getHTALogs = async (): Promise<HTALogEntry[]> => {
    try {
        const raw = localStorage.getItem(HTA_LOGS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
};

export const saveHTAProfil = async (category: string, factors: any): Promise<void> => {
    try {
        localStorage.setItem(HTA_PROFIL_KEY, JSON.stringify({ category, factors }));
        console.log('✅ [Web] HTA Profil saved');
    } catch (e) {
        console.error('❌ [Web] Error saving HTA Profil:', e);
    }
};

export const getHTAProfil = async (): Promise<{ category: string, factors: any } | null> => {
    try {
        const raw = localStorage.getItem(HTA_PROFIL_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch { return null; }
};

export interface HTASymptomLog {
    id?: number;
    date_heure: string;
    symptomes: string[];
}

const HTA_SYMPTOMS_KEY = 'vitala_hta_symptoms';

export const saveHTASymptoms = async (symptoms: string[]) => {
    try {
        const existing = await getHTASymptoms();
        const newEntry = { id: Date.now(), date_heure: new Date().toISOString(), symptomes: symptoms };
        // Save at most 5 records
        localStorage.setItem(HTA_SYMPTOMS_KEY, JSON.stringify([newEntry, ...existing].slice(0, 5)));
        console.log('✅ [Web] HTA symptoms saved');
    } catch (e) {
        console.error('❌ [Web] Error saving HTA symptoms:', e);
    }
};

export const getHTASymptoms = async (): Promise<HTASymptomLog[]> => {
    try {
        const raw = localStorage.getItem(HTA_SYMPTOMS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
};

// ──────────────────────────────────────────────
// Diabète (Web - localStorage)
// ──────────────────────────────────────────────

export const saveDiabeteProfile = async (profile: string): Promise<void> => {
    localStorage.setItem('vitala_diabete_profile', profile);
};

export const getDiabeteProfile = async (): Promise<string | null> => {
    return localStorage.getItem('vitala_diabete_profile');
};

// ──────────────────────────────────────────────
// Glycémie (Web - localStorage)
// ──────────────────────────────────────────────

export interface GlucoseLogEntry {
    id?: string;
    value: number;
    moment: string;
    date_heure?: string;
    activite?: boolean;
    medicament?: boolean;
    symptomes?: string;
    statut?: string;
    unite?: string;
    space?: string;
    mealContext?: string;
    portion?: string;
    boisson?: string;
    boisson_taille?: string;
    activite_apres_repas?: string;
    heure_repas?: string;
    score_findrisc?: number;
    est_prediabete?: number;
    cg_totale?: number;
    score_stabilite?: number;
}

const GLUCOSE_LOGS_KEY = 'vitala_glucose_logs';

export const saveGlucoseLogFull = async (data: GlucoseLogEntry): Promise<void> => {
    try {
        const existing = await getGlucoseLogs();
        const newEntry: GlucoseLogEntry = {
            ...data,
            id: Date.now().toString(),
            date_heure: new Date().toISOString()
        };
        localStorage.setItem(GLUCOSE_LOGS_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] Glucose log saved:', newEntry);
    } catch (e) {
        console.error('❌ [Web] Error saving glucose log:', e);
    }
};

export const getGlucoseLogs = async (): Promise<GlucoseLogEntry[]> => {
    try {
        const raw = localStorage.getItem(GLUCOSE_LOGS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
};

export const getGlucoseHistory = async (limit: number = 50): Promise<GlucoseLogEntry[]> => {
    const logs = await getGlucoseLogs();
    // Sort by date_heure DESC
    const sorted = [...logs].sort((a, b) => {
        const da = a.date_heure ? new Date(a.date_heure).getTime() : 0;
        const db = b.date_heure ? new Date(b.date_heure).getTime() : 0;
        return db - da;
    });
    // Filter for logs that have either a glucose value OR a meal evaluation (cg_totale)
    return sorted.filter(l => (l.value !== undefined && l.value !== null) || (l as any).cg_totale !== undefined).slice(0, limit);
};

// ──────────────────────────────────────────────
// Examen Mammaire (Web - localStorage)
// ──────────────────────────────────────────────

export interface BreastExamEntry {
    score: number;
    notes?: string;
    image_uri?: string;
    date_examen?: string;
}

const BREAST_EXAM_KEY = 'vitala_breast_exams';

export const saveBreastExamEntry = async (data: BreastExamEntry): Promise<void> => {
    try {
        const existingRaw = localStorage.getItem(BREAST_EXAM_KEY);
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const newEntry = {
            ...data,
            date_examen: new Date().toISOString()
        };
        localStorage.setItem(BREAST_EXAM_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] Breast exam saved');
    } catch (e) {
        console.error('❌ [Web] Error saving breast exam:', e);
    }
};

export const getLatestBreastExamEntry = async (): Promise<BreastExamEntry | null> => {
    try {
        const raw = localStorage.getItem(BREAST_EXAM_KEY);
        if (!raw) return null;
        const exams = JSON.parse(raw);
        return exams.length > 0 ? exams[0] : null;
    } catch { return null; }
};
// ──────────────────────────────────────────────
// Carnet de Santé & Vaccins (Web - localStorage)
// ──────────────────────────────────────────────

export interface VaccineRecord {
    id: number;
    nom: string;
    description: string;
    importance: 'high' | 'medium' | 'low';
    doses?: VaccineDose[];
}

export interface VaccineDose {
    id?: number;
    id_vaccin: number;
    date_administration: string;
    lieu: string;
    medecin: string;
    lot?: string;
    reaction?: string;
    date_rappel?: string;
    is_completed: boolean;
}

export interface HealthRecordItem {
    id?: number;
    type: 'consultation' | 'examen' | 'hopital';
    titre: string;
    medecin: string;
    date_evenement: string;
    note: string;
    lieu: string;
}

const VACCINS_KEY = 'vitala_vaccins';
const VACCIN_DOSES_KEY = 'vitala_vaccin_doses';
const HEALTH_RECORDS_KEY = 'vitala_health_records';

export const saveVaccine = async (data: Omit<VaccineRecord, 'id'>): Promise<number | undefined> => {
    try {
        const raw = localStorage.getItem(VACCINS_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        const newId = Date.now();
        const newEntry = { ...data, id: newId, date_creation: new Date().toISOString() };
        localStorage.setItem(VACCINS_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] Vaccine saved');
        return newId;
    } catch (e) {
        console.error('❌ [Web] Error saving vaccine:', e);
    }
};

export const getVaccines = async (): Promise<VaccineRecord[]> => {
    try {
        const rawV = localStorage.getItem(VACCINS_KEY);
        const vaccines: VaccineRecord[] = rawV ? JSON.parse(rawV) : [];
        const rawD = localStorage.getItem(VACCIN_DOSES_KEY);
        const allDoses: VaccineDose[] = rawD ? JSON.parse(rawD) : [];

        return vaccines.map(v => ({
            ...v,
            doses: allDoses.filter(d => d.id_vaccin === v.id)
        }));
    } catch { return []; }
};

export const saveVaccineDose = async (data: VaccineDose): Promise<void> => {
    try {
        const raw = localStorage.getItem(VACCIN_DOSES_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        const newEntry = { ...data, id: Date.now() };
        localStorage.setItem(VACCIN_DOSES_KEY, JSON.stringify([...existing, newEntry]));
        console.log('✅ [Web] Vaccine dose saved');
    } catch (e) {
        console.error('❌ [Web] Error saving dose:', e);
    }
};

export const saveHealthRecord = async (data: Omit<HealthRecordItem, 'id'>): Promise<void> => {
    try {
        const raw = localStorage.getItem(HEALTH_RECORDS_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        const newEntry = { ...data, id: Date.now() };
        localStorage.setItem(HEALTH_RECORDS_KEY, JSON.stringify([newEntry, ...existing]));
        console.log('✅ [Web] Health record saved');
    } catch (e) {
        console.error('❌ [Web] Error saving record:', e);
    }
};

export const getHealthRecords = async (): Promise<HealthRecordItem[]> => {
    try {
        const raw = localStorage.getItem(HEALTH_RECORDS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
};

// ──────────────────────────────────────────────
// Notifications & Urgences (Web - localStorage)
// ──────────────────────────────────────────────

export interface NotificationEntry {
    id?: number;
    titre: string;
    description: string;
    type?: 'info' | 'rdv' | 'systeme';
    date_heure?: string;
    est_lu?: boolean;
}

const NOTIFS_KEY = 'vitala_notifications';

export const saveNotification = async (data: NotificationEntry): Promise<void> => {
    try {
        const existing = await getNotifications();
        const newEntry = { ...data, id: Date.now(), est_lu: false, date_heure: new Date().toISOString() };
        localStorage.setItem(NOTIFS_KEY, JSON.stringify([newEntry, ...existing]));
    } catch { /* noop */ }
};

export const getNotifications = async (): Promise<NotificationEntry[]> => {
    try {
        const raw = localStorage.getItem(NOTIFS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
};

export const saveEmergencyAlert = async (type: 'pompier' | 'medecin', lat?: number, lon?: number): Promise<void> => {
    console.log(`🚨 [Web Mock] Emergency Alert Sent: ${type} at ${lat},${lon}`);
    // Optional: persistence
};

export const saveGlucoseEntry = async (valeur: number, moment: string, unite: string = 'g/L', space?: string): Promise<void> => {
    await saveGlucoseLogFull({ value: valeur, moment, unite, space });
};

export const getOrdonnanceDetails = async (codeOrdonnance: string): Promise<any[]> => {
    const db = await getDBConnection();
    return await db.getAllAsync('SELECT * FROM ordonnance_details WHERE code_ordonnance = ?', [codeOrdonnance]);
};

export const saveTraitement = async (data: any): Promise<void> => {
    const db = await getDBConnection();
    const dossierCode = await getActiveDossierCode();
    await db.runAsync(
        'INSERT INTO traitements (code_dossier, nom_medicament, dosage, frequence_journaliere, rappels, notes, date_debut, duree_jours, moments, frequence_texte) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
            dossierCode,
            data.nom_medicament,
            data.dosage,
            data.frequence_journaliere,
            JSON.stringify(data.rappels),
            data.notes,
            data.date_debut || new Date().toISOString(),
            data.duree_jours || 7,
            JSON.stringify(data.moments || []),
            data.frequence_texte || ''
        ]
    );
};

export const getTraitements = async (): Promise<any[]> => {
    const db = await getDBConnection();
    const dossierCode = await getActiveDossierCode();
    return await db.getAllAsync('SELECT * FROM traitements WHERE code_dossier = ?', [dossierCode]);
};

export const saveSuiviPrise = async (idTraitement: number, statut: string = 'pris'): Promise<void> => {
    const db = await getDBConnection();
    await db.runAsync('INSERT INTO suivi_prises (id_traitement, date_prise, statut_prise) VALUES (?, ?, ?)', [idTraitement, new Date().toISOString(), statut]);
};

export const updateTraitement = async (id: number, data: any): Promise<void> => {
    const db = await getDBConnection();
    await db.runAsync(
        'UPDATE traitements SET nom_medicament = ?, dosage = ?, frequence_journaliere = ?, rappels = ?, notes = ?, statut = ? WHERE id = ?',
        [data.nom_medicament, data.dosage, data.frequence_journaliere, JSON.stringify(data.rappels), data.notes, data.statut, id]
    );
};

export const getSuiviPrises = async (idTraitement: number): Promise<any[]> => {
    const db = await getDBConnection();
    return await db.getAllAsync('SELECT * FROM suivi_prises WHERE id_traitement = ?', [idTraitement]);
};

// ──────────────────────────────────────────────
// Rendez-vous (Web - localStorage stub)
// ──────────────────────────────────────────────

export const getRendezVousByDossier = async (codeDossier: string): Promise<any[]> => {
    try {
        const raw = localStorage.getItem('vitala_rdvs_' + codeDossier);
        const rdvs = raw ? JSON.parse(raw) : [];
        if (rdvs.length > 0) {
            const cliniques = await getCliniques();
            return rdvs.map((r: any) => {
                const c = cliniques.find(cl => cl.id === r.id_clinique);
                return {
                    ...r,
                    nom_clinique: c ? c.nom : null
                };
            });
        }
        return [];
    } catch { return []; }
};

/**
 * Cliniques & RDVs Web Helpers
 */
export interface Clinique {
    id: number;
    nom: string;
    commune: string;
    quartier: string;
    contacts: string;
    latitude: number;
    longitude: number;
    description: string;
    statut: string;
}

export const getCliniques = async (): Promise<Clinique[]> => {
    const db = await getDBConnection();
    return await db.getAllAsync<Clinique>('SELECT * FROM cliniques WHERE statut = "actif" ORDER BY nom ASC');
};

export const saveRendezVous = async (data: {
    code_dossier: string;
    id_agent?: number;
    id_etablissement?: number;
    id_clinique?: number;
    date_heure: string;
    motif?: string;
    service?: string;
    type_consultation?: string;
    modalite?: string;
    statut?: string;
}): Promise<void> => {
    try {
        const existing = await getRendezVousByDossier(data.code_dossier);
        const newEntry = { ...data, id: Date.now(), date_creation: new Date().toISOString() };
        localStorage.setItem('vitala_rdvs_' + data.code_dossier, JSON.stringify([newEntry, ...existing]));
    } catch { /* noop */ }
};

// ──────────────────────────────────────────────
// Résumé médical global pour Dr. Esdras
// ──────────────────────────────────────────────

export const getGlobalMedicalSummary = async (): Promise<string> => {
    try {
        const profile = await getPatientProfile();
        if (!profile) return "Aucun dossier médical trouvé.";

        const codeDossier = (await getActiveDossierCode()) || 'WEB-DEMO';

        let summary = `RÉSUMÉ DOSSIER MÉDICAL DE ${profile.prenom || ''} ${profile.nom || ''}\n`;
        summary += `--------------------------------------------------\n`;
        summary += `PROFIL PATIENT:\n`;
        summary += `- Sexe: ${profile.sexe || '--'}\n`;
        summary += `- Poids: ${profile.poids || '--'}kg | Taille: ${profile.taille || '--'}cm\n`;
        summary += `- Groupe Sanguin: ${profile.groupeSanguin || 'Non renseigné'}\n`;
        summary += `- Score Santé: ${profile.health_score || profile.healthScore || '--'}/100\n\n`;

        const antecedents = await getAntecedents();
        if (antecedents.length > 0) {
            summary += `ANTÉCÉDENTS:\n`;
            antecedents.forEach(a => {
                summary += `- [${a.categorie}] ${a.nom}${a.detail ? ': ' + a.detail : ''}\n`;
            });
            summary += `\n`;
        }

        const vaccines = await getVaccines();
        if (vaccines.length > 0) {
            summary += `VACCINS:\n`;
            vaccines.forEach(v => {
                const dosesCount = v.doses?.filter((d: any) => d.is_completed).length || 0;
                summary += `- ${v.nom}: ${dosesCount} dose(s). Importance: ${v.importance}\n`;
            });
            summary += `\n`;
        }

        const traitements = await getTraitements();
        const actifs = traitements.filter((t: any) => t.statut === 'actif');
        if (actifs.length > 0) {
            summary += `TRAITEMENTS ACTUELS:\n`;
            actifs.forEach((t: any) => {
                summary += `- ${t.nom_medicament}: ${t.dosage || ''} (${t.frequence_journaliere}x/jour)\n`;
            });
            summary += `\n`;
        }

        summary += `--------------------------------------------------\nFIN DU RÉSUMÉ`;
        return summary;
    } catch (error) {
        console.error('❌ [Web] Error building medical summary:', error);
        return "Erreur lors de la récupération du dossier médical.";
    }
};

// Alias for markNotificationAsRead and deleteNotification (non-critical for Dr. Esdras)
export const markNotificationAsRead = async (id: number): Promise<void> => {
    try {
        const raw = localStorage.getItem('vitala_notifications');
        if (!raw) return;
        const notifs = JSON.parse(raw).map((n: any) => n.id === id ? { ...n, est_lu: true } : n);
        localStorage.setItem('vitala_notifications', JSON.stringify(notifs));
    } catch { /* noop */ }
};

export const deleteNotification = async (id: number): Promise<void> => {
    try {
        const raw = localStorage.getItem('vitala_notifications');
        if (!raw) return;
        const notifs = JSON.parse(raw).filter((n: any) => n.id !== id);
        localStorage.setItem('vitala_notifications', JSON.stringify(notifs));
    } catch { /* noop */ }
};

export const seedCarnetSante = async (): Promise<void> => {
    // No-op on web
};
