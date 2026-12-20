import * as SQLite from 'expo-sqlite';
import {
  DEFAULT_USER_PROFILE,
  SEED_CHANNELS,
  SEED_COMMENTS,
  SEED_VIDEOS,
} from '../data/seedData';
import {
  Channel,
  Comment,
  SearchHistoryItem,
  UserProfile,
  UserStats,
  VideoWithChannel,
  WatchHistoryItem,
} from '../types/models';
import { formatCurrentTimeLabel } from '../utils/format';

const DB_NAME = 'vibetube_v1.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const VIDEO_SELECT_JOIN = `
  SELECT
    v.id,
    v.youtube_id,
    v.channel_id,
    v.title,
    v.description,
    v.thumbnail_url,
    v.duration,
    v.views_count,
    v.likes_count,
    v.published_at,
    v.published_timestamp,
    v.category,
    v.is_liked,
    v.is_disliked,
    v.is_saved,
    c.name AS channel_name,
    c.handle AS channel_handle,
    c.avatar_url AS channel_avatar,
    c.subscribers_count AS channel_subscribers,
    c.is_verified AS channel_is_verified,
    c.is_subscribed AS channel_is_subscribed
  FROM videos v
  INNER JOIN channels c ON v.channel_id = c.id
`;

async function createSchemaAndSeed(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS channels (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      handle TEXT NOT NULL,
      avatar_url TEXT NOT NULL,
      banner_color TEXT NOT NULL,
      banner_accent TEXT NOT NULL,
      subscribers_count TEXT NOT NULL,
      total_views TEXT NOT NULL,
      description TEXT NOT NULL,
      country TEXT NOT NULL,
      joined_date TEXT NOT NULL,
      youtube_url TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 1,
      is_subscribed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY NOT NULL,
      youtube_id TEXT NOT NULL UNIQUE,
      channel_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      thumbnail_url TEXT NOT NULL,
      duration TEXT NOT NULL,
      views_count INTEGER NOT NULL DEFAULT 0,
      likes_count INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL,
      published_timestamp INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL,
      is_liked INTEGER NOT NULL DEFAULT 0,
      is_disliked INTEGER NOT NULL DEFAULT 0,
      is_saved INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_handle TEXT NOT NULL,
      author_avatar TEXT NOT NULL,
      content TEXT NOT NULL,
      likes_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS watch_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL UNIQUE,
      watched_at TEXT NOT NULL,
      watched_timestamp INTEGER NOT NULL,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS search_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query TEXT NOT NULL UNIQUE,
      searched_at TEXT NOT NULL,
      searched_timestamp INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      display_name TEXT NOT NULL,
      handle TEXT NOT NULL,
      email TEXT NOT NULL,
      bio TEXT NOT NULL,
      avatar_initial TEXT NOT NULL,
      membership TEXT NOT NULL,
      joined_date TEXT NOT NULL
    );
  `);

  const existingChannels = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM channels'
  );

  if (!existingChannels || existingChannels.count === 0) {
    await db.withTransactionAsync(async () => {
      for (const ch of SEED_CHANNELS) {
        await db.runAsync(
          `INSERT OR IGNORE INTO channels
            (id, name, handle, avatar_url, banner_color, banner_accent, subscribers_count, total_views, description, country, joined_date, youtube_url, is_verified, is_subscribed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ch.id,
            ch.name,
            ch.handle,
            ch.avatar_url,
            ch.banner_color,
            ch.banner_accent,
            ch.subscribers_count,
            ch.total_views,
            ch.description,
            ch.country,
            ch.joined_date,
            ch.youtube_url,
            ch.is_verified,
            ch.is_subscribed,
          ]
        );
      }

      for (const vid of SEED_VIDEOS) {
        await db.runAsync(
          `INSERT OR IGNORE INTO videos
            (id, youtube_id, channel_id, title, description, thumbnail_url, duration, views_count, likes_count, published_at, published_timestamp, category, is_liked, is_disliked, is_saved)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            vid.id,
            vid.youtube_id,
            vid.channel_id,
            vid.title,
            vid.description,
            vid.thumbnail_url,
            vid.duration,
            vid.views_count,
            vid.likes_count,
            vid.published_at,
            vid.published_timestamp,
            vid.category,
            vid.is_liked,
            vid.is_disliked,
            vid.is_saved,
          ]
        );
      }

      for (const comment of SEED_COMMENTS) {
        await db.runAsync(
          `INSERT INTO comments
            (video_id, author_name, author_handle, author_avatar, content, likes_count, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            comment.video_id,
            comment.author_name,
            comment.author_handle,
            comment.author_avatar,
            comment.content,
            comment.likes_count,
            comment.created_at,
          ]
        );
      }

      await db.runAsync(
        `INSERT OR IGNORE INTO user_profile
          (id, display_name, handle, email, bio, avatar_initial, membership, joined_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          DEFAULT_USER_PROFILE.id,
          DEFAULT_USER_PROFILE.display_name,
          DEFAULT_USER_PROFILE.handle,
          DEFAULT_USER_PROFILE.email,
          DEFAULT_USER_PROFILE.bio,
          DEFAULT_USER_PROFILE.avatar_initial,
          DEFAULT_USER_PROFILE.membership,
          DEFAULT_USER_PROFILE.joined_date,
        ]
      );

      // Seed 2 initial watch history items so Profile looks lively immediately
      const now = Date.now();
      await db.runAsync(
        `INSERT OR IGNORE INTO watch_history (video_id, watched_at, watched_timestamp)
         VALUES (?, ?, ?)`,
        ['vid_mb_1', 'Hôm nay', now - 1000 * 60 * 30]
      );
      await db.runAsync(
        `INSERT OR IGNORE INTO watch_history (video_id, watched_at, watched_timestamp)
         VALUES (?, ?, ?)`,
        ['vid_lol_1', 'Hôm qua', now - 1000 * 60 * 60 * 18]
      );
    });
  }
}

export async function initDatabase(): Promise<void> {
  if (dbInstance) return;
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await createSchemaAndSeed(db);
      dbInstance = db;
      return db;
    })();
  }
  await initPromise;
}

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    await initDatabase();
  }
  return dbInstance!;
}

export async function getAllChannels(): Promise<Channel[]> {
  const db = await getDb();
  return db.getAllAsync<Channel>(
    'SELECT * FROM channels ORDER BY is_subscribed DESC, name ASC'
  );
}

export async function getSubscribedChannels(): Promise<Channel[]> {
  const db = await getDb();
  return db.getAllAsync<Channel>(
    'SELECT * FROM channels WHERE is_subscribed = 1 ORDER BY name ASC'
  );
}

export async function getChannelById(channelId: string): Promise<Channel | null> {
  const db = await getDb();
  return db.getFirstAsync<Channel>('SELECT * FROM channels WHERE id = ?', [
    channelId,
  ]);
}

export async function toggleSubscribeChannel(channelId: string): Promise<boolean> {
  const db = await getDb();
  const channel = await getChannelById(channelId);
  if (!channel) return false;
  const nextVal = channel.is_subscribed ? 0 : 1;
  await db.runAsync('UPDATE channels SET is_subscribed = ? WHERE id = ?', [
    nextVal,
    channelId,
  ]);
  return nextVal === 1;
}

export async function getFeedVideos(filter?: {
  channelId?: string;
  category?: string;
}): Promise<VideoWithChannel[]> {
  const db = await getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (filter?.channelId) {
    conditions.push('v.channel_id = ?');
    params.push(filter.channelId);
  }
  if (filter?.category) {
    conditions.push('v.category = ?');
    params.push(filter.category);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.getAllAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN} ${whereClause} ORDER BY v.published_timestamp DESC`,
    params
  );
}

export async function getVideosByChannel(
  channelId: string,
  sortBy: 'latest' | 'popular' = 'latest'
): Promise<VideoWithChannel[]> {
  const db = await getDb();
  const orderBy =
    sortBy === 'popular'
      ? 'v.views_count DESC'
      : 'v.published_timestamp DESC';
  return db.getAllAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN} WHERE v.channel_id = ? ORDER BY ${orderBy}`,
    [channelId]
  );
}

export async function getVideoById(
  videoId: string
): Promise<VideoWithChannel | null> {
  const db = await getDb();
  return db.getFirstAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN} WHERE v.id = ?`,
    [videoId]
  );
}

export async function getRelatedVideos(
  videoId: string,
  channelId: string
): Promise<VideoWithChannel[]> {
  const db = await getDb();
  return db.getAllAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN}
     WHERE v.id != ?
     ORDER BY (CASE WHEN v.channel_id = ? THEN 0 ELSE 1 END), v.views_count DESC
     LIMIT 10`,
    [videoId, channelId]
  );
}

export async function toggleLikeVideo(videoId: string): Promise<void> {
  const db = await getDb();
  const video = await db.getFirstAsync<{
    is_liked: number;
    likes_count: number;
  }>('SELECT is_liked, likes_count FROM videos WHERE id = ?', [videoId]);
  if (!video) return;

  if (video.is_liked) {
    await db.runAsync(
      'UPDATE videos SET is_liked = 0, likes_count = MAX(0, likes_count - 1) WHERE id = ?',
      [videoId]
    );
  } else {
    await db.runAsync(
      'UPDATE videos SET is_liked = 1, is_disliked = 0, likes_count = likes_count + 1 WHERE id = ?',
      [videoId]
    );
  }
}

export async function toggleDislikeVideo(videoId: string): Promise<void> {
  const db = await getDb();
  const video = await db.getFirstAsync<{
    is_liked: number;
    is_disliked: number;
  }>('SELECT is_liked, is_disliked FROM videos WHERE id = ?', [videoId]);
  if (!video) return;

  if (video.is_disliked) {
    await db.runAsync('UPDATE videos SET is_disliked = 0 WHERE id = ?', [
      videoId,
    ]);
  } else {
    const likesAdjust = video.is_liked ? 1 : 0;
    await db.runAsync(
      'UPDATE videos SET is_disliked = 1, is_liked = 0, likes_count = MAX(0, likes_count - ?) WHERE id = ?',
      [likesAdjust, videoId]
    );
  }
}

export async function toggleSaveVideo(videoId: string): Promise<boolean> {
  const db = await getDb();
  const video = await db.getFirstAsync<{ is_saved: number }>(
    'SELECT is_saved FROM videos WHERE id = ?',
    [videoId]
  );
  if (!video) return false;
  const nextVal = video.is_saved ? 0 : 1;
  await db.runAsync('UPDATE videos SET is_saved = ? WHERE id = ?', [
    nextVal,
    videoId,
  ]);
  return nextVal === 1;
}

export async function recordWatchHistory(videoId: string): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  const label = formatCurrentTimeLabel();
  await db.runAsync(
    `INSERT INTO watch_history (video_id, watched_at, watched_timestamp)
     VALUES (?, ?, ?)
     ON CONFLICT(video_id) DO UPDATE SET
       watched_at = excluded.watched_at,
       watched_timestamp = excluded.watched_timestamp`,
    [videoId, label, now]
  );
  await db.runAsync(
    'UPDATE videos SET views_count = views_count + 1 WHERE id = ?',
    [videoId]
  );
}

export async function getWatchHistory(): Promise<WatchHistoryItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<
    VideoWithChannel & { watched_at: string }
  >(
    `SELECT
      v.id,
      v.youtube_id,
      v.channel_id,
      v.title,
      v.description,
      v.thumbnail_url,
      v.duration,
      v.views_count,
      v.likes_count,
      v.published_at,
      v.published_timestamp,
      v.category,
      v.is_liked,
      v.is_disliked,
      v.is_saved,
      c.name AS channel_name,
      c.handle AS channel_handle,
      c.avatar_url AS channel_avatar,
      c.subscribers_count AS channel_subscribers,
      c.is_verified AS channel_is_verified,
      c.is_subscribed AS channel_is_subscribed,
      wh.watched_at
     FROM watch_history wh
     INNER JOIN videos v ON wh.video_id = v.id
     INNER JOIN channels c ON v.channel_id = c.id
     ORDER BY wh.watched_timestamp DESC`
  );
  return rows.map((row) => ({
    video_id: row.id,
    watched_at: row.watched_at,
    video: row,
  }));
}

export async function clearWatchHistory(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM watch_history');
}

export async function getLikedVideos(): Promise<VideoWithChannel[]> {
  const db = await getDb();
  return db.getAllAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN} WHERE v.is_liked = 1 ORDER BY v.published_timestamp DESC`
  );
}

export async function getSavedVideos(): Promise<VideoWithChannel[]> {
  const db = await getDb();
  return db.getAllAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN} WHERE v.is_saved = 1 ORDER BY v.published_timestamp DESC`
  );
}

export async function searchVideos(query: string): Promise<VideoWithChannel[]> {
  const db = await getDb();
  const trimmed = query.trim();
  if (!trimmed) return [];
  const pattern = `%${trimmed}%`;
  return db.getAllAsync<VideoWithChannel>(
    `${VIDEO_SELECT_JOIN}
     WHERE v.title LIKE ? OR v.description LIKE ? OR v.category LIKE ? OR c.name LIKE ? OR c.handle LIKE ?
     ORDER BY v.views_count DESC`,
    [pattern, pattern, pattern, pattern, pattern]
  );
}

export async function searchChannels(query: string): Promise<Channel[]> {
  const db = await getDb();
  const trimmed = query.trim();
  if (!trimmed) return [];
  const pattern = `%${trimmed}%`;
  return db.getAllAsync<Channel>(
    `SELECT * FROM channels
     WHERE name LIKE ? OR handle LIKE ? OR description LIKE ?
     ORDER BY is_subscribed DESC, name ASC`,
    [pattern, pattern, pattern]
  );
}

export async function getSearchHistory(): Promise<SearchHistoryItem[]> {
  const db = await getDb();
  return db.getAllAsync<SearchHistoryItem>(
    'SELECT id, query, searched_at FROM search_history ORDER BY searched_timestamp DESC LIMIT 15'
  );
}

export async function addSearchHistory(query: string): Promise<void> {
  const db = await getDb();
  const trimmed = query.trim();
  if (!trimmed) return;
  const now = Date.now();
  const label = formatCurrentTimeLabel();
  await db.runAsync(
    `INSERT INTO search_history (query, searched_at, searched_timestamp)
     VALUES (?, ?, ?)
     ON CONFLICT(query) DO UPDATE SET
       searched_at = excluded.searched_at,
       searched_timestamp = excluded.searched_timestamp`,
    [trimmed, label, now]
  );
}

export async function deleteSearchHistoryItem(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM search_history WHERE id = ?', [id]);
}

export async function clearSearchHistory(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM search_history');
}

export async function getCommentsByVideo(videoId: string): Promise<Comment[]> {
  const db = await getDb();
  return db.getAllAsync<Comment>(
    'SELECT * FROM comments WHERE video_id = ? ORDER BY id DESC',
    [videoId]
  );
}

export async function addComment(
  videoId: string,
  content: string
): Promise<Comment> {
  const db = await getDb();
  const profile = await getUserProfile();
  const trimmed = content.trim();
  const createdAt = 'Vừa xong';
  const result = await db.runAsync(
    `INSERT INTO comments (video_id, author_name, author_handle, author_avatar, content, likes_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      videoId,
      profile.display_name,
      profile.handle,
      profile.avatar_initial,
      trimmed,
      0,
      createdAt,
    ]
  );

  return {
    id: result.lastInsertRowId,
    video_id: videoId,
    author_name: profile.display_name,
    author_handle: profile.handle,
    author_avatar: profile.avatar_initial,
    content: trimmed,
    likes_count: 0,
    created_at: createdAt,
  };
}

export async function getUserProfile(): Promise<UserProfile> {
  const db = await getDb();
  const profile = await db.getFirstAsync<UserProfile>(
    'SELECT * FROM user_profile WHERE id = 1'
  );
  return profile ?? DEFAULT_USER_PROFILE;
}

export async function updateUserProfile(updates: {
  display_name: string;
  handle: string;
  email: string;
  bio: string;
}): Promise<UserProfile> {
  const db = await getDb();
  const name = updates.display_name.trim() || DEFAULT_USER_PROFILE.display_name;
  const words = name.split(/\s+/).filter(Boolean);
  const initial =
    words.length >= 2
      ? `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  const handle = updates.handle.trim().startsWith('@')
    ? updates.handle.trim()
    : `@${updates.handle.trim()}`;

  await db.runAsync(
    `UPDATE user_profile
     SET display_name = ?, handle = ?, email = ?, bio = ?, avatar_initial = ?
     WHERE id = 1`,
    [name, handle, updates.email.trim(), updates.bio.trim(), initial]
  );
  return getUserProfile();
}

export async function getUserStats(): Promise<UserStats> {
  const db = await getDb();
  const watched = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM watch_history'
  );
  const liked = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM videos WHERE is_liked = 1'
  );
  const saved = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM videos WHERE is_saved = 1'
  );
  const subscribed = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM channels WHERE is_subscribed = 1'
  );
  const comments = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM comments'
  );

  return {
    watchedCount: watched?.c ?? 0,
    likedCount: liked?.c ?? 0,
    savedCount: saved?.c ?? 0,
    subscribedCount: subscribed?.c ?? 0,
    commentsCount: comments?.c ?? 0,
  };
}
