import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnime } from '@/context/AnimeContext';
import {
  FriendAnimeItem,
  FriendOverviewItem,
  FriendRequestItem,
  FriendUserProfile,
  supabaseFriendsService,
} from '@/services/supabaseFriendsService';
import type { AnimeListStatus } from '@/types/supabase';
import { CloseIcon, SearchIcon, StarIcon } from '@/components/icons/AppIcons';

interface FriendsModalProps {
  visible: boolean;
  onClose: () => void;
}

const STATUS_META: Record<AnimeListStatus, { label: string; color: string }> = {
  watching: { label: 'İzleniyor', color: '#22C55E' },
  completed: { label: 'Tamamlandı', color: '#3B82F6' },
  on_hold: { label: 'Beklemede', color: '#F59E0B' },
  dropped: { label: 'Bırakıldı', color: '#EF4444' },
  plan_to_watch: { label: 'İzlenecek', color: '#71717A' },
};

function formatTurkishDate(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

interface SimpleAvatarProps {
  uri: string | null;
  name: string;
  size: number;
  fallbackBg: string;
}

const SimpleAvatar: React.FC<SimpleAvatarProps> = ({
  uri,
  name,
  size,
  fallbackBg,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  const initial = (name.trim() || 'K').slice(0, 1).toUpperCase();
  const radius = size / 2;

  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth: 1.5,
          borderColor: '#FFBE1A',
        }}
        contentFit="cover"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        borderWidth: 1.5,
        borderColor: '#FFBE1A',
        backgroundColor: fallbackBg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text
        style={{
          fontSize: Math.max(13, Math.round(size * 0.4)),
          fontWeight: '800',
          color: '#FFBE1A',
        }}>
        {initial}
      </Text>
    </View>
  );
};

export const FriendsModal: React.FC<FriendsModalProps> = ({ visible, onClose }) => {
  const { isDarkMode } = useAnime();
  const insets = useSafeAreaInsets();

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>([]);
  const [friends, setFriends] = useState<FriendOverviewItem[]>([]);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // User search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendUserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [sendingToUserId, setSendingToUserId] = useState<string | null>(null);

  // Friend detail (read-only) state
  const [selectedFriend, setSelectedFriend] = useState<FriendOverviewItem | null>(null);
  const [friendList, setFriendList] = useState<FriendAnimeItem[]>([]);
  const [isLoadingFriendList, setIsLoadingFriendList] = useState(false);
  const [isRefreshingFriendList, setIsRefreshingFriendList] = useState(false);
  const [friendListError, setFriendListError] = useState<string | null>(null);
  const [isRemovingFriend, setIsRemovingFriend] = useState(false);

  const bgColor = isDarkMode ? '#121316' : '#FFFFFF';
  const cardBg = isDarkMode ? '#212225' : '#F9FAFB';
  const inputBg = isDarkMode ? '#2A2C32' : '#F4F4F5';
  const borderCol = isDarkMode ? '#2E3135' : '#E5E7EB';
  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';

  const loadDashboard = useCallback(async (asRefresh = false) => {
    if (asRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setDashboardError(null);
    try {
      const data = await supabaseFriendsService.fetchFriendsDashboard();
      setIncomingRequests(data.incomingRequests);
      setOutgoingRequests(data.outgoingRequests);
      setFriends(data.friends);
    } catch (err: unknown) {
      setDashboardError(
        err instanceof Error ? err.message : 'Arkadaşlar yüklenemedi.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const loadFriendDetail = useCallback(
    async (friend: FriendOverviewItem, asRefresh = false) => {
      if (asRefresh) {
        setIsRefreshingFriendList(true);
      } else {
        setIsLoadingFriendList(true);
      }
      setFriendListError(null);
      try {
        const items = await supabaseFriendsService.fetchFriendList(friend.friendId);
        setFriendList(items);
      } catch (err: unknown) {
        setFriendListError(
          err instanceof Error ? err.message : 'Arkadaş listesi yüklenemedi.'
        );
      } finally {
        setIsLoadingFriendList(false);
        setIsRefreshingFriendList(false);
      }
    },
    []
  );

  useEffect(() => {
    if (visible) {
      setSelectedFriend(null);
      setFriendList([]);
      setFriendListError(null);
      loadDashboard(false);
    } else {
      setSearchQuery('');
      setSearchResults([]);
      setSearchError(null);
    }
  }, [visible, loadDashboard]);

  // Debounced user search (>= 3 chars)
  const runUserSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 3) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const users = await supabaseFriendsService.searchUsers(trimmed);
      setSearchResults(users);
    } catch (err: unknown) {
      setSearchError(
        err instanceof Error ? err.message : 'Kullanıcı araması başarısız oldu.'
      );
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!visible || selectedFriend) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(() => {
      runUserSearch(trimmed);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, visible, selectedFriend, runUserSearch]);

  const friendIdSet = useMemo(
    () => new Set(friends.map((f) => f.friendId)),
    [friends]
  );
  const incomingUserIdSet = useMemo(
    () => new Set(incomingRequests.map((r) => r.user.id)),
    [incomingRequests]
  );
  const outgoingUserIdSet = useMemo(
    () => new Set(outgoingRequests.map((r) => r.user.id)),
    [outgoingRequests]
  );

  const handleSendRequest = async (targetUser: FriendUserProfile) => {
    if (sendingToUserId) return;
    setSendingToUserId(targetUser.id);
    try {
      await supabaseFriendsService.sendFriendRequest(targetUser.id);
      await loadDashboard(true);
    } catch (err: unknown) {
      Alert.alert(
        'İstek Gönderilemedi',
        err instanceof Error ? err.message : 'Bir hata oluştu.'
      );
    } finally {
      setSendingToUserId(null);
    }
  };

  const handleAcceptRequest = async (req: FriendRequestItem) => {
    const key = `accept:${req.friendshipId}`;
    if (busyActionId) return;
    setBusyActionId(key);
    try {
      await supabaseFriendsService.acceptFriendRequest(req.friendshipId);
      await loadDashboard(true);
    } catch (err: unknown) {
      Alert.alert(
        'İşlem Başarısız',
        err instanceof Error ? err.message : 'İstek kabul edilemedi.'
      );
    } finally {
      setBusyActionId(null);
    }
  };

  const handleRejectRequest = async (req: FriendRequestItem) => {
    const key = `reject:${req.friendshipId}`;
    if (busyActionId) return;
    setBusyActionId(key);
    try {
      await supabaseFriendsService.rejectFriendRequest(req.friendshipId);
      setIncomingRequests((prev) =>
        prev.filter((r) => r.friendshipId !== req.friendshipId)
      );
    } catch (err: unknown) {
      Alert.alert(
        'İşlem Başarısız',
        err instanceof Error ? err.message : 'İstek reddedilemedi.'
      );
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCancelRequest = async (req: FriendRequestItem) => {
    const key = `cancel:${req.friendshipId}`;
    if (busyActionId) return;
    setBusyActionId(key);
    try {
      await supabaseFriendsService.cancelFriendRequest(req.friendshipId);
      setOutgoingRequests((prev) =>
        prev.filter((r) => r.friendshipId !== req.friendshipId)
      );
    } catch (err: unknown) {
      Alert.alert(
        'İşlem Başarısız',
        err instanceof Error ? err.message : 'İstek iptal edilemedi.'
      );
    } finally {
      setBusyActionId(null);
    }
  };

  const handleOpenFriendDetail = (friend: FriendOverviewItem) => {
    setSelectedFriend(friend);
    setFriendList([]);
    loadFriendDetail(friend, false);
  };

  const handleConfirmRemoveFriend = (friend: FriendOverviewItem) => {
    if (isRemovingFriend) return;
    Alert.alert(
      'Arkadaşlıktan Çıkar',
      `${friend.displayName} adlı kişiyi arkadaşlarından çıkarmak istediğine emin misin?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Çıkar',
          style: 'destructive',
          onPress: async () => {
            setIsRemovingFriend(true);
            try {
              await supabaseFriendsService.removeFriend(
                friend.friendId,
                friend.friendshipId
              );
              setFriends((prev) =>
                prev.filter((f) => f.friendId !== friend.friendId)
              );
              setSelectedFriend(null);
              setFriendList([]);
            } catch (err: unknown) {
              Alert.alert(
                'İşlem Başarısız',
                err instanceof Error ? err.message : 'Arkadaşlıktan çıkarılamadı.'
              );
            } finally {
              setIsRemovingFriend(false);
            }
          },
        },
      ]
    );
  };

  const renderFriendAnimeRow = ({ item }: { item: FriendAnimeItem }) => {
    const statusInfo = STATUS_META[item.status] || STATUS_META.plan_to_watch;
    const totalEpText = item.episodes > 0 ? String(item.episodes) : '??';
    const addedDate = formatTurkishDate(item.createdAt);

    return (
      <View
        style={[
          styles.animeRow,
          { backgroundColor: cardBg, borderColor: borderCol },
        ]}>
        <View
          style={[
            styles.animePosterWrap,
            { backgroundColor: inputBg, borderColor: borderCol },
          ]}>
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={styles.animePoster}
              contentFit="cover"
            />
          ) : (
            <Text style={[styles.posterFallback, { color: subColor }]}>
              {item.title.slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>

        <View style={styles.animeRowInfo}>
          <Text style={[styles.animeTitle, { color: textColor }]} numberOfLines={2}>
            {item.title}
          </Text>

          <View style={styles.animeMetaRow}>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: `${statusInfo.color}22` },
              ]}>
              <Text style={[styles.statusPillText, { color: statusInfo.color }]}>
                {statusInfo.label}
              </Text>
            </View>

            <Text style={[styles.animeMetaText, { color: subColor }]}>
              {item.watchedEpisodes} / {totalEpText} bölüm
            </Text>
          </View>

          <View style={styles.animeBottomRow}>
            {item.myScore > 0 ? (
              <View style={styles.scoreBadge}>
                <StarIcon size={11} color="#FFBE1A" />
                <Text style={[styles.scoreText, { color: textColor }]}>
                  {item.myScore}/10
                </Text>
              </View>
            ) : (
              <Text style={[styles.animeMetaText, { color: subColor }]}>
                Puan yok
              </Text>
            )}

            {addedDate ? (
              <Text style={[styles.animeDateText, { color: subColor }]}>
                Eklendi: {addedDate}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={() => {
        if (selectedFriend) {
          setSelectedFriend(null);
        } else {
          onClose();
        }
      }}>
      <View
        style={[
          styles.root,
          {
            backgroundColor: bgColor,
            paddingTop: Math.max(12, insets.top),
          },
        ]}>
        {selectedFriend ? (
          /* READ-ONLY FRIEND DETAIL VIEW */
          <>
            <View style={[styles.header, { borderBottomColor: borderCol }]}>
              <Pressable
                onPress={() => setSelectedFriend(null)}
                hitSlop={8}
                style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
                <Text style={[styles.backBtnText, { color: textColor }]}>
                  ← Arkadaşlar
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleConfirmRemoveFriend(selectedFriend)}
                disabled={isRemovingFriend}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.removeFriendBtn,
                  { borderColor: 'rgba(239, 68, 68, 0.4)' },
                  pressed && styles.pressed,
                ]}>
                {isRemovingFriend ? (
                  <ActivityIndicator size="small" color="#EF4444" />
                ) : (
                  <Text style={styles.removeFriendText}>Arkadaşlıktan Çıkar</Text>
                )}
              </Pressable>
            </View>

            <FlatList
              data={friendList}
              keyExtractor={(item, idx) => `${item.id}-${idx}`}
              renderItem={renderFriendAnimeRow}
              contentContainerStyle={[
                styles.detailListContent,
                { paddingBottom: Math.max(24, insets.bottom + 16) },
              ]}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshingFriendList}
                  onRefresh={() => loadFriendDetail(selectedFriend, true)}
                  tintColor="#FFBE1A"
                  colors={['#FFBE1A']}
                />
              }
              ListHeaderComponent={
                <View
                  style={[
                    styles.friendSummaryCard,
                    { backgroundColor: cardBg, borderColor: borderCol },
                  ]}>
                  <SimpleAvatar
                    uri={selectedFriend.avatarUrl}
                    name={selectedFriend.displayName}
                    size={56}
                    fallbackBg={inputBg}
                  />
                  <View style={styles.friendSummaryInfo}>
                    <Text
                      style={[styles.friendSummaryName, { color: textColor }]}
                      numberOfLines={1}>
                      {selectedFriend.displayName}
                    </Text>
                    {selectedFriend.username && (
                      <Text style={styles.usernameAccent} numberOfLines={1}>
                        @{selectedFriend.username}
                      </Text>
                    )}
                    <Text style={[styles.friendSummaryStats, { color: subColor }]}>
                      {selectedFriend.animeCount} anime · {selectedFriend.watchedEpisodes}{' '}
                      bölüm izlendi
                    </Text>
                  </View>
                </View>
              }
              ListEmptyComponent={
                isLoadingFriendList ? (
                  <View style={styles.centerState}>
                    <ActivityIndicator size="large" color="#FFBE1A" />
                    <Text style={[styles.stateSub, { color: subColor }]}>
                      Liste yükleniyor...
                    </Text>
                  </View>
                ) : friendListError ? (
                  <View style={styles.centerState}>
                    <Text style={[styles.stateTitle, { color: textColor }]}>
                      Liste Alınamadı
                    </Text>
                    <Text style={[styles.stateSub, { color: subColor }]}>
                      {friendListError}
                    </Text>
                    <Pressable
                      onPress={() => loadFriendDetail(selectedFriend, false)}
                      style={({ pressed }) => [
                        styles.retryBtn,
                        pressed && styles.pressed,
                      ]}>
                      <Text style={styles.retryBtnText}>Tekrar Dene</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.centerState}>
                    <Text style={[styles.stateTitle, { color: textColor }]}>
                      Liste Boş
                    </Text>
                    <Text style={[styles.stateSub, { color: subColor }]}>
                      Bu kullanıcının listesinde henüz anime bulunmuyor.
                    </Text>
                  </View>
                )
              }
            />
          </>
        ) : (
          /* FRIENDS DASHBOARD VIEW */
          <>
            <View style={[styles.header, { borderBottomColor: borderCol }]}>
              <Text style={[styles.headerTitle, { color: textColor }]}>
                Arkadaşlar
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={8}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}>
                <CloseIcon size={18} color={subColor} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: Math.max(24, insets.bottom + 16) },
              ]}
              keyboardShouldPersistTaps="handled"
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={() => loadDashboard(true)}
                  tintColor="#FFBE1A"
                  colors={['#FFBE1A']}
                />
              }
              showsVerticalScrollIndicator={false}>
              {/* ADD FRIEND / SEARCH USERS */}
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: cardBg, borderColor: borderCol },
                ]}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  Arkadaş Ekle
                </Text>

                <View
                  style={[
                    styles.searchBox,
                    { backgroundColor: inputBg, borderColor: borderCol },
                  ]}>
                  <SearchIcon size={16} color={subColor} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Kullanıcı ara (en az 3 harf)..."
                    placeholderTextColor={subColor}
                    style={[styles.searchInput, { color: textColor }]}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    onSubmitEditing={() => runUserSearch(searchQuery)}
                  />
                  {isSearching ? (
                    <ActivityIndicator size="small" color="#FFBE1A" />
                  ) : searchQuery.length > 0 ? (
                    <Pressable
                      onPress={() => {
                        setSearchQuery('');
                        setSearchResults([]);
                        setSearchError(null);
                      }}
                      hitSlop={8}>
                      <CloseIcon size={13} color={subColor} />
                    </Pressable>
                  ) : null}
                </View>

                {searchError ? (
                  <View style={styles.inlineErrorRow}>
                    <Text style={styles.errorText}>{searchError}</Text>
                    <Pressable
                      onPress={() => runUserSearch(searchQuery)}
                      hitSlop={8}>
                      <Text style={styles.retryInlineText}>Tekrar Dene</Text>
                    </Pressable>
                  </View>
                ) : searchQuery.trim().length >= 3 && !isSearching && searchResults.length === 0 ? (
                  <Text style={[styles.helperText, { color: subColor }]}>
                    Eşleşen kullanıcı bulunamadı.
                  </Text>
                ) : null}

                {searchResults.length > 0 && (
                  <View style={styles.resultsList}>
                    {searchResults.map((u) => {
                      const isAlreadyFriend = friendIdSet.has(u.id);
                      const isOutgoing = outgoingUserIdSet.has(u.id);
                      const isIncoming = incomingUserIdSet.has(u.id);
                      const isSending = sendingToUserId === u.id;

                      return (
                        <View
                          key={u.id}
                          style={[styles.userRow, { borderTopColor: borderCol }]}>
                          <SimpleAvatar
                            uri={u.avatarUrl}
                            name={u.displayName}
                            size={40}
                            fallbackBg={inputBg}
                          />
                          <View style={styles.userRowInfo}>
                            <Text
                              style={[styles.userRowName, { color: textColor }]}
                              numberOfLines={1}>
                              {u.displayName}
                            </Text>
                            {u.username && (
                              <Text style={[styles.userRowHandle, { color: subColor }]}>
                                @{u.username}
                              </Text>
                            )}
                          </View>

                          {isAlreadyFriend ? (
                            <View style={[styles.tagPill, { backgroundColor: inputBg }]}>
                              <Text style={[styles.tagPillText, { color: '#10B981' }]}>
                                Arkadaş
                              </Text>
                            </View>
                          ) : isOutgoing ? (
                            <View style={[styles.tagPill, { backgroundColor: inputBg }]}>
                              <Text style={[styles.tagPillText, { color: subColor }]}>
                                Gönderildi
                              </Text>
                            </View>
                          ) : isIncoming ? (
                            <View style={[styles.tagPill, { backgroundColor: inputBg }]}>
                              <Text style={[styles.tagPillText, { color: '#FFBE1A' }]}>
                                Gelen İstek
                              </Text>
                            </View>
                          ) : (
                            <Pressable
                              onPress={() => handleSendRequest(u)}
                              disabled={Boolean(sendingToUserId)}
                              style={({ pressed }) => [
                                styles.addBtn,
                                pressed && styles.pressed,
                              ]}>
                              {isSending ? (
                                <ActivityIndicator size="small" color="#18181B" />
                              ) : (
                                <Text style={styles.addBtnText}>Ekle</Text>
                              )}
                            </Pressable>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* LOADING / ERROR FOR DASHBOARD */}
              {isLoading &&
              friends.length === 0 &&
              incomingRequests.length === 0 &&
              outgoingRequests.length === 0 ? (
                <View style={styles.centerState}>
                  <ActivityIndicator size="large" color="#FFBE1A" />
                  <Text style={[styles.stateSub, { color: subColor }]}>
                    Arkadaşlar yükleniyor...
                  </Text>
                </View>
              ) : dashboardError ? (
                <View style={styles.centerState}>
                  <Text style={[styles.stateTitle, { color: textColor }]}>
                    Bağlantı Hatası
                  </Text>
                  <Text style={[styles.stateSub, { color: subColor }]}>
                    {dashboardError}
                  </Text>
                  <Pressable
                    onPress={() => loadDashboard(false)}
                    style={({ pressed }) => [
                      styles.retryBtn,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.retryBtnText}>Tekrar Dene</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  {/* INCOMING REQUESTS */}
                  {incomingRequests.length > 0 && (
                    <View
                      style={[
                        styles.sectionCard,
                        { backgroundColor: cardBg, borderColor: borderCol },
                      ]}>
                      <Text style={[styles.sectionTitle, { color: textColor }]}>
                        Gelen İstekler ({incomingRequests.length})
                      </Text>

                      {incomingRequests.map((req) => {
                        const isAccepting =
                          busyActionId === `accept:${req.friendshipId}`;
                        const isRejecting =
                          busyActionId === `reject:${req.friendshipId}`;

                        return (
                          <View
                            key={String(req.friendshipId)}
                            style={[styles.userRow, { borderTopColor: borderCol }]}>
                            <SimpleAvatar
                              uri={req.user.avatarUrl}
                              name={req.user.displayName}
                              size={40}
                              fallbackBg={inputBg}
                            />
                            <View style={styles.userRowInfo}>
                              <Text
                                style={[styles.userRowName, { color: textColor }]}
                                numberOfLines={1}>
                                {req.user.displayName}
                              </Text>
                              {req.user.username && (
                                <Text
                                  style={[styles.userRowHandle, { color: subColor }]}>
                                  @{req.user.username}
                                </Text>
                              )}
                            </View>

                            <View style={styles.reqActions}>
                              <Pressable
                                onPress={() => handleAcceptRequest(req)}
                                disabled={Boolean(busyActionId)}
                                style={({ pressed }) => [
                                  styles.acceptBtn,
                                  pressed && styles.pressed,
                                ]}>
                                {isAccepting ? (
                                  <ActivityIndicator size="small" color="#18181B" />
                                ) : (
                                  <Text style={styles.acceptBtnText}>Kabul</Text>
                                )}
                              </Pressable>

                              <Pressable
                                onPress={() => handleRejectRequest(req)}
                                disabled={Boolean(busyActionId)}
                                style={({ pressed }) => [
                                  styles.rejectBtn,
                                  {
                                    backgroundColor: inputBg,
                                    borderColor: borderCol,
                                  },
                                  pressed && styles.pressed,
                                ]}>
                                {isRejecting ? (
                                  <ActivityIndicator size="small" color="#EF4444" />
                                ) : (
                                  <Text style={styles.rejectBtnText}>Reddet</Text>
                                )}
                              </Pressable>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}

                  {/* OUTGOING REQUESTS */}
                  {outgoingRequests.length > 0 && (
                    <View
                      style={[
                        styles.sectionCard,
                        { backgroundColor: cardBg, borderColor: borderCol },
                      ]}>
                      <Text style={[styles.sectionTitle, { color: textColor }]}>
                        Gönderilen İstekler ({outgoingRequests.length})
                      </Text>

                      {outgoingRequests.map((req) => {
                        const isCanceling =
                          busyActionId === `cancel:${req.friendshipId}`;

                        return (
                          <View
                            key={String(req.friendshipId)}
                            style={[styles.userRow, { borderTopColor: borderCol }]}>
                            <SimpleAvatar
                              uri={req.user.avatarUrl}
                              name={req.user.displayName}
                              size={40}
                              fallbackBg={inputBg}
                            />
                            <View style={styles.userRowInfo}>
                              <Text
                                style={[styles.userRowName, { color: textColor }]}
                                numberOfLines={1}>
                                {req.user.displayName}
                              </Text>
                              {req.user.username && (
                                <Text
                                  style={[styles.userRowHandle, { color: subColor }]}>
                                  @{req.user.username}
                                </Text>
                              )}
                            </View>

                            <Pressable
                              onPress={() => handleCancelRequest(req)}
                              disabled={Boolean(busyActionId)}
                              style={({ pressed }) => [
                                styles.cancelReqBtn,
                                {
                                  backgroundColor: inputBg,
                                  borderColor: borderCol,
                                },
                                pressed && styles.pressed,
                              ]}>
                              {isCanceling ? (
                                <ActivityIndicator size="small" color={subColor} />
                              ) : (
                                <Text
                                  style={[
                                    styles.cancelReqText,
                                    { color: textColor },
                                  ]}>
                                  İptal
                                </Text>
                              )}
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  )}

                  {/* FRIENDS LIST */}
                  <Text style={[styles.listHeading, { color: textColor }]}>
                    Arkadaşlarım ({friends.length})
                  </Text>

                  {friends.length === 0 ? (
                    <View
                      style={[
                        styles.emptyFriendsCard,
                        { backgroundColor: cardBg, borderColor: borderCol },
                      ]}>
                      <Text style={[styles.stateTitle, { color: textColor }]}>
                        Henüz Arkadaşın Yok
                      </Text>
                      <Text style={[styles.stateSub, { color: subColor }]}>
                        Yukarıdaki arama kutusundan kullanıcı adı ile arkadaş
                        ekleyebilirsin.
                      </Text>
                    </View>
                  ) : (
                    friends.map((friend) => {
                      const lastDate = formatTurkishDate(friend.lastAnimeAddedAt);
                      return (
                        <Pressable
                          key={friend.friendId}
                          onPress={() => handleOpenFriendDetail(friend)}
                          style={({ pressed }) => [
                            styles.friendCard,
                            { backgroundColor: cardBg, borderColor: borderCol },
                            pressed && styles.pressed,
                          ]}>
                          <SimpleAvatar
                            uri={friend.avatarUrl}
                            name={friend.displayName}
                            size={50}
                            fallbackBg={inputBg}
                          />

                          <View style={styles.friendCardBody}>
                            <View style={styles.friendTopRow}>
                              <Text
                                style={[styles.friendName, { color: textColor }]}
                                numberOfLines={1}>
                                {friend.displayName}
                              </Text>
                              {friend.username && (
                                <Text
                                  style={styles.friendHandleInline}
                                  numberOfLines={1}>
                                  @{friend.username}
                                </Text>
                              )}
                            </View>

                            <Text style={[styles.friendStatsText, { color: subColor }]}>
                              {friend.animeCount} anime · {friend.watchedEpisodes} bölüm
                              izlendi
                            </Text>

                            {friend.lastAnimeTitle ? (
                              <Text
                                style={[styles.friendLastAdded, { color: subColor }]}
                                numberOfLines={1}>
                                Son eklenen: {friend.lastAnimeTitle}
                                {lastDate ? ` · ${lastDate}` : ''}
                              </Text>
                            ) : (
                              <Text
                                style={[styles.friendLastAdded, { color: subColor }]}>
                                Henüz anime eklenmemiş
                              </Text>
                            )}
                          </View>
                        </Pressable>
                      );
                    })
                  )}
                </>
              )}
            </ScrollView>
          </>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    paddingVertical: 6,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  removeFriendBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  removeFriendText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  detailListContent: {
    padding: 16,
    gap: 10,
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  inlineErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    fontSize: 12.5,
    color: '#EF4444',
    flex: 1,
  },
  retryInlineText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFBE1A',
    marginLeft: 8,
  },
  helperText: {
    fontSize: 13,
  },
  resultsList: {
    marginTop: 2,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    marginTop: 8,
    borderTopWidth: 1,
    gap: 10,
  },
  userRowInfo: {
    flex: 1,
    gap: 2,
  },
  userRowName: {
    fontSize: 14,
    fontWeight: '700',
  },
  userRowHandle: {
    fontSize: 12,
  },
  addBtn: {
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#18181B',
  },
  tagPill: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reqActions: {
    flexDirection: 'row',
    gap: 6,
  },
  acceptBtn: {
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#18181B',
  },
  rejectBtn: {
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  cancelReqBtn: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelReqText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  listHeading: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  emptyFriendsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  friendCardBody: {
    flex: 1,
    gap: 4,
  },
  friendTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  friendName: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  friendHandleInline: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFBE1A',
  },
  friendStatsText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  friendLastAdded: {
    fontSize: 12,
  },
  friendSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 4,
  },
  friendSummaryInfo: {
    flex: 1,
    gap: 3,
  },
  friendSummaryName: {
    fontSize: 17,
    fontWeight: '800',
  },
  usernameAccent: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFBE1A',
  },
  friendSummaryStats: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  animeRow: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 12,
  },
  animePosterWrap: {
    width: 60,
    height: 86,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  animePoster: {
    width: '100%',
    height: '100%',
  },
  posterFallback: {
    fontSize: 14,
    fontWeight: '800',
  },
  animeRowInfo: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  animeTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  animeMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  animeMetaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  animeBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '700',
  },
  animeDateText: {
    fontSize: 11.5,
  },
  centerState: {
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 18,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#18181B',
  },
  pressed: {
    opacity: 0.75,
  },
});
