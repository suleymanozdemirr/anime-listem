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
import { Header } from '@/components/anime/Header';
import { SearchBar } from '@/components/anime/SearchBar';
import { ListsHeader } from '@/components/anime/ListsHeader';
import { StatusTabs } from '@/components/anime/StatusTabs';
import { AnimeCard } from '@/components/anime/AnimeCard';
import { AnimeListRow } from '@/components/anime/AnimeListRow';
import { AnimeDetailModal } from '@/components/anime/AnimeDetailModal';
import { GuestMigrationModal } from '@/components/anime/GuestMigrationModal';
import { ProfileView } from '@/components/anime/ProfileView';
import {
  CustomBottomBar,
  NavTabId,
  ENABLE_SEARCH_TAB,
  getBottomBarInset,
} from '@/components/anime/CustomBottomBar';
import { AnimeItem } from '@/types/anime';

function AnimeDashboardContent() {
  const {
    filteredMyList,
    filteredCatalog,
    searchResults,
    searchQuery,
    isSearchingApi,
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
  const [selectedAnime, setSelectedAnime] = useState<AnimeItem | null>(null);
  const insets = useSafeAreaInsets();
  const bottomBarPadding = getBottomBarInset(insets.bottom);

  const bgColor = isDarkMode ? '#121316' : '#FFFFFF';
  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subTextColor = isDarkMode ? '#A1A1AA' : '#71717A';

  const isSearching = ENABLE_SEARCH_TAB && searchQuery.trim().length > 0;

  // Determine what data to display based on active tab
  let displayData: AnimeItem[] = [];
  let headerTitle = 'Öne Çıkanlar';

  if (
    ENABLE_SEARCH_TAB &&
    (currentTab === 'search' || (isSearching && currentTab !== 'favorites' && currentTab !== 'profile'))
  ) {
    displayData = searchResults.length > 0 ? searchResults : filteredCatalog;
    headerTitle = isSearching ? `Sonuçlar: "${searchQuery}"` : 'Tenrai Arama & Keşfet';
  } else if (currentTab === 'favorites') {
    displayData = filteredMyList;
    headerTitle = 'Favorilerim & Listem';
  } else {
    displayData = filteredCatalog;
    headerTitle = 'Öne Çıkan Animeler';
  }

  const handleSelectTab = (tab: NavTabId) => {
    if (tab === 'search' && !ENABLE_SEARCH_TAB) return;
    setCurrentTab(tab);
    if (tab === 'home') {
      setStatusFilter('all');
    }
  };

  const listHeaderElement = (
    <View>
      {/* Top Bar with app icon, theme switcher, and avatar */}
      <Header onProfilePress={() => setCurrentTab('profile')} />

      {/* Expandable Live Tenrai Search Bar (rendered only when Search tab is enabled) */}
      {ENABLE_SEARCH_TAB && (isSearching || currentTab === 'search') && (
        <SearchBar
          placeholder="Tenrai API'de anime ara..."
          autoFocus={currentTab === 'search'}
        />
      )}

      {/* Status Filter Tabs above summary bar in "Favoriler" */}
      {currentTab === 'favorites' && !isSearching && <StatusTabs />}

      {/* Section Title / Entries Summary & Sort/Filter Controls */}
      <ListsHeader
        title={headerTitle}
        count={displayData.length}
        showEntriesSummary={currentTab === 'favorites' && !isSearching}
      />
    </View>
  );

  const renderEmptyState = () => {
    if (isSearching && isSearchingApi) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#FFBE1A" />
          <Text style={[styles.loadingText, { color: subTextColor }]}>
            Tenrai API'de aranıyor...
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

    if (isSearching) {
      return (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            Sonuç Bulunamadı
          </Text>
          <Text style={[styles.emptySubtitle, { color: subTextColor }]}>
            "{searchQuery}" için Tenrai API'de eşleşen anime bulunamadı. Başka bir kelime deneyin.
          </Text>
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
    if (currentTab !== 'home' || !isLoadingMoreCatalog) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#3B82F6" />
      </View>
    );
  }, [currentTab, isLoadingMoreCatalog]);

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
        ) : (
          /* Discovery 2-Column Grid (Home) vs Vertical List (Favorites) */
          <FlatList
            key={currentTab === 'favorites' ? 'favorites-list' : 'catalog-grid'}
            data={displayData}
            keyExtractor={keyExtractor}
            numColumns={currentTab === 'favorites' ? 1 : 2}
            ListHeaderComponent={listHeaderElement}
            ListEmptyComponent={renderEmptyState}
            ListFooterComponent={renderFooter}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: bottomBarPadding },
            ]}
            columnWrapperStyle={
              currentTab !== 'favorites' && displayData.length > 0
                ? styles.columnWrapper
                : undefined
            }
            showsVerticalScrollIndicator={false}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews
            onEndReached={
              currentTab === 'home' && hasMoreCatalog ? loadMoreCatalog : undefined
            }
            onEndReachedThreshold={0.4}
            refreshControl={
              <RefreshControl
                refreshing={isLoadingCatalog || isSearchingApi}
                onRefresh={refresh}
                tintColor="#3B82F6"
                colors={['#3B82F6']}
              />
            }
            renderItem={renderListItem}
          />
        )}

        {/* Anime Detail & Edit Modal */}
        <AnimeDetailModal
          anime={selectedAnime}
          visible={selectedAnime !== null}
          onClose={() => setSelectedAnime(null)}
        />

        {/* Guest List -> Account Migration Prompt */}
        <GuestMigrationModal />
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
});
