import * as SQLite from 'expo-sqlite';
import { PHARMACIES_SEED_DATA } from '../data/pharmacies_data';

// Native implementation only
// The .web.ts version handles the web specific logic without importing expo-sqlite

let db: SQLite.SQLiteDatabase | null = null;

export const getDBConnection = async () => {
    if (db) {
        return db;
    }
    db = await SQLite.openDatabaseAsync('vitala.db');
    return db;
};

export const initDatabase = async () => {
    const database = await getDBConnection();

    try {
        // Create Tables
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

      CREATE TABLE IF NOT EXISTS demande_prix_pharmacie (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code_ordonnance TEXT NOT NULL,
        code_pharmacie TEXT NOT NULL,
        date_heure DATETIME DEFAULT CURRENT_TIMESTAMP,
        statut TEXT DEFAULT 'envoyee'
      );

      CREATE TABLE IF NOT EXISTS detail_demande (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_demande_prix_pharmacie INTEGER NOT NULL,
        designation_medicament TEXT NOT NULL,
        quantite INTEGER DEFAULT 1,
        prix REAL,
        FOREIGN KEY (id_demande_prix_pharmacie) REFERENCES demande_prix_pharmacie (id)
      );

      -- NOUVELLES TABLES (Phase 10)

      CREATE TABLE IF NOT EXISTS qrcode (
        idqrcode INTEGER PRIMARY KEY AUTOINCREMENT,
        qrcode TEXT UNIQUE NOT NULL,
        statut TEXT DEFAULT 'actif'
      );

      CREATE TABLE IF NOT EXISTS dossier_medical (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        idqrcode INTEGER UNIQUE NOT NULL,
        code_dossier TEXT UNIQUE NOT NULL,
        age INTEGER,
        taille REAL,
        poids REAL,
        sexe TEXT,
        groupe_sangin TEXT,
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
        FOREIGN KEY (code_dossier) REFERENCES dossier_medical (code_dossier)
      );

      CREATE TABLE IF NOT EXISTS utilisateur (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_patient INTEGER UNIQUE,
        token TEXT,
        FOREIGN KEY (id_patient) REFERENCES patient (id)
      );
    `);

        console.log('✅ Tables created successfully');

        // Seed Data if needed
        await seedPharmacies(database);

    } catch (error) {
        console.error('❌ Error initializing database:', error);
    }
};

const seedPharmacies = async (database: SQLite.SQLiteDatabase) => {
    try {
        const result = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM pharmacies');
        const count = result?.count || 0;

        if (count === 0) {
            console.log('🌱 Seeding pharmacies...');

            for (const pharmacy of PHARMACIES_SEED_DATA) {
                await database.runAsync(
                    `INSERT INTO pharmacies (code_pharmacie, designation, ville, commune, quartier, contacts) VALUES (?, ?, ?, ?, ?, ?)`,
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
