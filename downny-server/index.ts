import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { setupDatabase } from './src/config/databaseSetup';
import db from './src/config/database';
import { YouTuber } from './src/model/youtuber';
import { youtuberController } from './src/controllers/youtuberController';
import { downloadController } from './src/controllers/downloadController';
import { configurationController } from './src/controllers/configurationController';
import { syncService } from './src/services/syncService'; // Import the sync service

setupDatabase();

// Initialize the sync service
syncService.start();

const app = new Elysia();

app.use(cors({
  origin: 'http://localhost:3000'
}));

app.get('/health', () => ({ server: 'ok' }));

app.get('/youtubers', () => {
  const youtubers = db.query('SELECT * FROM youtubers').all() as YouTuber[];
  return youtubers;
});

app.use(youtuberController);
app.use(downloadController);
app.use(configurationController);

app.listen(3001, () => {
  console.log('Server running on http://localhost:3001');
});