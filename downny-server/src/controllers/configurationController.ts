import { Elysia, t } from 'elysia';
import db from '../config/database';
import { Configurations } from '../model/configurations';
import { syncService } from '../services/syncService'; // Import the sync service

export const configurationController = new Elysia()
  .get('/configurations', () => {
    const config = db.query('SELECT * FROM configurations WHERE key = ?').get('syncInterval') as Configurations | null;
    return config || { key: 'syncInterval', value: '2' }; // Default to 2 days
  })
  .put(
    '/configurations',
    async ({ body }) => {
      const { key, value } = body;

      if (key !== 'syncInterval' || !value || isNaN(parseInt(value, 10)) || parseInt(value, 10) <= 0) {
        throw new Error('Invalid configuration. Only "syncInterval" key with a positive number value is allowed.');
      }

      // Use INSERT OR REPLACE to either insert a new config or update the existing one
      db.run(
        'INSERT OR REPLACE INTO configurations (key, value) VALUES (?, ?)',
        key,
        value
      );
      
      // Restart the sync service to apply the new interval
      syncService.restart();

      return { key, value };
    },
    {
      body: t.Object({
        key: t.String(),
        value: t.String(),
      }),
    }
  );