import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompactVideoCard } from '../../components/CompactVideoCard';
import { useDatabase } from '../../context/DatabaseContext';
import {
  getChannelById,
  getVideosByChannel,
  toggleSubscribeChannel,
} from '../../database/database';
import { COLORS, RADIUS, SPACING } from '../../theme/colors';
import { Channel, VideoWithChannel } from '../../types/models';

export default function ChannelDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { revision, notifyChange } = useDatabase();

  const [channel, setChannel] = useState<Channel | null>(null);
  const [videos, setVideos] = useState<VideoWithChannel[]>([]);
  const [activeTab, setActiveTab] = useState<'videos' | 'about'>('videos');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    Promise.all([getChannelById(id), getVideosByChannel(id, sortBy)]).then(
      ([ch, vids]) => {
        if (cancelled) return;
        setChannel(ch);
        setVideos(vids);
        setLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [id, sortBy, revision]);

  const handleToggleSub = async () => {
    if (!channel) return;
    await toggleSubscribeChannel(channel.id);
    notifyChange();
  };

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!channel) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Ionicons name="alert-circle-outline" size={44} color={COLORS.primary} />
        <Text style={styles.notFoundTitle}>Không tìm thấy kênh</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtnPill}>
          <Text style={styles.backBtnPillText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const isSubscribed = channel.is_subscribed === 1;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {channel.name}
        </Text>
        <Pressable
          onPress={() => Linking.openURL(channel.youtube_url)}
          style={styles.iconBtn}
          hitSlop={8}
        >
          <Ionicons name="logo-youtube" size={22} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        {/* Channel Banner */}
        <View
          style={[styles.banner, { backgroundColor: channel.banner_color }]}
        >
          <View
            style={[
              styles.bannerAccentBar,
              { backgroundColor: channel.banner_accent },
            ]}
          />
          <Text style={styles.bannerTitle}>{channel.name.toUpperCase()}</Text>
          <Text style={styles.bannerSubtitle}>OFFICIAL YOUTUBE CHANNEL</Text>
        </View>

        {/* Channel Header Info */}
        <View style={styles.channelProfile}>
          <View style={styles.avatarRow}>
            <Image source={{ uri: channel.avatar_url }} style={styles.avatar} />
            <View style={styles.identityCol}>
              <View style={styles.nameRow}>
                <Text style={styles.channelName}>{channel.name}</Text>
                {channel.is_verified === 1 && (
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={COLORS.primary}
                  />
                )}
              </View>
              <Text style={styles.handle}>{channel.handle}</Text>
              <Text style={styles.statsLine}>
                {channel.subscribers_count} · {videos.length} video
              </Text>
            </View>
          </View>

          <Text style={styles.shortBio} numberOfLines={2}>
            {channel.description}
          </Text>

          <View style={styles.ctaRow}>
            <Pressable
              onPress={handleToggleSub}
              style={[
                styles.subButton,
                isSubscribed ? styles.subButtonDone : styles.subButtonRed,
              ]}
            >
              <Ionicons
                name={isSubscribed ? 'notifications' : 'add-circle-outline'}
                size={18}
                color={isSubscribed ? COLORS.textPrimary : COLORS.white}
              />
              <Text
                style={[
                  styles.subButtonText,
                  isSubscribed && styles.subButtonTextDone,
                ]}
              >
                {isSubscribed ? 'Đã đăng ký kênh' : 'Đăng ký kênh'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => Linking.openURL(channel.youtube_url)}
              style={styles.youtubeOutlineBtn}
            >
              <Ionicons name="open-outline" size={18} color={COLORS.primary} />
            </Pressable>
          </View>
        </View>

        {/* Tabs: Videos / About */}
        <View style={styles.tabsBar}>
          <Pressable
            onPress={() => setActiveTab('videos')}
            style={[styles.tabItem, activeTab === 'videos' && styles.tabItemActive]}
          >
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'videos' && styles.tabLabelActive,
              ]}
            >
              Video ({videos.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('about')}
            style={[styles.tabItem, activeTab === 'about' && styles.tabItemActive]}
          >
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'about' && styles.tabLabelActive,
              ]}
            >
              Giới thiệu
            </Text>
          </Pressable>
        </View>

        {activeTab === 'videos' ? (
          <View>
            {/* Sort Pills */}
            <View style={styles.sortRow}>
              <Pressable
                onPress={() => setSortBy('latest')}
                style={[
                  styles.sortChip,
                  sortBy === 'latest' && styles.sortChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    sortBy === 'latest' && styles.sortChipTextActive,
                  ]}
                >
                  Mới nhất
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSortBy('popular')}
                style={[
                  styles.sortChip,
                  sortBy === 'popular' && styles.sortChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    sortBy === 'popular' && styles.sortChipTextActive,
                  ]}
                >
                  Phổ biến nhất
                </Text>
              </Pressable>
            </View>

            {videos.map((vid) => (
              <CompactVideoCard key={vid.id} video={vid} />
            ))}
          </View>
        ) : (
          <View style={styles.aboutSection}>
            <Text style={styles.aboutHeading}>Mô tả kênh</Text>
            <Text style={styles.aboutDesc}>{channel.description}</Text>

            <Text style={[styles.aboutHeading, { marginTop: SPACING.xl }]}>
              Thông tin chi tiết
            </Text>
            <View style={styles.aboutCard}>
              <View style={styles.aboutRow}>
                <Ionicons
                  name="people-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.aboutRowText}>
                  {channel.subscribers_count}
                </Text>
              </View>
              <View style={styles.aboutRow}>
                <Ionicons
                  name="trending-up-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.aboutRowText}>{channel.total_views}</Text>
              </View>
              <View style={styles.aboutRow}>
                <Ionicons
                  name="globe-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.aboutRowText}>
                  Quốc gia: {channel.country}
                </Text>
              </View>
              <View style={styles.aboutRow}>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.aboutRowText}>
                  Đã tham gia {channel.joined_date}
                </Text>
              </View>
              <Pressable
                onPress={() => Linking.openURL(channel.youtube_url)}
                style={styles.aboutRow}
              >
                <Ionicons
                  name="logo-youtube"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={[styles.aboutRowText, styles.aboutLink]}>
                  {channel.youtube_url}
                </Text>
              </Pressable>
            </View>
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
  backBtnPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  backBtnPillText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  banner: {
    height: 106,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  bannerAccentBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  bannerTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2,
  },
  bannerSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 4,
  },
  channelProfile: {
    padding: SPACING.lg,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  identityCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  channelName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  handle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsLine: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  shortBio: {
    marginTop: SPACING.md,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  subButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
  },
  subButtonRed: {
    backgroundColor: COLORS.primary,
  },
  subButtonDone: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  subButtonTextDone: {
    color: COLORS.textPrimary,
  },
  youtubeOutlineBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
  },
  tabItem: {
    paddingVertical: 12,
    marginRight: 24,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: COLORS.primary,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  sortRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sortChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sortChipTextActive: {
    color: COLORS.white,
  },
  aboutSection: {
    padding: SPACING.lg,
  },
  aboutHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  aboutDesc: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 21,
  },
  aboutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aboutRowText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    flex: 1,
  },
  aboutLink: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
