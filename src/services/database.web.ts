import { PHARMACIES_SEED_DATA } from '../data/pharmacies_data';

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

    constructor() {
        // Seed pharmacies
        this.pharmacies = [...PHARMACIES_SEED_DATA].map((p, index) => ({ id: index + 1, ...p }));

        // Seed a Mock Prescription (Ordonnance)
        this.ordonnances = [{
            id: 1,
            code_ordonnance: 'ORD-2024-001',
            medecin: 'Dr. Esdras',
            date_creation: new Date().toISOString(),
            statut: 'active'
        }];
        console.log('🌐 Web Mock DB initialized with seed data.');
    }

    async execAsync(sql: string): Promise<void> {
        // No-op for CREATE TABLE etc on web mock
        return Promise.resolve();
    }

    async runAsync(sql: string, args: any[] = []): Promise<any> {
        // Mock handling for INSERTs
        if (sql.includes('INSERT INTO demande_prix_pharmacie')) {
            // args: [code_ordonnance, code_pharmacie, date_heure, statut]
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
            // args: [id_demande_prix_pharmacie, designation_medicament, quantite, prix]
            const newDetail = {
                id: this.detail_demande.length + 1,
                id_demande_prix_pharmacie: args[0],
                designation_medicament: args[1],
                quantite: args[2],
                prix: args[3] // usually null initially
            };
            this.detail_demande.push(newDetail);
            return { lastInsertRowId: newDetail.id };
        }

        if (sql.includes('INSERT INTO utilisateur')) {
            // Assume minimal check
            this.utilisateur.push({ id: this.utilisateur.length + 1, ...args }); // Simplified
            return { lastInsertRowId: this.utilisateur.length };
        }

        if (sql.includes('INSERT INTO patient')) {
            const newP = { id: this.patient.length + 1, ...args }; // Simplified mapping
            // Ideally we map args by index, but for mock let's assume specific or just push generic object
            // But we need to be careful with args mapping.
            // MockDB runAsync is generic.
            this.patient.push(newP);
            return { lastInsertRowId: newP.id };
        }

        return { lastInsertRowId: 0 };
    }

    async getAllAsync<T>(sql: string, args: any[] = []): Promise<T[]> {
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

        return [];
    }

    async getFirstAsync<T>(sql: string, args?: any[]): Promise<T | null> {
        if (sql.includes('COUNT')) return { count: this.pharmacies.length } as any;

        if (sql.includes('FROM ordonnances') && sql.includes('ORDER BY')) {
            // Return mostly recent
            return this.ordonnances[0] as T;
        }
        return null;
    }
}

// Singleton instance
let db: IDatabase | null = null;

export const getDBConnection = async (): Promise<IDatabase> => {
    if (db) return db;
    db = new MockWebDatabase();
    return db;
};

export const initDatabase = async () => {
    // Just ensure connection is ready
    await getDBConnection();
    console.log('🌐 Web Database initialized (Mock)');
};
