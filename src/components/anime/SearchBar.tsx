import React, { useEffect, useState, useMemo, memo } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  Text,
  ActivityIndicator,
} from 'react-native';
import { useAnime, useAnimeSearchQuery } from '@/context/AnimeContext';
import { SearchIcon, CloseIcon } from '@/components/icons/AppIcons';
import {
  tenraiApi,
  GenreCategoryFilter,
  TenraiGenreItem,
} from '@/services/tenraiApi';

const TAXONOMY_TABS: { id: GenreCategoryFilter; label: string }[] = [
  { id: 'genres', label: 'Türler' },
  { id: 'themes', label: 'Temalar' },
  { id: 'demographics', label: 'Kitle' },
];

const TAXONOMY_TR_MAP: Record<string, string> = {
  // Genres
  Action: 'Aksiyon',
  Adventure: 'Macera',
  'Avant Garde': 'Avangart',
  'Award Winning': 'Ödüllü',
  'Boys Love': 'Erkek Aşkı',
  Comedy: 'Komedi',
  Drama: 'Dram',
  Ecchi: 'Ecchi',
  Fantasy: 'Fantastik',
  'Girls Love': 'Kadın Aşkı',
  Gourmet: 'Gurme',
  Horror: 'Korku',
  Mystery: 'Gizem',
  Romance: 'Romantik',
  'Sci-Fi': 'Bilim Kurgu',
  'Slice of Life': 'Günlük Yaşam',
  Sports: 'Spor',
  Supernatural: 'Doğaüstü',
  Suspense: 'Gerilim',
  // Demographics
  Josei: 'Josei (Yetişkin Kadın)',
  Kids: 'Çocuklar',
  Seinen: 'Seinen (Yetişkin Erkek)',
  Shoujo: 'Shoujo (Genç Kız)',
  Shounen: 'Shounen (Genç Erkek)',
  // Common Themes
  'Adult Cast': 'Yetişkin Kadro',
  Anthropomorphic: 'Antropomorfik',
  CGDCT: 'Sevimli Kızlar',
  Childcare: 'Çocuk Bakımı',
  'Combat Sports': 'Dövüş Sporları',
  Crossdressing: 'Kılık Değiştirme',
  Delinquents: 'Asiler',
  Detective: 'Dedektif',
  Educational: 'Eğitici',
  'Gag Humor': 'Absürt Mizah',
  Gore: 'Vahşet',
  Harem: 'Harem',
  'High Stakes Game': 'Yüksek Riskli Oyun',
  Historical: 'Tarihi',
  'Idols (Female)': 'İdol (Kadın)',
  'Idols (Male)': 'İdol (Erkek)',
  Isekai: 'Isekai (Başka Dünya)',
  Iyashikei: 'Rahatlatıcı',
  'Love Polygon': 'Aşk Üçgeni',
  'Magical Sex Shift': 'Büyülü Cinsiyet Değişimi',
  'Mahou Shoujo': 'Büyülü Kız',
  'Martial Arts': 'Dövüş Sanatları',
  Mecha: 'Mecha (Robot)',
  Medical: 'Tıbbi',
  Military: 'Askeri',
  Music: 'Müzik',
  Mythology: 'Mitoloji',
  'Organized Crime': 'Organize Suç',
  'Otaku Culture': 'Otaku Kültürü',
  Parody: 'Parodi',
  'Performing Arts': 'Sahne Sanatları',
  Pets: 'Evcil Hayvanlar',
  Psychological: 'Psikolojik',
  Racing: 'Yarış',
  Reincarnation: 'Reenkarnasyon',
  'Reverse Harem': 'Ters Harem',
  Samurai: 'Samuray',
  School: 'Okul',
  Showbiz: 'Gösteri Dünyası',
  Space: 'Uzay',
  'Strategy Game': 'Strateji Oyunu',
  'Super Power': 'Süper Güç',
  Survival: 'Hayatta Kalma',
  'Team Sports': 'Takım Sporları',
  'Time Travel': 'Zaman Yolculuğu',
  'Urban Fantasy': 'Şehir Fantastiği',
  Vampire: 'Vampir',
  'Video Game': 'Video Oyunu',
  'Visual Arts': 'Görsel Sanatlar',
  Workplace: 'İş Hayatı',
};

const getTurkishTaxonomyLabel = (name: string): string =>
  TAXONOMY_TR_MAP[name] ?? name;

interface SearchBarProps {
  placeholder?: string;
  autoFocus?: boolean;
}

const SearchBarComponent: React.FC<SearchBarProps> = ({
  placeholder = 'Anime adı yazın (en az 3 harf)...',
  autoFocus = false,
}) => {
  const { searchQuery, setSearchQuery } = useAnimeSearchQuery();
  const {
    searchGenreIds,
    toggleSearchGenre,
    executeSearch,
    returnToSearchFilters,
    clearSearch,
    hasSubmittedSearch,
    isDarkMode,
    isSearchingApi,
  } = useAnime();

  const [activeTab, setActiveTab] = useState<GenreCategoryFilter>('genres');
  const [taxonomyMap, setTaxonomyMap] = useState<
    Partial<Record<GenreCategoryFilter, TenraiGenreItem[]>>
  >({});
  const [isLoadingTaxonomy, setIsLoadingTaxonomy] = useState(false);
  const [taxonomyError, setTaxonomyError] = useState<string | null>(null);

  const loadTaxonomy = async (tab: GenreCategoryFilter) => {
    if (taxonomyMap[tab]) return;
    setIsLoadingTaxonomy(true);
    setTaxonomyError(null);
    try {
      const items = await tenraiApi.getAnimeGenres(tab);
      setTaxonomyMap((prev) => ({ ...prev, [tab]: items }));
    } catch {
      setTaxonomyError('Kategoriler yüklenemedi.');
    } finally {
      setIsLoadingTaxonomy(false);
    }
  };

  useEffect(() => {
    loadTaxonomy(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const sortedItems = useMemo(() => {
    const raw = taxonomyMap[activeTab] ?? [];
    return [...raw]
      .map((item) => ({
        id: item.mal_id,
        label: getTurkishTaxonomyLabel(item.name),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'tr'));
  }, [taxonomyMap, activeTab]);

  const bgColor = isDarkMode ? '#1E2026' : '#F4F4F5';
  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const borderColor = isDarkMode ? '#2E323C' : '#E5E7EB';

  const selectedCount = searchGenreIds.length;
  const canFetch = selectedCount > 0 || searchQuery.trim().length >= 3;

  return (
    <View style={styles.container}>
      {/* Title */}
      <Text style={[styles.heading, { color: textColor }]}>
        Bugün ne izlesek?
      </Text>

      {/* Search Input */}
      <View style={[styles.inputWrapper, { backgroundColor: bgColor, borderColor }]}>
        <SearchIcon size={17} color={subColor} style={styles.searchIcon} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={placeholder}
          placeholderTextColor={subColor}
          style={[styles.input, { color: textColor }]}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={autoFocus}
          returnKeyType="search"
          onSubmitEditing={() => {
            if (canFetch) executeSearch();
          }}
        />

        {isSearchingApi ? (
          <ActivityIndicator size="small" color="#FFBE1A" style={styles.spinner} />
        ) : searchQuery.length > 0 ? (
          <Pressable
            onPress={() => setSearchQuery('')}
            style={styles.clearInputBtn}
            hitSlop={8}>
            <CloseIcon size={13} color={subColor} />
          </Pressable>
        ) : null}
      </View>

      {hasSubmittedSearch ? (
        /* Compact Bar Above Results */
        <View style={styles.resultsTopRow}>
          <Pressable
            onPress={returnToSearchFilters}
            style={({ pressed }) => [
              styles.changeFiltersBtn,
              { backgroundColor: bgColor, borderColor },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.changeFiltersText, { color: textColor }]}>
              Kategorileri değiştir
              {selectedCount > 0 ? ` (${selectedCount})` : ''}
            </Text>
          </Pressable>

          <Pressable
            onPress={clearSearch}
            hitSlop={8}
            style={({ pressed }) => [styles.clearLinkBtn, pressed && styles.pressed]}>
            <Text style={[styles.clearLinkText, { color: subColor }]}>Temizle</Text>
          </Pressable>
        </View>
      ) : (
        /* Category Selection Screen */
        <>
          {/* 3 Taxonomy Tabs: Türler, Temalar, Kitle */}
          <View style={[styles.tabsRow, { borderBottomColor: borderColor }]}>
            {TAXONOMY_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={styles.tabBtn}>
                  <Text
                    style={[
                      styles.tabLabel,
                      { color: isActive ? textColor : subColor },
                      isActive && styles.tabLabelActive,
                    ]}>
                    {tab.label}
                  </Text>
                  {isActive && <View style={styles.tabIndicator} />}
                </Pressable>
              );
            })}
          </View>

          {/* Selection Meta Row: "n seçili" & "Temizle" */}
          <View style={styles.metaRow}>
            <Text style={[styles.selectedCountText, { color: subColor }]}>
              {selectedCount} seçili
            </Text>
            {selectedCount > 0 && (
              <Pressable onPress={clearSearch} hitSlop={8}>
                <Text style={styles.clearActionText}>Temizle</Text>
              </Pressable>
            )}
          </View>

          {/* Wrapped Taxonomy Chips (No counts) */}
          {isLoadingTaxonomy && sortedItems.length === 0 ? (
            <View style={styles.taxonomyLoader}>
              <ActivityIndicator size="small" color="#FFBE1A" />
            </View>
          ) : taxonomyError && sortedItems.length === 0 ? (
            <View style={styles.taxonomyErrorRow}>
              <Text style={[styles.taxonomyErrorText, { color: subColor }]}>
                {taxonomyError}
              </Text>
              <Pressable onPress={() => loadTaxonomy(activeTab)} hitSlop={8}>
                <Text style={styles.retryInlineText}>Tekrar Dene</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.chipsWrap}>
              {sortedItems.map((item) => {
                const isSelected = searchGenreIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    hitSlop={4}
                    onPress={() => toggleSearchGenre(item.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => [
                      styles.genreChip,
                      isSelected
                        ? styles.genreChipActive
                        : { backgroundColor: bgColor, borderColor },
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.genreText,
                        isSelected ? styles.genreTextActive : { color: textColor },
                      ]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      )}
    </View>
  );
};

export const SearchBar = memo(SearchBarComponent);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 10,
  },
  heading: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  spinner: {
    marginLeft: 6,
  },
  clearInputBtn: {
    padding: 4,
  },
  resultsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  changeFiltersBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  changeFiltersText: {
    fontSize: 13,
    fontWeight: '600',
  },
  clearLinkBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  clearLinkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  tabLabelActive: {
    fontWeight: '800',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
    height: 2.5,
    backgroundColor: '#FFBE1A',
    borderRadius: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedCountText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  clearActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFBE1A',
  },
  taxonomyLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  taxonomyErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  taxonomyErrorText: {
    fontSize: 13,
  },
  retryInlineText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFBE1A',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genreChip: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genreChipActive: {
    backgroundColor: '#FFBE1A',
    borderColor: '#FFBE1A',
  },
  genreText: {
    fontSize: 12,
    fontWeight: '600',
  },
  genreTextActive: {
    color: '#18181B',
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
