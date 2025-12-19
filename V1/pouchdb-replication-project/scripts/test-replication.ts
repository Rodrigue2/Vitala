import 'dotenv/config';
import PouchDB from 'pouchdb';
import { DatabaseClient } from '../src/db/client';
import Replicator from '../src/replication/replicator';

function wait(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTest() {
    const envRemote = process.env.REMOTE_COUCHDB_URL;
    const remoteUrlDefault = 'http://127.0.0.1:5984/test_remote';
    let remoteTarget: any = envRemote || remoteUrlDefault;

    // If no HTTP remote is provided (or pouchdb-server not present), use a local PouchDB as "remote" to demonstrate replication.
    let createdLocalRemote = false;
    if (!envRemote) {
        // create a local DB to act as the remote target for the demo
        remoteTarget = new PouchDB('test_remote');
        createdLocalRemote = true;
        console.log('No REMOTE_COUCHDB_URL provided — using a local PouchDB instance as remote target (test_remote)');
    }

    console.log('Starting replication test');

    const client = new DatabaseClient('vitala-db2025');
    const localDb = await client.connect();

    console.log('Local DB ready. Creating a test document...');
    try {
        const doc = { _id: `test-${Date.now()}`, type: 'replication-test', createdAt: new Date().toISOString() };
        // @ts-ignore
        const res = await localDb.put(doc);
        console.log('Created local document:', res.id);
    } catch (err) {
        console.error('Error creating local doc:', err);
    }

    const replicator = new Replicator(localDb, remoteTarget, { live: false, retry: true });

    replicator.on('started', () => console.log('Replicator started'));
    replicator.on('change', info => console.log('replication change', info));
    replicator.on('paused', err => console.log('replication paused', err));
    replicator.on('active', () => console.log('replication active'));
    replicator.on('denied', err => console.error('replication denied', err));
    replicator.on('error', err => console.error('replication error', err));
    replicator.on('complete', info => console.log('replication complete', info));

    try {
        replicator.start();
        // wait some time for replication to proceed
        await wait(10000);
    } catch (err) {
        console.error('Failed to start replicator:', err);
    } finally {
        console.log('Stopping replicator and disconnecting DB');
        try {
            replicator.stop();
        } catch (e) {
            /* ignore */
        }
        await client.disconnect();
        if (createdLocalRemote) {
            // if we created a local remote DB for the demo, show its docs
            try {
                // @ts-ignore
                const docs = await remoteTarget.allDocs({ include_docs: true });
                console.log('Remote (local) DB docs:', docs.rows.map((r: any) => r.doc));
            } catch (e) {
                console.warn('Unable to list docs on local remote DB:', e);
            }
        }
    }

    console.log('Replication test finished. Check your remote CouchDB for the test document.');
}

runTest().catch(err => {
    console.error('Test failed:', err);
    process.exit(1);
});
