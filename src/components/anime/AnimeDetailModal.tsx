import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { AnimeItem, computeEpisodeProgress } from '@/types/anime';
import { useAnime } from '@/context/AnimeContext';
import {
  CloseIcon,
  StarIcon,
  HeartIcon,
  PlusIcon,
  TrashIcon,
  CheckIcon,
} from '@/components/icons/AppIcons';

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
                  toggleFavorite(anime.id);
                } else {
                  addToList(anime, status, watched, myScore, {
                    isFavorite: true,
                    currentSeason: Math.max(1, anime.currentSeason ?? 1),
                  });
                }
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
                <Text style={[styles.title, { color: textColor }]}>
                  {anime.title}
                </Text>
                {anime.japaneseTitle && (
                  <Text style={[styles.jpTitle, { color: subColor }]}>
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
                <Text style={[styles.metaDetail, { color: subColor }]}>
                  {anime.studio} • {anime.year} • {anime.format}
                </Text>

                {/* List Status Badge */}
                <View style={styles.listStatusBadgeContainer}>
                  {inList ? (
                    <View style={styles.inListBadge}>
                      <CheckIcon size={12} color="#10B981" />
                      <Text style={styles.inListBadgeText}>Listende Ekli</Text>
                    </View>
                  ) : (
                    <View style={styles.notInListBadge}>
                      <Text style={styles.notInListBadgeText}>Henüz Listede Değil</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Success Feedback Banner */}
            {saveSuccessMsg && (
              <View style={styles.successBanner}>
                <CheckIcon size={14} color="#10B981" />
                <Text style={styles.successBannerText}>{saveSuccessMsg}</Text>
              </View>
            )}

            {/* Status Selection / Add to List Buttons */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  {inList ? 'İzleme Durumu' : 'Durum Seç ve Listene Kaydet'}
                </Text>
                <Text style={[styles.sectionSubtitle, { color: '#F59E0B' }]}>
                  {inList ? 'Listede' : 'Birine basınca eklenir'}
                </Text>
              </View>
              <View style={styles.statusChipsContainer}>
                {STATUS_OPTIONS.map((opt) => {
                  const isSelected = status === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[
                        styles.statusChip,
                        isSelected
                          ? styles.statusChipSelected
                          : [styles.statusChipNormal, { backgroundColor: bgModal, borderColor: borderCol }],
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

            {/* Episode Tracker Section */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Bölüm Takibi</Text>
                {anime.episodes > 0 && (
                  <Text style={[styles.sectionSubtitle, { color: '#F59E0B' }]}>
                    %{progressPercent} Tamamlandı
                  </Text>
                )}
              </View>

              {/* Progress Bar (reflects saved watched count only when total is known) */}
              {anime.episodes > 0 && (
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${progressPercent}%`,
                        backgroundColor: status === 'completed' ? '#10B981' : '#F59E0B',
                      },
                    ]}
                  />
                </View>
              )}

              {/* Single Row: [-] [input] / total [+] */}
              <View style={styles.episodeStepperRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.stepperCircleBtn,
                    { backgroundColor: bgModal, borderColor: borderCol },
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
                        backgroundColor: bgModal,
                        borderColor: exceedsTotal ? '#EF4444' : borderCol,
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
                  style={({ pressed }) => [
                    styles.stepperCircleBtn,
                    { backgroundColor: bgModal, borderColor: borderCol },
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

              <Pressable
                style={({ pressed }) => [
                  styles.saveEpisodeBtn,
                  episodeSavedNotice && styles.saveEpisodeBtnSaved,
                  (!hasEpisodeChanged || isSavingEpisode) &&
                    !episodeSavedNotice &&
                    styles.saveEpisodeBtnDisabled,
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
            </View>

            {/* My Score Rating (1 - 10) */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Senin Puanın</Text>
                <Text style={[styles.sectionSubtitle, { color: '#F59E0B' }]}>
                  {myScore > 0 ? `${myScore} / 10 ★` : 'Puanlanmadı'}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.ratingRow}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                  <Pressable
                    key={star}
                    style={[
                      styles.ratingStarBtn,
                      myScore >= star
                        ? styles.ratingStarBtnActive
                        : [styles.ratingStarBtnInactive, { backgroundColor: bgModal }],
                    ]}
                    onPress={() => handleScoreChange(star)}>
                    <Text
                      style={[
                        styles.ratingStarText,
                        myScore >= star ? styles.ratingStarTextActive : { color: subColor },
                      ]}>
                      {star}★
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {/* Genres */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 8 }]}>Türler</Text>
              <View style={styles.genreTags}>
                {anime.genres.map((g) => (
                  <View
                    key={g}
                    style={[
                      styles.genreTag,
                      { backgroundColor: bgModal, borderColor: borderCol },
                    ]}>
                    <Text style={[styles.genreTagText, { color: subColor }]}>{g}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Synopsis */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 6 }]}>Özet</Text>
              <Text style={[styles.synopsisText, { color: subColor }]}>
                {anime.synopsis}
              </Text>
            </View>

            {/* Delete / Remove button if in list */}
            {inList && (
              <Pressable
                style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                onPress={handleDelete}>
                <TrashIcon size={16} color="#EF4444" />
                <Text style={styles.deleteBtnText}>Listemden Kaldır</Text>
              </Pressable>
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
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    gap: 14,
  },
  poster: {
    width: 100,
    height: 145,
    borderRadius: 12,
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
    marginBottom: 6,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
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
    marginBottom: 8,
  },
  listStatusBadgeContainer: {
    flexDirection: 'row',
  },
  inListBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  inListBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  notInListBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  notInListBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  successBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
  },
  sectionCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.1)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  episodeStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  stepperCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCircleText: {
    fontSize: 20,
    fontWeight: '700',
  },
  episodeCenterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  episodeInput: {
    minWidth: 68,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  episodeSlash: {
    fontSize: 20,
    fontWeight: '600',
  },
  totalCountLarge: {
    fontSize: 20,
    fontWeight: '700',
  },
  quickDeltaDisabled: {
    opacity: 0.4,
  },
  episodeErrorText: {
    color: '#F87171',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  saveEpisodeBtn: {
    marginTop: 10,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveEpisodeBtnDisabled: {
    opacity: 0.45,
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
  statusChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusChipSelected: {
    backgroundColor: '#FFBE1A',
  },
  statusChipNormal: {
    borderWidth: 1,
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
    paddingVertical: 10,
    marginTop: 6,
    gap: 6,
  },
  primaryAddBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#18181B',
  },
  ratingRow: {
    gap: 6,
    paddingVertical: 4,
  },
  ratingStarBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  ratingStarBtnActive: {
    backgroundColor: '#FFBE1A',
  },
  ratingStarBtnInactive: {
    borderWidth: 1,
    borderColor: 'transparent',
  },
  ratingStarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ratingStarTextActive: {
    color: '#18181B',
  },
  genreTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genreTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  genreTagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  synopsisText: {
    fontSize: 13,
    lineHeight: 18,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    gap: 6,
    marginTop: 6,
  },
  deleteBtnText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
});
