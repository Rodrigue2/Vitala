import express from 'express';
import { DatabaseClient } from '../db/client';
import { Replicator } from '../replication/replicator';

const startServer = () => {
    const app = express();
    const port = process.env.PORT || 3000;

    const dbClient = new DatabaseClient();
    const replicator = new Replicator();

    app.use(express.json());

    app.get('/api/database', async (req, res) => {
        try {
            const db = await dbClient.getDatabase();
            res.json({ message: 'Database connected', db });
        } catch (error) {
            res.status(500).json({ error: 'Failed to connect to database' });
        }
    });

    app.post('/api/replicate', async (req, res) => {
        try {
            const { strategy } = req.body;
            await replicator.startReplication(strategy);
            res.json({ message: 'Replication started', strategy });
        } catch (error) {
            res.status(500).json({ error: 'Failed to start replication' });
        }
    });

    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
};

export { startServer };