import React from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  Text,
  ActivityIndicator,
} from 'react-native';
import { useAnime } from '@/context/AnimeContext';
import { SearchIcon, CloseIcon } from '@/components/icons/AppIcons';

interface SearchBarProps {
  placeholder?: string;
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = "Tenrai API'de anime ara (örn: Naruto, Solo Leveling)...",
  autoFocus = false,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    clearSearch,
    selectedGenres,
    toggleGenre,
    clearGenres,
    allGenres,
    isDarkMode,
    isSearchingApi,
  } = useAnime();

  const bgColor = isDarkMode ? '#1E2024' : '#F4F4F5';
  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const placeholderColor = isDarkMode ? '#71717A' : '#A1A1AA';
  const borderColor = isDarkMode ? '#2E3238' : '#E5E7EB';

  return (
    <View style={styles.container}>
      <View style={[styles.inputWrapper, { backgroundColor: bgColor, borderColor }]}>
        <SearchIcon size={17} color={placeholderColor} style={styles.searchIcon} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={placeholder}
          placeholderTextColor={placeholderColor}
          style={[styles.input, { color: textColor }]}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={autoFocus}
          clearButtonMode="never"
        />

        {isSearchingApi ? (
          <ActivityIndicator size="small" color="#FFBE1A" style={{ marginLeft: 6 }} />
        ) : searchQuery.length > 0 ? (
          <Pressable
            onPress={clearSearch}
            style={styles.clearButton}
            hitSlop={8}>
            <CloseIcon size={14} color={placeholderColor} />
          </Pressable>
        ) : null}
      </View>

      {/* Genre Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.genreScroll}>
        <Pressable
          onPress={clearGenres}
          style={[
            styles.genreChip,
            selectedGenres.length === 0
              ? styles.genreChipActive
              : [styles.genreChipInactive, { backgroundColor: bgColor }],
          ]}>
          <Text
            style={[
              styles.genreText,
              selectedGenres.length === 0
                ? styles.genreTextActive
                : { color: isDarkMode ? '#D4D4D8' : '#52525B' },
            ]}>
            Tüm Türler
          </Text>
        </Pressable>
        {allGenres.map((genre) => {
          const isActive = selectedGenres.includes(genre);
          return (
            <Pressable
              key={genre}
              onPress={() => toggleGenre(genre)}
              style={[
                styles.genreChip,
                isActive
                  ? styles.genreChipActive
                  : [styles.genreChipInactive, { backgroundColor: bgColor }],
              ]}>
              <Text
                style={[
                  styles.genreText,
                  isActive
                    ? styles.genreTextActive
                    : { color: isDarkMode ? '#D4D4D8' : '#52525B' },
                ]}>
                {genre}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    height: 44,
  },
  searchIcon: {
    marginRight: 9,
  },
  input: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  clearButton: {
    padding: 5,
  },
  genreScroll: {
    paddingVertical: 4,
    gap: 7,
  },
  genreChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 18,
  },
  genreChipActive: {
    backgroundColor: '#FFBE1A',
  },
  genreChipInactive: {
    borderWidth: 1,
    borderColor: 'transparent',
  },
  genreText: {
    fontSize: 12,
    fontWeight: '500',
  },
  genreTextActive: {
    color: '#18181B',
    fontWeight: '700',
  },
});
