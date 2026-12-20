import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompactVideoCard } from '../../components/CompactVideoCard';
import { VibeTubeLogo } from '../../components/VibeTubeLogo';
import { YouTubePlayer } from '../../components/YouTubePlayer';
import { useDatabase } from '../../context/DatabaseContext';
import {
  addComment,
  getCommentsByVideo,
  getRelatedVideos,
  getUserProfile,
  getVideoById,
  recordWatchHistory,
  toggleDislikeVideo,
  toggleLikeVideo,
  toggleSaveVideo,
  toggleSubscribeChannel,
} from '../../database/database';
import { COLORS, RADIUS, SPACING } from '../../theme/colors';
import { Comment, UserProfile, VideoWithChannel } from '../../types/models';
import {
  formatCount,
  formatViews,
  getYoutubeWatchUrl,
} from '../../utils/format';

export default function WatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { revision, notifyChange } = useDatabase();

  const [video, setVideo] = useState<VideoWithChannel | null>(null);
  const [related, setRelated] = useState<VideoWithChannel[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const recordedIdRef = useRef<string | null>(null);

  // Log watch history once per opened video
  useEffect(() => {
    if (!id || recordedIdRef.current === id) return;
    recordedIdRef.current = id;
    recordWatchHistory(id).then(() => {
      notifyChange();
    });
  }, [id, notifyChange]);

  useEffect(() => {
    let cancelled = false;
    if (!id) return;

    (async () => {
      const vid = await getVideoById(id);
      if (cancelled) return;
      if (!vid) {
        setVideo(null);
        setLoading(false);
        return;
      }

      const [rel, cmts, prof] = await Promise.all([
        getRelatedVideos(vid.id, vid.channel_id),
        getCommentsByVideo(vid.id),
        getUserProfile(),
      ]);
      if (cancelled) return;

      setVideo(vid);
      setRelated(rel);
      setComments(cmts);
      setProfile(prof);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [id, revision]);

  const handleLike = async () => {
    if (!video) return;
    await toggleLikeVideo(video.id);
    notifyChange();
  };

  const handleDislike = async () => {
    if (!video) return;
    await toggleDislikeVideo(video.id);
    notifyChange();
  };

  const handleSave = async () => {
    if (!video) return;
    await toggleSaveVideo(video.id);
    notifyChange();
  };

  const handleSubscribe = async () => {
    if (!video) return;
    await toggleSubscribeChannel(video.channel_id);
    notifyChange();
  };

  const handleShare = async () => {
    if (!video) return;
    try {
      await Share.share({
        message: `${video.title} - ${video.channel_name}\n${getYoutubeWatchUrl(video.youtube_id)}`,
      });
    } catch {
      // user cancelled share
    }
  };

  const handleOpenYouTube = () => {
    if (!video) return;
    Linking.openURL(getYoutubeWatchUrl(video.youtube_id));
  };

  const handlePostComment = async () => {
    if (!video || !commentText.trim()) return;
    await addComment(video.id, commentText);
    setCommentText('');
    notifyChange();
  };

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!video) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Ionicons name="alert-circle-outline" size={44} color={COLORS.primary} />
        <Text style={styles.notFoundTitle}>Không tìm thấy video</Text>
        <Pressable onPress={() => router.back()} style={styles.backFallbackBtn}>
          <Text style={styles.backFallbackText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const isSubscribed = video.channel_is_subscribed === 1;
  const isLiked = video.is_liked === 1;
  const isDisliked = video.is_disliked === 1;
  const isSaved = video.is_saved === 1;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <VibeTubeLogo compact />
        <Pressable onPress={handleOpenYouTube} style={styles.ytShortcut}>
          <Ionicons name="logo-youtube" size={18} color={COLORS.primary} />
          <Text style={styles.ytShortcutText}>YouTube</Text>
        </Pressable>
      </View>

      {/* Sticky 16:9 YouTube Player */}
      <YouTubePlayer youtubeId={video.youtube_id} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        {/* Title & Expandable Description */}
        <View style={styles.detailsSection}>
          <Text style={styles.title}>{video.title}</Text>
          <Pressable
            onPress={() => setDescExpanded((prev) => !prev)}
            style={styles.metaLine}
          >
            <Text style={styles.metaText}>
              {formatViews(video.views_count)} · {video.published_at} ·{' '}
              <Text style={styles.categoryInline}>#{video.category}</Text>
            </Text>
            <Text style={styles.moreLink}>
              {descExpanded ? 'Thu gọn' : 'Xem thêm'}
            </Text>
          </Pressable>

          {descExpanded && (
            <View style={styles.descBox}>
              <Text style={styles.descText}>{video.description}</Text>
              <Text style={styles.descSource}>
                Nguồn tạm thời: YouTube ({getYoutubeWatchUrl(video.youtube_id)})
              </Text>
            </View>
          )}
        </View>

        {/* Action Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actionsRow}
        >
          <View style={styles.likeGroup}>
            <Pressable
              onPress={handleLike}
              style={[styles.likeBtn, isLiked && styles.pillActiveSoft]}
            >
              <Ionicons
                name={isLiked ? 'thumbs-up' : 'thumbs-up-outline'}
                size={18}
                color={isLiked ? COLORS.primary : COLORS.textPrimary}
              />
              <Text
                style={[styles.pillText, isLiked && styles.pillTextActive]}
              >
                {formatCount(video.likes_count)}
              </Text>
            </Pressable>
            <View style={styles.likeDivider} />
            <Pressable
              onPress={handleDislike}
              style={[styles.dislikeBtn, isDisliked && styles.pillActiveSoft]}
            >
              <Ionicons
                name={isDisliked ? 'thumbs-down' : 'thumbs-down-outline'}
                size={18}
                color={isDisliked ? COLORS.primary : COLORS.textPrimary}
              />
            </Pressable>
          </View>

          <Pressable onPress={handleShare} style={styles.actionPill}>
            <Ionicons
              name="share-social-outline"
              size={18}
              color={COLORS.textPrimary}
            />
            <Text style={styles.pillText}>Chia sẻ</Text>
          </Pressable>

          <Pressable
            onPress={handleSave}
            style={[styles.actionPill, isSaved && styles.pillActiveSoft]}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isSaved ? COLORS.primary : COLORS.textPrimary}
            />
            <Text style={[styles.pillText, isSaved && styles.pillTextActive]}>
              {isSaved ? 'Đã lưu' : 'Lưu'}
            </Text>
          </Pressable>

          <Pressable onPress={handleOpenYouTube} style={styles.actionPill}>
            <Ionicons name="open-outline" size={18} color={COLORS.primary} />
            <Text style={styles.pillText}>Mở gốc</Text>
          </Pressable>
        </ScrollView>

        {/* Channel Row */}
        <View style={styles.channelBar}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/channel/[id]',
                params: { id: video.channel_id },
              })
            }
            style={styles.channelLeft}
          >
            <Image
              source={{ uri: video.channel_avatar }}
              style={styles.channelAvatar}
            />
            <View style={{ flex: 1 }}>
              <View style={styles.channelNameRow}>
                <Text style={styles.channelName} numberOfLines={1}>
                  {video.channel_name}
                </Text>
                {video.channel_is_verified === 1 && (
                  <Ionicons
                    name="checkmark-circle"
                    size={15}
                    color={COLORS.primary}
                  />
                )}
              </View>
              <Text style={styles.channelSubs} numberOfLines={1}>
                {video.channel_subscribers}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleSubscribe}
            style={[
              styles.subBtn,
              isSubscribed ? styles.subBtnDone : styles.subBtnRed,
            ]}
          >
            <Text
              style={[
                styles.subBtnText,
                isSubscribed && styles.subBtnTextDone,
              ]}
            >
              {isSubscribed ? 'Đã đăng ký' : 'Đăng ký'}
            </Text>
          </Pressable>
        </View>

        {/* Comments Section (SQLite) */}
        <View style={styles.commentsCard}>
          <View style={styles.commentsHeader}>
            <Text style={styles.commentsTitle}>
              Bình luận{' '}
              <Text style={styles.commentsCount}>{comments.length}</Text>
            </Text>
          </View>

          <View style={styles.commentInputRow}>
            <View style={styles.commentUserAvatar}>
              <Text style={styles.commentUserInitial}>
                {profile?.avatar_initial ?? 'VT'}
              </Text>
            </View>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Viết bình luận công khai..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.commentInput}
              returnKeyType="send"
              onSubmitEditing={handlePostComment}
            />
            <Pressable
              onPress={handlePostComment}
              disabled={!commentText.trim()}
              style={[
                styles.sendBtn,
                !commentText.trim() && styles.sendBtnDisabled,
              ]}
            >
              <Ionicons name="send" size={16} color={COLORS.white} />
            </Pressable>
          </View>

          {comments.length === 0 ? (
            <Text style={styles.noComments}>
              Hãy là người đầu tiên bình luận cho video này!
            </Text>
          ) : (
            comments.map((c) => (
              <View key={c.id} style={styles.commentItem}>
                <View style={styles.commentAuthorBadge}>
                  <Text style={styles.commentAuthorInitial}>
                    {c.author_avatar}
                  </Text>
                </View>
                <View style={styles.commentBody}>
                  <Text style={styles.commentMeta}>
                    <Text style={styles.commentAuthor}>{c.author_name}</Text> ·{' '}
                    {c.created_at}
                  </Text>
                  <Text style={styles.commentText}>{c.content}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Up Next Related Videos */}
        <View style={styles.relatedSection}>
          <View style={styles.relatedHeader}>
            <View style={styles.redBar} />
            <Text style={styles.relatedTitle}>Video đề xuất tiếp theo</Text>
          </View>
          {related.map((item) => (
            <CompactVideoCard
              key={item.id}
              video={item}
              onPress={() =>
                router.replace({
                  pathname: '/watch/[id]',
                  params: { id: item.id },
                })
              }
            />
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  backFallbackBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  backFallbackText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ytShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
  },
  ytShortcutText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  detailsSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 24,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  categoryInline: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  moreLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  descBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  descText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  descSource: {
    marginTop: 8,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  actionsRow: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  likeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  likeDivider: {
    width: 1,
    height: 18,
    backgroundColor: COLORS.border,
  },
  dislikeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActiveSoft: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pillTextActive: {
    color: COLORS.primary,
  },
  channelBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  channelLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  channelAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  channelNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  channelName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  channelSubs: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  subBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  subBtnRed: {
    backgroundColor: COLORS.primary,
  },
  subBtnDone: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  subBtnTextDone: {
    color: COLORS.textPrimary,
  },
  commentsCard: {
    margin: SPACING.lg,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  commentsHeader: {
    marginBottom: SPACING.md,
  },
  commentsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  commentsCount: {
    color: COLORS.primary,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  commentUserAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentUserInitial: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  commentInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#CCCCCC',
  },
  noComments: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
  commentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  commentAuthorBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAuthorInitial: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  commentBody: {
    flex: 1,
  },
  commentMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  commentAuthor: {
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  commentText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  relatedSection: {
    paddingTop: SPACING.sm,
  },
  relatedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  redBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  relatedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
});
