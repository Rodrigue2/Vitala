import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { PHARMACIES_SEED_DATA } from '../data/pharmacies_data';
import { CLINIQUES_SEED_DATA } from '../data/cliniques_data';

// Native implementation only
// The .web.ts version handles the web specific logic without importing expo-sqlite

let db: SQLite.SQLiteDatabase | null = null;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initPromise: Promise<void> | null = null;

// Internal connection getter - DO NOT USE DIRECTLY outside of initDatabase
const getDBConnectionInternal = async () => {
  if (db) return db;
  if (dbPromise) return dbPromise;

  dbPromise = (async () => {
    try {
      console.log('🔌 [DATABASE] Opening connection...');
      const connection = await SQLite.openDatabaseAsync('vitala.db');
      console.log('🔌 [DATABASE] Connection opened, warming up...');

      // Warm up query to ensure native bridge is ready
      await connection.execAsync('SELECT 1;');
      console.log('🔌 [DATABASE] Warm-up successful');

      // Enable WAL mode for better concurrency
      try {
        await connection.execAsync('PRAGMA journal_mode = WAL;');
        console.log('🔌 [DATABASE] WAL mode activé');
      } catch (walError) {
        console.warn('⚠️ [DATABASE] PRAGMA WAL failed:', walError);
      }

      db = connection;
      return connection;
    } catch (error) {
      console.error('❌ [DATABASE] Connection failed:', error);
      dbPromise = null;
      throw error;
    }
  })();

  return dbPromise;
};

// Public gated connection getter - Enforces initialization
export const getDBConnection = async () => {
  await initDatabase();
  return getDBConnectionInternal();
};

export const initDatabase = async () => {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    console.log('🚀 [DATABASE] Starting initDatabase...');
    const database = await getDBConnectionInternal();
    console.log('🚀 [DATABASE] Connection acquired for init');

    try {
      // --- DEEP SCHEMA REPAIR (Traitements) ---
      // Si la colonne date_debut manque, on fait une réparation lourde (Recréation de table)
      console.log('🔌 [DATABASE] Checking treatments integrity...');
      try {
        const check = await database.getAllAsync<any>('PRAGMA table_info(traitements);');
        if (check.length > 0) {
          const hasDateDebut = check.some(c => c.name === 'date_debut');
          if (!hasDateDebut) {
            console.warn('🚨 [DATABASE] date_debut MISSING. Starting Deep Repair...');
            await performDeepRepairTraitements(database);
          }
        }
      } catch (e) {
        console.error('❌ Error during integrity check:', e);
      }

      // --- BLOCK 0: Core Infrastructure Creation (MANDATORY FIRST) ---
      console.log('🔌 [DATABASE] Ensuring core tables exist...');

      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS pharmacies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_pharmacie TEXT UNIQUE NOT NULL,
          designation TEXT NOT NULL,
          ville TEXT NOT NULL,
          commune TEXT NOT NULL,
          quartier TEXT NOT NULL,
          contacts TEXT,
          localisation TEXT
        );

        CREATE TABLE IF NOT EXISTS ordonnances (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_ordonnance TEXT UNIQUE NOT NULL,
          medecin TEXT,
          date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
          statut TEXT DEFAULT 'active'
        );

        CREATE TABLE IF NOT EXISTS qrcode (
          idqrcode INTEGER PRIMARY KEY AUTOINCREMENT,
          qrcode TEXT UNIQUE NOT NULL,
          statut TEXT DEFAULT 'actif'
        );

        CREATE TABLE IF NOT EXISTS dossier_medical (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          idqrcode INTEGER UNIQUE NOT NULL,
          code_dossier TEXT UNIQUE NOT NULL,
          date_de_naissance TEXT,
          taille REAL,
          poids REAL,
          sexe TEXT,
          groupe_sanguin TEXT,
          electrophorese_hb TEXT,
          glycemie TEXT,
          age INTEGER,
          health_score INTEGER DEFAULT 0,
          date_last_health_score DATETIME,
          date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
          statut TEXT DEFAULT 'actif',
          FOREIGN KEY (idqrcode) REFERENCES qrcode (idqrcode)
        );

        CREATE TABLE IF NOT EXISTS patient (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          nom TEXT NOT NULL,
          prenom TEXT NOT NULL,
          telephone TEXT,
          langue TEXT DEFAULT 'fr',
          contact_ice_nom TEXT,
          contact_ice_tel TEXT,
          FOREIGN KEY (code_dossier) REFERENCES dossier_medical (code_dossier)
        );

        CREATE TABLE IF NOT EXISTS suivi_glycemie (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          date_lecture DATETIME DEFAULT CURRENT_TIMESTAMP,
          valeur_glycemie REAL NOT NULL,
          moment_lecture TEXT,
          notes TEXT,
          FOREIGN KEY (code_dossier) REFERENCES dossier_medical (code_dossier)
        );

        CREATE TABLE IF NOT EXISTS traitements(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          nom_medicament TEXT NOT NULL,
          dosage TEXT,
          frequence_journaliere INTEGER DEFAULT 1,
          rappels TEXT,
          notes TEXT,
          date_debut DATE DEFAULT CURRENT_TIMESTAMP,
          duree_jours INTEGER DEFAULT 7,
          statut TEXT DEFAULT 'actif',
          moments TEXT,
          frequence_texte TEXT,
          FOREIGN KEY(code_dossier) REFERENCES dossier_medical(code_dossier)
        );

        CREATE TABLE IF NOT EXISTS enfants (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          nom TEXT NOT NULL,
          date_naissance TEXT,
          sexe TEXT,
          code_enfant TEXT UNIQUE,
          date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (code_dossier) REFERENCES dossier_medical (code_dossier)
        );
      `);

      // --- CRITICAL SURGICAL MIGRATIONS (NOW SAFE) ---
      console.log('🔌 [DATABASE] Running critical surgical migrations...');

      // 1. Traitements (Migration déjà gérée par EMERGENCY SCHEMA REPAIR ci-dessus)

      // 2. suivi_glycemie
      const glycoCols = [
        'sommeil', 'type_repas', 'niveau_energie', 'imc', 'statut', 'portion',
        'boisson', 'boisson_taille', 'activite_apres_repas', 'heure_repas',
        'score_findrisc', 'est_prediabete', 'cg_totale', 'score_stabilite', 'space',
        'mealContext'
      ];
      for (const col of glycoCols) {
        try {
          const type = (col === 'score_findrisc' || col === 'cg_totale' || col === 'score_stabilite') ? 'REAL' :
            (col === 'est_prediabete') ? 'INTEGER DEFAULT 0' : 'TEXT';
          await database.execAsync(`ALTER TABLE suivi_glycemie ADD COLUMN ${col} ${type};`);
        } catch (e) { }
      }

      // BLOCK 2: Core Patient Data (Remaining tables)
      try {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS utilisateur (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_patient INTEGER NOT NULL,
            token TEXT,
            date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_patient) REFERENCES patient (id)
          );
        `);
        console.log('✅ Block 2: Patient Core OK');
      } catch (error) { console.error('❌ Block 2 error:', error); }

      // BLOCK 3: Logs & Modules (Remaining tables)
      try {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS suivi_tension (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code_dossier TEXT NOT NULL,
            date_lecture DATETIME DEFAULT CURRENT_TIMESTAMP,
            systolique INTEGER NOT NULL,
            diastolique INTEGER NOT NULL,
            pouls INTEGER,
            moment TEXT,
            measurements TEXT,
            contexte TEXT,
            notes TEXT,
            FOREIGN KEY (code_dossier) REFERENCES dossier_medical (code_dossier)
          );

          CREATE TABLE IF NOT EXISTS hta_medications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code_dossier TEXT NOT NULL,
            nom_medicament TEXT NOT NULL,
            dosage TEXT,
            frequence_journaliere INTEGER DEFAULT 1,
            rappels TEXT,
            notes_medecin TEXT,
            date_debut DATE DEFAULT CURRENT_TIMESTAMP,
            statut TEXT DEFAULT 'actif',
            FOREIGN KEY (code_dossier) REFERENCES dossier_medical (code_dossier)
          );
        `);
        console.log('✅ Block 3: Logs & HTA OK');
      } catch (error) { console.error('❌ Block 3 error:', error); }
      // --- BLOCK 4: ORDONNANCES & TRAITEMENTS (Remaining tables) ---
      try {
        await database.execAsync(`
        CREATE TABLE IF NOT EXISTS ordonnance_details(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_ordonnance TEXT NOT NULL,
          nom_medicament TEXT NOT NULL,
          dosage TEXT,
          posologie TEXT,
          duree TEXT,
          instructions TEXT,
          prix REAL,
          FOREIGN KEY(code_ordonnance) REFERENCES ordonnances(code_ordonnance)
        );

        CREATE TABLE IF NOT EXISTS suivi_prises(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          id_traitement INTEGER NOT NULL,
          date_prise TEXT DEFAULT CURRENT_TIMESTAMP,
          statut_prise TEXT DEFAULT 'pris',
          FOREIGN KEY(id_traitement) REFERENCES traitements(id)
        );
      `);
        console.log('✅ Block 4: Meds & Traitements OK');
      } catch (e) {
        console.error('❌ Block 4 error:', e);
      }

      // --- BLOCK 5: SCORES & POIDS (Hardened) ---
      try {
        await database.execAsync(`
        CREATE TABLE IF NOT EXISTS historique_scores(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          date_test TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          score_global REAL,
          score_heart_age REAL,
          s_mode_vie REAL,
          s_risques REAL,
          s_mental REAL,
          s_prevention REAL,
          facteurs_faibles TEXT,
          answers TEXT,
          composants TEXT,
          FOREIGN KEY(code_dossier) REFERENCES dossier_medical(code_dossier)
        );

        CREATE TABLE IF NOT EXISTS suivi_poids(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          valeur REAL NOT NULL,
          source TEXT,
          date_enregistrement DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(code_dossier) REFERENCES dossier_medical(code_dossier)
        );
      `);
        console.log('✅ Block 5: Scores & Poids OK');

        // Surgical migration for missing composants column
        try {
          await database.execAsync('ALTER TABLE historique_scores ADD COLUMN composants TEXT;');
          console.log('✅ Added missing composants column to historique_scores');
        } catch (e) {
          // Column likely already exists
        }
      } catch (e) {
        console.error('❌ Block 5 error:', e);
      }

      // --- BLOCK 6: PÉDIATRIE (Hardened) ---
      try {
        await database.execAsync(`
        CREATE TABLE IF NOT EXISTS pediatrie_visites(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          enfant_id INTEGER NOT NULL,
          date_visite TEXT NOT NULL,
          age_jours INTEGER,
          poids REAL,
          taille REAL,
          pc REAL,
          frequence_respiratoire INTEGER,
          frequence_cardiaque INTEGER,
          temperature REAL,
          note_clinique TEXT,
          diagnostic TEXT,
          date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(enfant_id) REFERENCES enfants(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS pediatrie_scores(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          enfant_id INTEGER NOT NULL,
          visite_id INTEGER,
          croissance_score INTEGER,
          developpement_score INTEGER,
          vaccination_score INTEGER,
          nutrition_score INTEGER,
          clinique_score INTEGER,
          mental_score INTEGER,
          global_score REAL,
          date_calcul DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(enfant_id) REFERENCES enfants(id) ON DELETE CASCADE,
          FOREIGN KEY(visite_id) REFERENCES pediatrie_visites(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS pediatrie_alertes(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          enfant_id INTEGER NOT NULL,
          type_alerte TEXT NOT NULL,
          message TEXT NOT NULL,
          gravite TEXT DEFAULT 'info',
          est_lu INTEGER DEFAULT 0,
          date_alerte DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(enfant_id) REFERENCES enfants(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS pediatrie_courbes(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          enfant_id INTEGER NOT NULL,
          type_courbe TEXT NOT NULL,
          valeur REAL NOT NULL,
          age_jours INTEGER NOT NULL,
          date_mesure TEXT NOT NULL,
          FOREIGN KEY(enfant_id) REFERENCES enfants(id) ON DELETE CASCADE
        );
      `);
        console.log('✅ Block 6: Pédiatrie OK');
      } catch (e) {
        console.error('❌ Block 6 error:', e);
      }

      // --- BLOCK 7: REPORTS & RADIOLOGY (Hardened) ---
      try {
        await database.execAsync(`
        CREATE TABLE IF NOT EXISTS bilans_physiques(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          date_bilan TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          image_uri TEXT,
          analyse_ia TEXT,
          glycemie TEXT,
          hemoglobine TEXT,
          cholesterol_total TEXT,
          triglycerides TEXT,
          creatinine TEXT,
          uree TEXT,
          acide_urique TEXT,
          globules_blancs TEXT,
          globules_rouges TEXT,
          plaquettes TEXT,
          tension_arterielle TEXT,
          saturations_o2 TEXT,
          notes_ia TEXT,
          statut TEXT DEFAULT 'pending',
          FOREIGN KEY(code_dossier) REFERENCES dossier_medical(code_dossier)
        );

        CREATE TABLE IF NOT EXISTS radiologie_mammaire(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code_dossier TEXT NOT NULL,
          date_examen DATETIME DEFAULT CURRENT_TIMESTAMP,
          type TEXT NOT NULL,
          image_uri TEXT NOT NULL,
          notes TEXT,
          FOREIGN KEY(code_dossier) REFERENCES dossier_medical(code_dossier)
        );
      `);
        console.log('✅ Block 7: Bilans & Radios OK');
      } catch (e) {
        console.error('❌ Block 7 error:', e);
      }

      // --- BLOCK 8: REMAINING MIGRATIONS (Try-Catch safe) ---
      const remainingMigrations = [
        'ALTER TABLE pediatrie_visites ADD COLUMN raison_visite TEXT;',
        'ALTER TABLE pediatrie_visites ADD COLUMN stade_tanner INTEGER;',
        'ALTER TABLE pediatrie_visites ADD COLUMN examen_physique TEXT;',
        'ALTER TABLE pediatrie_visites ADD COLUMN examen_developpement TEXT;',
        'ALTER TABLE pediatrie_visites ADD COLUMN examen_nutrition TEXT;',
        'ALTER TABLE pediatrie_visites ADD COLUMN tension_arterielle TEXT;',
        'ALTER TABLE pediatrie_visites ADD COLUMN glycemie TEXT;',
        'ALTER TABLE enfants ADD COLUMN antecedents TEXT;',
        'ALTER TABLE enfants ADD COLUMN poids_naissance REAL;',
        'ALTER TABLE enfants ADD COLUMN taille_naissance REAL;',
        'ALTER TABLE enfants ADD COLUMN pc_naissance REAL;',
        'ALTER TABLE enfants ADD COLUMN code_enfant TEXT;',
        'ALTER TABLE enfants ADD COLUMN terme_naissance INTEGER;',
        'ALTER TABLE enfants ADD COLUMN taille_pere REAL;',
        'ALTER TABLE enfants ADD COLUMN taille_mere REAL;',
        'ALTER TABLE dossier_medical ADD COLUMN groupe_sanguin TEXT;',
        'ALTER TABLE dossier_medical ADD COLUMN electrophorese_hb TEXT;',
        'ALTER TABLE dossier_medical ADD COLUMN taille REAL;',
        'ALTER TABLE dossier_medical ADD COLUMN poids REAL;',
        'ALTER TABLE dossier_medical ADD COLUMN health_score INTEGER DEFAULT 0;',
        'ALTER TABLE dossier_medical ADD COLUMN date_last_health_score DATETIME;',
        'ALTER TABLE dossier_medical ADD COLUMN sexe TEXT;',
        'ALTER TABLE patient ADD COLUMN contact_ice_nom TEXT;',
        'ALTER TABLE patient ADD COLUMN contact_ice_tel TEXT;',
        'ALTER TABLE patient ADD COLUMN langue TEXT DEFAULT \'fr\';',
        'ALTER TABLE grossesse_parametres ADD COLUMN score_sro INTEGER DEFAULT 0;',
        'ALTER TABLE rendez_vous ADD COLUMN type_consultation TEXT DEFAULT \'appel_direct\';',
        'ALTER TABLE rendez_vous ADD COLUMN modalite TEXT DEFAULT \'video\';',
        'ALTER TABLE rendez_vous ADD COLUMN service TEXT;',
        'ALTER TABLE rendez_vous ADD COLUMN id_clinique INTEGER;',
        'ALTER TABLE suivi_tension ADD COLUMN moment TEXT;',
        'ALTER TABLE suivi_tension ADD COLUMN measurements TEXT;',
        'ALTER TABLE suivi_tension ADD COLUMN contexte TEXT;',
        'ALTER TABLE traitements ADD COLUMN date_debut DATE DEFAULT CURRENT_TIMESTAMP;',
        'ALTER TABLE traitements ADD COLUMN duree_jours INTEGER DEFAULT 7;',
        'ALTER TABLE traitements ADD COLUMN moments TEXT;',
        'ALTER TABLE traitements ADD COLUMN frequence_texte TEXT;',
        'ALTER TABLE dossier_medical ADD COLUMN age INTEGER;',
        'ALTER TABLE historique_scores ADD COLUMN composants TEXT;',
        'ALTER TABLE historique_scores ADD COLUMN score_heart_age REAL;',
        'ALTER TABLE historique_scores ADD COLUMN answers TEXT;'
      ];

      for (const sql of remainingMigrations) {
        try {
          await database.execAsync(sql);
        } catch (e) {
          // Silently skip if column already exists
        }
      }

      console.log('✅ Block 8: Remaining migrations finished');

      // Seed Data
      await seedPharmacies(database);
      await seedQRCodes(database);
      await seedCliniques(database);
      await backfillEnfantCodes();
      await seedCarnetSante();

    } catch (error) {
      console.error('❌ Critical error in initDatabase:', error);
    }
  })();

  return initPromise;
};


const seedQRCodes = async (database: SQLite.SQLiteDatabase) => {
  try {
    const result = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM qrcode', []);
    const count = result?.count || 0;

    if (count < 50) {
      console.log('🌱 Seeding QR codes stock...');
      // Générer des codes de test supplémentaires pour atteindre un stock confortable
      const toGenerate = 100 - count;
      for (let i = 0; i < toGenerate; i++) {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        await database.runAsync(
          'INSERT INTO qrcode (qrcode, statut) VALUES (?, ?)',
          [code, 'actif']
        );
      }
      console.log(`✅ ${toGenerate} QR codes seeded successfully`);
    }
  } catch (error) {
    console.error('❌ Error seeding QR codes:', error);
  }
};

const seedPharmacies = async (database: SQLite.SQLiteDatabase) => {
  try {
    const result = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM pharmacies', []);
    const count = result?.count || 0;

    if (count === 0) {
      console.log('🌱 Seeding pharmacies...');

      for (const pharmacy of PHARMACIES_SEED_DATA) {
        await database.runAsync(
          `INSERT INTO pharmacies(code_pharmacie, designation, ville, commune, quartier, contacts) VALUES(?, ?, ?, ?, ?, ?)`,
          [
            pharmacy.code_pharmacie,
            pharmacy.designation,
            pharmacy.ville,
            pharmacy.commune,
            pharmacy.quartier,
            pharmacy.contacts || ''
          ]
        );
      }
      console.log('✅ Pharmacies seeded successfully');
    } else {
      console.log('ℹ️ Pharmacies already exist, skipping seed.');
    }
  } catch (error) {
    console.error('❌ Error seeding pharmacies:', error);
  }
};

/**
 * Gestion des QR Codes
 */
export interface QRCodeEntry {
  idqrcode: number;
  qrcode: string;
  statut: string;
}

export const assignAvailableQRCode = async (): Promise<{ id: number, code: string } | null> => {
  const db = await getDBConnectionInternal();

  try {
    // 1. Chercher un QR code existant qui n'est pas encore utilisé dans un dossier médical
    // On privilégie les 'actifs', mais on accepte les 'utilise' qui n'ont pas de lien (récupération d'abandon)
    const existing = await db.getFirstAsync<QRCodeEntry>(
      `SELECT q.idqrcode, q.qrcode 
       FROM qrcode q 
       LEFT JOIN dossier_medical d ON q.idqrcode = d.idqrcode
       WHERE d.idqrcode IS NULL 
       ORDER BY q.statut ASC -- 'actif' avant 'utilise'
       LIMIT 1`
    );

    if (existing) {
      // 2. Si trouvé, le marquer comme 'utilise'
      await db.runAsync(
        'UPDATE qrcode SET statut = ? WHERE idqrcode = ?',
        ['utilise', existing.idqrcode]
      );
      console.log(`✅ QR Code distribué: ${existing.qrcode} `);
      return { id: existing.idqrcode, code: existing.qrcode };
    } else {
      // 3. Cas critique : plus de codes en stock
      console.error('❌ Aucun QR Code disponible dans le stock');
      return null;
    }
  } catch (e) {
    console.error('❌ Erreur lors de l’attribution du QR Code:', e);
    return null;
  }
};

export const checkIfProfileExists = async (): Promise<boolean> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM patient', []);
    return (result?.count || 0) > 0;
  } catch (e) {
    console.log('ℹ️ No profile found or table does not exist yet');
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
  const db = await getDBConnectionInternal();
  console.log('👤 Creating full patient profile...', data);

  try {
    // 1. Obtenir un QR Code disponible (doit être pré-chargé dans la table qrcode)
    const qrEntry = await assignAvailableQRCode();
    if (!qrEntry) throw new Error('Plus de QR Codes disponibles. Contactez un administrateur.');

    const dossierCode = `DOS - ${Date.now().toString(36).toUpperCase()} `;

    // 2. Utiliser l'id du QR Code obtenu
    const qrcodeId = qrEntry.id;

    // 3. Insérer Dossier Médical
    const folderResult = await db.runAsync(
      `INSERT INTO dossier_medical
  (idqrcode, code_dossier, date_de_naissance, age, taille, poids, sexe, groupe_sanguin, glycemie, statut)
VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        qrcodeId,
        dossierCode,
        data.date_de_naissance || null,
        data.age || null,
        data.taille,
        data.poids,
        data.sexe,
        data.groupeSanguin || 'Non renseigné',
        data.glycemie || '',
        'actif'
      ]
    );
    // const dossierId = folderResult.lastInsertRowId; // Not strictly needed for next step if using code_dossier

    // 4. Insérer Patient
    const patientResult = await db.runAsync(
      `INSERT INTO patient
  (code_dossier, nom, prenom, telephone, langue)
VALUES(?, ?, ?, ?, ?)`,
      [
        dossierCode,
        data.nom,
        data.prenom,
        data.telephone || null,
        data.langue || 'fr'
      ]
    );
    const patientId = patientResult.lastInsertRowId;

    // 5. Insérer Utilisateur (lié au patient)
    // Token simulé pour l'instant
    const fakeToken = `tk_${dossierCode} `;
    await db.runAsync(
      'INSERT INTO utilisateur (id_patient, token) VALUES (?, ?)',
      [patientId, fakeToken]
    );

    console.log('✅ Patient profile created successfully! Dossier:', dossierCode);
    return { success: true, dossierCode, qrcode: qrEntry.code };

  } catch (error) {
    console.error('❌ Error creating full patient profile:', error);
    throw error;
  }
};

/**
 * Récupère le profil complet du patient (données patient + dossier médical)
 */
export const getPatientProfile = async (): Promise<any | null> => {
  const db = await getDBConnectionInternal();
  try {
    const query = `
      SELECT p.code_dossier, p.nom, p.prenom, p.telephone, p.langue, p.contact_ice_nom, p.contact_ice_tel,
  d.date_de_naissance, d.age, d.taille, d.poids, d.sexe, d.groupe_sanguin, d.electrophorese_hb, d.glycemie, d.health_score, d.date_last_health_score
      FROM patient p
      JOIN dossier_medical d ON p.code_dossier = d.code_dossier
      ORDER BY p.id DESC LIMIT 1
        `;
    const result = await db.getFirstAsync<any>(query, []);
    if (result) {
      // Transformer pour correspondre au format JS
      return {
        code_dossier: result.code_dossier,
        nom: result.nom,
        prenom: result.prenom,
        telephone: result.telephone,
        langue: result.langue,
        date_de_naissance: result.date_de_naissance,
        taille: result.taille,
        poids: result.poids,
        sexe: result.sexe,
        groupeSanguin: result.groupe_sanguin,
        electrophorese_hb: result.electrophorese_hb,
        glycemie: result.glycemie,
        healthScore: result.health_score,
        dateLastHealthScore: result.date_last_health_score,
        age: result.age,
        contact_ice_nom: result.contact_ice_nom,
        contact_ice_tel: result.contact_ice_tel
      };
    }
    return null;
  } catch (error) {
    console.error('❌ Error getting patient profile:', error);
    return null;
  }
};

/**
 * Récupère uniquement le type d'électrophorèse HB d'un dossier donné.
 */
export const getHBTypeByDossier = async (codeDossier: string): Promise<string | null> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.getFirstAsync<{ electrophorese_hb: string }>(
      'SELECT electrophorese_hb FROM dossier_medical WHERE code_dossier = ?',
      [codeDossier]
    );
    return result?.electrophorese_hb || null;
  } catch (error) {
    console.error('❌ Error getting HB type for dossier:', error);
    return null;
  }
};

/**
 * Evalue le risque génétique de la drépanocytose en combinant deux profils HB.
 */
export const evaluateHBRisk = (type1: string, type2: string): string => {
  if (!type1 || !type2) return "Information incomplète pour l'évaluation.";

  // Construction de la clé strictement formatée (sans espace de fin)
  const key = `${type1.trim().toUpperCase()} + ${type2.trim().toUpperCase()}`;

  const rules: Record<string, string> = {
    "AA + AA": "Tous les enfants auront AA, donc normaux. Aucun risque d’hémoglobinopathie. Les enfants sont génétiquement sûrs.",
    "AA + AS": "Enfants à 50 % AA et 50 % AS. Les enfants porteurs sains sont possibles, mais aucun ne sera malade. Grossesse sans risque spécifique lié à l’hémoglobine.",
    "AA + AC": "Enfants à 50 % AA et 50 % AC. Portage sain possible. Pas de maladie grave. Enfant sûr.",
    "AA + SS": "Tous les enfants seront AS, donc porteurs sains. Pas de maladie. Grossesse sûre.",
    "AA + SC": "Enfants à 50 % AS et 50 % AC. Tous porteurs sains possibles. Risque faible, grossesse sûre.",

    "AS + AA": "Même situation que AA + AS. Porteur sain possible. Grossesse sûre.",
    "AS + AS": "Enfants à 25 % AA, 50 % AS, 25 % SS. Risque de 25 % d’enfant malade (SS). Conseil génétique recommandé avant grossesse.",
    "AS + AC": "Enfants à 25 % AA, 25 % AC, 25 % AS, 25 % SC. Risque faible de SC ou AC. Consultation génétique recommandée.",
    "AS + SS": "Enfants à 50 % AS et 50 % SS. 50 % risque d’enfant malade (SS). Conseil génétique obligatoire.",
    "AS + SC": "Enfants à 25 % AS, 25 % AC, 25 % SS, 25 % SC. Risque élevé d’enfant malade (SS ou SC). Forte recommandation de conseil génétique avant grossesse.",

    "AC + AA": "Enfants à 50 % AA et 50 % AC. Porteurs sains possibles. Grossesse sûre.",
    "AC + AS": "Enfants à 25 % AA, 25 % AC, 25 % AS, 25 % SC. Risque faible à moyen d’enfant porteur ou malade (SC). Conseil génétique recommandé.",
    "AC + AC": "Enfants à 25 % AA, 50 % AC, 25 % CC. Risque de 25 % d’enfant malade (CC). Consultation génétique fortement conseillée.",
    "AC + SS": "Enfants à 50 % AS et 50 % SC. Risque moyen, enfants porteurs ou SC. Conseil génétique recommandé.",
    "AC + SC": "Enfants à 25 % AC, 25 % CC, 25 % AS, 25 % SC. Risque élevé (CC ou SC). Conseil génétique obligatoire avant grossesse.",

    "SS + AA": "Tous les enfants seront AS. Porteurs sains. Grossesse possible mais suivi conseillé.",
    "SS + AS": "Enfants à 50 % AS et 50 % SS. 50 % risque d’enfant malade. Conseil génétique obligatoire.",
    "SS + AC": "Enfants à 50 % AS et 50 % SC. Risque d’enfant SC (malade). Consultation génétique obligatoire.",
    "SS + SS": "Tous les enfants seront SS. Maladie assurée. Grossesse à haut risque, suivi spécialisé nécessaire.",
    "SS + SC": "Enfants à 50 % SS et 50 % SC. Tous enfants malades ou SC. Suivi génétique et médical obligatoire.",

    "SC + AA": "Enfants à 50 % AS et 50 % AC. Porteurs sains possibles. Grossesse sans risque majeur.",
    "SC + AS": "Enfants à 25 % AS, 25 % SS, 25 % AC, 25 % SC. Risque élevé (SS ou SC). Conseil génétique obligatoire.",
    "SC + AC": "Enfants à 25 % AC, 25 % CC, 25 % AS, 25 % SC. Risque élevé (CC ou SC). Consultation génétique fortement recommandée.",
    "SC + SS": "Enfants à 50 % SS et 50 % SC. Tous enfants malades ou SC. Suivi médical strict nécessaire.",
    "SC + SC": "Enfants à 25 % SS, 50 % SC, 25 % CC. Risque très élevé. Grossesse à haut risque. Conseil génétique indispensable."
  };

  return rules[key] || "Combinaison inconnue. Consultez un professionnel de santé.";
};

/**
 * Met à jour dynamiquement un champ du dossier médical
 * Utile pour la conversation avec Dr Esdras
 */
export const updateMedicalProfile = async (field: string, value: any) => {
  const db = await getDBConnectionInternal();

  // Mapping des champs vers (table, colonne)
  const fieldMapping: Record<string, { table: string, col: string }> = {
    nom: { table: 'patient', col: 'nom' },
    prenom: { table: 'patient', col: 'prenom' },
    groupeSanguin: { table: 'dossier_medical', col: 'groupe_sanguin' },
    electrophorese_hb: { table: 'dossier_medical', col: 'electrophorese_hb' },
    glycemie: { table: 'dossier_medical', col: 'glycemie' },
    poids: { table: 'dossier_medical', col: 'poids' },
    taille: { table: 'dossier_medical', col: 'taille' },
    date_de_naissance: { table: 'dossier_medical', col: 'date_de_naissance' },
    age: { table: 'dossier_medical', col: 'age' },
    sexe: { table: 'dossier_medical', col: 'sexe' },
    langue: { table: 'patient', col: 'langue' },
    contact_ice_nom: { table: 'patient', col: 'contact_ice_nom' },
    contact_ice_tel: { table: 'patient', col: 'contact_ice_tel' }
  };

  const map = fieldMapping[field];
  if (!map) return;

  if (field === 'poids') {
    await saveWeightHistory(value, 'profil');
    return;
  }

  try {
    await db.runAsync(
      `UPDATE ${map.table} SET ${map.col} = ? WHERE id = (SELECT id FROM ${map.table} ORDER BY id DESC LIMIT 1)`,
      [value]
    );
    console.log(`✅ ${map.table}.${map.col} mis à jour: ${value} `);
  } catch (error) {
    console.error(`❌ Erreur lors de la mise à jour de ${map.table}.${map.col}: `, error);
  }
};

/**
 * Gestion Unifiée du Poids
 */
export const saveWeightHistory = async (weight: number, source: string) => {
  const database = await getDBConnectionInternal();
  try {
    const code = await getActiveDossierCode();
    if (!code) return;

    // 1. Enregistrer dans l'historique
    await database.runAsync(
      'INSERT INTO suivi_poids (code_dossier, valeur, source) VALUES (?, ?, ?)',
      [code, weight, source]
    );

    // 2. Mettre à jour le poids actuel dans le dossier médical
    await database.runAsync(
      'UPDATE dossier_medical SET poids = ? WHERE code_dossier = ?',
      [weight, code]
    );

    console.log(`✅ Poids synchronisé(${source}) : ${weight} kg`);
  } catch (error) {
    console.error('❌ Erreur lors de la synchronisation du poids:', error);
  }
};

export const getWeightHistory = async () => {
  const database = await getDBConnectionInternal();
  try {
    const code = await getActiveDossierCode();
    if (!code) return [];

    return await database.getAllAsync<any>(
      'SELECT * FROM suivi_poids WHERE code_dossier = ? ORDER BY date_enregistrement DESC',
      [code]
    );
  } catch (error) {
    console.error("❌ Erreur lors de la récupération de l'historique de poids:", error);
    return [];
  }
};

export const updateHealthScore = async (score: number) => {
  const db = await getDBConnectionInternal();
  try {
    // On met à jour le score pour le dossier médical le plus récent
    // On enregistre également la date actuelle
    await db.runAsync(
      'UPDATE dossier_medical SET health_score = ?, date_last_health_score = CURRENT_TIMESTAMP WHERE id = (SELECT MAX(id) FROM dossier_medical)',
      [score]
    );
    console.log('✅ Health score updated in DB:', score);
  } catch (error) {
    console.error('❌ Error updating health score in DB:', error);
  }
};

/**
 * Historique détaillé des scores de santé
 */
export const saveHealthScoreHistory = async (data: {
  score_global: number,
  score_heart_age: number,
  s_mode_vie: number,
  s_risques: number,
  s_mental: number,
  s_prevention: number,
  facteurs_faibles: string[],
  answers: any,
  composants?: any
}) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      `INSERT INTO historique_scores
  (code_dossier, score_global, score_heart_age, s_mode_vie, s_risques, s_mental, s_prevention, facteurs_faibles, answers, composants)
VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        codeDossier,
        data.score_global,
        data.score_heart_age,
        data.s_mode_vie,
        data.s_risques,
        data.s_mental,
        data.s_prevention,
        JSON.stringify(data.facteurs_faibles),
        JSON.stringify(data.answers),
        data.composants ? JSON.stringify(data.composants) : null
      ]
    );
    console.log('✅ Detailed health score saved to history for dossier:', codeDossier);
    // On met aussi à jour le score principal
    await updateHealthScore(data.score_global);
  } catch (error) {
    console.error('❌ Error saving health score history:', error);
  }
};

export const getHealthScoreHistory = async (): Promise<any[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync(
      'SELECT * FROM historique_scores WHERE code_dossier = ? ORDER BY date_test DESC',
      [codeDossier]
    );
    console.log(`📊 Fetched ${results.length} history records for ${codeDossier}`);
    return results.map((r: any) => ({
      ...r,
      facteurs_faibles: r.facteurs_faibles ? JSON.parse(r.facteurs_faibles) : [],
      answers: r.answers ? JSON.parse(r.answers) : {},
      composants: r.composants ? JSON.parse(r.composants) : null
    }));
  } catch (error) {
    console.error('❌ Error fetching health score history:', error);
    return [];
  }
};

// --- DATA ACCESS HELPERS FOR NEW FOLLOW-UP TABLES ---

/**
 * Gestion du Profil Diabète (Stocké dans dossier_medical ou AsyncStorage si global)
 * Ici on va utiliser dossier_medical.glycemie pour stocker le type de profil pour simplifier.
 */
export const saveDiabeteProfile = async (profile: string) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'UPDATE dossier_medical SET glycemie = ? WHERE id = (SELECT MAX(id) FROM dossier_medical)',
      [profile]
    );
  } catch (e) {
    console.error('❌ Error saving diabete profile:', e);
  }
};

export const getDiabeteProfile = async (): Promise<string | null> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.getFirstAsync<{ glycemie: string }>(
      'SELECT glycemie FROM dossier_medical ORDER BY id DESC LIMIT 1',
      []
    );
    return result?.glycemie || null;
  } catch (e) {
    console.error('❌ Error fetching diabete profile:', e);
    return null;
  }
};

/**
 * Suivi Glycémie (Diabetes)
 */
export interface GlucoseLogEntry {
  id?: string;
  value?: number;
  moment: string;
  date_heure?: string;
  activite?: boolean;
  medicament?: boolean;
  symptomes?: string;
  sommeil?: string;
  type_repas?: string;
  niveau_energie?: string;
  imc?: number;
  statut?: string;
  unite?: string;
  portion?: string;
  boisson?: string;
  boisson_taille?: string;
  activite_apres_repas?: string;
  heure_repas?: string;
  score_findrisc?: number;
  est_prediabete?: boolean;
  cg_totale?: number;
  score_stabilite?: number;
  mealContext?: string;
  space?: string;
}

export const saveGlucoseLogFull = async (data: GlucoseLogEntry) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      `INSERT INTO suivi_glycemie
  (code_dossier, valeur, moment, activite, medicament, symptomes, sommeil, type_repas, niveau_energie, imc, statut, unite,
    portion, boisson, boisson_taille, activite_apres_repas, heure_repas, score_findrisc, est_prediabete, cg_totale, score_stabilite, mealContext, space)
VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        codeDossier,
        (data.value !== undefined && data.value !== null) ? data.value : null,
        data.moment || null,
        data.activite ? 1 : 0,
        data.medicament ? 1 : 0,
        data.symptomes || '',
        data.sommeil || '',
        data.type_repas || '',
        data.niveau_energie || '',
        data.imc || null,
        data.statut || 'normal',
        data.unite || 'g/L',
        data.portion || '',
        data.boisson || '',
        data.boisson_taille || '',
        data.activite_apres_repas || '',
        data.heure_repas || '',
        data.score_findrisc || null,
        data.est_prediabete ? 1 : 0,
        data.cg_totale || null,
        data.score_stabilite || null,
        data.mealContext || null,
        data.space || null
      ]
    );
    console.log('✅ Glucose entry saved to SQL');
  } catch (e) {
    console.error('❌ Error saving glucose entry:', e);
  }
};

export const getGlucoseLogs = async (): Promise<GlucoseLogEntry[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<{
      id: number, valeur: number, moment: string, activite: number,
      medicament: number, symptomes: string, sommeil: string,
      type_repas: string, niveau_energie: string, imc: number,
      statut: string, date_heure: string, space: string
    }>(
      'SELECT * FROM suivi_glycemie WHERE code_dossier = ? ORDER BY date_heure DESC',
      [codeDossier]
    );

    return results.map(r => ({
      id: r.id.toString(),
      value: r.valeur,
      moment: r.moment,
      activite: r.activite === 1,
      medicament: r.medicament === 1,
      symptomes: r.symptomes,
      sommeil: r.sommeil,
      type_repas: r.type_repas,
      niveau_energie: r.niveau_energie,
      imc: r.imc,
      portion: (r as any).portion,
      boisson: (r as any).boisson,
      boisson_taille: (r as any).boisson_taille,
      activite_apres_repas: (r as any).activite_apres_repas,
      heure_repas: (r as any).heure_repas,
      score_findrisc: (r as any).score_findrisc,
      est_prediabete: (r as any).est_prediabete === 1,
      cg_totale: (r as any).cg_totale,
      score_stabilite: (r as any).score_stabilite,
      mealContext: (r as any).mealContext,
      space: (r as any).space,
      statut: r.statut,
      date_heure: r.date_heure
    }));
  } catch (e) {
    console.error('❌ Error fetching glucose logs:', e);
    return [];
  }
};

/**
 * Récupère les 50 dernières glycémies pour l'historique
 */
export const getGlucoseHistory = async (limit: number = 50): Promise<GlucoseLogEntry[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<any>(
      'SELECT * FROM suivi_glycemie WHERE code_dossier = ? AND valeur IS NOT NULL ORDER BY date_heure DESC LIMIT ?',
      [codeDossier, limit]
    );

    return results.map(r => ({
      id: r.id.toString(),
      value: r.valeur,
      moment: r.moment,
      activite: r.activite === 1,
      medicament: r.medicament === 1,
      symptomes: r.symptomes,
      sommeil: r.sommeil,
      type_repas: r.type_repas,
      niveau_energie: r.niveau_energie,
      imc: r.imc,
      space: r.space,
      statut: r.statut,
      date_heure: r.date_heure
    }));
  } catch (e) {
    console.error('❌ Error fetching glucose history:', e);
    return [];
  }
};

/**
 * Récupère les 10 derniers journaux de bord (Lifestyle)
 */
export const getLifestyleReport = async (limit: number = 10): Promise<GlucoseLogEntry[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<any>(
      `SELECT * FROM suivi_glycemie 
       WHERE code_dossier = ?
  AND(sommeil != '' OR type_repas != '' OR niveau_energie != '' OR imc IS NOT NULL)
       ORDER BY date_heure DESC LIMIT ? `,
      [codeDossier, limit]
    );

    return results.map(r => ({
      id: r.id.toString(),
      value: r.valeur,
      moment: r.moment,
      activite: r.activite === 1,
      medicament: r.medicament === 1,
      symptomes: r.symptomes,
      sommeil: r.sommeil,
      type_repas: r.type_repas,
      niveau_energie: r.niveau_energie,
      imc: r.imc,
      space: r.space,
      statut: r.statut,
      date_heure: r.date_heure
    }));
  } catch (e) {
    console.error('❌ Error fetching lifestyle report:', e);
    return [];
  }
};

/**
 * Suivi Insuline (Diabetes)
 */
export interface InsulinLog {
  id?: number;
  code_dossier: string;
  type_insuline: string;
  nom_insuline?: string;
  unites: number;
  site_injection?: string;
  date_heure?: string;
  contexte?: string;
  glycemie_avant?: number;
  glucides_estimes?: number;
  impact_glycemique?: number;
  efficacite?: string;
  heure_injection?: string;
}

export const saveInsulinLog = async (log: InsulinLog) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      `INSERT INTO diabetes_insulin_logs
  (code_dossier, type_insuline, nom_insuline, unites, site_injection, contexte, glycemie_avant, glucides_estimes, impact_glycemique, efficacite, heure_injection)
VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        codeDossier,
        log.type_insuline,
        log.nom_insuline || null,
        log.unites,
        log.site_injection || null,
        log.contexte || null,
        log.glycemie_avant || null,
        log.glucides_estimes || null,
        log.impact_glycemique || null,
        log.efficacite || null,
        log.heure_injection || null
      ]
    );
    console.log('✅ Insulin entry saved to SQL');
  } catch (e) {
    console.error('❌ Error saving insulin entry:', e);
  }
};

export const getInsulinLogs = async (limit: number = 20): Promise<InsulinLog[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    return await db.getAllAsync<InsulinLog>(
      'SELECT * FROM diabetes_insulin_logs WHERE code_dossier = ? ORDER BY date_heure DESC LIMIT ?',
      [codeDossier, limit]
    );
  } catch (e) {
    console.error('❌ Error fetching insulin logs:', e);
    return [];
  }
};

/**
 * Suivi Tension (Hypertension)
 */
export interface HTALogEntry {
  id?: number;
  systolique: number;
  diastolique: number;
  pouls?: number;
  moment?: string; // Morning, Evening
  measurements?: string; // JSON string of { sys1, dia1, sys2, dia2, sys3, dia3 }
  contexte?: string; // JSON string of contexts (stress, sport, repas, etc)
  statut?: string;
  date_heure?: string;
}

export const saveHTALog = async (data: HTALogEntry) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO suivi_tension (code_dossier, systolique, diastolique, pouls, statut, moment, measurements, contexte) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [codeDossier, data.systolique, data.diastolique, data.pouls || 0, data.statut || 'normal', data.moment || '', data.measurements || '', data.contexte || '[]']
    );
    console.log('✅ HTA entry saved to SQL');
  } catch (e) {
    console.error('❌ Error saving HTA entry:', e);
  }
};

export const getHTALogs = async (): Promise<HTALogEntry[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<HTALogEntry>(
      'SELECT id, systolique, diastolique, pouls, statut, date_heure, moment, measurements, contexte FROM suivi_tension WHERE code_dossier = ? ORDER BY date_heure DESC',
      [codeDossier]
    );
    return results;
  } catch (e) {
    console.error('❌ Error fetching HTA logs:', e);
    return [];
  }
};

/**
   * HTA Symptoms Log
   */
export interface HTASymptomLog {
  id?: number;
  date_heure: string;
  symptomes: string[];
}

export const saveHTASymptoms = async (symptoms: string[]) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO hta_symptoms_log (code_dossier, date_heure, symptomes) VALUES (?, ?, ?)',
      [codeDossier, new Date().toISOString(), JSON.stringify(symptoms)]
    );
    console.log('✅ HTA symptoms saved');
  } catch (e) {
    console.error('❌ Error saving HTA symptoms:', e);
  }
};

export const getHTASymptoms = async (): Promise<HTASymptomLog[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<{ id: number, date_heure: string, symptomes: string }>(
      'SELECT id, date_heure, symptomes FROM hta_symptoms_log WHERE code_dossier = ? ORDER BY date_heure DESC LIMIT 5',
      [codeDossier]
    );
    return results.map((r: any) => ({
      id: r.id,
      date_heure: r.date_heure,
      symptomes: r.symptomes ? JSON.parse(r.symptomes) : []
    }));
  } catch (e) {
    console.error('❌ Error fetching HTA symptoms logs:', e);
    return [];
  }
};

/**
 * Profil HTA
 */
export const saveHTAProfil = async (category: string, factors: any) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      `INSERT INTO hta_profil(code_dossier, risk_category, risk_factors)
VALUES(?, ?, ?) 
       ON CONFLICT(code_dossier) DO UPDATE SET
risk_category = excluded.risk_category,
  risk_factors = excluded.risk_factors`,
      [codeDossier, category, JSON.stringify(factors)]
    );
  } catch (e) {
    console.error('❌ Error saving HTA profil:', e);
  }
};

export const getHTAProfil = async (): Promise<{ category: string, factors: any } | null> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;

  try {
    const result = await db.getFirstAsync<{ risk_category: string, risk_factors: string }>(
      'SELECT risk_category, risk_factors FROM hta_profil WHERE code_dossier = ?',
      [codeDossier]
    );
    if (!result) return null;
    return {
      category: result.risk_category,
      factors: JSON.parse(result.risk_factors)
    };
  } catch (e) {
    console.error('❌ Error fetching HTA profil:', e);
    return null;
  }
};

/**
 * Récupère le code du dossier médical le plus récent (actif)
 */
export const getActiveDossierCode = async (): Promise<string | null> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.getFirstAsync<{ code_dossier: string }>(
      'SELECT code_dossier FROM dossier_medical ORDER BY id DESC LIMIT 1',
      []
    );

    if (!result?.code_dossier) {
      console.warn('⚠️ No active dossier found, attempting fallback seed...');
      await seedPatientProfile(db);
      const retry = await db.getFirstAsync<{ code_dossier: string }>(
        'SELECT code_dossier FROM dossier_medical ORDER BY id DESC LIMIT 1',
        []
      );
      return retry?.code_dossier || null;
    }
    return result.code_dossier;
  } catch (e) {
    console.error('❌ Error fetching active dossier code:', e);
    return null;
  }
};

/**
 * Examen Mammaire
 */
export interface BreastExamEntry {
  score: number;
  notes?: string;
  image_uri?: string;
  date_examen?: string;
  details?: string;
}

export const saveBreastExamEntry = async (data: BreastExamEntry) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO examen_mammaire (code_dossier, score, notes, image_uri, details) VALUES (?, ?, ?, ?, ?)',
      [codeDossier, data.score, data.notes || '', data.image_uri || '', data.details || '']
    );
    console.log('✅ Breast exam saved to SQL');
  } catch (e) {
    console.error('❌ Error saving breast exam:', e);
  }
};

export const getLatestBreastExamEntry = async (): Promise<BreastExamEntry | null> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;

  try {
    const result = await db.getFirstAsync<{ score: number, notes: string, date_examen: string, details: string }>(
      'SELECT score, notes, date_examen, details FROM examen_mammaire WHERE code_dossier = ? ORDER BY id DESC LIMIT 1',
      [codeDossier]
    );
    if (!result) return null;
    return {
      score: result.score,
      notes: result.notes,
      date_examen: result.date_examen,
      details: result.details
    };
  } catch (e) {
    console.error('❌ Error fetching latest breast exam:', e);
    return null;
  }
};

export const getBreastExamHistory = async (limit: number = 12): Promise<BreastExamEntry[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<{ score: number, notes: string, date_examen: string, details: string }>(
      'SELECT score, notes, date_examen, details FROM examen_mammaire WHERE code_dossier = ? ORDER BY id DESC LIMIT ?',
      [codeDossier, limit]
    );

    return results.map(r => ({
      score: r.score,
      notes: r.notes,
      date_examen: r.date_examen,
      details: r.details
    }));
  } catch (e) {
    console.error('❌ Error fetching breast exam history:', e);
    return [];
  }
};

/**
 * Suivi de Cycle
 */
export interface CycleEntry {
  date_debut: string;
  duree_cycle: number;
  duree_regles: number;
  symptomes?: string;
}

export const saveCycleEntry = async (data: CycleEntry) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO suivi_cycle (code_dossier, date_debut, duree_cycle, duree_regles, symptomes) VALUES (?, ?, ?, ?, ?)',
      [codeDossier, data.date_debut, data.duree_cycle, data.duree_regles, data.symptomes || '']
    );
    console.log('✅ Cycle entry saved to SQL');
  } catch (e) {
    console.error('❌ Error saving cycle entry:', e);
  }
};

export const getLatestCycleEntry = async (): Promise<CycleEntry | null> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;

  try {
    const result = await db.getFirstAsync<{ date_debut: string, duree_cycle: number, duree_regles: number, symptomes: string }>(
      'SELECT date_debut, duree_cycle, duree_regles, symptomes FROM suivi_cycle WHERE code_dossier = ? ORDER BY id DESC LIMIT 1',
      [codeDossier]
    );
    if (!result) return null;
    return {
      date_debut: result.date_debut,
      duree_cycle: result.duree_cycle,
      duree_regles: result.duree_regles,
      symptomes: result.symptomes
    };
  } catch (e) {
    console.error('❌ Error fetching latest cycle:', e);
    return null;
  }
};

/**
 * Suivi Journalier Cycle
 */
export interface DailyCycleLog {
  date_jour: string; // YYYY-MM-DD
  symptomes?: string[];
  flux?: string;
  humeur?: string;
  notes?: string;
}

export const saveDailyCycleLog = async (data: DailyCycleLog) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      `INSERT INTO suivi_journalier_cycle(code_dossier, date_jour, symptomes, flux, humeur, notes)
VALUES(?, ?, ?, ?, ?, ?)
       ON CONFLICT(code_dossier, date_jour) DO UPDATE SET
symptomes = excluded.symptomes,
  flux = excluded.flux,
  humeur = excluded.humeur,
  notes = excluded.notes`,
      [
        codeDossier,
        data.date_jour,
        data.symptomes ? JSON.stringify(data.symptomes) : '[]',
        data.flux || null,
        data.humeur || null,
        data.notes || ''
      ]
    );
    console.log(`✅ Daily cycle log saved for ${data.date_jour}`);
  } catch (e) {
    console.error('❌ Error saving daily cycle log:', e);
  }
};

export const getDailyCycleLogs = async (): Promise<DailyCycleLog[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<{ date_jour: string, symptomes: string, flux: string, humeur: string, notes: string }>(
      'SELECT date_jour, symptomes, flux, humeur, notes FROM suivi_journalier_cycle WHERE code_dossier = ? ORDER BY date_jour DESC',
      [codeDossier]
    );
    return results.map(r => ({
      date_jour: r.date_jour,
      symptomes: r.symptomes ? JSON.parse(r.symptomes) : [],
      flux: r.flux,
      humeur: r.humeur,
      notes: r.notes
    }));
  } catch (e) {
    console.error('❌ Error fetching daily cycle logs:', e);
    return [];
  }
};
/**
 * Suivi de Grossesse
 */
export interface PregnancyEntry {
  ddr?: string;
  dpa?: string;
  poids_initial?: number;
  symptomes?: string;
}

export const savePregnancyEntry = async (data: PregnancyEntry) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    // On peut faire un UPDATE si un suivi existe déjà ou un INSERT
    // Pour simplifier, on INSERT un nouvel état de suivi
    await db.runAsync(
      'INSERT INTO suivi_grossesse (code_dossier, ddr, dpa, poids_initial, symptomes) VALUES (?, ?, ?, ?, ?)',
      [codeDossier, data.ddr || '', data.dpa || '', data.poids_initial || 0, data.symptomes || '']
    );
    console.log('✅ Pregnancy entry saved to SQL');
  } catch (e) {
    console.error('❌ Error saving pregnancy entry:', e);
  }
};

export const getLatestPregnancyEntry = async (): Promise<PregnancyEntry | null> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;

  try {
    const result = await db.getFirstAsync<{ ddr: string, dpa: string, poids_initial: number, symptomes: string }>(
      'SELECT ddr, dpa, poids_initial, symptomes FROM suivi_grossesse WHERE code_dossier = ? ORDER BY id DESC LIMIT 1',
      [codeDossier]
    );
    if (!result) return null;
    return {
      ddr: result.ddr,
      dpa: result.dpa,
      poids_initial: result.poids_initial,
      symptomes: result.symptomes
    };
  } catch (e) {
    console.error('❌ Error fetching latest pregnancy entry:', e);
    return null;
  }
};

/**
 * Suivi Journalier Grossesse
 */
export interface DailyPregnancyLog {
  date_jour: string; // YYYY-MM-DD
  poids?: number;
  checklist?: any[];
  symptomes?: string;
}

export const saveDailyPregnancyLog = async (data: DailyPregnancyLog) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      `INSERT INTO suivi_journalier_grossesse(code_dossier, date_jour, poids, checklist, symptomes)
VALUES(?, ?, ?, ?, ?)
       ON CONFLICT(code_dossier, date_jour) DO UPDATE SET
poids = excluded.poids,
  checklist = excluded.checklist,
  symptomes = excluded.symptomes`,
      [
        codeDossier,
        data.date_jour,
        data.poids || null,
        data.checklist ? JSON.stringify(data.checklist) : null,
        data.symptomes || ''
      ]
    );

    // Synchronisation avec l'historique unifié si un poids est fourni
    if (data.poids) {
      await saveWeightHistory(data.poids, 'grossesse_log');
    }

    console.log(`✅ Daily pregnancy log saved for ${data.date_jour}`);
  } catch (e) {
    console.error('❌ Error saving daily pregnancy log:', e);
  }
};

export const getDailyPregnancyLogs = async (): Promise<DailyPregnancyLog[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await db.getAllAsync<{ date_jour: string, poids: number, checklist: string, symptomes: string }>(
      'SELECT date_jour, poids, checklist, symptomes FROM suivi_journalier_grossesse WHERE code_dossier = ? ORDER BY date_jour DESC',
      [codeDossier]
    );
    return results.map(r => ({
      date_jour: r.date_jour,
      poids: r.poids,
      checklist: r.checklist ? JSON.parse(r.checklist) : [],
      symptomes: r.symptomes
    }));
  } catch (e) {
    console.error('❌ Error fetching daily pregnancy logs:', e);
    return [];
  }
};

/**
 * Suivi Glycémie (Diabetes)
 */
/**
 * Agents de Santé
 */
export interface AgentSante {
  id?: number;
  code_agent: string;
  nom: string;
  prenom: string;
  specialite?: string;
  telephone?: string;
  email?: string;
}

export const saveAgentSante = async (data: AgentSante) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO agent_sante (code_agent, nom, prenom, specialite, telephone, email) VALUES (?, ?, ?, ?, ?, ?)',
      [data.code_agent, data.nom, data.prenom, data.specialite || '', data.telephone || '', data.email || '']
    );
  } catch (e) {
    console.error('❌ Error saving agent:', e);
  }
};

export const getAgentsSante = async (): Promise<AgentSante[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync<AgentSante>('SELECT * FROM agent_sante ORDER BY nom ASC', []);
  } catch (e) {
    console.error('❌ Error fetching agents:', e);
    return [];
  }
};

export const generateEnfantCode = (): string => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  let code = '';
  for (let i = 0; i < 3; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  for (let i = 0; i < 2; i++) {
    code += numbers.charAt(Math.floor(Math.random() * numbers.length));
  }
  return code;
};

export const getEnfantByCode = async (code: string): Promise<Partial<EnfantRecord> | null> => {
  try {
    const db = await getDBConnectionInternal();
    const cleanCode = code.trim().toUpperCase();
    console.log(`🔌[DEBUG SQL] Recherche code = "${cleanCode}"`);

    // 1. Lister tous les enfants pour diagnostic interne
    const allEnfants = await db.getAllAsync<EnfantRecord & { code_dossier: string }>('SELECT id, nom, code_enfant, code_dossier FROM enfants', []);
    console.log(`📋[DEBUG SQL] Enfants en DB(${allEnfants.length}): `, JSON.stringify(allEnfants));

    // 2. Recherche par correspondance exacte sur code_enfant
    let match = allEnfants.find(e =>
      e.code_enfant && e.code_enfant.trim().toUpperCase() === cleanCode
    );

    // 3. Fallback: recherche sur code_dossier si aucun match enfant direct
    if (!match) {
      console.log(`🔍 [DEBUG SQL] Aucun code_enfant trouvé pour "${cleanCode}", essai sur code_dossier...`);
      match = allEnfants.find(e =>
        e.code_dossier && e.code_dossier.trim().toUpperCase() === cleanCode
      );
    }

    if (match) {
      console.log('✅ [DEBUG SQL] Match trouvé:', match.nom);
      // Récupérer l'objet complet
      return await db.getFirstAsync<EnfantRecord>('SELECT * FROM enfants WHERE id = ?', [match.id]);
    }

    console.log('❌ [DEBUG SQL] Aucun match trouvé pour', cleanCode);
    return null;
  } catch (error) {
    console.error('❌ [DEBUG SQL] Erreur critique recherche:', error);
    return null;
  }
};

export const backfillEnfantCodes = async (): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    const enfantsWithoutCode = await db.getAllAsync<EnfantRecord>(
      'SELECT id, nom FROM enfants WHERE code_enfant IS NULL OR code_enfant = ""',
      []
    );

    if (enfantsWithoutCode.length > 0) {
      console.log(`🌱 Backfilling codes for ${enfantsWithoutCode.length} enfants...`);
      for (const enfant of enfantsWithoutCode) {
        const newCode = generateEnfantCode().toUpperCase();
        await db.runAsync('UPDATE enfants SET code_enfant = ? WHERE id = ?', [newCode, enfant.id]);
        console.log(`✅ Assigned code ${newCode} to enfant ${enfant.nom} `);
      }
    }
  } catch (error) {
    console.error('❌ Error backfilling enfant codes:', error);
  }
};

/**
 * Établissements de Santé
 */
export interface EtablissementSante {
  id?: number;
  nom: string;
  type?: string;
  ville?: string;
  commune?: string;
  quartier?: string;
  contacts?: string;
}

export const saveEtablissementSante = async (data: EtablissementSante) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO etablissement_sante (nom, type, ville, commune, quartier, contacts) VALUES (?, ?, ?, ?, ?, ?)',
      [data.nom, data.type || '', data.ville || '', data.commune || '', data.quartier || '', data.contacts || '']
    );
  } catch (e) {
    console.error('❌ Error saving etablissement:', e);
  }
};

export const getEtablissementsSante = async (): Promise<EtablissementSante[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync<EtablissementSante>('SELECT * FROM etablissement_sante ORDER BY nom ASC', []);
  } catch (e) {
    console.error('❌ Error fetching établissements:', e);
    return [];
  }
};

/**
 * Rendez-vous
 */
export interface RendezVous {
  id?: number;
  code_dossier: string;
  id_agent?: number;
  id_etablissement?: number;
  date_heure: string;
  motif?: string;
  service?: string;
  type_consultation?: 'appel_direct' | 'rdv_programme';
  modalite?: 'video' | 'presentiel';
  statut?: string;
  date_creation?: string;
}

// Removed duplicate saveRendezVous, moved to clinical section at bottom

export const getRendezVousByDossier = async (codeDossier: string): Promise<any[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync<any>(
      `SELECT r.*, c.nom as nom_clinique 
       FROM rendez_vous r 
       LEFT JOIN cliniques c ON r.id_clinique = c.id 
       WHERE r.code_dossier = ?
  ORDER BY r.date_heure ASC`,
      [codeDossier]
    );
  } catch (e) {
    console.error('❌ Error fetching rendez-vous:', e);
    return [];
  }
};

/**
 * Gestion de la langue du Patient
 */
export const updatePatientLanguage = async (langue: string) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync('UPDATE patient SET langue = ?', [langue]);
  } catch (e) {
    console.error('❌ Error updating language:', e);
  }
};

export const getPatientLanguage = async (): Promise<string> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.getFirstAsync<{ langue: string }>('SELECT langue FROM patient LIMIT 1', []);
    return result?.langue || 'fr';
  } catch (e) {
    console.error('❌ Error fetching language:', e);
    return 'fr';
  }
};


export const saveGlucoseEntry = async (valeur: number, moment: string, unite: string = 'g/L') => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO suivi_glycemie (code_dossier, valeur, moment, unite) VALUES (?, ?, ?, ?)',
      [codeDossier, valeur, moment, unite]
    );
    console.log('✅ Glucose entry saved to SQL');
  } catch (e) {
    console.error('❌ Error saving glucose entry:', e);
  }
};

/**
 * Système de Notifications
 */
export interface NotificationEntry {
  id?: number;
  titre: string;
  description: string;
  type?: 'info' | 'rdv' | 'systeme';
  date_heure?: string;
  est_lu?: boolean;
}

export const saveNotification = async (data: NotificationEntry) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO notifications (titre, description, type) VALUES (?, ?, ?)',
      [data.titre, data.description, data.type || 'info']
    );
    console.log('✅ Notification saved to SQL');
  } catch (e) {
    console.error('❌ Error saving notification:', e);
  }
};

export const getNotifications = async (): Promise<NotificationEntry[]> => {
  const db = await getDBConnectionInternal();
  try {
    const results = await db.getAllAsync<any>(
      'SELECT * FROM notifications ORDER BY date_heure DESC',
      []
    );
    return results.map(r => ({
      ...r,
      est_lu: r.est_lu === 1
    }));
  } catch (e) {
    console.error('❌ Error fetching notifications:', e);
    return [];
  }
};

export const markNotificationAsRead = async (id: number) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync('UPDATE notifications SET est_lu = 1 WHERE id = ?', [id]);
  } catch (e) {
    console.error('❌ Error marking notification as read:', e);
  }
};

export const deleteNotification = async (id: number) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync('DELETE FROM notifications WHERE id = ?', [id]);
  } catch (e) {
    console.error('❌ Error deleting notification:', e);
  }
};

/**
 * Alertes d'Urgence
 */
export interface EmergencyAlert {
  id?: number;
  code_dossier: string;
  type_alerte: 'pompier' | 'medecin';
  latitude?: number;
  longitude?: number;
  date_heure?: string;
  statut?: string;
}

export const saveEmergencyAlert = async (type: 'pompier' | 'medecin', lat?: number, lon?: number) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;

  try {
    const result = await db.runAsync(
      `INSERT INTO alertes(code_dossier, type_alerte, latitude, longitude)
VALUES(?, ?, ?, ?)`,
      [codeDossier, type, lat || null, lon || null]
    );

    // Créer aussi une notification système
    await db.runAsync(
      `INSERT INTO notifications(titre, description, type)
VALUES(?, ?, ?)`,
      [
        `Alerte ${type === 'pompier' ? 'Secours' : 'Médecin'} déclenchée`,
        `Une alerte d'urgence a été enregistrée à ${new Date().toLocaleTimeString()}.`,
        'systeme'
      ]
    );

    console.log(`✅ Alerte ${type} enregistrée en base`);
    return result.lastInsertRowId;
  } catch (e) {
    console.error('❌ Erreur lors de la sauvegarde de l\'alerte:', e);
    return null;
  }
};

/**
 * Antécédents Médicaux
 */
export interface AntecedentItem {
  id?: number;
  categorie: string;
  nom: string;
  detail?: string;
  suivi?: string;
  date_heure?: string;
}

export const saveAntecedent = async (data: AntecedentItem) => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await database.runAsync(
      `INSERT INTO antecedents (code_dossier, categorie, nom, detail, suivi) VALUES (?, ?, ?, ?, ?)`,
      [codeDossier, data.categorie, data.nom, data.detail || '', data.suivi || '']
    );
  } catch (error) {
    console.error('❌ Error saving antecedent:', error);
  }
};

export const getAntecedents = async (): Promise<AntecedentItem[]> => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const results = await database.getAllAsync<any>(
      `SELECT * FROM antecedents WHERE code_dossier = ? ORDER BY id DESC`,
      [codeDossier]
    );
    return results.map(r => ({
      id: r.id,
      categorie: r.categorie,
      nom: r.nom,
      detail: r.detail,
      suivi: r.suivi,
      date_heure: r.date_creation
    }));
  } catch (error) {
    console.error('❌ Error getting antecedents:', error);
    return [];
  }
};

/**
 * Activités Physiques
 */
export interface ActivitePhysique {
  id?: number;
  type_activite: string;
  distance: number;
  duree: number;
  calories: number;
  date_heure?: string;
}

export const saveActivitePhysique = async (data: ActivitePhysique) => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO activites_physiques (code_dossier, type_activite, distance, duree, calories) VALUES (?, ?, ?, ?, ?)',
      [codeDossier, data.type_activite, data.distance, data.duree, data.calories]
    );
    console.log('✅ Activity saved to SQL');
  } catch (e) {
    console.error('❌ Error saving activity:', e);
  }
};

export const getActivitesPhysiques = async (): Promise<ActivitePhysique[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    return await db.getAllAsync<ActivitePhysique>(
      'SELECT * FROM activites_physiques WHERE code_dossier = ? ORDER BY date_heure DESC',
      [codeDossier]
    );
  } catch (e) {
    console.error('❌ Error fetching activities:', e);
    return [];
  }
};

// ──────────────────────────────────────────────
// Carnet de Santé & Vaccins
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

export const saveVaccine = async (data: Omit<VaccineRecord, 'id'>): Promise<number | undefined> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    const result = await db.runAsync(
      'INSERT INTO vaccins (code_dossier, nom, description, importance) VALUES (?, ?, ?, ?)',
      [codeDossier, data.nom, data.description || '', data.importance || 'medium']
    );
    console.log('✅ Vaccine saved to SQL');
    return result.lastInsertRowId;
  } catch (e) {
    console.error('❌ Error saving vaccine:', e);
  }
};

export const getVaccines = async (): Promise<VaccineRecord[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    const vaccines = await db.getAllAsync<VaccineRecord>(
      'SELECT * FROM vaccins WHERE code_dossier = ? ORDER BY date_creation DESC',
      [codeDossier]
    );

    // Fetch doses for each vaccine
    for (const v of vaccines) {
      v.doses = await db.getAllAsync<VaccineDose>(
        'SELECT * FROM vaccins_doses WHERE id_vaccin = ? ORDER BY date_administration ASC',
        [v.id]
      );
    }
    return vaccines;
  } catch (e) {
    console.error('❌ Error fetching vaccines:', e);
    return [];
  }
};

// ─── Enfants (Programme Enfant) ──────────────────────────────────────────────
export interface EnfantRecord {
  id: number;
  code_dossier: string;
  nom: string;
  date_naissance?: string;
  sexe?: string;
  antecedents?: string;
  poids_naissance?: number;
  taille_naissance?: number;
  pc_naissance?: number;
  code_enfant?: string;
  terme_naissance?: number;
  taille_pere?: number;
  taille_mere?: number;
  date_creation?: string;
}

export interface PediatrieVisite {
  id?: number;
  enfant_id: number;
  date_visite: string;
  age_jours: number;
  poids: number;
  taille: number;
  pc?: number;
  frequence_respiratoire?: number;
  frequence_cardiaque?: number;
  temperature?: number;
  note_clinique?: string;
  diagnostic?: string;
  raison_visite?: string;
  stade_tanner?: number;
  examen_physique?: string; // JSON
  examen_developpement?: string; // JSON
  examen_nutrition?: string; // JSON
  tension_arterielle?: string;
  glycemie?: string;
}

export interface PediatrieScore {
  id?: number;
  enfant_id: number;
  visite_id?: number;
  croissance_score: number;
  developpement_score: number;
  vaccination_score: number;
  nutrition_score: number;
  clinique_score: number;
  mental_score: number;
  global_score: number;
  date_calcul?: string;
}

export interface PediatrieAlerte {
  id?: number;
  enfant_id: number;
  type_alerte: string;
  message: string;
  gravite: string;
  est_lu: number;
  date_alerte?: string;
}

export interface PediatrieCourbe {
  id?: number;
  enfant_id: number;
  type_courbe: 'poids' | 'taille' | 'pc';
  valeur: number;
  age_jours: number;
  date_mesure: string;
}

export const getEnfants = async (): Promise<EnfantRecord[]> => {
  const db = await getDBConnectionInternal();
  try {
    const query = 'SELECT * FROM enfants ORDER BY date_creation DESC';
    return await db.getAllAsync<EnfantRecord>(query, []);
  } catch (error) {
    console.error('❌ Error getting enfants:', error);
    return [];
  }
};

export const saveEnfant = async (data: Partial<EnfantRecord> & { nom: string }): Promise<number | null> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;

  try {
    if (data.id) {
      await db.runAsync(
        'UPDATE enfants SET nom = ?, date_naissance = ?, sexe = ?, antecedents = ?, poids_naissance = ?, terme_naissance = ?, taille_pere = ?, taille_mere = ?, taille_naissance = ?, pc_naissance = ? WHERE id = ?',
        [
          data.nom, data.date_naissance || null, data.sexe || null, data.antecedents || null,
          data.poids_naissance || null, data.terme_naissance || null,
          data.taille_pere || null, data.taille_mere || null, data.taille_naissance || null,
          data.pc_naissance || null, data.id
        ]
      );
      return data.id;
    } else {
      const code = (data.code_enfant || generateEnfantCode()).toUpperCase();
      const result = await db.runAsync(
        'INSERT INTO enfants (code_dossier, nom, date_naissance, sexe, antecedents, poids_naissance, code_enfant, terme_naissance, taille_pere, taille_mere, taille_naissance, pc_naissance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          codeDossier, data.nom, data.date_naissance || null, data.sexe || null, data.antecedents || null,
          data.poids_naissance || null, code, data.terme_naissance || null, data.taille_pere || null,
          data.taille_mere || null, data.taille_naissance || null, data.pc_naissance || null
        ]
      );
      return result.lastInsertRowId;
    }
  } catch (error) {
    console.error('❌ Error saving enfant:', error);
    return null;
  }
};

// ─── PÉDIATRIE CRUD ─────────────────────────────────────────────────────────

export const getPediatrieVisites = async (enfantId: number): Promise<PediatrieVisite[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync<PediatrieVisite>(
      'SELECT * FROM pediatrie_visites WHERE enfant_id = ? ORDER BY date_visite DESC',
      [enfantId]
    );
  } catch (e) {
    console.error('❌ Error fetching pediatrie visites:', e);
    return [];
  }
};

export const savePediatrieVisite = async (data: PediatrieVisite): Promise<number | null> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.runAsync(
      `INSERT INTO pediatrie_visites (
        enfant_id, date_visite, age_jours, poids, taille, pc, 
        frequence_respiratoire, frequence_cardiaque, temperature, note_clinique, diagnostic, raison_visite,
        examen_physique, examen_developpement, examen_nutrition, tension_arterielle, glycemie
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.enfant_id, data.date_visite, data.age_jours, data.poids, data.taille, data.pc || null,
        data.frequence_respiratoire || null, data.frequence_cardiaque || null, data.temperature || null,
        data.note_clinique || '', data.diagnostic || '', data.raison_visite || 'Routine',
        data.examen_physique || null, data.examen_developpement || null, data.examen_nutrition || null,
        data.tension_arterielle || null, data.glycemie || null
      ]
    );
    return result.lastInsertRowId;
  } catch (e) {
    console.error('❌ Error saving pediatrie visite:', e);
    return null;
  }
};

export const getPediatrieAlertes = async (enfantId: number): Promise<PediatrieAlerte[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync<PediatrieAlerte>(
      'SELECT * FROM pediatrie_alertes WHERE enfant_id = ? ORDER BY date_alerte DESC',
      [enfantId]
    );
  } catch (e) {
    console.error('❌ Error fetching alertes:', e);
    return [];
  }
};

export const savePediatrieAlerte = async (data: PediatrieAlerte): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO pediatrie_alertes (enfant_id, type_alerte, message, gravite) VALUES (?, ?, ?, ?)',
      [data.enfant_id, data.type_alerte, data.message, data.gravite]
    );
  } catch (e) {
    console.error('❌ Error saving alerte:', e);
  }
};

export const getPediatrieCourbes = async (enfantId: number, type: string): Promise<PediatrieCourbe[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync<PediatrieCourbe>(
      'SELECT * FROM pediatrie_courbes WHERE enfant_id = ? AND type_courbe = ? ORDER BY age_jours ASC',
      [enfantId, type]
    );
  } catch (e) {
    console.error('❌ Error fetching courbes:', e);
    return [];
  }
};

export const savePediatrieScore = async (data: PediatrieScore): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO pediatrie_scores (enfant_id, visite_id, croissance_score, developpement_score, vaccination_score, nutrition_score, clinique_score, mental_score, global_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [data.enfant_id, data.visite_id || null, data.croissance_score, data.developpement_score, data.vaccination_score, data.nutrition_score, data.clinique_score, data.mental_score, data.global_score]
    );
  } catch (e) {
    console.error('❌ Error saving score:', e);
  }
};

export const getEnfantScore = async (enfantId: number): Promise<PediatrieScore | null> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getFirstAsync<PediatrieScore>(
      'SELECT * FROM pediatrie_scores WHERE enfant_id = ? ORDER BY date_calcul DESC',
      [enfantId]
    );
  } catch (e) {
    console.error('❌ Error fetching child score:', e);
    return null;
  }
};

export const deleteEnfant = async (id: number): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync('DELETE FROM enfants WHERE id = ?', [id]);
  } catch (e) {
    console.error('❌ Error deleting enfant:', e);
  }
};

export const saveVaccineDose = async (data: VaccineDose): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO vaccins_doses (id_vaccin, date_administration, lieu, medecin, lot, reaction, date_rappel, is_completed) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [data.id_vaccin, data.date_administration, data.lieu, data.medecin, data.lot || '', data.reaction || '', data.date_rappel || '', data.is_completed ? 1 : 0]
    );
    console.log('✅ Vaccine dose saved to SQL');
  } catch (e) {
    console.error('❌ Error saving vaccine dose:', e);
  }
};

export const saveHealthRecord = async (data: Omit<HealthRecordItem, 'id'>): Promise<void> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await db.runAsync(
      'INSERT INTO carnet_sante (code_dossier, type, titre, medecin, date_evenement, note, lieu) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [codeDossier, data.type, data.titre, data.medecin, data.date_evenement, data.note || '', data.lieu || '']
    );
    console.log('✅ Health record saved to SQL');
  } catch (e) {
    console.error('❌ Error saving health record:', e);
  }
};

export const getHealthRecords = async (): Promise<HealthRecordItem[]> => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    return await db.getAllAsync<HealthRecordItem>(
      'SELECT * FROM carnet_sante WHERE code_dossier = ? ORDER BY date_evenement DESC',
      [codeDossier]
    );
  } catch (e) {
    console.error('❌ Error fetching health records:', e);
    return [];
  }
};

// --- ORDONNANCES & TRAITEMENTS HELPERS ---

// --- HTA MEDICATIONS ---

export const getHTAMedications = async (code_dossier: string): Promise<any[]> => {
  if (Platform.OS === 'web') return [];
  try {
    const db = await getDBConnectionInternal();
    return await db.getAllAsync(`SELECT * FROM hta_medications WHERE code_dossier = ? AND statut = 'actif' ORDER BY date_ajout DESC`, [code_dossier]);
  } catch (e) {
    console.error('Error fetching HTA medications:', e);
    return [];
  }
};

export const saveHTAMedication = async (
  code_dossier: string,
  nom: string,
  dosage: string,
  frequence: string = '1 fois/j',
  moment: string = 'Matin'
): Promise<number | null> => {
  if (Platform.OS === 'web') return null;
  try {
    const db = await getDBConnectionInternal();
    const result = await db.runAsync(
      `INSERT INTO hta_medications (code_dossier, nom_medicament, dosage, frequence, moment_prise) VALUES (?, ?, ?, ?, ?)`,
      [code_dossier, nom, dosage, frequence, moment]
    );
    return result.lastInsertRowId;
  } catch (e) {
    console.error('Error saving HTA medication:', e);
    return null;
  }
};

export const removeHTAMedication = async (id: number): Promise<void> => {
  if (Platform.OS === 'web') return;
  try {
    const db = await getDBConnectionInternal();
    await db.runAsync(`DELETE FROM hta_medications WHERE id = ?`, [id]);
    await db.runAsync(`DELETE FROM hta_intake_history WHERE id_hta_medication = ?`, [id]);
  } catch (e) {
    console.error('Error removing HTA medication:', e);
  }
};

export const getHTAIntakeHistory = async (code_dossier: string): Promise<any[]> => {
  if (Platform.OS === 'web') return [];
  try {
    const db = await getDBConnectionInternal();
    return await db.getAllAsync(`
      SELECT hi.date_prise as date, hi.id_hta_medication as medId 
      FROM hta_intake_history hi
      JOIN hta_medications hm ON hi.id_hta_medication = hm.id
      WHERE hm.code_dossier = ?
      ORDER BY hi.date_prise DESC
    `, [code_dossier]);
  } catch (e) {
    console.error('Error fetching HTA intake history:', e);
    return [];
  }
};

export const saveHTAIntake = async (id_hta_medication: number): Promise<void> => {
  if (Platform.OS === 'web') return;
  try {
    const db = await getDBConnectionInternal();
    await db.runAsync(`INSERT INTO hta_intake_history (id_hta_medication, date_prise) VALUES (?, ?)`, [id_hta_medication, new Date().toISOString()]);
  } catch (e) {
    console.error('Error saving HTA intake history:', e);
  }
};

export const saveTraitement = async (data: any): Promise<void> => {
  const db = await getDBConnectionInternal();
  const dossierCode = await getActiveDossierCode();
  if (!dossierCode) return;

  const insertSql = 'INSERT INTO traitements (code_dossier, nom_medicament, dosage, frequence_journaliere, rappels, notes, date_debut, duree_jours, moments, frequence_texte) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
  const params = [
    dossierCode,
    data.nom_medicament,
    data.dosage,
    data.frequence_journaliere || 1,
    JSON.stringify(data.rappels || []),
    data.notes || '',
    data.date_debut || new Date().toISOString().split('T')[0],
    data.duree_jours || 7,
    JSON.stringify(data.moments || []),
    data.frequence_texte || ''
  ];

  try {
    await db.runAsync(insertSql, params);
  } catch (e: any) {
    const errorStr = e.message || String(e);
    if (errorStr.includes('no column named') || errorStr.includes('has no column')) {
      console.warn('⚠️ [DATABASE] Missing column detected during save, attempting Deep Repair...');
      try {
        // Force a Deep Repair
        await performDeepRepairTraitements(db);
        // Retry insert
        await db.runAsync(insertSql, params);
        console.log('✅ [DATABASE] Deep Repair successful, treatment saved.');
        return;
      } catch (repairError) {
        console.error('❌ [DATABASE] Deep Repair failover FAILED:', repairError);
      }
    }
    console.error('❌ Error saving traitement:', e);
  }
};

/**
 * Advanced Schema repair for treatments table via table recreation.
 * This is the most reliable way to fix schema mismatches.
 */
async function performDeepRepairTraitements(database: SQLite.SQLiteDatabase) {
  try {
    console.log('🔧 [DATABASE] Starting Deep Repair for traitements...');

    // Check if table exists
    const tableCheck = await database.getFirstAsync<{ count: number }>("SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name='traitements'");
    if (!tableCheck || tableCheck.count === 0) {
      console.log('ℹ️ [DATABASE] Table "traitements" does not exist, creating from scratch.');
    } else {
      // 1. Rename existing table
      await database.execAsync('ALTER TABLE traitements RENAME TO traitements_old;');
    }

    // 2. Create new table with full modern schema
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS traitements(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code_dossier TEXT NOT NULL,
        nom_medicament TEXT NOT NULL,
        dosage TEXT,
        frequence_journaliere INTEGER DEFAULT 1,
        rappels TEXT,
        notes TEXT,
        date_debut DATE DEFAULT CURRENT_TIMESTAMP,
        duree_jours INTEGER DEFAULT 7,
        statut TEXT DEFAULT 'actif',
        moments TEXT,
        frequence_texte TEXT,
        FOREIGN KEY(code_dossier) REFERENCES dossier_medical(code_dossier)
      );
    `);

    // 3. Migrate data safely (Dynamic Column Detection)
    try {
      const oldExists = await database.getFirstAsync<{ count: number }>("SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name='traitements_old'");
      if (oldExists && oldExists.count > 0) {
        const oldColsInfo = await database.getAllAsync<{ name: string }>("PRAGMA table_info(traitements_old)");
        const oldCols = oldColsInfo.map(c => c.name);

        const targetCols = [
          'id', 'code_dossier', 'nom_medicament', 'dosage',
          'frequence_journaliere', 'rappels', 'notes',
          'date_debut', 'duree_jours', 'statut', 'moments', 'frequence_texte'
        ];

        const commonCols = targetCols.filter(c => oldCols.includes(c));

        if (commonCols.length > 0) {
          const colList = commonCols.join(', ');
          console.log(`📦 [DATABASE] Migrating columns: ${colList}`);
          await database.execAsync(`INSERT INTO traitements (${colList}) SELECT ${colList} FROM traitements_old;`);
        }
        // 4. Drop old table
        await database.execAsync('DROP TABLE traitements_old;');
      }
    } catch (migrationErr) {
      console.error('⚠️ [DATABASE] Data migration failed during Deep Repair:', migrationErr);
      // We still have the fresh empty table, which is better than a broken one
    }

    console.log('✅ [DATABASE] Deep Repair completed!');
  } catch (error) {
    console.error('❌ [DATABASE] Deep Repair CRITICAL FAILURE:', error);
  }
}

export const updateOrdonnanceStatus = async (idOrdonnance: number, nouveauStatut: string): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'UPDATE ordonnances SET statut = ? WHERE id = ?',
      [nouveauStatut, idOrdonnance]
    );
  } catch (error) {
    console.error('❌ Error updating ordonnance status:', error);
  }
};


export const getTraitements = async (): Promise<any[]> => {
  const db = await getDBConnectionInternal();
  const dossierCode = await getActiveDossierCode();
  if (!dossierCode) return [];

  try {
    return await db.getAllAsync('SELECT * FROM traitements WHERE code_dossier = ?', [dossierCode]);
  } catch (e) {
    console.error('❌ Error fetching traitements:', e);
    return [];
  }
};

export const saveSuiviPrise = async (idTraitement: number, statut: string = 'pris'): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'INSERT INTO suivi_prises (id_traitement, date_prise, statut_prise) VALUES (?, ?, ?)',
      [idTraitement, new Date().toISOString(), statut]
    );
  } catch (e) {
    console.error('❌ Error saving suivi prise:', e);
  }
};

export const updateTraitement = async (id: number, data: any): Promise<void> => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      'UPDATE traitements SET nom_medicament = ?, dosage = ?, frequence_journaliere = ?, rappels = ?, notes = ?, statut = ? WHERE id = ?',
      [data.nom_medicament, data.dosage, data.frequence_journaliere, JSON.stringify(data.rappels), data.notes, data.statut, id]
    );
  } catch (e) {
    console.error('❌ Error updating traitement:', e);
  }
};

export const getSuiviPrises = async (idTraitement: number): Promise<any[]> => {
  const db = await getDBConnectionInternal();
  try {
    return await db.getAllAsync('SELECT * FROM suivi_prises WHERE id_traitement = ?', [idTraitement]);
  } catch (e) {
    console.error('❌ Error fetching suivi prises:', e);
    return [];
  }
};

// ──────────────────────────────────────────────
// Cliniques & Rendez-vous
// ──────────────────────────────────────────────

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

const seedCliniques = async (database: SQLite.SQLiteDatabase) => {
  try {
    const result = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM cliniques');
    const count = result?.count || 0;

    if (count === 0) {
      console.log('🌱 Seeding cliniques...');
      for (const clinique of CLINIQUES_SEED_DATA) {
        await database.runAsync(
          `INSERT INTO cliniques (nom, commune, quartier, contacts, latitude, longitude, description) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            clinique.nom,
            clinique.commune,
            clinique.quartier,
            clinique.contacts,
            clinique.latitude,
            clinique.longitude,
            clinique.description
          ]
        );
      }
      console.log('✅ Cliniques seeded successfully');
    }
  } catch (error) {
    console.error('❌ Error seeding cliniques:', error);
  }
};

export const getCliniques = async (): Promise<Clinique[]> => {
  const db = await getDBConnectionInternal();
  try {
    const cliniques = await db.getAllAsync<Clinique>('SELECT * FROM cliniques WHERE statut = "actif" ORDER BY nom ASC');
    if (cliniques.length === 0) {
      console.warn('⚠️ No cliniques found, attempting strict fallback seed...');
      await seedCliniques(db);
      return await db.getAllAsync<Clinique>('SELECT * FROM cliniques WHERE statut = "actif" ORDER BY nom ASC', []);
    }
    return cliniques;
  } catch (error) {
    console.error('❌ Error fetching cliniques:', error);
    return [];
  }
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
}) => {
  const db = await getDBConnectionInternal();
  try {
    await db.runAsync(
      `INSERT INTO rendez_vous 
       (code_dossier, id_agent, id_etablissement, id_clinique, date_heure, motif, service, type_consultation, modalite, statut) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.code_dossier,
        data.id_agent || null,
        data.id_etablissement || null,
        data.id_clinique || null,
        data.date_heure,
        data.motif || null,
        data.service || null,
        data.type_consultation || 'appel_direct',
        data.modalite || 'video',
        data.statut || 'en_attente'
      ]
    );
    console.log('✅ Rendez-vous saved successfully');
  } catch (e) {
    console.error('❌ Error saving rendez-vous:', e);
    throw e;
  }
};

export const seedCarnetSante = async () => {
  const db = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    const existing = await getVaccines();
    if (existing.length === 0) {
      console.log('🌱 Seeding initial records...');

      const v1 = await saveVaccine({
        nom: 'Hépatite B',
        description: 'Protection hépatique longue durée',
        importance: 'high'
      });
      if (v1) {
        await saveVaccineDose({ id_vaccin: v1, date_administration: '2024-01-10', lieu: 'Hôpital Général', medecin: 'Dr. Diabaté', is_completed: true });
        await saveVaccineDose({ id_vaccin: v1, date_administration: '2024-02-14', lieu: 'Hôpital Général', medecin: 'Dr. Diabaté', is_completed: true });
      }

      await saveVaccine({
        nom: 'Tétanos',
        description: 'Rappel décennal',
        importance: 'medium'
      });

      await saveHealthRecord({
        type: 'consultation',
        titre: 'Bilan de santé annuel',
        medecin: 'Dr. Kouame',
        date_evenement: '2024-05-15',
        note: 'Tout est normal. Tension 12/8.',
        lieu: 'Clinique Ste Marie'
      });

      console.log('✅ Seeding completed!');
    }
  } catch (e) {
    console.error('❌ Seeding error:', e);
  }
};

// ────────────────────────────────────────────
// CRUD: Suivi Médical Grossesse (OMS / Vitalia)
// ────────────────────────────────────────────

export const getGrossesseParametres = async () => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return null;
  try {
    return await database.getFirstAsync<any>(
      `SELECT * FROM grossesse_parametres WHERE code_dossier = ?`,
      [codeDossier]
    );
  } catch (e) {
    console.error(e); return null;
  }
};

export const saveGrossesseParametres = async (data: any) => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;
  try {
    await database.runAsync(
      `INSERT OR REPLACE INTO grossesse_parametres (
        id, code_dossier, parite, hta, diabete, cesarienne, fausse_couche, prematurite, grossesse_multiple, niveau_risque, score_sro
      ) VALUES (
        (SELECT id FROM grossesse_parametres WHERE code_dossier = ? LIMIT 1),
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )`,
      [
        codeDossier, codeDossier, data.parite || '', data.hta ? 1 : 0, data.diabete ? 1 : 0,
        data.cesarienne ? 1 : 0, data.fausse_couche || 0, data.prematurite ? 1 : 0,
        data.grossesse_multiple ? 1 : 0, data.niveau_risque || 'bas', data.score_sro || 0
      ]
    );
  } catch (e) { console.error(e); }
};

export const getGrossesseCpns = async () => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];
  try {
    const results = await database.getAllAsync<any>(
      `SELECT * FROM grossesse_cpn WHERE code_dossier = ? ORDER BY semaine ASC`,
      [codeDossier]
    );
    return results;
  } catch (e) { console.error(e); return []; }
};

export const saveGrossesseCpn = async (data: any) => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;
  try {
    await database.runAsync(
      `INSERT INTO grossesse_cpn (
        code_dossier, semaine, poids, ta_systolique, ta_diastolique, hauteur_uterine, mouvements_foetaux, proteinurie, glycosurie, oedemes, bcf, score
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        codeDossier, data.semaine, data.poids, data.ta_systolique, data.ta_diastolique,
        data.hauteur_uterine, data.mouvements_foetaux, data.proteinurie, data.glycosurie,
        data.oedemes, data.bcf, data.score || 0
      ]
    );

    // Synchronisation avec l'historique unifié si un poids est fourni
    if (data.poids) {
      await saveWeightHistory(data.poids, 'grossesse_cpn');
    }
  } catch (e) {
    console.error('❌ Erreur saving CPN:', e);
  }
};

export const getGrossesseExamens = async () => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];
  try {
    return await database.getAllAsync<any>(
      `SELECT * FROM grossesse_examens WHERE code_dossier = ? ORDER BY id DESC`,
      [codeDossier]
    );
  } catch (e) { console.error(e); return []; }
};

export const saveGrossesseExamen = async (data: any) => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return;
  try {
    await database.runAsync(
      `INSERT INTO grossesse_examens (code_dossier, type_examen, resultats, imageUrl) VALUES (?, ?, ?, ?)`,
      [codeDossier, data.type_examen, data.resultats || '', data.imageUrl || '']
    );
  } catch (e) { console.error(e); }
};

/**
 * Radiologie Mammaire (Mammographie / Échographie)
 */
export interface RadiologyEntry {
  id?: number;
  code_dossier?: string;
  date_examen: string;
  type: 'mammographie' | 'echographie';
  image_uri: string;
  notes?: string;
}

export const saveRadiologyEntry = async (data: RadiologyEntry) => {
  const database = await getDBConnectionInternal();
  const codeDossier = data.code_dossier || await getActiveDossierCode();
  if (!codeDossier) return;

  try {
    await database.runAsync(
      `INSERT INTO radiologie_mammaire (code_dossier, date_examen, type, image_uri, notes) VALUES (?, ?, ?, ?, ?)`,
      [codeDossier, data.date_examen, data.type, data.image_uri, data.notes || null]
    );

    // Maintenir seulement les 5 derniers
    await database.runAsync(
      `DELETE FROM radiologie_mammaire WHERE id NOT IN (
                SELECT id FROM radiologie_mammaire 
                WHERE code_dossier = ? 
                ORDER BY date_examen DESC LIMIT 5
            ) AND code_dossier = ?`,
      [codeDossier, codeDossier]
    );
  } catch (error) {
    console.error('❌ Error saving radiology entry:', error);
  }
};

export const getRadiologyHistory = async (limit: number = 5): Promise<RadiologyEntry[]> => {
  const database = await getDBConnectionInternal();
  const codeDossier = await getActiveDossierCode();
  if (!codeDossier) return [];

  try {
    return await database.getAllAsync<RadiologyEntry>(
      `SELECT * FROM radiologie_mammaire WHERE code_dossier = ? ORDER BY date_examen DESC LIMIT ?`,
      [codeDossier, limit]
    );
  } catch (error) {
    console.error('❌ Error getting radiology history:', error);
    return [];
  }
};

/**
 * Supprime un examen de radiologie
 */
export const deleteRadiologyEntry = async (id: number): Promise<void> => {
  const database = await getDBConnectionInternal();
  try {
    await database.runAsync('DELETE FROM radiologie_mammaire WHERE id = ?', [id]);
    console.log(`✅ [DATABASE] Radiology entry deleted: ${id}`);
  } catch (error) {
    console.error('❌ Error deleting radiology entry:', error);
    throw error;
  }
};


export const seedPatientProfile = async (database: SQLite.SQLiteDatabase) => {
  try {
    // Check if an active dossier actually exists, not just a patient
    const dossierResult = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM dossier_medical', []);
    if (dossierResult && dossierResult.count > 0) {
      console.log('ℹ️ Active medical dossier already exists, skipping seed.');
      return;
    }

    console.log('🌱 Seeding default patient profile...');

    // 1. Assign a QR Code
    const qrCode = 'VITALIA-DEMO-001';
    await database.runAsync('INSERT OR IGNORE INTO qrcode (qrcode, statut) VALUES (?, ?)', [qrCode, 'utilise']);
    const qrResult = await database.getFirstAsync<{ idqrcode: number }>('SELECT idqrcode FROM qrcode WHERE qrcode = ?', [qrCode]);
    const idqrcode = qrResult?.idqrcode;

    if (idqrcode) {
      const uniqueSuffix = Date.now().toString().slice(-4);
      const codeDossier = `DOSSIER-DEMO-${uniqueSuffix}`;
      // 2. Create Dossier
      await database.runAsync(
        'INSERT INTO dossier_medical (idqrcode, code_dossier, date_de_naissance, sexe, poids, taille) VALUES (?, ?, ?, ?, ?, ?)',
        [idqrcode, codeDossier, '1990-01-01', 'Masculin', 75, 180]
      );

      // 3. Create Patient
      await database.runAsync(
        'INSERT INTO patient (code_dossier, nom, prenom, langue) VALUES (?, ?, ?, ?)',
        [codeDossier, 'DEMO', 'Patient', 'fr']
      );
      console.log(`✅ Default patient profile seeded with code ${codeDossier}`);
    }
  } catch (error) {
    console.error('❌ Error seeding patient profile:', error);
  }
};



export const verifyUserCredentials = async (telephone: string, dob: string): Promise<boolean> => {
  const database = await getDBConnectionInternal();
  try {
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count 
       FROM patient p
       JOIN dossier_medical d ON p.code_dossier = d.code_dossier
       WHERE p.telephone = ? AND d.date_de_naissance = ?`,
      [telephone, dob]
    );
    return (result?.count ?? 0) > 0;
  } catch (error) {
    console.error('Error verifying credentials:', error);
    return false;
  }
};

/**
 * Récupère les détails d'une ordonnance
 */
export const getOrdonnanceDetails = async (codeOrdonnance: string): Promise<any[]> => {
  const db = await getDBConnectionInternal();
  try {
    const result = await db.getAllAsync<any>(
      'SELECT * FROM ordonnance_details WHERE code_ordonnance = ?',
      [codeOrdonnance]
    );
    return result || [];
  } catch (error) {
    console.error('❌ Error getting ordonnance details:', error);
    return [];
  }
};
