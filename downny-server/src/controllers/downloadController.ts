import { Elysia, t } from 'elysia';
import db from '../config/database';
import { YouTuber } from '../model/youtuber';
import { Video } from '../model/video';

// In-memory lock to prevent concurrent syncs for the same youtuber
const syncLocks = new Set<string>();

// Helper function to download videos for a given YouTuber
export async function downloadYoutuberVideos(youtuber: YouTuber) {
  if (syncLocks.has(youtuber.id)) {
    console.log(`Sync for ${youtuber.name} is already in progress. Skipping.`);
    return;
  }

  syncLocks.add(youtuber.id);
  console.log(`Checking for new videos for ${youtuber.name} (${youtuber.channelUrl})...`);

  try {
    // 1. Fetch existing videos for this YouTuber from our database
    const existingVideos = db.query('SELECT id FROM videos WHERE youtuberId = ?').all(youtuber.id) as { id: string }[];
    const existingVideoIds = new Set(existingVideos.map(v => v.id));

    // 2. Use yt-dlp to get information about all videos in the channel/playlist
    const proc = Bun.spawn(['yt-dlp', '--flat-playlist', '--print-json', youtuber.channelUrl]);
    const stdout = await new Response(proc.stdout).text();
    const stderr = await new Response(proc.stderr).text();
    const exitCode = await proc.exited;

    if (exitCode !== 0) {
      console.error(`yt-dlp failed for ${youtuber.name}: ${stderr}`);
      return;
    }

    const output = JSON.parse(stdout);
    const videosInfo = Array.isArray(output.entries) ? output.entries : [output];

    for (const videoInfo of videosInfo) {
      const videoId = videoInfo.id;
      const videoTitle = videoInfo.title;
      const videoUrl = videoInfo.webpage_url;

      if (!existingVideoIds.has(videoId)) {
        console.log(`New video found: ${videoTitle} (${videoUrl}). Downloading...`);

        // 3. Download the new video
        const downloadProc = Bun.spawn(['yt-dlp', '-P', './downloads', videoUrl]);
        const downloadExitCode = await downloadProc.exited;
        const downloadStderr = await new Response(downloadProc.stderr).text();

        if (downloadExitCode !== 0) {
          console.error(`yt-dlp download failed for ${videoTitle}: ${downloadStderr}`);
          continue;
        }

        // 4. Save new video information to the database
        const newVideo: Video = {
          id: videoId,
          title: videoTitle,
          url: videoUrl,
          youtuberId: youtuber.id,
          downloadedAt: new Date(),
        };
        db.run(
          'INSERT INTO videos (id, title, url, youtuberId, downloadedAt) VALUES (?, ?, ?, ?, ?)',
          newVideo.id,
          newVideo.title,
          newVideo.url,
          newVideo.youtuberId,
          newVideo.downloadedAt.toISOString()
        );
        console.log(`Downloaded and recorded: ${videoTitle}`);
      }
    }

    // 5. Update lastSync time for the YouTuber
    db.run(
      'UPDATE youtubers SET lastSync = ? WHERE id = ?',
      new Date().toISOString(),
      youtuber.id
    );
    console.log(`Finished checking for ${youtuber.name}.`);

  } catch (error) {
    console.error(`Error downloading videos for ${youtuber.name}:`, error);
  } finally {
    syncLocks.delete(youtuber.id); // Release the lock
  }
}

export const downloadController = new Elysia()
  .get('/downloads/status', () => {
    return { currentlySyncing: Array.from(syncLocks) };
  })
  .post(
    '/downloads/trigger/:youtuberId',
    async ({ params }) => {
      const { youtuberId } = params;

      const youtuber = db.query('SELECT * FROM youtubers WHERE id = ?').get(youtuberId) as YouTuber | null;

      if (!youtuber) {
        throw new Error('YouTuber not found');
      }

      downloadYoutuberVideos(youtuber); 
      
      return { message: `Download triggered for ${youtuber.name}. Check server logs for progress.` };
    },
    {
      params: t.Object({
        youtuberId: t.String(),
      }),
    }
  );
