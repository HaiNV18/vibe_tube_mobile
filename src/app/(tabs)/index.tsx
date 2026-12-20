import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VibeTubeLogo } from '../../components/VibeTubeLogo';
import { VideoCard } from '../../components/VideoCard';
import { useDatabase } from '../../context/DatabaseContext';
import {
  getAllChannels,
  getFeedVideos,
  getUserProfile,
  toggleSaveVideo,
} from '../../database/database';
import { COLORS, RADIUS, SPACING } from '../../theme/colors';
import { Channel, UserProfile, VideoWithChannel } from '../../types/models';

type FilterChip =
  | { key: string; label: string; type: 'all' }
  | { key: string; label: string; type: 'channel'; channelId: string }
  | { key: string; label: string; type: 'category'; category: string };

const FILTER_CHIPS: FilterChip[] = [
  { key: 'all', label: 'Tất cả', type: 'all' },
  { key: 'ch_mrbeast', label: 'MrBeast', type: 'channel', channelId: 'ch_mrbeast' },
  { key: 'ch_pewdiepie', label: 'PewDiePie', type: 'channel', channelId: 'ch_pewdiepie' },
  { key: 'ch_lolesports', label: 'LoL Esports', type: 'channel', channelId: 'ch_lolesports' },
  { key: 'cat_esports', label: 'Esports', type: 'category', category: 'Esports' },
  { key: 'cat_challenge', label: 'Thử thách', type: 'category', category: 'Thử thách' },
  { key: 'cat_tech', label: 'Công nghệ & Vlog', type: 'category', category: 'Công nghệ & Vlog' },
  { key: 'cat_ent', label: 'Giải trí', type: 'category', category: 'Giải trí' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { revision, notifyChange } = useDatabase();

  const [selectedFilter, setSelectedFilter] = useState<FilterChip>(FILTER_CHIPS[0]);
  const [videos, setVideos] = useState<VideoWithChannel[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHomeData = useCallback(async () => {
    const filterArg =
      selectedFilter.type === 'channel'
        ? { channelId: selectedFilter.channelId }
        : selectedFilter.type === 'category'
          ? { category: selectedFilter.category }
          : undefined;

    const [feedRows, channelRows, userRow] = await Promise.all([
      getFeedVideos(filterArg),
      getAllChannels(),
      getUserProfile(),
    ]);
    return { feedRows, channelRows, userRow };
  }, [selectedFilter]);

  useEffect(() => {
    let cancelled = false;
    fetchHomeData().then(({ feedRows, channelRows, userRow }) => {
      if (cancelled) return;
      setVideos(feedRows);
      setChannels(channelRows);
      setProfile(userRow);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchHomeData, revision]);

  const onRefresh = async () => {
    setRefreshing(true);
    const { feedRows, channelRows, userRow } = await fetchHomeData();
    setVideos(feedRows);
    setChannels(channelRows);
    setProfile(userRow);
    setRefreshing(false);
  };

  const handleToggleSave = async (videoId: string) => {
    await toggleSaveVideo(videoId);
    notifyChange();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <VibeTubeLogo />
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/(tabs)/search')}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            accessibilityLabel="Tìm kiếm video"
          >
            <Ionicons name="search" size={22} color={COLORS.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={styles.avatarChip}
            accessibilityLabel="Thông tin cá nhân"
          >
            <Text style={styles.avatarChipText}>
              {profile?.avatar_initial ?? 'VT'}
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={videos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <VideoCard video={item} onToggleSave={handleToggleSave} />
        )}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListHeaderComponent={
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {FILTER_CHIPS.map((chip) => {
                const active = chip.key === selectedFilter.key;
                return (
                  <Pressable
                    key={chip.key}
                    onPress={() => setSelectedFilter(chip)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.channelsStrip}>
              <View style={styles.stripHeader}>
                <Text style={styles.stripTitle}>Kênh nổi bật</Text>
                <Pressable onPress={() => router.push('/(tabs)/channels')}>
                  <Text style={styles.stripAction}>Xem tất cả</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.channelAvatarList}
              >
                {channels.map((ch) => (
                  <Pressable
                    key={ch.id}
                    onPress={() =>
                      router.push({
                        pathname: '/channel/[id]',
                        params: { id: ch.id },
                      })
                    }
                    style={styles.channelPill}
                  >
                    <View
                      style={[
                        styles.channelRing,
                        ch.is_subscribed === 1 && styles.channelRingSubscribed,
                      ]}
                    >
                      <Image
                        source={{ uri: ch.avatar_url }}
                        style={styles.channelPillAvatar}
                      />
                    </View>
                    <Text style={styles.channelPillName} numberOfLines={1}>
                      {ch.name}
                    </Text>
                    <Text style={styles.channelPillSub} numberOfLines={1}>
                      {ch.is_subscribed === 1 ? 'Đã đăng ký' : 'Khám phá'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons
              name="videocam-off-outline"
              size={44}
              color={COLORS.textMuted}
            />
            <Text style={styles.emptyText}>
              Chưa có video nào trong mục này
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: COLORS.surface,
  },
  avatarChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarChipText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  channelsStrip: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  stripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  stripTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  stripAction: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  channelAvatarList: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.lg,
  },
  channelPill: {
    alignItems: 'center',
    width: 78,
  },
  channelRing: {
    padding: 2.5,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: COLORS.border,
    marginBottom: 6,
  },
  channelRingSubscribed: {
    borderColor: COLORS.primary,
  },
  channelPillAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.surface,
  },
  channelPillName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  channelPillSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
