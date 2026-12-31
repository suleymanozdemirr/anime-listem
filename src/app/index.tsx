import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Pressable,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnime, AnimeProvider } from '@/context/AnimeContext';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/anime/Header';
import { SearchBar } from '@/components/anime/SearchBar';
import { ListsHeader } from '@/components/anime/ListsHeader';
import { StatusTabs } from '@/components/anime/StatusTabs';
import { AnimeCard } from '@/components/anime/AnimeCard';
import { AnimeListRow } from '@/components/anime/AnimeListRow';
import { AnimeDetailModal } from '@/components/anime/AnimeDetailModal';
import { GuestMigrationModal } from '@/components/anime/GuestMigrationModal';
import { UsernameSetupModal } from '@/components/anime/UsernameSetupModal';
import { ScheduleView } from '@/components/anime/ScheduleView';
import { GuestAuthScreen } from '@/components/anime/GuestAuthScreen';
import { ProfileView } from '@/components/anime/ProfileView';
import {
  CustomBottomBar,
  NavTabId,
  ENABLE_SEARCH_TAB,
  getBottomBarInset,
} from '@/components/anime/CustomBottomBar';
import { AnimeItem } from '@/types/anime';

const EMPTY_ANIME_LIST: AnimeItem[] = [];

function AnimeDashboardContent() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    filteredMyList,
    filteredCatalog,
    searchResults,
    searchCanFetch,
    hasSubmittedSearch,
    isSearchingApi,
    isLoadingMoreSearch,
    searchHasNextPage,
    searchError,
    executeSearch,
    loadMoreSearch,
    pickLuckyAnime,
    isLoadingCatalog,
    isLoadingMoreCatalog,
    hasMoreCatalog,
    catalogError,
    myListError,
    clearMyListError,
    refresh,
    loadMoreCatalog,
    isDarkMode,
    setStatusFilter,
    selectedGenres,
    clearGenres,
    listSearchQuery,
    statusFilter,
    clearListFilters,
  } = useAnime();

  const [currentTab, setCurrentTab] = useState<NavTabId>('home');
  const [homeSection, setHomeSection] = useState<'catalog' | 'schedule'>('catalog');
  const [selectedAnime, setSelectedAnime] = useState<AnimeItem | null>(null);
  const [isPickingLucky, setIsPickingLucky] = useState(false);
  const [luckyError, setLuckyError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const bottomBarPadding = getBottomBarInset(insets.bottom);
  const showSearchActionBar = currentTab === 'search' && !hasSubmittedSearch;
  const effectiveBottomPadding = showSearchActionBar
    ? bottomBarPadding + 64
    : bottomBarPadding;

  const bgColor = isDarkMode ? '#121316' : '#FFFFFF';
  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subTextColor = isDarkMode ? '#A1A1AA' : '#71717A';

  // Determine what data to display based on active tab
  let displayData: AnimeItem[] = EMPTY_ANIME_LIST;
  let headerTitle = 'Öne Çıkan Animeler';

  if (currentTab === 'search') {
    displayData = hasSubmittedSearch ? searchResults : EMPTY_ANIME_LIST;
    headerTitle = 'Anime Ara';
  } else if (currentTab === 'favorites') {
    displayData = filteredMyList;
    headerTitle = 'Favorilerim & Listem';
  } else {
    displayData = filteredCatalog;
    headerTitle = 'Öne Çıkan Animeler';
  }

  const handleSelectTab = useCallback(
    (tab: NavTabId) => {
      if (tab === 'search' && !ENABLE_SEARCH_TAB) return;
      setCurrentTab(tab);
      if (tab === 'home') {
        setStatusFilter('all');
      }
    },
    [setStatusFilter]
  );

  const handleProfilePress = useCallback(() => {
    setCurrentTab('profile');
  }, []);

  const renderHomeSwitcher = useCallback(
    () => (
      <View
        style={[
          styles.homeSwitcherRow,
          {
            backgroundColor: isDarkMode ? '#1E2026' : '#F4F4F5',
            borderColor: isDarkMode ? '#2E323C' : '#E5E7EB',
          },
        ]}>
        <Pressable
          onPress={() => setHomeSection('catalog')}
          style={[
            styles.homeSwitchBtn,
            homeSection === 'catalog' && styles.homeSwitchBtnActive,
          ]}>
          <Text
            style={[
              styles.homeSwitchText,
              {
                color:
                  homeSection === 'catalog'
                    ? '#18181B'
                    : isDarkMode
                      ? '#A1A1AA'
                      : '#71717A',
              },
              homeSection === 'catalog' && styles.homeSwitchTextActive,
            ]}>
            Öne Çıkanlar
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setHomeSection('schedule')}
          style={[
            styles.homeSwitchBtn,
            homeSection === 'schedule' && styles.homeSwitchBtnActive,
          ]}>
          <Text
            style={[
              styles.homeSwitchText,
              {
                color:
                  homeSection === 'schedule'
                    ? '#18181B'
                    : isDarkMode
                      ? '#A1A1AA'
                      : '#71717A',
              },
              homeSection === 'schedule' && styles.homeSwitchTextActive,
            ]}>
            Takvim
          </Text>
        </Pressable>
      </View>
    ),
    [homeSection, isDarkMode]
  );

  const renderScheduleHeader = useCallback(
    () => (
      <View style={styles.scheduleHeaderBleed}>
        <Header onProfilePress={handleProfilePress} />
        {renderHomeSwitcher()}
      </View>
    ),
    [handleProfilePress, renderHomeSwitcher]
  );

  const renderListHeader = useCallback(
    () => (
      <View>
        {/* Top Bar with app icon, theme switcher, and avatar */}
        <Header onProfilePress={handleProfilePress} />

        {/* Home section switcher (Öne Çıkanlar / Takvim) */}
        {currentTab === 'home' && renderHomeSwitcher()}

        {/* Search Bar & Category Chips shown exclusively on Ara tab */}
        {ENABLE_SEARCH_TAB && currentTab === 'search' && (
          <SearchBar autoFocus={false} />
        )}

        {/* Status Filter Tabs above summary bar in "Favoriler" */}
        {currentTab === 'favorites' && <StatusTabs />}

        {/* Section Title / Entries Summary & Sort/Filter Controls (hidden on Search before results) */}
        {currentTab !== 'search' && (
          <ListsHeader
            title={headerTitle}
            count={displayData.length}
            showEntriesSummary={currentTab === 'favorites'}
          />
        )}
      </View>
    ),
    [currentTab, displayData.length, handleProfilePress, headerTitle, renderHomeSwitcher]
  );

  const renderEmptyState = () => {
    if (currentTab === 'search') {
      if (!hasSubmittedSearch) {
        return null;
      }

      if (isSearchingApi) {
        return (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#FFBE1A" />
            <Text style={[styles.loadingText, { color: subTextColor }]}>
              Animeler aranıyor...
            </Text>
          </View>
        );
      }

      if (searchError) {
        return (
          <View style={styles.centerContainer}>
            <Text style={[styles.emptyTitle, { color: textColor }]}>
              Arama Başarısız Oldu
            </Text>
            <Text style={[styles.emptySubtitle, { color: subTextColor }]}>
              {searchError}
            </Text>
            <Pressable style={styles.retryBtn} onPress={executeSearch}>
              <Text style={styles.retryBtnText}>Tekrar Dene</Text>
            </Pressable>
          </View>
        );
      }

      return (
        <View style={styles.centerContainer}>
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            Sonuç bulunamadı
          </Text>
          <Text style={[styles.emptySubtitle, { color: subTextColor }]}>
            Arama teriminizi veya seçili kategorileri değiştirip tekrar deneyin.
          </Text>
        </View>
      );
    }

    if (isLoadingCatalog) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={[styles.loadingText, { color: subTextColor }]}>
            Tenrai API'den animeler yükleniyor...
          </Text>
        </View>
      );
    }

    if (catalogError) {
      return (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            Tenrai API Bağlantı Hatası
          </Text>
          <Text style={[styles.emptySubtitle, { color: subTextColor }]}>{catalogError}</Text>
          <Pressable style={styles.retryBtn} onPress={refresh}>
            <Text style={styles.retryBtnText}>Tekrar Dene</Text>
          </Pressable>
        </View>
      );
    }

    if (currentTab === 'favorites') {
      const hasFilters =
        statusFilter !== 'all' ||
        selectedGenres.length > 0 ||
        listSearchQuery.trim().length > 0;

      return (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            {hasFilters ? 'Eşleşen Anime Bulunamadı' : 'Listeniz Henüz Boş'}
          </Text>
          <Text style={[styles.emptySubtitle, { color: subTextColor }]}>
            {hasFilters
              ? 'Seçili kategori veya filtre kriterlerine uygun anime bulunmuyor.'
              : 'Bu kategoride henüz anime bulunmuyor. Keşfet sekmesinden listene ekleyebilirsin.'}
          </Text>
          <Pressable
            style={styles.retryBtn}
            onPress={hasFilters ? clearListFilters : () => handleSelectTab('home')}>
            <Text style={styles.retryBtnText}>
              {hasFilters ? 'Filtreleri Temizle' : 'Animeleri Keşfet'}
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyEmoji}>🍙</Text>
        <Text style={[styles.emptyTitle, { color: textColor }]}>Anime Bulunamadı</Text>
        <Text style={[styles.emptySubtitle, { color: subTextColor }]}>
          Seçili tür filtresine uygun anime bulunamadı.
        </Text>
        {selectedGenres.length > 0 && (
          <Pressable style={styles.retryBtn} onPress={clearGenres}>
            <Text style={styles.retryBtnText}>Filtreleri Temizle</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const handleOpenAnime = useCallback((anime: AnimeItem) => {
    setSelectedAnime(anime);
  }, []);

  const handleLuckyPress = useCallback(async () => {
    if (isPickingLucky) return;
    setIsPickingLucky(true);
    setLuckyError(null);
    try {
      const picked = await pickLuckyAnime();
      if (picked) {
        setSelectedAnime(picked);
      } else {
        setLuckyError('Eşleşen rastgele anime bulunamadı.');
      }
    } catch {
      setLuckyError('Rastgele anime getirilemedi. Bağlantınızı kontrol edin.');
    } finally {
      setIsPickingLucky(false);
    }
  }, [isPickingLucky, pickLuckyAnime]);

  const keyExtractor = useCallback((item: AnimeItem) => item.id, []);

  const renderListItem = useCallback(
    ({ item }: { item: AnimeItem }) =>
      currentTab === 'favorites' ? (
        <AnimeListRow anime={item} onPress={handleOpenAnime} />
      ) : (
        <AnimeCard anime={item} onPress={handleOpenAnime} />
      ),
    [currentTab, handleOpenAnime]
  );

  const renderFooter = useCallback(() => {
    const loadingMore =
      (currentTab === 'home' && isLoadingMoreCatalog) ||
      (currentTab === 'search' && isLoadingMoreSearch);
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#FFBE1A" />
      </View>
    );
  }, [currentTab, isLoadingMoreCatalog, isLoadingMoreSearch]);

  const isGuestAuthView = currentTab === 'profile' && !isAuthLoading && !user;

  if (isGuestAuthView) {
    return (
      <View style={styles.rootContainer}>
        <GuestAuthScreen onClose={() => setCurrentTab('home')} />
        <UsernameSetupModal />
      </View>
    );
  }

  return (
    <View style={[styles.rootContainer, { backgroundColor: bgColor }]}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={styles.safeArea}>

        {myListError && (
          <View style={styles.syncErrorBanner}>
            <Text style={styles.syncErrorText} numberOfLines={2}>
              {myListError}
            </Text>
            <Pressable onPress={clearMyListError} hitSlop={8}>
              <Text style={styles.syncErrorDismiss}>Kapat</Text>
            </Pressable>
          </View>
        )}

        {currentTab === 'profile' ? (
          <>
            <Header onProfilePress={() => setCurrentTab('profile')} />
            <ProfileView onBack={() => setCurrentTab('home')} />
          </>
        ) : currentTab === 'home' && homeSection === 'schedule' ? (
          <ScheduleView
            onSelectAnime={handleOpenAnime}
            ListHeaderComponent={renderScheduleHeader}
          />
        ) : (
          /* Discovery 2-Column Grid (Home) vs Vertical List (Favorites) */
          <FlatList
            key={currentTab === 'favorites' ? 'favorites-list' : 'catalog-grid'}
            data={displayData}
            keyExtractor={keyExtractor}
            numColumns={currentTab === 'favorites' ? 1 : 2}
            ListHeaderComponent={renderListHeader}
            ListEmptyComponent={renderEmptyState}
            ListFooterComponent={renderFooter}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: effectiveBottomPadding },
            ]}
            columnWrapperStyle={
              currentTab !== 'favorites' && displayData.length > 0
                ? styles.columnWrapper
                : undefined
            }
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={6}
            windowSize={5}
            removeClippedSubviews
            onEndReached={
              currentTab === 'home' && hasMoreCatalog
                ? loadMoreCatalog
                : currentTab === 'search' && hasSubmittedSearch && searchHasNextPage
                  ? loadMoreSearch
                  : undefined
            }
            onEndReachedThreshold={0.4}
            refreshControl={
              currentTab === 'search' ? undefined : (
                <RefreshControl
                  refreshing={isLoadingCatalog}
                  onRefresh={refresh}
                  tintColor="#FFBE1A"
                  colors={['#FFBE1A']}
                />
              )
            }
            renderItem={renderListItem}
          />
        )}

        {/* Fixed Search Action Buttons above CustomBottomBar */}
        {showSearchActionBar && (
          <View
            style={[
              styles.searchFixedFooter,
              {
                bottom: bottomBarPadding - 6,
                backgroundColor: bgColor,
                borderTopColor: isDarkMode ? '#24262E' : '#E5E7EB',
              },
            ]}>
            {luckyError && (
              <Text style={styles.luckyErrorText}>{luckyError}</Text>
            )}
            <View style={styles.searchFixedButtonsRow}>
              <Pressable
                onPress={executeSearch}
                disabled={!searchCanFetch || isSearchingApi || isPickingLucky}
                style={({ pressed }) => [
                  styles.searchPrimaryBtn,
                  (!searchCanFetch || isSearchingApi || isPickingLucky) &&
                    styles.searchBtnDisabled,
                  pressed && searchCanFetch && styles.pressed,
                ]}>
                <Text style={styles.searchPrimaryBtnText}>Getir</Text>
              </Pressable>

              <Pressable
                onPress={handleLuckyPress}
                disabled={isPickingLucky || isSearchingApi}
                style={({ pressed }) => [
                  styles.searchLuckyBtn,
                  {
                    backgroundColor: isDarkMode ? '#1E2026' : '#F4F4F5',
                    borderColor: isDarkMode ? '#2E323C' : '#E5E7EB',
                  },
                  (isPickingLucky || isSearchingApi) && styles.searchBtnDisabled,
                  pressed && styles.pressed,
                ]}>
                {isPickingLucky ? (
                  <ActivityIndicator size="small" color="#FFBE1A" />
                ) : (
                  <Text style={[styles.searchLuckyBtnText, { color: textColor }]}>
                    Şansıma
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}

        {/* Anime Detail & Edit Modal */}
        <AnimeDetailModal
          anime={selectedAnime}
          visible={selectedAnime !== null}
          onClose={() => setSelectedAnime(null)}
        />

        {/* Guest List -> Account Migration Prompt */}
        <GuestMigrationModal />

        {/* Mandatory Username Setup if default user_<hex> */}
        <UsernameSetupModal />
      </SafeAreaView>

      {/* Bottom Nav — outside SafeAreaView so it's never clipped */}
      <CustomBottomBar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        listCount={filteredMyList.length}
      />
    </View>
  );
}

export default function AnimeDashboardScreen() {
  return (
    <AnimeProvider>
      <AnimeDashboardContent />
    </AnimeProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 110,
  },
  columnWrapper: {
    paddingHorizontal: 16,
    gap: 14,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 24,
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 290,
  },
  retryBtn: {
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 10,
  },
  retryBtnText: {
    color: '#18181B',
    fontWeight: '700',
    fontSize: 13,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncErrorBanner: {
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  syncErrorText: {
    flex: 1,
    color: '#F87171',
    fontSize: 12.5,
    fontWeight: '600',
  },
  syncErrorDismiss: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
  searchFixedFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  luckyErrorText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  searchFixedButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchPrimaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPrimaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#18181B',
  },
  searchLuckyBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchLuckyBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  searchBtnDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
  homeSwitcherRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  homeSwitchBtn: {
    flex: 1,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeSwitchBtnActive: {
    backgroundColor: '#FFBE1A',
  },
  homeSwitchText: {
    fontSize: 13,
    fontWeight: '600',
  },
  homeSwitchTextActive: {
    fontWeight: '800',
  },
  scheduleHeaderBleed: {
    marginHorizontal: -16,
  },
});
