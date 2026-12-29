import React, { useState, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { AnimeItem } from '@/types/anime';
import { StarIcon, HeartIcon, PlusIcon } from '@/components/icons/AppIcons';
import { useAnime } from '@/context/AnimeContext';

interface AnimeCardProps {
  anime: AnimeItem;
  onPress: (anime: AnimeItem) => void;
}

const AnimeCardComponent: React.FC<AnimeCardProps> = ({ anime, onPress }) => {
  const {
    isDarkMode,
    isInMyList,
    getAnimeFromList,
    addToList,
    incrementWatched,
    toggleFavorite,
  } = useAnime();

  const [imageLoading, setImageLoading] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [favNotice, setFavNotice] = useState<string | null>(null);

  const textColor = isDarkMode ? '#F4F4F5' : '#18181B';
  const metaColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const posterBg = isDarkMode ? '#1E2026' : '#F4F4F5';
  const posterBorder = isDarkMode ? '#262830' : '#E4E4E7';

  const inList = isInMyList(anime.id);
  const displayItem = inList ? getAnimeFromList(anime.id) || anime : anime;

  const progressPercent =
    displayItem.episodes > 0 && inList
      ? Math.min(
          100,
          Math.round((displayItem.watchedEpisodes / displayItem.episodes) * 100)
        )
      : 0;

  const isCompleted =
    inList &&
    (displayItem.status === 'completed' ||
      (displayItem.episodes > 0 &&
        displayItem.watchedEpisodes >= displayItem.episodes));

  const totalEpText = displayItem.episodes > 0 ? `${displayItem.episodes}` : '??';
  const epText =
    inList && displayItem.watchedEpisodes > 0
      ? `${displayItem.watchedEpisodes}/${totalEpText}`
      : totalEpText;
  const scoreText = displayItem.score > 0 ? displayItem.score.toFixed(1) : '—';

  return (
    <Pressable
      style={({ pressed }) => [styles.cardContainer, pressed && styles.cardPressed]}
      onPress={() => onPress(displayItem)}
      accessibilityRole="button"
      accessibilityLabel={displayItem.title}>
      {/* Poster Image Container */}
      <View
        style={[
          styles.imageWrapper,
          { backgroundColor: posterBg, borderColor: posterBorder },
        ]}>
        {!imageFailed && displayItem.image ? (
          <>
            <Image
              source={displayItem.image}
              style={styles.posterImage}
              contentFit="cover"
              transition={220}
              onLoadEnd={() => setImageLoading(false)}
              onError={() => {
                setImageFailed(true);
                setImageLoading(false);
              }}
            />
            {imageLoading && (
              <View style={[styles.placeholderOverlay, { backgroundColor: posterBg }]}>
                <ActivityIndicator size="small" color={metaColor} />
              </View>
            )}
          </>
        ) : (
          <View style={[styles.placeholderOverlay, { backgroundColor: posterBg }]}>
            <Text style={[styles.placeholderInitials, { color: metaColor }]}>
              {displayItem.title.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}

        {/* Refined Top-Right Score Badge */}
        <View style={styles.scoreBadge}>
          <StarIcon size={11} color="#FFBE1A" style={styles.starIcon} />
          <Text style={styles.scoreText}>{scoreText}</Text>
        </View>

        {/* Top-Left Favorite Toggle */}
        <Pressable
          style={({ pressed }) => [
            styles.favButton,
            pressed && { opacity: 0.72 },
          ]}
          hitSlop={8}
          onPress={(e) => {
            e.stopPropagation?.();
            if (inList) {
              const nextFav = !displayItem.isFavorite;
              toggleFavorite(displayItem.id);
              setFavNotice(nextFav ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
            } else {
              addToList(anime, 'plan_to_watch', 0, 0, {
                isFavorite: true,
                currentSeason: Math.max(1, anime.currentSeason ?? 1),
              });
              setFavNotice('Favorilere eklendi');
            }
            setTimeout(() => setFavNotice(null), 1800);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            displayItem.isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'
          }>
          <HeartIcon
            size={14}
            color={displayItem.isFavorite ? '#EF4444' : '#FFFFFF'}
            filled={displayItem.isFavorite}
          />
        </Pressable>

        {favNotice && (
          <View style={styles.favNoticePill}>
            <Text style={styles.favNoticeText}>{favNotice}</Text>
          </View>
        )}

        {/* Watched Progress Bar on poster bottom (only if in list) */}
        {inList && progressPercent > 0 && (
          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${progressPercent}%`,
                  backgroundColor: isCompleted ? '#10B981' : '#FFBE1A',
                },
              ]}
            />
          </View>
        )}
      </View>

      {/* Info Section Below Poster */}
      <View style={styles.infoContainer}>
        <Text
          style={[styles.title, { color: textColor }]}
          numberOfLines={2}
          ellipsizeMode="tail">
          {displayItem.title}
        </Text>

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: metaColor }]} numberOfLines={1}>
            {epText} bölüm • {displayItem.format}
          </Text>

          {inList && !isCompleted && displayItem.status === 'watching' && (
            <Pressable
              style={({ pressed }) => [
                styles.quickIncButton,
                pressed && styles.btnPressed,
              ]}
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation?.();
                incrementWatched(displayItem.id);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${displayItem.title} +1 bölüm`}>
              <PlusIcon size={10} color="#18181B" />
              <Text style={styles.quickIncText}>1</Text>
            </Pressable>
          )}

          {isCompleted && (
            <View
              style={[
                styles.completedTag,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#D1FAE5',
                },
              ]}>
              <Text
                style={[
                  styles.completedTagText,
                  { color: isDarkMode ? '#34D399' : '#065F46' },
                ]}>
                Bitti
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
};

export const AnimeCard = memo(AnimeCardComponent);

const styles = StyleSheet.create({
  cardContainer: {
    flex: 1,
    maxWidth: '48.5%',
    marginBottom: 18,
  },
  cardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  btnPressed: {
    opacity: 0.75,
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 0.7,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  placeholderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderInitials: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  scoreBadge: {
    position: 'absolute',
    top: 7,
    right: 7,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(14, 16, 21, 0.82)',
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 9,
    borderWidth: 0.75,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  starIcon: {
    marginRight: 3,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  favButton: {
    position: 'absolute',
    top: 7,
    left: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(14, 16, 21, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.75,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  progressBarBackground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3.5,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  infoContainer: {
    paddingTop: 8,
    paddingHorizontal: 2,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  quickIncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  quickIncText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#18181B',
    marginLeft: 1,
  },
  completedTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  completedTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  favNoticePill: {
    position: 'absolute',
    bottom: 10,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(18, 19, 22, 0.88)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  favNoticeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
});
