import { Elysia, t } from 'elysia';
import db from '../config/database';
import { YouTuber } from '../model/youtuber';

export const youtuberController = new Elysia().post(
  '/youtubers',
  async ({ body }) => {
    const { name, channelUrl } = body;

    if (!name || !channelUrl) {
      throw new Error('Name and channelUrl are required');
    }

    const id = crypto.randomUUID(); // Generate a unique ID
    const lastSync = new Date().toISOString(); // Current timestamp

    const youtuber: YouTuber = { id, name, channelUrl, lastSync };

    db.run(
      'INSERT INTO youtubers (id, name, channelUrl, lastSync) VALUES (?, ?, ?, ?)',
      id,
      name,
      channelUrl,
      lastSync
    );

    return youtuber;
  },
  {
    body: t.Object({
      name: t.String(),
      channelUrl: t.String({ format: 'uri' }), // Validate as URI
    }),
  }
);
