import React, { useCallback, useEffect, useState } from 'react';
import {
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
import { CompactVideoCard } from '../../components/CompactVideoCard';
import { useDatabase } from '../../context/DatabaseContext';
import {
  getAllChannels,
  getFeedVideos,
  toggleSubscribeChannel,
} from '../../database/database';
import { COLORS, RADIUS, SPACING } from '../../theme/colors';
import { Channel, VideoWithChannel } from '../../types/models';

export default function ChannelsScreen() {
  const insets = useSafeAreaInsets();
  const { revision, notifyChange } = useDatabase();

  const [tab, setTab] = useState<'all' | 'subscribed'>('all');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [videos, setVideos] = useState<VideoWithChannel[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    const [chRows, vidRows] = await Promise.all([
      getAllChannels(),
      getFeedVideos(),
    ]);
    return { chRows, vidRows };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchData().then(({ chRows, vidRows }) => {
      if (cancelled) return;
      setChannels(chRows);
      setVideos(vidRows);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchData, revision]);

  const onRefresh = async () => {
    setRefreshing(true);
    const { chRows, vidRows } = await fetchData();
    setChannels(chRows);
    setVideos(vidRows);
    setRefreshing(false);
  };

  const handleToggleSub = async (channelId: string) => {
    await toggleSubscribeChannel(channelId);
    notifyChange();
  };

  const visibleChannels =
    tab === 'subscribed'
      ? channels.filter((c) => c.is_subscribed === 1)
      : channels;

  const subscribedIds = new Set(
    channels.filter((c) => c.is_subscribed === 1).map((c) => c.id)
  );
  const subscribedFeed = videos
    .filter((v) => subscribedIds.has(v.channel_id))
    .slice(0, 6);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Kênh YouTube</Text>
          <Text style={styles.headerSub}>
            {subscribedIds.size} / {channels.length} kênh đang đăng ký
          </Text>
        </View>
        <View style={styles.redDotBadge}>
          <Ionicons name="tv-outline" size={18} color={COLORS.primary} />
        </View>
      </View>

      <View style={styles.segmentBar}>
        <Pressable
          onPress={() => setTab('all')}
          style={[styles.segmentBtn, tab === 'all' && styles.segmentBtnActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'all' && styles.segmentTextActive,
            ]}
          >
            Tất cả kênh ({channels.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('subscribed')}
          style={[
            styles.segmentBtn,
            tab === 'subscribed' && styles.segmentBtnActive,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'subscribed' && styles.segmentTextActive,
            ]}
          >
            Đã đăng ký ({subscribedIds.size})
          </Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {visibleChannels.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="notifications-off-outline"
              size={44}
              color={COLORS.textMuted}
            />
            <Text style={styles.emptyTitle}>Bạn chưa đăng ký kênh nào</Text>
            <Text style={styles.emptySub}>
              Nhấn Đăng ký ở các kênh yêu thích để theo dõi video mới nhất.
            </Text>
          </View>
        ) : (
          visibleChannels.map((ch) => {
            const videoCount = videos.filter((v) => v.channel_id === ch.id).length;
            const isSub = ch.is_subscribed === 1;
            return (
              <Pressable
                key={ch.id}
                onPress={() =>
                  router.push({
                    pathname: '/channel/[id]',
                    params: { id: ch.id },
                  })
                }
                style={({ pressed }) => [
                  styles.channelCard,
                  pressed && styles.channelCardPressed,
                ]}
              >
                <View
                  style={[
                    styles.bannerAccent,
                    { backgroundColor: ch.banner_color },
                  ]}
                >
                  <View
                    style={[
                      styles.bannerStripe,
                      { backgroundColor: ch.banner_accent },
                    ]}
                  />
                  <Text style={styles.bannerHandle}>{ch.handle}</Text>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Image
                      source={{ uri: ch.avatar_url }}
                      style={styles.avatar}
                    />
                    <View style={styles.channelMeta}>
                      <View style={styles.nameRow}>
                        <Text style={styles.channelName}>{ch.name}</Text>
                        {ch.is_verified === 1 && (
                          <Ionicons
                            name="checkmark-circle"
                            size={16}
                            color={COLORS.primary}
                          />
                        )}
                      </View>
                      <Text style={styles.subCount}>
                        {ch.subscribers_count} · {videoCount} video
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => handleToggleSub(ch.id)}
                      style={[
                        styles.subButton,
                        isSub ? styles.subButtonActive : styles.subButtonDefault,
                      ]}
                    >
                      <Ionicons
                        name={isSub ? 'notifications' : 'add-circle-outline'}
                        size={15}
                        color={isSub ? COLORS.textPrimary : COLORS.white}
                      />
                      <Text
                        style={[
                          styles.subButtonText,
                          isSub && styles.subButtonTextActive,
                        ]}
                      >
                        {isSub ? 'Đã đăng ký' : 'Đăng ký'}
                      </Text>
                    </Pressable>
                  </View>

                  <Text style={styles.desc} numberOfLines={2}>
                    {ch.description}
                  </Text>

                  <View style={styles.cardFooter}>
                    <Text style={styles.viewChannelLink}>
                      Xem trang kênh & video
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={COLORS.primary}
                    />
                  </View>
                </View>
              </Pressable>
            );
          })
        )}

        {subscribedFeed.length > 0 && (
          <View style={styles.recentSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.redBar} />
              <Text style={styles.sectionTitle}>
                Video mới từ kênh đã đăng ký
              </Text>
            </View>
            {subscribedFeed.map((vid) => (
              <CompactVideoCard key={vid.id} video={vid} />
            ))}
          </View>
        )}
      </ScrollView>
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
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  redDotBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBar: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  channelCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  channelCardPressed: {
    opacity: 0.94,
  },
  bannerAccent: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    position: 'relative',
  },
  bannerStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
  },
  bannerHandle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cardBody: {
    padding: SPACING.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  channelMeta: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  channelName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subCount: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  subButtonDefault: {
    backgroundColor: COLORS.primary,
  },
  subButtonActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  subButtonTextActive: {
    color: COLORS.textPrimary,
  },
  desc: {
    marginTop: SPACING.md,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  cardFooter: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewChannelLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  recentSection: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
    borderTopWidth: 6,
    borderTopColor: COLORS.surface,
  },
  sectionHeader: {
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
