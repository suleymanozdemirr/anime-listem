import {
  CheckIcon,
  CloseIcon,
  HeartIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
} from '@/components/icons/AppIcons';
import { useAnime } from '@/context/AnimeContext';
import { AnimeItem, computeEpisodeProgress } from '@/types/anime';
import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

interface AnimeDetailModalProps {
  anime: AnimeItem | null;
  visible: boolean;
  onClose: () => void;
}

const STATUS_OPTIONS: { id: AnimeItem['status']; label: string }[] = [
  { id: 'watching', label: 'İzleniyor' },
  { id: 'completed', label: 'Tamamlandı' },
  { id: 'plan_to_watch', label: 'İzlenecek' },
  { id: 'on_hold', label: 'Beklemede' },
  { id: 'dropped', label: 'Bırakıldı' },
];

export const AnimeDetailModal: React.FC<AnimeDetailModalProps> = ({
  anime,
  visible,
  onClose,
}) => {
  const {
    isInMyList,
    getAnimeFromList,
    addToList,
    removeFromList,
    updateAnime,
    toggleFavorite,
    isDarkMode,
  } = useAnime();

  const [watched, setWatched] = useState(0);
  const [episodeInput, setEpisodeInput] = useState('0');
  const [status, setStatus] = useState<AnimeItem['status']>('watching');
  const [myScore, setMyScore] = useState<number>(0);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [isSavingEpisode, setIsSavingEpisode] = useState(false);
  const [episodeSavedNotice, setEpisodeSavedNotice] = useState(false);
  const [episodeSaveError, setEpisodeSaveError] = useState<string | null>(null);

  const inList = anime ? isInMyList(anime.id) : false;

  useEffect(() => {
    if (anime) {
      const existing = getAnimeFromList(anime.id);
      if (existing) {
        setWatched(existing.watchedEpisodes);
        setEpisodeInput(String(existing.watchedEpisodes));
        setStatus(existing.status);
        setMyScore(existing.myScore ?? 0);
      } else {
        const initWatched = anime.watchedEpisodes || 0;
        setWatched(initWatched);
        setEpisodeInput(String(initWatched));
        setStatus(anime.status || 'watching');
        setMyScore(anime.myScore ?? 0);
      }
      setSaveSuccessMsg(null);
      setIsSavingEpisode(false);
      setEpisodeSavedNotice(false);
      setEpisodeSaveError(null);
    }
  }, [anime, getAnimeFromList]);

  if (!anime) return null;

  const bgModal = isDarkMode ? '#181A1E' : '#FFFFFF';
  const textColor = isDarkMode ? '#F4F4F5' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const elementBg = isDarkMode ? '#24272D' : '#F4F4F5';
  const borderCol = isDarkMode ? '#33373E' : '#E4E4E7';

  const trimmedDraft = episodeInput.trim();
  const isNumericDraft = /^\d+$/.test(trimmedDraft);
  const parsedDraft = isNumericDraft ? parseInt(trimmedDraft, 10) : NaN;
  const exceedsTotal =
    isNumericDraft && anime.episodes > 0 && parsedDraft > anime.episodes;
  const isDraftValid = isNumericDraft && !exceedsTotal;
  const hasEpisodeChanged = isDraftValid && parsedDraft !== watched;

  const handleDraftDelta = (delta: number) => {
    if (isSavingEpisode) return;
    const base = isNumericDraft ? parsedDraft : watched;
    const next =
      anime.episodes > 0
        ? Math.min(anime.episodes, Math.max(0, base + delta))
        : Math.max(0, base + delta);
    setEpisodeInput(String(next));
    setEpisodeSavedNotice(false);
    setEpisodeSaveError(null);
  };

  const handleEpisodeInputChange = (txt: string) => {
    const cleaned = txt.replace(/[^0-9]/g, '');
    setEpisodeInput(cleaned);
    setEpisodeSavedNotice(false);
    setEpisodeSaveError(null);
  };

  const handleSaveEpisode = async () => {
    if (isSavingEpisode || !hasEpisodeChanged) return;

    const baseStatus = inList ? status : 'plan_to_watch';
    const { watchedEpisodes: nextWatched, status: nextStatus } =
      computeEpisodeProgress(baseStatus, watched, parsedDraft, anime.episodes);

    setIsSavingEpisode(true);
    setEpisodeSaveError(null);
    setEpisodeSavedNotice(false);

    try {
      const result = inList
        ? await updateAnime(anime.id, {
          watchedEpisodes: nextWatched,
          status: nextStatus,
        })
        : await addToList(anime, nextStatus, nextWatched, myScore, {
          currentSeason: Math.max(1, anime.currentSeason ?? 1),
        });

      if (!result.ok) {
        setEpisodeSaveError(
          result.error || 'Bölüm bilgisi kaydedilemedi. Lütfen tekrar deneyin.'
        );
        return;
      }

      setWatched(nextWatched);
      setEpisodeInput(String(nextWatched));
      setStatus(nextStatus);
      setEpisodeSavedNotice(true);
      setTimeout(() => setEpisodeSavedNotice(false), 2500);
    } finally {
      setIsSavingEpisode(false);
    }
  };

  // Status button press
  const handleStatusChange = (newStatus: AnimeItem['status']) => {
    setStatus(newStatus);

    let nextWatched = watched;
    if (newStatus === 'completed' && anime.episodes > 0) {
      nextWatched = anime.episodes;
      setWatched(nextWatched);
      setEpisodeInput(String(nextWatched));
    }

    // If already in list, update it; if not in list, add it to "Listem"!
    if (inList) {
      updateAnime(anime.id, { status: newStatus, watchedEpisodes: nextWatched });
      setSaveSuccessMsg('Durum güncellendi!');
    } else {
      addToList(anime, newStatus, nextWatched, myScore, {
        currentSeason: Math.max(1, anime.currentSeason ?? 1),
      });
      setSaveSuccessMsg('Listene eklendi!');
    }

    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Score change
  const handleScoreChange = (score: number) => {
    setMyScore(score);
    if (inList) {
      updateAnime(anime.id, { myScore: score });
    }
  };

  // Explicit Save / Add to List button
  const handleSaveToList = () => {
    addToList(anime, status, watched, myScore, {
      currentSeason: Math.max(1, anime.currentSeason ?? 1),
    });
    setSaveSuccessMsg('Listene kaydedildi!');
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Remove from list
  const handleDelete = () => {
    removeFromList(anime.id);
    onClose();
  };

  const progressPercent =
    anime.episodes > 0 ? Math.min(100, Math.round((watched / anime.episodes) * 100)) : 0;

  const currentItem = getAnimeFromList(anime.id) || anime;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.modalSheet, { backgroundColor: bgModal }]}>
          {/* Top Bar with Close & Favorite */}
          <View style={styles.topBar}>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              onPress={() => {
                if (inList) {
                  const nextFav = !currentItem.isFavorite;
                  toggleFavorite(anime.id);
                  setSaveSuccessMsg(
                    nextFav ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı'
                  );
                } else {
                  addToList(anime, 'plan_to_watch', 0, 0, {
                    isFavorite: true,
                    currentSeason: Math.max(1, anime.currentSeason ?? 1),
                  });
                  setSaveSuccessMsg('Favorilere eklendi');
                }
                setTimeout(() => setSaveSuccessMsg(null), 2000);
              }}
              hitSlop={8}>
              <HeartIcon
                size={20}
                color={currentItem.isFavorite ? '#EF4444' : subColor}
                filled={currentItem.isFavorite}
              />
            </Pressable>

            <View style={styles.dragPill} />

            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              onPress={onClose}
              hitSlop={8}>
              <CloseIcon size={18} color={subColor} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Poster & Header Info */}
            <View style={styles.headerRow}>
              <Image
                source={anime.image}
                style={styles.poster}
                contentFit="cover"
                transition={300}
              />
              <View style={styles.headerInfo}>
                <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
                  {anime.title}
                </Text>
                {anime.englishTitle && anime.englishTitle !== anime.title && (
                  <Text style={[styles.jpTitle, { color: subColor }]} numberOfLines={1}>
                    {anime.englishTitle}
                  </Text>
                )}
                {anime.japaneseTitle && anime.japaneseTitle !== anime.title && (
                  <Text style={[styles.jpTitle, { color: subColor }]} numberOfLines={1}>
                    {anime.japaneseTitle}
                  </Text>
                )}
                <View style={styles.scoreRow}>
                  <StarIcon size={14} color="#FFBE1A" />
                  <Text style={[styles.scoreValue, { color: textColor }]}>
                    {anime.score.toFixed(2)}
                  </Text>
                  <Text style={[styles.scoreSub, { color: subColor }]}>
                    • MAL Puanı
                  </Text>
                </View>
                <Text style={[styles.metaDetail, { color: subColor }]} numberOfLines={1}>
                  {anime.studio} • {anime.year > 0 ? anime.year : '—'} • {anime.format}
                </Text>
                {anime.genres.length > 0 && (
                  <Text style={[styles.genresInline, { color: subColor }]} numberOfLines={1}>
                    {anime.genres.join(' · ')}
                  </Text>
                )}

                {/* Single List Status Badge */}
                <View style={styles.listStatusBadgeContainer}>
                  {inList ? (
                    <View style={[styles.statusBadge, { backgroundColor: elementBg }]}>
                      <CheckIcon size={12} color="#10B981" />
                      <Text style={[styles.statusBadgeText, { color: textColor }]}>
                        Listende Ekli
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.statusBadge, { backgroundColor: elementBg }]}>
                      <Text style={[styles.statusBadgeText, { color: subColor }]}>
                        Henüz Listede Değil
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Success Feedback Banner */}
            {saveSuccessMsg && (
              <View style={[styles.successBanner, { backgroundColor: elementBg }]}>
                <CheckIcon size={14} color="#10B981" />
                <Text style={styles.successBannerText}>{saveSuccessMsg}</Text>
              </View>
            )}

            <View style={[styles.divider, { backgroundColor: borderCol }]} />

            {/* Status Selection — Wrapped Compact Chips */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                {inList ? 'İzleme Durumu' : 'Durum Seç ve Listene Kaydet'}
              </Text>
              <View style={styles.statusWrapRow}>
                {STATUS_OPTIONS.map((opt) => {
                  const isSelected = status === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      hitSlop={6}
                      style={({ pressed }) => [
                        styles.statusChip,
                        isSelected
                          ? styles.statusChipSelected
                          : { backgroundColor: elementBg },
                        pressed && styles.pressed,
                      ]}
                      onPress={() => handleStatusChange(opt.id)}>
                      <Text
                        style={[
                          styles.statusChipText,
                          isSelected ? styles.statusChipTextSelected : { color: textColor },
                        ]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {!inList && (
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryAddBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSaveToList}>
                  <PlusIcon size={16} color="#18181B" />
                  <Text style={styles.primaryAddBtnText}>Listeme Ekle</Text>
                </Pressable>
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: borderCol }]} />

            {/* Episode Tracker Section */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Bölüm Takibi</Text>
                {anime.episodes > 0 && (
                  <Text style={[styles.sectionSubtitle, { color: subColor }]}>
                    %{progressPercent}
                  </Text>
                )}
              </View>

              {/* Thin Progress Bar (reflects saved watched count only when total is known) */}
              {anime.episodes > 0 && (
                <View style={[styles.progressTrack, { backgroundColor: elementBg }]}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${progressPercent}%`,
                        backgroundColor: status === 'completed' ? '#10B981' : '#FFBE1A',
                      },
                    ]}
                  />
                </View>
              )}

              {/* Single Row: ( − )  [input] / total  ( + ) */}
              <View style={styles.episodeStepperRow}>
                <Pressable
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.stepperCircleBtn,
                    { backgroundColor: elementBg },
                    (isSavingEpisode || (isNumericDraft ? parsedDraft <= 0 : watched <= 0)) &&
                    styles.quickDeltaDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => handleDraftDelta(-1)}
                  disabled={
                    isSavingEpisode || (isNumericDraft ? parsedDraft <= 0 : watched <= 0)
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Bölüm azalt">
                  <Text style={[styles.stepperCircleText, { color: textColor }]}>−</Text>
                </Pressable>

                <View style={styles.episodeCenterGroup}>
                  <TextInput
                    value={episodeInput}
                    onChangeText={handleEpisodeInputChange}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    selectTextOnFocus
                    maxLength={5}
                    editable={!isSavingEpisode}
                    style={[
                      styles.episodeInput,
                      {
                        color: textColor,
                        backgroundColor: elementBg,
                        borderColor: exceedsTotal ? '#EF4444' : 'transparent',
                      },
                    ]}
                    accessibilityLabel="İzlenen bölüm sayısı"
                  />
                  <Text style={[styles.episodeSlash, { color: subColor }]}>/</Text>
                  <Text style={[styles.totalCountLarge, { color: subColor }]}>
                    {anime.episodes > 0 ? anime.episodes : '??'}
                  </Text>
                </View>

                <Pressable
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.stepperCircleBtn,
                    { backgroundColor: elementBg },
                    (isSavingEpisode ||
                      (anime.episodes > 0 && isNumericDraft && parsedDraft >= anime.episodes)) &&
                    styles.quickDeltaDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => handleDraftDelta(1)}
                  disabled={
                    isSavingEpisode ||
                    (anime.episodes > 0 && isNumericDraft && parsedDraft >= anime.episodes)
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Bölüm artır">
                  <Text style={[styles.stepperCircleText, { color: textColor }]}>+</Text>
                </Pressable>
              </View>

              {exceedsTotal && (
                <Text style={styles.episodeErrorText}>
                  En fazla {anime.episodes} bölüm girebilirsiniz.
                </Text>
              )}

              {episodeSaveError && !exceedsTotal && (
                <Text style={styles.episodeErrorText}>{episodeSaveError}</Text>
              )}

              {(hasEpisodeChanged || isSavingEpisode || episodeSavedNotice) && (
                <Pressable
                  style={({ pressed }) => [
                    styles.saveEpisodeBtn,
                    episodeSavedNotice && styles.saveEpisodeBtnSaved,
                    pressed && hasEpisodeChanged && !isSavingEpisode && styles.pressed,
                  ]}
                  onPress={handleSaveEpisode}
                  disabled={!hasEpisodeChanged || isSavingEpisode}>
                  <Text
                    style={[
                      styles.saveEpisodeBtnText,
                      episodeSavedNotice && styles.saveEpisodeBtnSavedText,
                    ]}>
                    {isSavingEpisode
                      ? 'Kaydediliyor...'
                      : episodeSavedNotice
                        ? 'Kaydedildi ✓'
                        : 'Kaydet'}
                  </Text>
                </Pressable>
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: borderCol }]} />

            {/* My Score Rating (1 - 10 single non-scrolling row) */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Senin Puanın</Text>
                <Text style={[styles.sectionSubtitle, { color: subColor }]}>
                  {myScore > 0 ? `${myScore}/10` : 'Puanlanmadı'}
                </Text>
              </View>
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const isSelected = myScore === num;
                  return (
                    <Pressable
                      key={num}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.ratingCircleBtn,
                        isSelected
                          ? styles.ratingCircleActive
                          : { backgroundColor: elementBg },
                        pressed && styles.pressed,
                      ]}
                      onPress={() => handleScoreChange(num)}
                      accessibilityRole="button"
                      accessibilityLabel={`${num} puan ver`}>
                      <Text
                        style={[
                          styles.ratingCircleText,
                          isSelected ? styles.ratingCircleTextActive : { color: subColor },
                        ]}>
                        {num}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Delete / Remove text action if in list */}
            {inList && (
              <>
                <View style={[styles.divider, { backgroundColor: borderCol }]} />
                <Pressable
                  hitSlop={10}
                  style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                  onPress={handleDelete}>
                  <Text style={styles.deleteBtnText}>Listemden Kaldır</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingTop: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  dragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  poster: {
    width: 82,
    height: 120,
    borderRadius: 10,
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
    marginBottom: 4,
  },
  jpTitle: {
    fontSize: 12,
    marginBottom: 4,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  scoreSub: {
    fontSize: 12,
  },
  metaDetail: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  genresInline: {
    fontSize: 11.5,
    fontWeight: '500',
    marginBottom: 8,
  },
  listStatusBadgeContainer: {
    flexDirection: 'row',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  successBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  episodeStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  stepperCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCircleText: {
    fontSize: 18,
    fontWeight: '600',
  },
  episodeCenterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  episodeInput: {
    minWidth: 52,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 0,
  },
  episodeSlash: {
    fontSize: 16,
    fontWeight: '500',
  },
  totalCountLarge: {
    fontSize: 16,
    fontWeight: '700',
  },
  quickDeltaDisabled: {
    opacity: 0.35,
  },
  episodeErrorText: {
    color: '#F87171',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  saveEpisodeBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveEpisodeBtnSaved: {
    backgroundColor: '#10B981',
  },
  saveEpisodeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#18181B',
  },
  saveEpisodeBtnSavedText: {
    color: '#FFFFFF',
  },
  statusWrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChipSelected: {
    backgroundColor: '#FFBE1A',
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusChipTextSelected: {
    color: '#18181B',
    fontWeight: '700',
  },
  primaryAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFBE1A',
    borderRadius: 12,
    minHeight: 44,
    gap: 8,
  },
  primaryAddBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#18181B',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingCircleActive: {
    backgroundColor: '#FFBE1A',
  },
  ratingCircleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ratingCircleTextActive: {
    color: '#18181B',
    fontWeight: '800',
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  deleteBtnText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
});
