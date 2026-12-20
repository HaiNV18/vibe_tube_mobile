import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { VideoWithChannel } from '../types/models';
import { formatViews } from '../utils/format';

interface VideoCardProps {
  video: VideoWithChannel;
  onToggleSave?: (videoId: string) => void;
}

export function VideoCard({ video, onToggleSave }: VideoCardProps) {
  const handleOpenVideo = () => {
    router.push({ pathname: '/watch/[id]', params: { id: video.id } });
  };

  const handleOpenChannel = () => {
    router.push({ pathname: '/channel/[id]', params: { id: video.channel_id } });
  };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={handleOpenVideo}
        style={({ pressed }) => [
          styles.thumbnailWrapper,
          pressed && styles.pressed,
        ]}
      >
        <Image
          source={{ uri: video.thumbnail_url }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>{video.duration}</Text>
        </View>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{video.category}</Text>
        </View>
      </Pressable>

      <View style={styles.infoRow}>
        <Pressable onPress={handleOpenChannel} hitSlop={6}>
          <Image
            source={{ uri: video.channel_avatar }}
            style={styles.avatar}
          />
        </Pressable>

        <Pressable onPress={handleOpenVideo} style={styles.metaContainer}>
          <Text style={styles.title} numberOfLines={2}>
            {video.title}
          </Text>
          <View style={styles.channelLine}>
            <Text style={styles.channelName} numberOfLines={1}>
              {video.channel_name}
            </Text>
            {video.channel_is_verified === 1 && (
              <Ionicons
                name="checkmark-circle"
                size={13}
                color={COLORS.textSecondary}
                style={styles.verifiedIcon}
              />
            )}
            <Text style={styles.dot}> · </Text>
            <Text style={styles.metaText} numberOfLines={1}>
              {formatViews(video.views_count)} · {video.published_at}
            </Text>
          </View>
        </Pressable>

        {onToggleSave && (
          <Pressable
            onPress={() => onToggleSave(video.id)}
            hitSlop={10}
            style={styles.saveButton}
            accessibilityLabel={video.is_saved ? 'Bỏ lưu video' : 'Lưu video'}
          >
            <Ionicons
              name={video.is_saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={video.is_saved ? COLORS.primary : COLORS.textSecondary}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.background,
    marginBottom: SPACING.xl,
  },
  thumbnailWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#111111',
    position: 'relative',
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.92,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  durationBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: COLORS.overlayDark,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  durationText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  categoryBadge: {
    position: 'absolute',
    left: 10,
    top: 10,
    backgroundColor: 'rgba(255, 0, 0, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  categoryBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 20,
    marginBottom: 4,
  },
  channelLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  channelName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  verifiedIcon: {
    marginLeft: 3,
  },
  dot: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  saveButton: {
    padding: 4,
    marginTop: 2,
  },
});
