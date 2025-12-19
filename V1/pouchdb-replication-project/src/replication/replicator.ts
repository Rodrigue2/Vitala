import EventEmitter from 'events';

export interface ReplicatorOptions {
    live?: boolean;
    retry?: boolean;
    heartbeat?: number;
}

export class Replicator extends EventEmitter {
    private local: any;
    private remote: string;
    private options: ReplicatorOptions;
    private syncHandler: any | null = null;
    public status = { running: false, lastError: null as Error | null };

    constructor(localDb: any, remoteUrl: string, options: ReplicatorOptions = { live: true, retry: true }) {
        super();
        this.local = localDb;
        this.remote = remoteUrl;
        this.options = options;
    }

    start() {
        if (!this.local) throw new Error('Local DB required');
        if (!this.remote) throw new Error('Remote URL required');

        // cancel existing sync if running
        if (this.syncHandler && typeof this.syncHandler.cancel === 'function') {
            this.syncHandler.cancel();
        }

        // start sync (PouchDB.sync)
        try {
            // Type is kept generic to avoid hard dependency on PouchDB types here.
            // The actual code expects `this.local.sync(remoteUrl, options)` to exist.
            // If using PouchDB use: this.local.sync(this.remote, this.options)
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            this.syncHandler = this.local.sync(this.remote, this.options)
                .on('change', (info: any) => this.emit('change', info))
                .on('paused', (err: any) => this.emit('paused', err))
                .on('active', () => this.emit('active'))
                .on('denied', (err: any) => this.emit('denied', err))
                .on('complete', (info: any) => {
                    this.status.running = false;
                    this.emit('complete', info);
                })
                .on('error', (err: any) => {
                    this.status.lastError = err;
                    this.status.running = false;
                    this.emit('error', err);
                });

            this.status.running = true;
            this.emit('started');
            return this.syncHandler;
        } catch (err: any) {
            this.status.lastError = err;
            this.emit('error', err);
            throw err;
        }
    }

    stop() {
        if (this.syncHandler && typeof this.syncHandler.cancel === 'function') {
            try {
                this.syncHandler.cancel();
            } catch (e) {
                // ignore
            }
        }
        this.status.running = false;
        this.emit('stopped');
    }
}

export default Replicator;
