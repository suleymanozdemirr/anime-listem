import { tenraiApi } from '@/services/tenraiApi';
import { supabaseAnimeService } from '@/services/supabaseAnimeService';
import { useAuth } from '@/context/AuthContext';

const GUEST_LIST_STORAGE_KEY = 'animelistem.guest_list.v1';
const GUEST_DIRTY_STORAGE_KEY = 'animelistem.guest_dirty.v1';
const LIST_SORT_STORAGE_KEY = 'animelistem.list_sort.v1';

const VALID_LIST_SORTS: ListSortOption[] = [
  'status',
  'title',
  'my_score',
  'watched_episodes',
  'air_date',
  'updated_at',
];

const STATUS_SORT_ORDER: Record<AnimeItem['status'], number> = {
  watching: 0,
  completed: 1,
  plan_to_watch: 2,
  on_hold: 3,
  dropped: 4,
};

const isWebSSR = (): boolean =>
  Platform.OS === 'web' && typeof window === 'undefined';

async function readGuestListFromStorage(): Promise<AnimeItem[] | null> {
  if (isWebSSR()) return null;
  try {
    const raw = await AsyncStorage.getItem(GUEST_LIST_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnimeItem[]) : null;
  } catch {
    return null;
  }
}

async function markGuestListDirty(): Promise<void> {
  if (isWebSSR()) return;
  try {
    await AsyncStorage.setItem(GUEST_DIRTY_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors gracefully
  }
}

async function writeGuestListToStorage(items: AnimeItem[]): Promise<void> {
  if (isWebSSR()) return;
  try {
    await AsyncStorage.setItem(GUEST_LIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

async function clearGuestListFromStorage(): Promise<void> {
  if (isWebSSR()) return;
  await AsyncStorage.multiRemove([GUEST_LIST_STORAGE_KEY, GUEST_DIRTY_STORAGE_KEY]);
}

function toFriendlyListError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
    return 'İnternet bağlantısı kurulamadı. Değişiklik geri alındı.';
  }
  if (msg.includes('oturum') || msg.includes('jwt') || msg.includes('auth')) {
    return 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.';
  }
  if (msg.includes('42501') || msg.includes('permission') || msg.includes('rls')) {
    return 'Bu işlem için yetkiniz bulunmuyor.';
  }
  return fallback;
}

function toFriendlyMigrationError(err: unknown): string {
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  if (
    msg.includes('network') ||
    msg.includes('fetch') ||
    msg.includes('timeout') ||
    msg.includes('internet') ||
    msg.includes('bağlantı') ||
    msg.includes('baglanti')
  ) {
    return 'İnternet bağlantısı kurulamadı. Misafir listen korundu, lütfen tekrar deneyin.';
  }
  if (msg.includes('oturum') || msg.includes('jwt') || msg.includes('auth')) {
    return 'Oturum doğrulanamadı. Misafir listen korundu, lütfen tekrar giriş yapın.';
  }
  if (msg.includes('42501') || msg.includes('permission') || msg.includes('rls')) {
    return 'Bu işlem için yetkiniz bulunmuyor. Misafir listen korundu.';
  }
  return 'Aktarım tamamlanamadı. Misafir listen korundu, lütfen tekrar deneyin.';
}

const DEFAULT_GENERATED_USERNAME_REGEX = /^user_[0-9a-f]{32}$/;

function isUsernameReady(username?: string | null): boolean {
  const trimmed = username?.trim();
  return Boolean(trimmed && !DEFAULT_GENERATED_USERNAME_REGEX.test(trimmed));
}

function mergeGuestItemsForMigration(guestItems: AnimeItem[]): AnimeItem[] {
  const merged = new Map<string, AnimeItem>();
  for (const item of guestItems) {
    const existing = merged.get(item.id);
    if (!existing) {
      merged.set(item.id, item);
      continue;
    }
    const existingWatched = Math.max(0, existing.watchedEpisodes || 0);
    const nextWatched = Math.max(0, item.watchedEpisodes || 0);
    const useNextProgress = nextWatched > existingWatched;
    merged.set(item.id, {
      ...existing,
      ...(useNextProgress
        ? { watchedEpisodes: nextWatched, status: item.status }
        : {}),
      isFavorite: Boolean(existing.isFavorite || item.isFavorite),
    });
  }
  return Array.from(merged.values());
}
import {
  AnimeItem,
  AnimeStatus,
  ListSortOption,
  ListStats,
  mergeCatalogWithUserTracking,
  computeEpisodeProgress,
  SortOption,
} from '@/types/anime';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AnimeContextType {
  // Lists
  myList: AnimeItem[];
  filteredMyList: AnimeItem[];
  catalogAnimes: AnimeItem[];
  filteredCatalog: AnimeItem[];
  searchResults: AnimeItem[];

  // Search & Loading state
  searchCanFetch: boolean;
  searchGenreIds: number[];
  hasSubmittedSearch: boolean;
  isSearchingApi: boolean;
  isLoadingMoreSearch: boolean;
  searchHasNextPage: boolean;
  searchError: string | null;
  isLoadingCatalog: boolean;
  isLoadingMoreCatalog: boolean;
  hasMoreCatalog: boolean;
  catalogError: string | null;
  isLoadingMyList: boolean;
  myListError: string | null;

  // Filters & Sorting
  statusFilter: AnimeStatus;
  sortOption: SortOption;
  listSortOption: ListSortOption;
  selectedGenres: string[];
  listSearchQuery: string;
  allGenres: string[];
  stats: ListStats;
  statusCounts: Record<AnimeStatus, number>;

  // Theme
  isDarkMode: boolean;
  toggleTheme: () => void;

  // Actions
  setStatusFilter: (status: AnimeStatus) => void;
  setSortOption: (sort: SortOption) => void;
  setListSortOption: (sort: ListSortOption) => void;
  toggleSearchGenre: (genreId: number) => void;
  executeSearch: () => Promise<void>;
  loadMoreSearch: () => Promise<void>;
  returnToSearchFilters: () => void;
  pickLuckyAnime: () => Promise<AnimeItem | null>;
  clearSearch: () => void;
  toggleGenre: (genre: string) => void;
  clearGenres: () => void;
  setListSearchQuery: (query: string) => void;
  clearListFilters: () => void;

  // List Management (Add / Update / Remove)
  isInMyList: (id: string) => boolean;
  getAnimeFromList: (id: string) => AnimeItem | undefined;
  addToList: (
    anime: AnimeItem,
    status?: AnimeStatus,
    watchedEpisodes?: number,
    myScore?: number,
    options?: { isFavorite?: boolean; currentSeason?: number }
  ) => Promise<{ ok: boolean; error?: string }>;
  removeFromList: (id: string) => void;
  updateAnime: (
    id: string,
    updates: Partial<AnimeItem>
  ) => Promise<{ ok: boolean; error?: string }>;
  incrementWatched: (id: string) => void;
  decrementWatched: (id: string) => void;
  toggleFavorite: (id: string) => void;
  clearMyListError: () => void;

  // Guest List Migration
  isMigrationPromptVisible: boolean;
  pendingGuestCount: number;
  isMigratingGuestList: boolean;
  migrationMessage: { type: 'success' | 'error'; text: string } | null;
  migrateGuestListToAccount: () => Promise<void>;
  dismissMigrationPrompt: () => void;
  clearMigrationMessage: () => void;

  // Data Refresh & Pagination
  refresh: () => Promise<void>;
  loadMoreCatalog: () => Promise<void>;
  resetData: () => Promise<void>;
}

interface SearchQueryContextType {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

const AnimeContext = createContext<AnimeContextType | undefined>(undefined);
const SearchQueryContext = createContext<SearchQueryContextType | undefined>(undefined);

export const AnimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, isConfigured } = useAuth();
  const isAuthenticated = Boolean(user && isConfigured);

  // User's personal list ("Listem")
  const [myList, setMyList] = useState<AnimeItem[]>([]);
  const [isLoadingMyList, setIsLoadingMyList] = useState<boolean>(false);
  const [myListError, setMyListError] = useState<string | null>(null);
  const [guestStorageLoaded, setGuestStorageLoaded] = useState<boolean>(false);
  const [accountLoadedForUserId, setAccountLoadedForUserId] = useState<string | null>(null);
  const migrationPromptedUserIdRef = useRef<string | null>(null);
  const migrationInFlightRef = useRef<boolean>(false);

  // Guest -> Account Migration State
  const [isMigrationPromptVisible, setIsMigrationPromptVisible] = useState<boolean>(false);
  const [pendingGuestCount, setPendingGuestCount] = useState<number>(0);
  const [isMigratingGuestList, setIsMigratingGuestList] = useState<boolean>(false);
  const [migrationMessage, setMigrationMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Discovery catalog from Tenrai API
  const [catalogAnimes, setCatalogAnimes] = useState<AnimeItem[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);
  const [isLoadingMoreCatalog, setIsLoadingMoreCatalog] = useState<boolean>(false);
  const [catalogPage, setCatalogPage] = useState<number>(1);
  const [hasMoreCatalog, setHasMoreCatalog] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Live Tenrai API Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchGenreIds, setSearchGenreIds] = useState<number[]>([]);
  const [hasSubmittedSearch, setHasSubmittedSearch] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<AnimeItem[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState<boolean>(false);
  const [isLoadingMoreSearch, setIsLoadingMoreSearch] = useState<boolean>(false);
  const [searchPage, setSearchPage] = useState<number>(1);
  const [searchHasNextPage, setSearchHasNextPage] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchReqSeqRef = useRef<number>(0);

  // Filters & Display
  const [statusFilter, setStatusFilter] = useState<AnimeStatus>('all');
  const [sortOption, setSortOption] = useState<SortOption>('score_desc');
  const [listSortOption, setListSortOptionState] = useState<ListSortOption>('status');
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [listSearchQuery, setListSearchQuery] = useState<string>('');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);

  useEffect(() => {
    if (isWebSSR()) return;
    AsyncStorage.getItem(LIST_SORT_STORAGE_KEY)
      .then((saved) => {
        if (saved && VALID_LIST_SORTS.includes(saved as ListSortOption)) {
          setListSortOptionState(saved as ListSortOption);
        }
      })
      .catch(() => {});
  }, []);

  const setListSortOption = useCallback((next: ListSortOption) => {
    setListSortOptionState(next);
    if (!isWebSSR()) {
      AsyncStorage.setItem(LIST_SORT_STORAGE_KEY, next).catch(() => {});
    }
  }, []);

  // Load Catalog from Tenrai API
  const loadTenraiCatalog = useCallback(async (forceRefresh = false) => {
    setIsLoadingCatalog(true);
    setCatalogError(null);
    setCatalogPage(1);
    try {
      const items = await tenraiApi.getTopAnime(1, 'bypopularity', forceRefresh);
      const loaded =
        items && items.length > 0
          ? items
          : await tenraiApi.getTopAnime(1, undefined, forceRefresh);
      setCatalogAnimes(loaded);
      setHasMoreCatalog(loaded.length >= 20);

      // Refresh catalog metadata on existing user list WITHOUT overwriting user tracking fields,
      // or seed initial local demo list only when unauthenticated, empty, and no prior guest list saved.
      if (isAuthenticated) {
        setMyList((prev) => {
          const catalogById = new Map(loaded.map((c) => [c.id, c]));
          return prev.map((existing) => {
            const freshCatalog = catalogById.get(existing.id);
            return freshCatalog
              ? mergeCatalogWithUserTracking(freshCatalog, existing)
              : existing;
          });
        });
      } else {
        const storedGuest = await readGuestListFromStorage();
        setMyList((prev) => {
          const base = storedGuest !== null ? storedGuest : prev;
          if (base.length === 0 && storedGuest === null) {
            const seeded = loaded.slice(0, 6).map((item, index) => {
              let st: AnimeItem['status'] = 'watching';
              if (index === 1 || index === 3) st = 'completed';
              else if (index >= 4) st = 'plan_to_watch';
              return mergeCatalogWithUserTracking(item, {
                status: st,
                watchedEpisodes:
                  st === 'completed'
                    ? item.episodes
                    : item.episodes > 1
                    ? Math.max(1, Math.floor(item.episodes * 0.7))
                    : 1,
                currentSeason: 1,
                myScore: item.score > 0 ? Math.round(item.score) : 0,
                isFavorite: item.score >= 8.5,
              });
            });
            writeGuestListToStorage(seeded);
            return seeded;
          }

          const catalogById = new Map(loaded.map((c) => [c.id, c]));
          return base.map((existing) => {
            const freshCatalog = catalogById.get(existing.id);
            return freshCatalog
              ? mergeCatalogWithUserTracking(freshCatalog, existing)
              : existing;
          });
        });
      }
    } catch (err: unknown) {
      console.error('[AnimeContext] Error loading Tenrai catalog:', err);
      setCatalogError('Tenrai API bağlantısı sağlanamadı. Lütfen internet bağlantınızı kontrol edin.');
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [isAuthenticated]);

  const loadMoreCatalog = useCallback(async () => {
    if (isLoadingCatalog || isLoadingMoreCatalog || !hasMoreCatalog) return;
    setIsLoadingMoreCatalog(true);
    const nextPage = catalogPage + 1;
    try {
      const nextItems = await tenraiApi.getTopAnime(nextPage, 'bypopularity');
      if (!nextItems || nextItems.length === 0) {
        setHasMoreCatalog(false);
        return;
      }
      setCatalogAnimes((prev) => {
        const existingIds = new Set(prev.map((a) => a.id));
        const unique = nextItems.filter((a) => !existingIds.has(a.id));
        return [...prev, ...unique];
      });
      setCatalogPage(nextPage);
    } catch (err: unknown) {
      console.error('[AnimeContext] Error loading next catalog page:', err);
    } finally {
      setIsLoadingMoreCatalog(false);
    }
  }, [catalogPage, hasMoreCatalog, isLoadingCatalog, isLoadingMoreCatalog]);

  useEffect(() => {
    loadTenraiCatalog();
  }, [loadTenraiCatalog]);

  const myListRef = useRef(myList);
  useEffect(() => {
    myListRef.current = myList;
  }, [myList]);

  // Tracks the latest optimistic mutation ID per animeId to avoid stale rollbacks
  const pendingOpSeqRef = useRef<number>(0);
  const latestAnimeOpRef = useRef<Map<string, number>>(new Map());

  const nextOpForAnime = useCallback((animeId: string): number => {
    const next = ++pendingOpSeqRef.current;
    latestAnimeOpRef.current.set(animeId, next);
    return next;
  }, []);

  const isLatestOpForAnime = useCallback((animeId: string, opId: number): boolean => {
    return latestAnimeOpRef.current.get(animeId) === opId;
  }, []);

  // Separate Guest List (AsyncStorage) vs Authenticated Account List (Supabase)
  useEffect(() => {
    let isMounted = true;

    if (!isAuthenticated) {
      // Clear any previous account data & restore local guest list
      setIsMigrationPromptVisible(false);
      setPendingGuestCount(0);
      setAccountLoadedForUserId(null);
      migrationPromptedUserIdRef.current = null;
      setMyList([]);
      setMyListError(null);
      setIsLoadingMyList(true);

      readGuestListFromStorage()
        .then((stored) => {
          if (!isMounted) return;
          if (stored !== null) {
            setMyList(stored);
          } else {
            setMyList([]);
          }
          setGuestStorageLoaded(true);
        })
        .finally(() => {
          if (isMounted) setIsLoadingMyList(false);
        });

      return () => {
        isMounted = false;
      };
    }

    // Authenticated user: clear local/previous memory & load from Supabase
    // Keep guest storage intact in AsyncStorage until the user confirms migration.
    const currentUserId = user?.id ?? null;
    setGuestStorageLoaded(false);
    setMyList([]);
    setIsLoadingMyList(true);
    setMyListError(null);
    setPendingGuestCount(0);
    setIsMigrationPromptVisible(false);
    setAccountLoadedForUserId(null);

    supabaseAnimeService
      .fetchUserAnimeList()
      .then((accountItems) => {
        if (!isMounted) return;
        setMyList(accountItems);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        setMyListError(
          toFriendlyListError(err, 'Anime listeniz sunucudan yüklenemedi.')
        );
      })
      .finally(() => {
        if (!isMounted) return;
        setIsLoadingMyList(false);
        setAccountLoadedForUserId(currentUserId);
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id]);

  // Prompt guest-list migration after login/sign-up once the username is ready.
  useEffect(() => {
    if (!isAuthenticated) {
      migrationPromptedUserIdRef.current = null;
      return;
    }

    const userId = user?.id;
    if (!userId) return;
    if (accountLoadedForUserId !== userId) return;
    if (!profile || !isUsernameReady(profile.username)) return;
    if (migrationPromptedUserIdRef.current === userId) return;

    let cancelled = false;

    readGuestListFromStorage()
      .then((guestItems) => {
        if (cancelled) return;
        migrationPromptedUserIdRef.current = userId;
        if (!guestItems || guestItems.length === 0) return;
        setPendingGuestCount(guestItems.length);
        setMigrationMessage(null);
        setIsMigrationPromptVisible(true);
      })
      .catch(() => {
        if (!cancelled) migrationPromptedUserIdRef.current = userId;
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id, profile, accountLoadedForUserId]);

  // Persist guest changes automatically to AsyncStorage (never while authenticated)
  useEffect(() => {
    if (!isAuthenticated && guestStorageLoaded) {
      writeGuestListToStorage(myList);
    }
  }, [myList, isAuthenticated, guestStorageLoaded]);

  const runFilteredSearch = useCallback(
    async (queryText: string, genreIds: number[], page = 1, append = false) => {
      const trimmed = queryText.trim();
      if (trimmed.length < 3 && genreIds.length === 0) {
        return;
      }

      const reqId = ++searchReqSeqRef.current;
      if (append) {
        setIsLoadingMoreSearch(true);
      } else {
        setHasSubmittedSearch(true);
        setIsSearchingApi(true);
        setSearchError(null);
      }

      try {
        const { items, hasNextPage } = await tenraiApi.searchAnimeWithFilters({
          query: trimmed,
          genreIds,
          page,
        });

        // Ignore stale responses if a newer search or clearSearch ran
        if (searchReqSeqRef.current !== reqId) return;

        const enriched = items.map((item) => {
          const existing = myListRef.current.find((m) => m.id === item.id);
          return existing ? mergeCatalogWithUserTracking(item, existing) : item;
        });

        if (append) {
          setSearchResults((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            return [...prev, ...enriched.filter((x) => !seen.has(x.id))];
          });
        } else {
          setSearchResults(enriched);
        }
        setSearchPage(page);
        setSearchHasNextPage(hasNextPage);
        setSearchError(null);
      } catch (err: unknown) {
        if (searchReqSeqRef.current !== reqId) return;
        setSearchError(
          err instanceof Error
            ? err.message
            : 'Arama sırasında bir bağlantı hatası oluştu.'
        );
      } finally {
        if (searchReqSeqRef.current === reqId) {
          setIsSearchingApi(false);
          setIsLoadingMoreSearch(false);
        }
      }
    },
    []
  );

  // 500ms debounced auto-search when user types >= 3 chars (combined with selected categories)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      if (trimmed.length === 0 && searchGenreIds.length === 0) {
        searchReqSeqRef.current += 1;
        setHasSubmittedSearch(false);
        setSearchResults([]);
        setSearchHasNextPage(false);
        setSearchError(null);
        setIsSearchingApi(false);
      }
      return;
    }

    const timer = setTimeout(() => {
      runFilteredSearch(trimmed, searchGenreIds, 1, false);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, searchGenreIds, runFilteredSearch]);

  const toggleSearchGenre = useCallback((genreId: number) => {
    setSearchGenreIds((prev) =>
      prev.includes(genreId)
        ? prev.filter((id) => id !== genreId)
        : [...prev, genreId]
    );
  }, []);

  const executeSearch = useCallback(async () => {
    await runFilteredSearch(searchQuery, searchGenreIds, 1, false);
  }, [runFilteredSearch, searchQuery, searchGenreIds]);

  const loadMoreSearch = useCallback(async () => {
    if (isSearchingApi || isLoadingMoreSearch || !searchHasNextPage) return;
    await runFilteredSearch(searchQuery, searchGenreIds, searchPage + 1, true);
  }, [
    isSearchingApi,
    isLoadingMoreSearch,
    searchHasNextPage,
    runFilteredSearch,
    searchQuery,
    searchGenreIds,
    searchPage,
  ]);

  const returnToSearchFilters = useCallback(() => {
    searchReqSeqRef.current += 1;
    setHasSubmittedSearch(false);
    setSearchError(null);
    setIsSearchingApi(false);
    setIsLoadingMoreSearch(false);
  }, []);

  const pickLuckyAnime = useCallback(async (): Promise<AnimeItem | null> => {
    if (hasSubmittedSearch && searchResults.length > 0) {
      const picked =
        searchResults[Math.floor(Math.random() * searchResults.length)];
      const existing = myListRef.current.find((m) => m.id === picked.id);
      return existing ? mergeCatalogWithUserTracking(picked, existing) : picked;
    }

    const picked = await tenraiApi.getRandomFilteredAnime({
      query: searchQuery,
      genreIds: searchGenreIds,
    });
    if (!picked) return null;
    const existing = myListRef.current.find((m) => m.id === picked.id);
    return existing ? mergeCatalogWithUserTracking(picked, existing) : picked;
  }, [hasSubmittedSearch, searchResults, searchQuery, searchGenreIds]);

  const toggleTheme = useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  const clearSearch = useCallback(() => {
    searchReqSeqRef.current += 1;
    setSearchQuery('');
    setSearchGenreIds([]);
    setHasSubmittedSearch(false);
    setSearchResults([]);
    setSearchPage(1);
    setSearchHasNextPage(false);
    setSearchError(null);
    setIsSearchingApi(false);
    setIsLoadingMoreSearch(false);
  }, []);

  const toggleGenre = useCallback((genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  }, []);

  const clearGenres = useCallback(() => {
    setSelectedGenres([]);
  }, []);

  const clearListFilters = useCallback(() => {
    setStatusFilter('all');
    setSelectedGenres([]);
    setListSearchQuery('');
    setSortOption('score_desc');
  }, []);

  // Check if anime is in user's list
  const isInMyList = useCallback(
    (id: string) => {
      return myList.some((item) => item.id === id);
    },
    [myList]
  );

  const getAnimeFromList = useCallback(
    (id: string) => {
      return myList.find((item) => item.id === id);
    },
    [myList]
  );

  // Add anime to "Listem" (atomic options support + per-item optimistic rollback)
  const addToList = useCallback(
    async (
      anime: AnimeItem,
      status: AnimeStatus = 'watching',
      watchedEpisodes = 0,
      myScore = 8,
      options?: { isFavorite?: boolean; currentSeason?: number }
    ): Promise<{ ok: boolean; error?: string }> => {
      const validStatus: AnimeItem['status'] =
        status === 'all' || status === 'favorites' ? 'watching' : status;
      const initialRaw =
        validStatus === 'completed' && anime.episodes > 0
          ? anime.episodes
          : Math.max(0, watchedEpisodes);
      const { watchedEpisodes: resolvedWatched, status: resolvedStatus } =
        computeEpisodeProgress(validStatus, 0, initialRaw, anime.episodes);

      const previousItem = myListRef.current.find((item) => item.id === anime.id);
      const itemToSave: AnimeItem = {
        ...anime,
        status: resolvedStatus,
        watchedEpisodes: resolvedWatched,
        currentSeason: Math.max(
          1,
          options?.currentSeason ?? previousItem?.currentSeason ?? anime.currentSeason ?? 1
        ),
        myScore,
        isFavorite:
          options?.isFavorite ?? previousItem?.isFavorite ?? anime.isFavorite ?? false,
        updatedAt: new Date().toISOString(),
      };

      setMyList((prev) => {
        const existingIndex = prev.findIndex((item) => item.id === anime.id);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = itemToSave;
          return updated;
        }
        return [itemToSave, ...prev];
      });

      if (!isAuthenticated) {
        markGuestListDirty();
        return { ok: true };
      }

      const opId = nextOpForAnime(anime.id);
      setMyListError(null);
      try {
        await supabaseAnimeService.upsertUserAnime(itemToSave);
        return { ok: true };
      } catch (err: unknown) {
        if (isLatestOpForAnime(anime.id, opId)) {
          setMyList((prev) =>
            previousItem
              ? prev.map((i) => (i.id === anime.id ? previousItem : i))
              : prev.filter((i) => i.id !== anime.id)
          );
        }
        const friendly = toFriendlyListError(
          err,
          'Anime listeye kaydedilemedi. Değişiklik geri alındı.'
        );
        setMyListError(friendly);
        return { ok: false, error: friendly };
      }
    },
    [isAuthenticated, nextOpForAnime, isLatestOpForAnime]
  );

  // Remove anime from "Listem" (per-item optimistic rollback)
  const removeFromList = useCallback(
    (id: string) => {
      const previousItem = myListRef.current.find((item) => item.id === id);
      setMyList((prev) => prev.filter((item) => item.id !== id));

      if (!isAuthenticated) {
        markGuestListDirty();
        return;
      }

      const opId = nextOpForAnime(id);
      setMyListError(null);
      supabaseAnimeService.removeUserAnime(id).catch((err: unknown) => {
        if (previousItem && isLatestOpForAnime(id, opId)) {
          setMyList((prev) =>
            prev.some((i) => i.id === id) ? prev : [previousItem, ...prev]
          );
        }
        setMyListError(
          toFriendlyListError(err, 'Anime listeden silinemedi. Değişiklik geri alındı.')
        );
      });
    },
    [isAuthenticated, nextOpForAnime, isLatestOpForAnime]
  );

  // Update anime in "Listem" (per-item optimistic rollback)
  const updateAnime = useCallback(
    async (
      id: string,
      updates: Partial<AnimeItem>
    ): Promise<{ ok: boolean; error?: string }> => {
      const previousItem = myListRef.current.find((item) => item.id === id);
      if (!previousItem) return { ok: false, error: 'Anime listede bulunamadı.' };

      const resolvedUpdates: Partial<AnimeItem> = { ...updates };
      if (updates.watchedEpisodes !== undefined) {
        const baseStatus = updates.status ?? previousItem.status;
        const progress = computeEpisodeProgress(
          baseStatus,
          previousItem.watchedEpisodes,
          updates.watchedEpisodes,
          previousItem.episodes
        );
        resolvedUpdates.watchedEpisodes = progress.watchedEpisodes;
        if (updates.status === undefined) {
          resolvedUpdates.status = progress.status;
        }
      }
      if (updates.currentSeason !== undefined) {
        resolvedUpdates.currentSeason = Math.max(1, updates.currentSeason);
      }

      setMyList((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, ...resolvedUpdates, updatedAt: new Date().toISOString() }
            : item
        )
      );

      if (!isAuthenticated) {
        markGuestListDirty();
        return { ok: true };
      }

      const opId = nextOpForAnime(id);
      setMyListError(null);
      try {
        await supabaseAnimeService.updateUserTracking(id, {
          status: resolvedUpdates.status,
          watchedEpisodes: resolvedUpdates.watchedEpisodes,
          currentSeason: resolvedUpdates.currentSeason,
          myScore: resolvedUpdates.myScore,
          isFavorite: resolvedUpdates.isFavorite,
        });
        return { ok: true };
      } catch (err: unknown) {
        if (isLatestOpForAnime(id, opId)) {
          setMyList((prev) =>
            prev.map((item) => (item.id === id ? previousItem : item))
          );
        }
        const friendly = toFriendlyListError(
          err,
          'Anime güncellenemedi. Değişiklik geri alındı.'
        );
        setMyListError(friendly);
        return { ok: false, error: friendly };
      }
    },
    [isAuthenticated, nextOpForAnime, isLatestOpForAnime]
  );

  // Increment watched episode
  const incrementWatched = useCallback(
    (id: string) => {
      const previousItem = myListRef.current.find((item) => item.id === id);
      if (!previousItem) return;

      const { watchedEpisodes: newWatched, status: nextStatus } =
        computeEpisodeProgress(
          previousItem.status,
          previousItem.watchedEpisodes,
          previousItem.watchedEpisodes + 1,
          previousItem.episodes
        );

      setMyList((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                watchedEpisodes: newWatched,
                status: nextStatus,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );

      if (!isAuthenticated) {
        markGuestListDirty();
        return;
      }

      const opId = nextOpForAnime(id);
      setMyListError(null);
      supabaseAnimeService
        .updateUserTracking(id, {
          watchedEpisodes: newWatched,
          status: nextStatus,
        })
        .catch((err: unknown) => {
          if (isLatestOpForAnime(id, opId)) {
            setMyList((prev) =>
              prev.map((item) => (item.id === id ? previousItem : item))
            );
          }
          setMyListError(
            toFriendlyListError(err, 'Bölüm bilgisi kaydedilemedi. Değişiklik geri alındı.')
          );
        });
    },
    [isAuthenticated, nextOpForAnime, isLatestOpForAnime]
  );

  // Decrement watched episode
  const decrementWatched = useCallback(
    (id: string) => {
      const previousItem = myListRef.current.find((item) => item.id === id);
      if (!previousItem) return;

      const { watchedEpisodes: newWatched, status: nextStatus } =
        computeEpisodeProgress(
          previousItem.status,
          previousItem.watchedEpisodes,
          previousItem.watchedEpisodes - 1,
          previousItem.episodes
        );

      setMyList((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                watchedEpisodes: newWatched,
                status: nextStatus,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );

      if (!isAuthenticated) {
        markGuestListDirty();
        return;
      }

      const opId = nextOpForAnime(id);
      setMyListError(null);
      supabaseAnimeService
        .updateUserTracking(id, {
          watchedEpisodes: newWatched,
          status: nextStatus,
        })
        .catch((err: unknown) => {
          if (isLatestOpForAnime(id, opId)) {
            setMyList((prev) =>
              prev.map((item) => (item.id === id ? previousItem : item))
            );
          }
          setMyListError(
            toFriendlyListError(err, 'Bölüm bilgisi kaydedilemedi. Değişiklik geri alındı.')
          );
        });
    },
    [isAuthenticated, nextOpForAnime, isLatestOpForAnime]
  );

  // Toggle favorite
  const toggleFavorite = useCallback(
    (id: string) => {
      const previousItem = myListRef.current.find((item) => item.id === id);
      if (!previousItem) return;

      const nextFavorite = !previousItem.isFavorite;
      setMyList((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, isFavorite: nextFavorite, updatedAt: new Date().toISOString() }
            : item
        )
      );

      if (!isAuthenticated) {
        markGuestListDirty();
        return;
      }

      const opId = nextOpForAnime(id);
      setMyListError(null);
      supabaseAnimeService.toggleFavorite(id, nextFavorite).catch((err: unknown) => {
        if (isLatestOpForAnime(id, opId)) {
          setMyList((prev) =>
            prev.map((item) => (item.id === id ? previousItem : item))
          );
        }
        setMyListError(
          toFriendlyListError(err, 'Favori durumu kaydedilemedi. Değişiklik geri alındı.')
        );
      });
    },
    [isAuthenticated, nextOpForAnime, isLatestOpForAnime]
  );

  const clearMyListError = useCallback(() => {
    setMyListError(null);
  }, []);

  const refresh = useCallback(async () => {
    tenraiApi.clearCache();
    await loadTenraiCatalog(true);
  }, [loadTenraiCatalog]);

  const resetData = useCallback(async () => {
    await loadTenraiCatalog();
  }, [loadTenraiCatalog]);

  // All genres across catalog and user's list
  const allGenres = useMemo(() => {
    const set = new Set<string>();
    catalogAnimes.forEach((a) => a.genres.forEach((g) => set.add(g)));
    myList.forEach((a) => a.genres.forEach((g) => set.add(g)));
    return Array.from(set).sort();
  }, [catalogAnimes, myList]);

  // Status counts for "Listem"
  const statusCounts = useMemo(() => {
    const counts: Record<AnimeStatus, number> = {
      all: myList.length,
      watching: 0,
      completed: 0,
      plan_to_watch: 0,
      on_hold: 0,
      dropped: 0,
      favorites: 0,
    };
    myList.forEach((a) => {
      if (counts[a.status] !== undefined) {
        counts[a.status] += 1;
      }
      if (a.isFavorite) {
        counts.favorites += 1;
      }
    });
    return counts;
  }, [myList]);

  const migrateGuestListToAccount = useCallback(async () => {
    if (!isAuthenticated || migrationInFlightRef.current) return;

    migrationInFlightRef.current = true;
    setIsMigratingGuestList(true);
    setMigrationMessage(null);

    try {
      const guestRaw = await readGuestListFromStorage();
      if (!guestRaw || guestRaw.length === 0) {
        setIsMigrationPromptVisible(false);
        setPendingGuestCount(0);
        return;
      }

      // Fetch authoritative account list; existing account records are never deleted.
      const accountItems = await supabaseAnimeService.fetchUserAnimeList();
      const accountById = new Map(accountItems.map((item) => [item.id, item]));
      const guestItems = mergeGuestItemsForMigration(guestRaw);
      const mergedAccountById = new Map(accountById);
      let importedCount = 0;
      let updatedCount = 0;

      for (const guestItem of guestItems) {
        const existing = accountById.get(guestItem.id);

        if (!existing) {
          const saved = await supabaseAnimeService.upsertUserAnime(guestItem);
          mergedAccountById.set(saved.id, saved);
          importedCount += 1;
          continue;
        }

        const guestWatched = Math.max(0, guestItem.watchedEpisodes || 0);
        const accountWatched = Math.max(0, existing.watchedEpisodes || 0);
        const guestHasHigherProgress = guestWatched > accountWatched;
        const mergedFavorite = Boolean(existing.isFavorite || guestItem.isFavorite);

        const updates: {
          watchedEpisodes?: number;
          status?: AnimeItem['status'];
          isFavorite?: boolean;
        } = {};

        if (guestHasHigherProgress) {
          updates.watchedEpisodes = guestItem.watchedEpisodes;
          updates.status = guestItem.status;
        }
        if (mergedFavorite && !existing.isFavorite) {
          updates.isFavorite = true;
        }

        if (Object.keys(updates).length === 0) continue;

        await supabaseAnimeService.updateUserTracking(guestItem.id, updates);
        mergedAccountById.set(guestItem.id, {
          ...existing,
          ...(guestHasHigherProgress
            ? {
                watchedEpisodes: guestItem.watchedEpisodes,
                status: guestItem.status,
              }
            : {}),
          ...(mergedFavorite ? { isFavorite: true } : {}),
        });
        updatedCount += 1;
      }

      // ONLY clear guest storage after every account write succeeds completely.
      await clearGuestListFromStorage();

      setMyList(Array.from(mergedAccountById.values()));
      setIsMigrationPromptVisible(false);
      setPendingGuestCount(0);
      setMigrationMessage({
        type: 'success',
        text:
          importedCount > 0 || updatedCount > 0
            ? `Misafir listen hesabına aktarıldı (${importedCount} yeni anime, ${updatedCount} güncelleme).`
            : 'Misafir listendeki animeler hesabında zaten kayıtlı.',
      });
    } catch (err: unknown) {
      // Guest data is NOT deleted on error; keep prompt visible so user can retry.
      setMigrationMessage({
        type: 'error',
        text: toFriendlyMigrationError(err),
      });
    } finally {
      migrationInFlightRef.current = false;
      setIsMigratingGuestList(false);
    }
  }, [isAuthenticated]);

  const dismissMigrationPrompt = useCallback(() => {
    // Keep guest list intact in AsyncStorage when user chooses "Şimdi değil".
    setIsMigrationPromptVisible(false);
  }, []);

  const clearMigrationMessage = useCallback(() => {
    setMigrationMessage(null);
  }, []);

  // Statistics for Profile (deduplicated by anime id, excludes invalid/0 scores)
  const stats = useMemo<ListStats>(() => {
    const seenIds = new Set<string>();
    let totalWatched = 0;
    let scoreSum = 0;
    let scoreCount = 0;

    myList.forEach((a) => {
      if (seenIds.has(a.id)) return;
      seenIds.add(a.id);

      totalWatched += Math.max(0, a.watchedEpisodes || 0);
      if (a.myScore && a.myScore > 0 && a.myScore <= 10) {
        scoreSum += a.myScore;
        scoreCount += 1;
      }
    });

    return {
      total: seenIds.size,
      watching: statusCounts.watching,
      completed: statusCounts.completed,
      planToWatch: statusCounts.plan_to_watch,
      onHold: statusCounts.on_hold,
      dropped: statusCounts.dropped,
      episodesWatched: totalWatched,
      meanScore: scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(2)) : 0,
    };
  }, [myList, statusCounts]);

  // Generic sorting helper
  const sortList = useCallback(
    (list: AnimeItem[]) => {
      return [...list].sort((a, b) => {
        switch (sortOption) {
          case 'score_desc':
            return b.score - a.score;
          case 'score_asc':
            return a.score - b.score;
          case 'title_asc':
            return a.title.localeCompare(b.title);
          case 'title_desc':
            return b.title.localeCompare(a.title);
          case 'episodes_desc':
            return b.episodes - a.episodes;
          case 'progress_desc': {
            const progA = a.episodes > 0 ? a.watchedEpisodes / a.episodes : 0;
            const progB = b.episodes > 0 ? b.watchedEpisodes / b.episodes : 0;
            return progB - progA;
          }
          default:
            return 0;
        }
      });
    },
    [sortOption]
  );

  // Filtered "Listem" (combines status, multi-genre OR filter, name search, and sorting)
  const filteredMyList = useMemo(() => {
    const q = listSearchQuery.trim().toLowerCase();
    const filtered = myList.filter((item) => {
      if (statusFilter === 'favorites') {
        if (!item.isFavorite) return false;
      } else if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (
        selectedGenres.length > 0 &&
        !item.genres.some((g) => selectedGenres.includes(g))
      ) {
        return false;
      }
      if (q) {
        const titleMatch = item.title.toLowerCase().includes(q);
        const jpMatch = (item.japaneseTitle || '').toLowerCase().includes(q);
        if (!titleMatch && !jpMatch) return false;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      switch (listSortOption) {
        case 'status':
          return (
            (STATUS_SORT_ORDER[a.status] ?? 99) -
              (STATUS_SORT_ORDER[b.status] ?? 99) ||
            a.title.localeCompare(b.title)
          );
        case 'title':
          return a.title.localeCompare(b.title);
        case 'my_score':
          return (b.myScore ?? 0) - (a.myScore ?? 0);
        case 'watched_episodes':
          return (b.watchedEpisodes ?? 0) - (a.watchedEpisodes ?? 0);
        case 'air_date':
          return (b.year ?? 0) - (a.year ?? 0);
        case 'updated_at': {
          const tA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
          const tB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
          return tB - tA;
        }
        default:
          return 0;
      }
    });
  }, [myList, statusFilter, selectedGenres, listSearchQuery, listSortOption]);

  // Filtered Catalog for "Home" (combines multi-genre OR filter and sorting)
  const filteredCatalog = useMemo(() => {
    const filtered = catalogAnimes.filter((item) => {
      if (
        selectedGenres.length > 0 &&
        !item.genres.some((g) => selectedGenres.includes(g))
      ) {
        return false;
      }
      return true;
    });
    return sortList(filtered);
  }, [catalogAnimes, selectedGenres, sortList]);

  const searchCanFetch = useMemo(
    () => searchGenreIds.length > 0 || searchQuery.trim().length >= 3,
    [searchGenreIds, searchQuery]
  );

  const searchQueryValue = useMemo<SearchQueryContextType>(
    () => ({
      searchQuery,
      setSearchQuery,
    }),
    [searchQuery]
  );

  const value = useMemo<AnimeContextType>(
    () => ({
      myList,
      filteredMyList,
      catalogAnimes,
      filteredCatalog,
      searchResults,
      searchCanFetch,
      searchGenreIds,
      hasSubmittedSearch,
      isSearchingApi,
      isLoadingMoreSearch,
      searchHasNextPage,
      searchError,
      isLoadingCatalog,
      isLoadingMoreCatalog,
      hasMoreCatalog,
      catalogError,
      isLoadingMyList,
      myListError,
      statusFilter,
      sortOption,
      listSortOption,
      selectedGenres,
      listSearchQuery,
      allGenres,
      stats,
      statusCounts,
      isDarkMode,
      toggleTheme,
      setStatusFilter,
      setSortOption,
      setListSortOption,
      toggleSearchGenre,
      executeSearch,
      loadMoreSearch,
      returnToSearchFilters,
      pickLuckyAnime,
      clearSearch,
      toggleGenre,
      clearGenres,
      setListSearchQuery,
      clearListFilters,
      isInMyList,
      getAnimeFromList,
      addToList,
      removeFromList,
      updateAnime,
      incrementWatched,
      decrementWatched,
      toggleFavorite,
      clearMyListError,
      isMigrationPromptVisible,
      pendingGuestCount,
      isMigratingGuestList,
      migrationMessage,
      migrateGuestListToAccount,
      dismissMigrationPrompt,
      clearMigrationMessage,
      refresh,
      loadMoreCatalog,
      resetData,
    }),
    [
      myList,
      filteredMyList,
      catalogAnimes,
      filteredCatalog,
      searchResults,
      searchCanFetch,
      searchGenreIds,
      hasSubmittedSearch,
      isSearchingApi,
      isLoadingMoreSearch,
      searchHasNextPage,
      searchError,
      isLoadingCatalog,
      isLoadingMoreCatalog,
      hasMoreCatalog,
      catalogError,
      isLoadingMyList,
      myListError,
      statusFilter,
      sortOption,
      listSortOption,
      selectedGenres,
      listSearchQuery,
      allGenres,
      stats,
      statusCounts,
      isDarkMode,
      toggleTheme,
      setListSortOption,
      toggleSearchGenre,
      executeSearch,
      loadMoreSearch,
      returnToSearchFilters,
      pickLuckyAnime,
      clearSearch,
      toggleGenre,
      clearGenres,
      clearListFilters,
      isInMyList,
      getAnimeFromList,
      addToList,
      removeFromList,
      updateAnime,
      incrementWatched,
      decrementWatched,
      toggleFavorite,
      clearMyListError,
      isMigrationPromptVisible,
      pendingGuestCount,
      isMigratingGuestList,
      migrationMessage,
      migrateGuestListToAccount,
      dismissMigrationPrompt,
      clearMigrationMessage,
      refresh,
      loadMoreCatalog,
      resetData,
    ]
  );

  return (
    <AnimeContext.Provider value={value}>
      <SearchQueryContext.Provider value={searchQueryValue}>
        {children}
      </SearchQueryContext.Provider>
    </AnimeContext.Provider>
  );
};

export const useAnime = (): AnimeContextType => {
  const context = useContext(AnimeContext);
  if (!context) {
    throw new Error('useAnime must be used within an AnimeProvider');
  }
  return context;
};

export const useAnimeSearchQuery = (): SearchQueryContextType => {
  const context = useContext(SearchQueryContext);
  if (!context) {
    throw new Error('useAnimeSearchQuery must be used within an AnimeProvider');
  }
  return context;
};
