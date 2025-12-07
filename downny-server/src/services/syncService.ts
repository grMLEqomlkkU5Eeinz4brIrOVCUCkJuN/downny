import db from '../config/database';
import { YouTuber } from '../model/youtuber';
import { downloadYoutuberVideos } from '../controllers/downloadController';

class SyncService {
  private timer: NodeJS.Timeout | null = null;
  private syncIntervalDays: number = 2; // Default sync interval in days

  constructor() {
    this.loadInterval();
    this.start();
  }

  private loadInterval() {
    const config = db.query('SELECT value FROM configurations WHERE key = ?').get('syncInterval') as { value: string } | null;
    if (config) {
      this.syncIntervalDays = parseInt(config.value, 10);
    }
  }

  private getIntervalMs(): number {
    return this.syncIntervalDays * 24 * 60 * 60 * 1000;
  }

  private runSync() {
    console.log('Running scheduled sync for all YouTubers...');
    const youtubers = db.query('SELECT * FROM youtubers').all() as YouTuber[];
    for (const youtuber of youtubers) {
      downloadYoutuberVideos(youtuber);
    }
  }

  public start() {
    if (this.timer) {
      this.stop();
    }
    this.timer = setInterval(() => this.runSync(), this.getIntervalMs());
    console.log(`Synchronization scheduled to run every ${this.syncIntervalDays} days.`);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('Synchronization stopped.');
    }
  }

  public restart() {
    console.log('Restarting synchronization service with new interval...');
    this.loadInterval();
    this.start();
  }
}

// Export a singleton instance of the service
export const syncService = new SyncService();
