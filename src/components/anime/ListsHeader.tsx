import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  TextInput,
} from 'react-native';
import { useAnime } from '@/context/AnimeContext';
import { AnimeStatus, ListSortOption, SortOption } from '@/types/anime';
import {
  ChevronDownIcon,
  FilterIcon,
  CheckIcon,
  StatsBarIcon,
  FilterSlidersIcon,
  SearchIcon,
  CloseIcon,
} from '@/components/icons/AppIcons';

const LIST_SORT_OPTIONS: { id: ListSortOption; label: string }[] = [
  { id: 'status', label: 'Duruma göre' },
  { id: 'title', label: 'Alfabetik' },
  { id: 'my_score', label: 'Puanım' },
  { id: 'watched_episodes', label: 'İzlenen bölüm' },
  { id: 'air_date', label: 'Yayın tarihi' },
  { id: 'updated_at', label: 'Son güncelleme' },
];

const SORT_LABELS: Record<SortOption, string> = {
  score_desc: 'Puan (Azalan)',
  score_asc: 'Puan (Artan)',
  title_asc: 'Ad (A-Z · Artan)',
  title_desc: 'Ad (Z-A · Azalan)',
  episodes_desc: 'Bölüm (Azalan)',
  progress_desc: 'İlerleme (Azalan)',
};

const STATUS_OPTIONS: { id: AnimeStatus; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'watching', label: 'İzleniyor' },
  { id: 'completed', label: 'Tamamlandı' },
  { id: 'on_hold', label: 'Beklemede' },
  { id: 'dropped', label: 'Bırakıldı' },
  { id: 'plan_to_watch', label: 'İzlenecek' },
  { id: 'favorites', label: 'Favoriler' },
];

const STATUS_LABELS: Record<AnimeStatus, string> = {
  all: 'Tümü',
  watching: 'İzleniyor',
  completed: 'Tamamlandı',
  on_hold: 'Beklemede',
  dropped: 'Bırakıldı',
  plan_to_watch: 'İzlenecek',
  favorites: 'Favoriler',
};

/** Display-only Turkish mapping; untranslatable or unknown genres remain in English. */
const GENRE_TR_MAP: Record<string, string> = {
  Action: 'Aksiyon',
  Adventure: 'Macera',
  'Award Winning': 'Ödüllü',
  Comedy: 'Komedi',
  Drama: 'Dram',
  Fantasy: 'Fantastik',
  Gourmet: 'Gurme',
  Horror: 'Korku',
  Mystery: 'Gizem',
  Romance: 'Romantik',
  'Sci-Fi': 'Bilim Kurgu',
  'Slice of Life': 'Günlük Yaşam',
  Sports: 'Spor',
  Supernatural: 'Doğaüstü',
  Suspense: 'Gerilim',
  Anime: 'Anime',
};

const getGenreLabel = (genre: string): string => GENRE_TR_MAP[genre] ?? genre;

interface ListsHeaderProps {
  title?: string;
  count?: number;
  showEntriesSummary?: boolean;
}

export const ListsHeader: React.FC<ListsHeaderProps> = ({
  title = 'Listem',
  count,
  showEntriesSummary = false,
}) => {
  const {
    sortOption,
    setSortOption,
    listSortOption,
    setListSortOption,
    selectedGenres,
    toggleGenre,
    clearGenres,
    listSearchQuery,
    setListSearchQuery,
    statusFilter,
    setStatusFilter,
    clearListFilters,
    allGenres,
    isDarkMode,
    filteredMyList,
  } = useAnime();
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const textColor = isDarkMode ? '#F4F4F5' : '#111827';
  const subTextColor = isDarkMode ? '#9CA3AF' : '#6B7280';
  const cardBg = isDarkMode ? '#181A20' : '#FFFFFF';
  const surfaceBg = isDarkMode ? '#22252E' : '#F4F4F5';
  const borderCol = isDarkMode ? '#2C303B' : '#E5E7EB';
  const accentBlue = isDarkMode ? '#60A5FA' : '#3B82F6';
  const accentPurple = '#8B5CF6';

  const displayCount = count !== undefined ? count : filteredMyList.length;
  const sortKeys = Object.keys(SORT_LABELS) as SortOption[];

  const sortedGenres = useMemo(
    () =>
      [...allGenres].sort((a, b) =>
        getGenreLabel(a).localeCompare(getGenreLabel(b), 'tr')
      ),
    [allGenres]
  );

  const hasActiveFilter =
    selectedGenres.length > 0 ||
    (showEntriesSummary && listSearchQuery.trim().length > 0);

  const handleClearModalFilters = () => {
    if (showEntriesSummary) {
      clearListFilters();
    } else {
      clearGenres();
      setSortOption('score_desc');
    }
  };

  return (
    <View style={styles.container}>
      {showEntriesSummary ? (
        <>
          {/* Left: Stats icon + X Kayıt */}
          <View style={styles.entriesCenter}>
            <StatsBarIcon size={15} color={accentBlue} />
            <Text style={[styles.entriesText, { color: accentBlue }]}>
              {displayCount} Kayıt
            </Text>
          </View>

          {/* Right: Simple Sort Dropdown Trigger */}
          <View style={styles.sortMenuAnchor}>
            <Pressable
              style={({ pressed }) => [styles.slidersButton, pressed && styles.pressed]}
              onPress={() => setIsFilterModalOpen((prev) => !prev)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Sıralama menüsü">
              <FilterSlidersIcon size={18} color={textColor} />
            </Pressable>

            {isFilterModalOpen && (
              <Modal
                visible={isFilterModalOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setIsFilterModalOpen(false)}>
                <TouchableWithoutFeedback onPress={() => setIsFilterModalOpen(false)}>
                  <View style={styles.dropdownBackdrop}>
                    <TouchableWithoutFeedback>
                      <View
                        style={[
                          styles.dropdownMenu,
                          { backgroundColor: cardBg, borderColor: borderCol },
                        ]}>
                        {LIST_SORT_OPTIONS.map((opt, index) => {
                          const isSelected = listSortOption === opt.id;
                          const isLast = index === LIST_SORT_OPTIONS.length - 1;
                          return (
                            <Pressable
                              key={opt.id}
                              onPress={() => {
                                setListSortOption(opt.id);
                                setIsFilterModalOpen(false);
                              }}
                              style={({ pressed }) => [
                                styles.dropdownRow,
                                !isLast && {
                                  borderBottomWidth: 1,
                                  borderBottomColor: borderCol,
                                  borderStyle: 'dotted',
                                },
                                pressed && styles.pressed,
                              ]}>
                              <Text style={[styles.dropdownLabel, { color: textColor }]}>
                                {opt.label}
                              </Text>
                              <View
                                style={[
                                  styles.radioOuter,
                                  {
                                    borderColor: isSelected ? '#FFBE1A' : subTextColor,
                                  },
                                ]}>
                                {isSelected && <View style={styles.radioInner} />}
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    </TouchableWithoutFeedback>
                  </View>
                </TouchableWithoutFeedback>
              </Modal>
            )}
          </View>
        </>
      ) : (
        <>
          {/* Home Discovery Header: Title Only + Sort/Filter Button */}
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
              {title}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.sortButton,
              {
                borderColor: selectedGenres.length > 0 ? accentBlue : borderCol,
                backgroundColor: surfaceBg,
              },
              pressed && styles.pressed,
            ]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Sıralama ve filtreleme seçenekleri"
            onPress={() => setIsFilterModalOpen(true)}>
            <FilterIcon
              size={12}
              color={selectedGenres.length > 0 ? accentBlue : subTextColor}
              style={styles.filterIcon}
            />
            <Text style={[styles.sortButtonText, { color: textColor }]} numberOfLines={1}>
              {SORT_LABELS[sortOption]}
            </Text>
            <ChevronDownIcon size={10} color={subTextColor} style={styles.chevron} />
          </Pressable>
        </>
      )}

      {/* Modern Multi-Criteria Filter & Sort Modal (Home discovery only) */}
      {!showEntriesSummary && (
      <Modal
        visible={isFilterModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsFilterModalOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setIsFilterModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.filterSheet,
                  { backgroundColor: cardBg, borderColor: borderCol },
                ]}>
                {/* Sheet Handle & Header */}
                <View style={[styles.sheetHandle, { backgroundColor: borderCol }]} />
                <View style={styles.sheetHeader}>
                  <Text style={[styles.sheetTitle, { color: textColor }]}>
                    Filtrele ve Sırala
                  </Text>
                  <View style={styles.sheetHeaderActions}>
                    {hasActiveFilter && (
                      <Pressable onPress={handleClearModalFilters} hitSlop={8}>
                        <Text style={[styles.clearAllText, { color: accentBlue }]}>
                          Temizle
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() => setIsFilterModalOpen(false)}
                      hitSlop={8}
                      style={[styles.closeBtn, { backgroundColor: surfaceBg }]}>
                      <CloseIcon size={13} color={subTextColor} />
                    </Pressable>
                  </View>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.sheetScroll}>
                  {/* 1. Search by Anime Name (in list screen) */}
                  {showEntriesSummary && (
                    <View style={styles.sectionBlock}>
                      <Text style={[styles.sectionLabel, { color: subTextColor }]}>
                        Anime Adına Göre Ara
                      </Text>
                      <View
                        style={[
                          styles.searchInputBox,
                          { backgroundColor: surfaceBg, borderColor: borderCol },
                        ]}>
                        <SearchIcon size={15} color={subTextColor} />
                        <TextInput
                          value={listSearchQuery}
                          onChangeText={setListSearchQuery}
                          placeholder="Liste içinde ara..."
                          placeholderTextColor={subTextColor}
                          style={[styles.searchInput, { color: textColor }]}
                          autoCapitalize="none"
                          autoCorrect={false}
                          returnKeyType="search"
                        />
                        {listSearchQuery.length > 0 && (
                          <Pressable onPress={() => setListSearchQuery('')} hitSlop={8}>
                            <CloseIcon size={12} color={subTextColor} />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  )}

                  {/* 2. Status Filter (in list screen) */}
                  {showEntriesSummary && (
                    <View style={styles.sectionBlock}>
                      <Text style={[styles.sectionLabel, { color: subTextColor }]}>
                        İzlenme Durumu
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipsRow}>
                        {STATUS_OPTIONS.map((opt) => {
                          const active = statusFilter === opt.id;
                          return (
                            <Pressable
                              key={opt.id}
                              onPress={() => setStatusFilter(opt.id)}
                              style={[
                                styles.chip,
                                {
                                  backgroundColor: active ? accentBlue : surfaceBg,
                                  borderColor: active ? accentBlue : borderCol,
                                },
                              ]}>
                              <Text
                                style={[
                                  styles.chipText,
                                  { color: active ? '#FFFFFF' : subTextColor },
                                ]}>
                                {opt.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}

                  {/* 3. Multi-Select Turkish Genre Filter */}
                  {sortedGenres.length > 0 && (
                    <View style={styles.sectionBlock}>
                      <View style={styles.genreHeaderRow}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>
                          Tür
                        </Text>
                        {selectedGenres.length > 0 && (
                          <Text style={[styles.selectedCountText, { color: accentBlue }]}>
                            {selectedGenres.length} seçili
                          </Text>
                        )}
                      </View>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipsRow}>
                        <Pressable
                          onPress={clearGenres}
                          accessibilityRole="button"
                          accessibilityState={{ selected: selectedGenres.length === 0 }}
                          style={[
                            styles.chip,
                            {
                              backgroundColor:
                                selectedGenres.length === 0 ? accentBlue : surfaceBg,
                              borderColor:
                                selectedGenres.length === 0 ? accentBlue : borderCol,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color:
                                  selectedGenres.length === 0 ? '#FFFFFF' : subTextColor,
                              },
                            ]}>
                            Tümü
                          </Text>
                        </Pressable>
                        {sortedGenres.map((genre) => {
                          const active = selectedGenres.includes(genre);
                          return (
                            <Pressable
                              key={genre}
                              onPress={() => toggleGenre(genre)}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              style={[
                                styles.chip,
                                {
                                  backgroundColor: active ? accentBlue : surfaceBg,
                                  borderColor: active ? accentBlue : borderCol,
                                },
                              ]}>
                              <Text
                                style={[
                                  styles.chipText,
                                  { color: active ? '#FFFFFF' : subTextColor },
                                ]}>
                                {getGenreLabel(genre)}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}

                  {/* 4. Sort Options (Ascending / Descending) */}
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionLabel, { color: subTextColor }]}>
                      Sıralama (Artan / Azalan)
                    </Text>
                    <View style={[styles.sortListCard, { borderColor: borderCol }]}>
                      {sortKeys.map((key, idx) => {
                        const isSelected = sortOption === key;
                        return (
                          <Pressable
                            key={key}
                            style={({ pressed }) => [
                              styles.sortListItem,
                              idx < sortKeys.length - 1 && {
                                borderBottomWidth: StyleSheet.hairlineWidth,
                                borderBottomColor: borderCol,
                              },
                              isSelected && {
                                backgroundColor: isDarkMode
                                  ? 'rgba(59, 130, 246, 0.14)'
                                  : 'rgba(59, 130, 246, 0.08)',
                              },
                              pressed && styles.pressed,
                            ]}
                            onPress={() => setSortOption(key)}>
                            <Text
                              style={[
                                styles.sortListItemText,
                                {
                                  color: isSelected ? accentBlue : textColor,
                                  fontWeight: isSelected ? '700' : '500',
                                },
                              ]}>
                              {SORT_LABELS[key]}
                            </Text>
                            {isSelected && <CheckIcon size={14} color={accentBlue} />}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </ScrollView>

                {/* Apply / Show Results Button */}
                <Pressable
                  onPress={() => setIsFilterModalOpen(false)}
                  style={({ pressed }) => [
                    styles.applyBtn,
                    { backgroundColor: accentBlue },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.applyBtnText}>Sonuçları Göster</Text>
                </Pressable>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 72,
    minHeight: 32,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  entriesCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  entriesText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  slidersButton: {
    padding: 6,
    minWidth: 36,
    minHeight: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 4,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    minHeight: 36,
    maxWidth: 165,
  },
  filterIcon: {
    marginRight: 6,
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  chevron: {
    marginLeft: 6,
  },
  pressed: {
    opacity: 0.72,
  },
  sortMenuAnchor: {
    position: 'relative',
  },
  dropdownBackdrop: {
    flex: 1,
    alignItems: 'flex-end',
    paddingTop: 156,
    paddingRight: 16,
  },
  dropdownMenu: {
    width: 210,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  dropdownLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFBE1A',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  filterSheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '84%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  sheetHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clearAllText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: {
    paddingBottom: 12,
    gap: 16,
  },
  sectionBlock: {
    gap: 8,
  },
  genreHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  sortListCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sortListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  sortListItemText: {
    fontSize: 14,
  },
  applyBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
