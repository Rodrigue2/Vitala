export interface DatabaseConfig {
    url: string;
    name: string;
    options?: object;
}

export interface ReplicationOptions {
    live?: boolean;
    retry?: boolean;
    continuous?: boolean;
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}

// Types utiles pour le client PouchDB/replication
export type AnyDoc = Record<string, any> & { _id?: string };

// LocalDB is kept generic to avoid requiring PouchDB types in this module.
export type LocalDB = any;

export type SyncHandler = (info: any) => void;

export interface ReplicatorStatus {
    running: boolean;
    lastError?: Error | null;
}