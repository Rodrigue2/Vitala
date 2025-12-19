import PouchDB from 'pouchdb';

let _db: PouchDB.Database | null = null;

export function createLocalDB(name: string = 'vitala-db2025'): PouchDB.Database {
    if (_db) return _db;
    _db = new PouchDB(name);
    return _db;
}

export function getLocalDB(): PouchDB.Database {
    if (!_db) throw new Error('Local DB not initialized. Call createLocalDB first.');
    return _db;
}

export async function destroyLocalDB(): Promise<void> {
    if (!_db) return;
    try {
        await _db.destroy();
    } finally {
        _db = null;
    }
}

export class DatabaseClient {
    private name: string;
    private connected = false;

    constructor(name: string = 'vitala-db2025') {
        this.name = name;
    }

    async connect(): Promise<PouchDB.Database> {
        if (this.connected && _db) return _db;
        const db = createLocalDB(this.name);
        this.connected = true;
        return db;
    }

    getDB(): PouchDB.Database {
        return getLocalDB();
    }

    async disconnect(): Promise<void> {
        await destroyLocalDB();
        this.connected = false;
    }
}

export default DatabaseClient;