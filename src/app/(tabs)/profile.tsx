import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompactVideoCard } from '../../components/CompactVideoCard';
import { useDatabase } from '../../context/DatabaseContext';
import {
  clearWatchHistory,
  getLikedVideos,
  getSavedVideos,
  getSubscribedChannels,
  getUserProfile,
  getUserStats,
  getWatchHistory,
  updateUserProfile,
} from '../../database/database';
import { COLORS, RADIUS, SPACING } from '../../theme/colors';
import {
  Channel,
  UserProfile,
  UserStats,
  VideoWithChannel,
  WatchHistoryItem,
} from '../../types/models';

type LibraryTab = 'history' | 'liked' | 'saved' | 'subscriptions';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { revision, notifyChange } = useDatabase();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>({
    watchedCount: 0,
    likedCount: 0,
    savedCount: 0,
    subscribedCount: 0,
    commentsCount: 0,
  });
  const [activeTab, setActiveTab] = useState<LibraryTab>('history');
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [likedVideos, setLikedVideos] = useState<VideoWithChannel[]>([]);
  const [savedVideos, setSavedVideos] = useState<VideoWithChannel[]>([]);
  const [subChannels, setSubChannels] = useState<Channel[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Edit profile modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editBio, setEditBio] = useState('');

  const fetchProfileData = useCallback(async () => {
    const [prof, st, hist, liked, saved, subs] = await Promise.all([
      getUserProfile(),
      getUserStats(),
      getWatchHistory(),
      getLikedVideos(),
      getSavedVideos(),
      getSubscribedChannels(),
    ]);
    return { prof, st, hist, liked, saved, subs };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchProfileData().then(({ prof, st, hist, liked, saved, subs }) => {
      if (cancelled) return;
      setProfile(prof);
      setStats(st);
      setHistory(hist);
      setLikedVideos(liked);
      setSavedVideos(saved);
      setSubChannels(subs);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchProfileData, revision]);

  const onRefresh = async () => {
    setRefreshing(true);
    const { prof, st, hist, liked, saved, subs } = await fetchProfileData();
    setProfile(prof);
    setStats(st);
    setHistory(hist);
    setLikedVideos(liked);
    setSavedVideos(saved);
    setSubChannels(subs);
    setRefreshing(false);
  };

  const openEditModal = () => {
    if (!profile) return;
    setEditName(profile.display_name);
    setEditHandle(profile.handle);
    setEditEmail(profile.email);
    setEditBio(profile.bio);
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    await updateUserProfile({
      display_name: editName,
      handle: editHandle,
      email: editEmail,
      bio: editBio,
    });
    setEditOpen(false);
    notifyChange();
  };

  const handleClearHistory = () => {
    if (Platform.OS === 'web') {
      clearWatchHistory().then(() => notifyChange());
      return;
    }
    Alert.alert(
      'Xóa lịch sử xem',
      'Bạn có chắc muốn xóa toàn bộ lịch sử xem video trên thiết bị này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            await clearWatchHistory();
            notifyChange();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Thông tin cá nhân</Text>
        <Pressable
          onPress={openEditModal}
          style={({ pressed }) => [
            styles.editHeaderBtn,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
          <Text style={styles.editHeaderBtnText}>Chỉnh sửa</Text>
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
        {/* User Profile Card */}
        {profile && (
          <View style={styles.profileCard}>
            <View style={styles.profileTop}>
              <View style={styles.avatarRing}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>
                    {profile.avatar_initial}
                  </Text>
                </View>
              </View>

              <View style={styles.profileIdentity}>
                <Text style={styles.displayName}>{profile.display_name}</Text>
                <Text style={styles.handle}>{profile.handle}</Text>
                <View style={styles.memberBadge}>
                  <Ionicons name="star" size={11} color={COLORS.white} />
                  <Text style={styles.memberBadgeText}>
                    {profile.membership}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.infoDetails}>
              <View style={styles.infoItem}>
                <Ionicons
                  name="mail-outline"
                  size={15}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.infoItemText}>{profile.email}</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.infoItemText}>
                  Tham gia từ {profile.joined_date}
                </Text>
              </View>
            </View>

            {profile.bio ? (
              <Text style={styles.bioText}>{profile.bio}</Text>
            ) : null}

            {/* 4-column Stats */}
            <View style={styles.statsRow}>
              <Pressable
                style={styles.statBox}
                onPress={() => setActiveTab('history')}
              >
                <Text style={styles.statValue}>{stats.watchedCount}</Text>
                <Text style={styles.statLabel}>Đã xem</Text>
              </Pressable>
              <View style={styles.statDivider} />
              <Pressable
                style={styles.statBox}
                onPress={() => setActiveTab('liked')}
              >
                <Text style={styles.statValue}>{stats.likedCount}</Text>
                <Text style={styles.statLabel}>Đã thích</Text>
              </Pressable>
              <View style={styles.statDivider} />
              <Pressable
                style={styles.statBox}
                onPress={() => setActiveTab('saved')}
              >
                <Text style={styles.statValue}>{stats.savedCount}</Text>
                <Text style={styles.statLabel}>Đã lưu</Text>
              </Pressable>
              <View style={styles.statDivider} />
              <Pressable
                style={styles.statBox}
                onPress={() => setActiveTab('subscriptions')}
              >
                <Text style={styles.statValue}>{stats.subscribedCount}</Text>
                <Text style={styles.statLabel}>Đăng ký</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Library Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              { key: 'history', label: 'Lịch sử xem', icon: 'time-outline' },
              { key: 'liked', label: 'Đã thích', icon: 'thumbs-up-outline' },
              { key: 'saved', label: 'Đã lưu', icon: 'bookmark-outline' },
              {
                key: 'subscriptions',
                label: 'Kênh đăng ký',
                icon: 'albums-outline',
              },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Ionicons
                  name={t.icon}
                  size={15}
                  color={active ? COLORS.white : COLORS.textPrimary}
                />
                <Text
                  style={[
                    styles.tabPillText,
                    active && styles.tabPillTextActive,
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Active Tab Content */}
        {activeTab === 'history' && (
          <View>
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTitle}>
                Lịch sử xem ({history.length})
              </Text>
              {history.length > 0 && (
                <Pressable onPress={handleClearHistory}>
                  <Text style={styles.clearAction}>Xóa lịch sử</Text>
                </Pressable>
              )}
            </View>
            {history.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="time-outline"
                  size={38}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>
                  Chưa có video nào trong lịch sử xem
                </Text>
              </View>
            ) : (
              history.map((item) => (
                <CompactVideoCard
                  key={item.video_id}
                  video={item.video}
                  subtitleExtra={`Đã xem: ${item.watched_at}`}
                />
              ))
            )}
          </View>
        )}

        {activeTab === 'liked' && (
          <View>
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTitle}>
                Video đã thích ({likedVideos.length})
              </Text>
            </View>
            {likedVideos.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="thumbs-up-outline"
                  size={38}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>
                  Bạn chưa thích video nào
                </Text>
              </View>
            ) : (
              likedVideos.map((vid) => (
                <CompactVideoCard key={vid.id} video={vid} />
              ))
            )}
          </View>
        )}

        {activeTab === 'saved' && (
          <View>
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTitle}>
                Video đã lưu ({savedVideos.length})
              </Text>
            </View>
            {savedVideos.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="bookmark-outline"
                  size={38}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>
                  Chưa có video nào được lưu xem sau
                </Text>
              </View>
            ) : (
              savedVideos.map((vid) => (
                <CompactVideoCard key={vid.id} video={vid} />
              ))
            )}
          </View>
        )}

        {activeTab === 'subscriptions' && (
          <View>
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTitle}>
                Kênh đã đăng ký ({subChannels.length})
              </Text>
            </View>
            {subChannels.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="albums-outline"
                  size={38}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>
                  Bạn chưa đăng ký kênh nào
                </Text>
              </View>
            ) : (
              subChannels.map((ch) => (
                <Pressable
                  key={ch.id}
                  onPress={() =>
                    router.push({
                      pathname: '/channel/[id]',
                      params: { id: ch.id },
                    })
                  }
                  style={styles.subChannelRow}
                >
                  <Image
                    source={{ uri: ch.avatar_url }}
                    style={styles.subAvatar}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.subName}>{ch.name}</Text>
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={COLORS.primary}
                      />
                    </View>
                    <Text style={styles.subMeta}>
                      {ch.handle} · {ch.subscribers_count}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textMuted}
                  />
                </Pressable>
              ))
            )}
          </View>
        )}

        {/* SQLite Storage Badge */}
        <View style={styles.storageNote}>
          <Ionicons
            name="server-outline"
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.storageNoteText}>
            Dữ liệu cá nhân, lịch sử xem, bình luận và đăng ký kênh được lưu cục bộ bằng SQLite trên thiết bị.
          </Text>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chỉnh sửa thông tin cá nhân</Text>
              <Pressable onPress={() => setEditOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Tên hiển thị</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              style={styles.fieldInput}
              placeholder="Nhập tên của bạn"
            />

            <Text style={styles.fieldLabel}>Tên người dùng (@handle)</Text>
            <TextInput
              value={editHandle}
              onChangeText={setEditHandle}
              style={styles.fieldInput}
              placeholder="@vibetube"
              autoCapitalize="none"
            />

            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              value={editEmail}
              onChangeText={setEditEmail}
              style={styles.fieldInput}
              placeholder="email@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.fieldLabel}>Giới thiệu</Text>
            <TextInput
              value={editBio}
              onChangeText={setEditBio}
              style={[styles.fieldInput, styles.fieldTextarea]}
              placeholder="Giới thiệu ngắn về bạn"
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable onPress={handleSaveProfile} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Lưu vào SQLite</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  editHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  editHeaderBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  profileCard: {
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 38,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '800',
  },
  profileIdentity: {
    flex: 1,
  },
  displayName: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  handle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  memberBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  memberBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  infoDetails: {
    marginTop: SPACING.md,
    gap: 6,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoItemText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  bioText: {
    marginTop: SPACING.md,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 19,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  statsRow: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.border,
  },
  tabsRow: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tabPillTextActive: {
    color: COLORS.white,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  listHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  clearAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  subChannelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  subAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  storageNote: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  storageNoteText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: SPACING.xl,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: SPACING.sm,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
  },
  fieldTextarea: {
    minHeight: 74,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xl,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
});
