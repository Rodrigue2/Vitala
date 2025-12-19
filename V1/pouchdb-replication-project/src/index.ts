import express from 'express';
import { startServer } from './api/server';
import { DatabaseClient } from './db/client';

const app = express();
const PORT = process.env.PORT || 3000;

const dbClient = new DatabaseClient();

async function initializeApp() {
    try {
        await dbClient.connect();
        console.log('Database connected successfully.');

        startServer(app);
        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Error initializing the application:', error);
    }
}

initializeApp();