import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Keyboard,
  Pressable,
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
import { INITIAL_SEARCH_SUGGESTIONS } from '../../data/seedData';
import {
  addSearchHistory,
  clearSearchHistory,
  deleteSearchHistoryItem,
  getAllChannels,
  getSearchHistory,
  searchChannels,
  searchVideos,
  toggleSubscribeChannel,
} from '../../database/database';
import { COLORS, RADIUS, SPACING } from '../../theme/colors';
import {
  Channel,
  SearchHistoryItem,
  VideoWithChannel,
} from '../../types/models';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { revision, notifyChange } = useDatabase();

  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [allChannels, setAllChannels] = useState<Channel[]>([]);
  const [matchedVideos, setMatchedVideos] = useState<VideoWithChannel[]>([]);
  const [matchedChannels, setMatchedChannels] = useState<Channel[]>([]);

  const fetchBaseData = useCallback(async () => {
    const [hist, chs] = await Promise.all([
      getSearchHistory(),
      getAllChannels(),
    ]);
    return { hist, chs };
  }, []);

  const refreshBaseData = useCallback(async () => {
    const { hist, chs } = await fetchBaseData();
    setHistory(hist);
    setAllChannels(chs);
  }, [fetchBaseData]);

  useEffect(() => {
    let cancelled = false;
    fetchBaseData().then(({ hist, chs }) => {
      if (cancelled) return;
      setHistory(hist);
      setAllChannels(chs);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchBaseData, revision]);

  useEffect(() => {
    let cancelled = false;
    const trimmed = query.trim();
    Promise.all([
      trimmed ? searchVideos(trimmed) : Promise.resolve([]),
      trimmed ? searchChannels(trimmed) : Promise.resolve([]),
    ]).then(([vids, chs]) => {
      if (cancelled) return;
      setMatchedVideos(vids);
      setMatchedChannels(chs);
    });
    return () => {
      cancelled = true;
    };
  }, [query, revision]);

  const handleSubmit = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    await addSearchHistory(trimmed);
    await refreshBaseData();
    Keyboard.dismiss();
  };

  const handleSelectKeyword = async (keyword: string) => {
    setQuery(keyword);
    await addSearchHistory(keyword);
    await refreshBaseData();
    Keyboard.dismiss();
  };

  const handleDeleteHistory = async (id: number) => {
    await deleteSearchHistoryItem(id);
    await refreshBaseData();
  };

  const handleClearHistory = async () => {
    await clearSearchHistory();
    await refreshBaseData();
  };

  const handleToggleSub = async (channelId: string) => {
    await toggleSubscribeChannel(channelId);
    notifyChange();
  };

  const hasQuery = query.trim().length > 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.searchHeader}>
        <View style={styles.inputBox}>
          <Ionicons name="search" size={19} color={COLORS.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSubmit}
            placeholder="Tìm video, kênh PewDiePie, MrBeast, LoL..."
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="search"
            style={styles.input}
            autoCorrect={false}
          />
          {hasQuery && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={19}
                color={COLORS.textMuted}
              />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {!hasQuery ? (
          <View>
            {history.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionRow}>
                  <Text style={styles.sectionTitle}>Tìm kiếm gần đây</Text>
                  <Pressable onPress={handleClearHistory}>
                    <Text style={styles.clearText}>Xóa tất cả</Text>
                  </Pressable>
                </View>

                {history.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectKeyword(item.query)}
                    style={({ pressed }) => [
                      styles.historyRow,
                      pressed && styles.pressedRow,
                    ]}
                  >
                    <Ionicons
                      name="time-outline"
                      size={19}
                      color={COLORS.textSecondary}
                    />
                    <Text style={styles.historyQuery} numberOfLines={1}>
                      {item.query}
                    </Text>
                    <Pressable
                      onPress={() => handleDeleteHistory(item.id)}
                      hitSlop={10}
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={COLORS.textMuted}
                      />
                    </Pressable>
                  </Pressable>
                ))}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Từ khóa thịnh hành</Text>
              <View style={styles.chipsWrap}>
                {INITIAL_SEARCH_SUGGESTIONS.map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() => handleSelectKeyword(tag)}
                    style={({ pressed }) => [
                      styles.suggestChip,
                      pressed && styles.suggestChipPressed,
                    ]}
                  >
                    <Ionicons
                      name="trending-up"
                      size={14}
                      color={COLORS.primary}
                    />
                    <Text style={styles.suggestChipText}>{tag}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Khám phá kênh YouTube</Text>
              {allChannels.map((ch) => (
                <Pressable
                  key={ch.id}
                  onPress={() =>
                    router.push({
                      pathname: '/channel/[id]',
                      params: { id: ch.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.quickChannelRow,
                    pressed && styles.pressedRow,
                  ]}
                >
                  <Image
                    source={{ uri: ch.avatar_url }}
                    style={styles.quickAvatar}
                  />
                  <View style={styles.quickInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.quickName}>{ch.name}</Text>
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={COLORS.primary}
                      />
                    </View>
                    <Text style={styles.quickSub}>
                      {ch.handle} · {ch.subscribers_count}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textMuted}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View>
            {matchedChannels.length > 0 && (
              <View style={styles.resultsGroup}>
                <Text style={styles.resultsLabel}>
                  Kênh ({matchedChannels.length})
                </Text>
                {matchedChannels.map((ch) => {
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
                      style={styles.channelResultRow}
                    >
                      <Image
                        source={{ uri: ch.avatar_url }}
                        style={styles.resultAvatar}
                      />
                      <View style={styles.quickInfo}>
                        <View style={styles.nameRow}>
                          <Text style={styles.quickName}>{ch.name}</Text>
                          <Ionicons
                            name="checkmark-circle"
                            size={14}
                            color={COLORS.primary}
                          />
                        </View>
                        <Text style={styles.quickSub}>
                          {ch.subscribers_count}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleToggleSub(ch.id)}
                        style={[
                          styles.subPill,
                          isSub && styles.subPillSubscribed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.subPillText,
                            isSub && styles.subPillTextSubscribed,
                          ]}
                        >
                          {isSub ? 'Đã đăng ký' : 'Đăng ký'}
                        </Text>
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {matchedVideos.length > 0 && (
              <View style={styles.resultsGroup}>
                <Text style={styles.resultsLabel}>
                  Video ({matchedVideos.length})
                </Text>
                {matchedVideos.map((vid) => (
                  <CompactVideoCard
                    key={vid.id}
                    video={vid}
                    onPress={async () => {
                      await addSearchHistory(query);
                      router.push({
                        pathname: '/watch/[id]',
                        params: { id: vid.id },
                      });
                    }}
                  />
                ))}
              </View>
            )}

            {matchedVideos.length === 0 && matchedChannels.length === 0 && (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="search-outline"
                  size={48}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyTitle}>
                  Không tìm thấy kết quả cho &ldquo;{query.trim()}&rdquo;
                </Text>
                <Text style={styles.emptySub}>
                  Thử tìm theo tên kênh (PewDiePie, LoL Esports, MrBeast) hoặc chủ đề video.
                </Text>
              </View>
            )}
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
  searchHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    height: 44,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pressedRow: {
    backgroundColor: COLORS.surface,
  },
  historyQuery: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  suggestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  suggestChipPressed: {
    opacity: 0.8,
  },
  suggestChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  quickChannelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  quickAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quickName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  quickSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  resultsGroup: {
    paddingTop: SPACING.md,
  },
  resultsLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  channelResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  resultAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  subPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  subPillSubscribed: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  subPillTextSubscribed: {
    color: COLORS.textPrimary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
