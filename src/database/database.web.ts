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
  Video,
  VideoWithChannel,
  WatchHistoryItem,
} from '../types/models';
import { formatCurrentTimeLabel } from '../utils/format';

// Web fallback storage implementing the exact same async repository contract
// as SQLite (database.ts), ensuring Expo Web preview works without SharedArrayBuffer COOP/COEP headers.
const STORAGE_KEY = 'vibetube_sqlite_web_v1';

interface WebDbState {
  channels: Channel[];
  videos: Video[];
  comments: Comment[];
  watchHistory: { video_id: string; watched_at: string; watched_timestamp: number }[];
  searchHistory: { id: number; query: string; searched_at: string; searched_timestamp: number }[];
  profile: UserProfile;
  nextCommentId: number;
  nextSearchId: number;
}

let state: WebDbState | null = null;

function createInitialState(): WebDbState {
  const now = Date.now();
  return {
    channels: SEED_CHANNELS.map((c) => ({ ...c })),
    videos: SEED_VIDEOS.map((v) => ({ ...v })),
    comments: SEED_COMMENTS.map((c, idx) => ({ ...c, id: idx + 1 })),
    watchHistory: [
      { video_id: 'vid_mb_1', watched_at: 'Hôm nay', watched_timestamp: now - 1000 * 60 * 30 },
      { video_id: 'vid_lol_1', watched_at: 'Hôm qua', watched_timestamp: now - 1000 * 60 * 60 * 18 },
    ],
    searchHistory: [],
    profile: { ...DEFAULT_USER_PROFILE },
    nextCommentId: SEED_COMMENTS.length + 1,
    nextSearchId: 1,
  };
}

function loadState(): WebDbState {
  if (state) return state;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = JSON.parse(raw) as WebDbState;
        return state;
      }
    }
  } catch {
    // ignore storage errors
  }
  state = createInitialState();
  saveState();
  return state;
}

function saveState(): void {
  if (!state) return;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

function attachChannel(video: Video, db: WebDbState): VideoWithChannel {
  const ch = db.channels.find((c) => c.id === video.channel_id)!;
  return {
    ...video,
    channel_name: ch.name,
    channel_handle: ch.handle,
    channel_avatar: ch.avatar_url,
    channel_subscribers: ch.subscribers_count,
    channel_is_verified: ch.is_verified,
    channel_is_subscribed: ch.is_subscribed,
  };
}

export async function initDatabase(): Promise<void> {
  loadState();
}

export async function getAllChannels(): Promise<Channel[]> {
  const db = loadState();
  return [...db.channels].sort((a, b) =>
    b.is_subscribed !== a.is_subscribed
      ? b.is_subscribed - a.is_subscribed
      : a.name.localeCompare(b.name)
  );
}

export async function getSubscribedChannels(): Promise<Channel[]> {
  const db = loadState();
  return db.channels
    .filter((c) => c.is_subscribed === 1)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getChannelById(channelId: string): Promise<Channel | null> {
  const db = loadState();
  return db.channels.find((c) => c.id === channelId) ?? null;
}

export async function toggleSubscribeChannel(channelId: string): Promise<boolean> {
  const db = loadState();
  const ch = db.channels.find((c) => c.id === channelId);
  if (!ch) return false;
  ch.is_subscribed = ch.is_subscribed ? 0 : 1;
  saveState();
  return ch.is_subscribed === 1;
}

export async function getFeedVideos(filter?: {
  channelId?: string;
  category?: string;
}): Promise<VideoWithChannel[]> {
  const db = loadState();
  return db.videos
    .filter((v) => {
      if (filter?.channelId && v.channel_id !== filter.channelId) return false;
      if (filter?.category && v.category !== filter.category) return false;
      return true;
    })
    .sort((a, b) => b.published_timestamp - a.published_timestamp)
    .map((v) => attachChannel(v, db));
}

export async function getVideosByChannel(
  channelId: string,
  sortBy: 'latest' | 'popular' = 'latest'
): Promise<VideoWithChannel[]> {
  const db = loadState();
  return db.videos
    .filter((v) => v.channel_id === channelId)
    .sort((a, b) =>
      sortBy === 'popular'
        ? b.views_count - a.views_count
        : b.published_timestamp - a.published_timestamp
    )
    .map((v) => attachChannel(v, db));
}

export async function getVideoById(
  videoId: string
): Promise<VideoWithChannel | null> {
  const db = loadState();
  const video = db.videos.find((v) => v.id === videoId);
  return video ? attachChannel(video, db) : null;
}

export async function getRelatedVideos(
  videoId: string,
  channelId: string
): Promise<VideoWithChannel[]> {
  const db = loadState();
  return db.videos
    .filter((v) => v.id !== videoId)
    .sort((a, b) => {
      const aSame = a.channel_id === channelId ? 0 : 1;
      const bSame = b.channel_id === channelId ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      return b.views_count - a.views_count;
    })
    .slice(0, 10)
    .map((v) => attachChannel(v, db));
}

export async function toggleLikeVideo(videoId: string): Promise<void> {
  const db = loadState();
  const video = db.videos.find((v) => v.id === videoId);
  if (!video) return;
  if (video.is_liked) {
    video.is_liked = 0;
    video.likes_count = Math.max(0, video.likes_count - 1);
  } else {
    video.is_liked = 1;
    video.is_disliked = 0;
    video.likes_count += 1;
  }
  saveState();
}

export async function toggleDislikeVideo(videoId: string): Promise<void> {
  const db = loadState();
  const video = db.videos.find((v) => v.id === videoId);
  if (!video) return;
  if (video.is_disliked) {
    video.is_disliked = 0;
  } else {
    if (video.is_liked) {
      video.likes_count = Math.max(0, video.likes_count - 1);
    }
    video.is_liked = 0;
    video.is_disliked = 1;
  }
  saveState();
}

export async function toggleSaveVideo(videoId: string): Promise<boolean> {
  const db = loadState();
  const video = db.videos.find((v) => v.id === videoId);
  if (!video) return false;
  video.is_saved = video.is_saved ? 0 : 1;
  saveState();
  return video.is_saved === 1;
}

export async function recordWatchHistory(videoId: string): Promise<void> {
  const db = loadState();
  const video = db.videos.find((v) => v.id === videoId);
  if (!video) return;
  video.views_count += 1;
  const now = Date.now();
  const label = formatCurrentTimeLabel();
  db.watchHistory = db.watchHistory.filter((item) => item.video_id !== videoId);
  db.watchHistory.unshift({
    video_id: videoId,
    watched_at: label,
    watched_timestamp: now,
  });
  saveState();
}

export async function getWatchHistory(): Promise<WatchHistoryItem[]> {
  const db = loadState();
  return [...db.watchHistory]
    .sort((a, b) => b.watched_timestamp - a.watched_timestamp)
    .map((item) => {
      const video = db.videos.find((v) => v.id === item.video_id);
      if (!video) return null;
      return {
        video_id: item.video_id,
        watched_at: item.watched_at,
        video: attachChannel(video, db),
      };
    })
    .filter((x): x is WatchHistoryItem => x !== null);
}

export async function clearWatchHistory(): Promise<void> {
  const db = loadState();
  db.watchHistory = [];
  saveState();
}

export async function getLikedVideos(): Promise<VideoWithChannel[]> {
  const db = loadState();
  return db.videos
    .filter((v) => v.is_liked === 1)
    .sort((a, b) => b.published_timestamp - a.published_timestamp)
    .map((v) => attachChannel(v, db));
}

export async function getSavedVideos(): Promise<VideoWithChannel[]> {
  const db = loadState();
  return db.videos
    .filter((v) => v.is_saved === 1)
    .sort((a, b) => b.published_timestamp - a.published_timestamp)
    .map((v) => attachChannel(v, db));
}

export async function searchVideos(query: string): Promise<VideoWithChannel[]> {
  const db = loadState();
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return db.videos
    .map((v) => attachChannel(v, db))
    .filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.channel_name.toLowerCase().includes(q) ||
        v.channel_handle.toLowerCase().includes(q)
    )
    .sort((a, b) => b.views_count - a.views_count);
}

export async function searchChannels(query: string): Promise<Channel[]> {
  const db = loadState();
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return db.channels.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.handle.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
  );
}

export async function getSearchHistory(): Promise<SearchHistoryItem[]> {
  const db = loadState();
  return [...db.searchHistory]
    .sort((a, b) => b.searched_timestamp - a.searched_timestamp)
    .slice(0, 15)
    .map(({ id, query, searched_at }) => ({ id, query, searched_at }));
}

export async function addSearchHistory(query: string): Promise<void> {
  const db = loadState();
  const trimmed = query.trim();
  if (!trimmed) return;
  db.searchHistory = db.searchHistory.filter(
    (item) => item.query.toLowerCase() !== trimmed.toLowerCase()
  );
  db.searchHistory.unshift({
    id: db.nextSearchId++,
    query: trimmed,
    searched_at: formatCurrentTimeLabel(),
    searched_timestamp: Date.now(),
  });
  saveState();
}

export async function deleteSearchHistoryItem(id: number): Promise<void> {
  const db = loadState();
  db.searchHistory = db.searchHistory.filter((item) => item.id !== id);
  saveState();
}

export async function clearSearchHistory(): Promise<void> {
  const db = loadState();
  db.searchHistory = [];
  saveState();
}

export async function getCommentsByVideo(videoId: string): Promise<Comment[]> {
  const db = loadState();
  return db.comments
    .filter((c) => c.video_id === videoId)
    .sort((a, b) => b.id - a.id);
}

export async function addComment(
  videoId: string,
  content: string
): Promise<Comment> {
  const db = loadState();
  const comment: Comment = {
    id: db.nextCommentId++,
    video_id: videoId,
    author_name: db.profile.display_name,
    author_handle: db.profile.handle,
    author_avatar: db.profile.avatar_initial,
    content: content.trim(),
    likes_count: 0,
    created_at: 'Vừa xong',
  };
  db.comments.unshift(comment);
  saveState();
  return comment;
}

export async function getUserProfile(): Promise<UserProfile> {
  return { ...loadState().profile };
}

export async function updateUserProfile(updates: {
  display_name: string;
  handle: string;
  email: string;
  bio: string;
}): Promise<UserProfile> {
  const db = loadState();
  const name = updates.display_name.trim() || DEFAULT_USER_PROFILE.display_name;
  const words = name.split(/\s+/).filter(Boolean);
  const initial =
    words.length >= 2
      ? `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  const handle = updates.handle.trim().startsWith('@')
    ? updates.handle.trim()
    : `@${updates.handle.trim()}`;

  db.profile = {
    ...db.profile,
    display_name: name,
    handle,
    email: updates.email.trim(),
    bio: updates.bio.trim(),
    avatar_initial: initial,
  };
  saveState();
  return { ...db.profile };
}

export async function getUserStats(): Promise<UserStats> {
  const db = loadState();
  return {
    watchedCount: db.watchHistory.length,
    likedCount: db.videos.filter((v) => v.is_liked === 1).length,
    savedCount: db.videos.filter((v) => v.is_saved === 1).length,
    subscribedCount: db.channels.filter((c) => c.is_subscribed === 1).length,
    commentsCount: db.comments.length,
  };
}
