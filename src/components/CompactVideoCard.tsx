import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { VideoWithChannel } from '../types/models';
import { formatViews } from '../utils/format';

interface CompactVideoCardProps {
  video: VideoWithChannel;
  subtitleExtra?: string;
  onPress?: () => void;
}

export function CompactVideoCard({
  video,
  subtitleExtra,
  onPress,
}: CompactVideoCardProps) {
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push({ pathname: '/watch/[id]', params: { id: video.id } });
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      <View style={styles.thumbWrapper}>
        <Image
          source={{ uri: video.thumbnail_url }}
          style={styles.thumb}
          resizeMode="cover"
        />
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>{video.duration}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {video.title}
        </Text>
        <View style={styles.channelRow}>
          <Text style={styles.channelName} numberOfLines={1}>
            {video.channel_name}
          </Text>
          {video.channel_is_verified === 1 && (
            <Ionicons
              name="checkmark-circle"
              size={12}
              color={COLORS.textSecondary}
              style={{ marginLeft: 3 }}
            />
          )}
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {formatViews(video.views_count)} · {video.published_at}
        </Text>
        {subtitleExtra ? (
          <Text style={styles.extra} numberOfLines={1}>
            {subtitleExtra}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  pressed: {
    backgroundColor: COLORS.surface,
  },
  thumbWrapper: {
    width: 152,
    aspectRatio: 16 / 9,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: '#111111',
    position: 'relative',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  durationBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: COLORS.overlayDark,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingVertical: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 19,
    marginBottom: 4,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  channelName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  extra: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 3,
  },
});
