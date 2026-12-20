export interface Channel {
  id: string;
  name: string;
  handle: string;
  avatar_url: string;
  banner_color: string;
  banner_accent: string;
  subscribers_count: string;
  total_views: string;
  description: string;
  country: string;
  joined_date: string;
  youtube_url: string;
  is_verified: number; // 0 or 1
  is_subscribed: number; // 0 or 1
}

export interface Video {
  id: string;
  youtube_id: string;
  channel_id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  duration: string;
  views_count: number;
  likes_count: number;
  published_at: string;
  published_timestamp: number;
  category: string;
  is_liked: number; // 0 or 1
  is_disliked: number; // 0 or 1
  is_saved: number; // 0 or 1
}

export interface VideoWithChannel extends Video {
  channel_name: string;
  channel_handle: string;
  channel_avatar: string;
  channel_subscribers: string;
  channel_is_verified: number;
  channel_is_subscribed: number;
}

export interface Comment {
  id: number;
  video_id: string;
  author_name: string;
  author_handle: string;
  author_avatar: string;
  content: string;
  likes_count: number;
  created_at: string;
}

export interface WatchHistoryItem {
  video_id: string;
  watched_at: string;
  video: VideoWithChannel;
}

export interface SearchHistoryItem {
  id: number;
  query: string;
  searched_at: string;
}

export interface UserProfile {
  id: number;
  display_name: string;
  handle: string;
  email: string;
  bio: string;
  avatar_initial: string;
  membership: string;
  joined_date: string;
}

export interface UserStats {
  watchedCount: number;
  likedCount: number;
  savedCount: number;
  subscribedCount: number;
  commentsCount: number;
}
