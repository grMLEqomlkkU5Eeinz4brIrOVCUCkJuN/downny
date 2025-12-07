import db from './database';

export const setupDatabase = () => {
  db.run(`
    CREATE TABLE IF NOT EXISTS youtubers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      channelUrl TEXT NOT NULL,
      lastSync TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      youtuberId TEXT NOT NULL,
      downloadedAt TEXT NOT NULL,
      FOREIGN KEY (youtuberId) REFERENCES youtubers (id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS playlists (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      youtuberId TEXT NOT NULL,
      FOREIGN KEY (youtuberId) REFERENCES youtubers (id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS configurations (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      value TEXT NOT NULL
    )
  `);
};