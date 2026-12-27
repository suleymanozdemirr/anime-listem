import React from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  Text,
  ActivityIndicator,
} from 'react-native';
import { useAnime } from '@/context/AnimeContext';
import { SearchIcon, CloseIcon } from '@/components/icons/AppIcons';

export interface SearchGenreOption {
  id: number;
  label: string;
}

export const SEARCH_GENRES: SearchGenreOption[] = [
  { id: 1, label: 'Aksiyon' },
  { id: 2, label: 'Macera' },
  { id: 4, label: 'Komedi' },
  { id: 7, label: 'Gizem' },
  { id: 8, label: 'Dram' },
  { id: 10, label: 'Fantastik' },
  { id: 14, label: 'Korku' },
  { id: 22, label: 'Romantik' },
  { id: 24, label: 'Bilim Kurgu' },
  { id: 30, label: 'Spor' },
  { id: 36, label: 'Günlük Yaşam' },
  { id: 37, label: 'Doğaüstü' },
  { id: 41, label: 'Gerilim' },
];

interface SearchBarProps {
  placeholder?: string;
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = 'Anime adı yazın (en az 3 harf)...',
  autoFocus = false,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    searchGenreIds,
    toggleSearchGenre,
    executeSearch,
    clearSearch,
    hasSubmittedSearch,
    isDarkMode,
    isSearchingApi,
  } = useAnime();

  const bgColor = isDarkMode ? '#1E2026' : '#F4F4F5';
  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const borderColor = isDarkMode ? '#2E323C' : '#E5E7EB';

  const selectedCount = searchGenreIds.length;
  const canFetch = selectedCount > 0 || searchQuery.trim().length >= 3;
  const canClear =
    selectedCount > 0 || searchQuery.length > 0 || hasSubmittedSearch;

  return (
    <View style={styles.container}>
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

      {/* Wrapped Turkish Genre Chips */}
      <View style={styles.chipsWrap}>
        {SEARCH_GENRES.map((genre) => {
          const isSelected = searchGenreIds.includes(genre.id);
          return (
            <Pressable
              key={genre.id}
              hitSlop={4}
              onPress={() => toggleSearchGenre(genre.id)}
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
                {genre.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Action Buttons: Getir (n) & Temizle */}
      <View style={styles.actionsRow}>
        <Pressable
          onPress={executeSearch}
          disabled={!canFetch || isSearchingApi}
          style={({ pressed }) => [
            styles.fetchBtn,
            (!canFetch || isSearchingApi) && styles.fetchBtnDisabled,
            pressed && canFetch && !isSearchingApi && styles.pressed,
          ]}>
          <Text style={styles.fetchBtnText}>Getir ({selectedCount})</Text>
        </Pressable>

        <Pressable
          onPress={clearSearch}
          disabled={!canClear || isSearchingApi}
          style={({ pressed }) => [
            styles.clearBtn,
            { backgroundColor: bgColor, borderColor },
            (!canClear || isSearchingApi) && styles.clearBtnDisabled,
            pressed && canClear && !isSearchingApi && styles.pressed,
          ]}>
          <Text style={[styles.clearBtnText, { color: subColor }]}>Temizle</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 10,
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
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fetchBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fetchBtnDisabled: {
    opacity: 0.4,
  },
  fetchBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#18181B',
  },
  clearBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnDisabled: {
    opacity: 0.4,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
