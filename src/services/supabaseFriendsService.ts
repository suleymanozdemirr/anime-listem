import { supabase, resolveActiveSessionUserId } from '@/services/supabase';
import { resolveAvatarPublicUrl } from '@/services/supabaseProfileService';
import type {
  AnimeListStatus,
  FriendListRpcRow,
  FriendOverviewRpcRow,
  FriendshipRow,
  ProfileRow,
  SearchUserRpcRow,
} from '@/types/supabase';

export interface FriendUserProfile {
  id: string;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
}

export interface FriendRequestItem {
  friendshipId: string | number;
  user: FriendUserProfile;
  createdAt: string;
}

export interface FriendOverviewItem {
  friendId: string;
  friendshipId?: string | number;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  animeCount: number;
  watchedEpisodes: number;
  lastAnimeTitle: string | null;
  lastAnimeAddedAt: string | null;
}

export interface FriendAnimeItem {
  id: string;
  title: string;
  japaneseTitle?: string;
  image: string;
  score: number;
  myScore: number;
  episodes: number;
  watchedEpisodes: number;
  format: string;
  status: AnimeListStatus;
  year: number;
  isFavorite: boolean;
  createdAt: string;
}

export interface FriendsDashboardData {
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  friends: FriendOverviewItem[];
}

function buildDisplayName(
  displayName?: string | null,
  username?: string | null
): string {
  return displayName?.trim() || username?.trim() || 'Kullanıcı';
}

function toFriendlyFriendsError(err: unknown, fallback: string): Error {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();

  if (lower.includes('network') || lower.includes('fetch') || lower.includes('timeout')) {
    return new Error('İnternet bağlantısı kurulamadı. Lütfen tekrar deneyin.');
  }
  if (lower.includes('oturum') || lower.includes('jwt') || lower.includes('auth')) {
    return new Error('Oturum doğrulanamadı. Lütfen tekrar giriş yapın.');
  }
  if (lower.includes('23505') || lower.includes('duplicate') || lower.includes('unique')) {
    return new Error('Bu kullanıcıyla zaten bir arkadaşlık kaydı veya isteği mevcut.');
  }
  if (lower.includes('42501') || lower.includes('permission') || lower.includes('rls')) {
    return new Error('Bu işlem için yetkiniz bulunmuyor.');
  }
  return new Error(msg ? `${fallback}: ${msg}` : fallback);
}

function mapOverviewRow(row: FriendOverviewRpcRow): FriendOverviewItem | null {
  const friendId = row.friend_id ?? row.user_id ?? row.id;
  if (!friendId) return null;

  return {
    friendId,
    friendshipId: row.friendship_id ?? undefined,
    username: row.username ?? null,
    displayName: buildDisplayName(row.display_name, row.username),
    avatarUrl: resolveAvatarPublicUrl(row.avatar_url),
    animeCount: Math.max(
      0,
      Number(row.anime_count ?? row.total_anime ?? row.series_count ?? 0) || 0
    ),
    watchedEpisodes: Math.max(
      0,
      Number(row.watched_episodes ?? row.episodes_watched ?? row.total_episodes ?? 0) || 0
    ),
    lastAnimeTitle:
      row.last_anime_title ?? row.latest_anime_title ?? row.last_added_title ?? null,
    lastAnimeAddedAt:
      row.last_anime_added_at ??
      row.last_added_at ??
      row.latest_added_at ??
      row.last_updated_at ??
      null,
  };
}

function mapSearchUserRow(row: SearchUserRpcRow): FriendUserProfile | null {
  const id = row.id ?? row.user_id;
  if (!id) return null;

  return {
    id,
    username: row.username ?? null,
    displayName: buildDisplayName(row.display_name, row.username),
    avatarUrl: resolveAvatarPublicUrl(row.avatar_url),
  };
}

function mapFriendAnimeRow(row: FriendListRpcRow): FriendAnimeItem {
  const watched = Math.max(
    0,
    (row.watched_episodes ?? 0) > 0
      ? Number(row.watched_episodes)
      : Number(row.current_episode ?? 0)
  );

  return {
    id: String(row.anime_id ?? row.id ?? ''),
    title: row.title || 'İsimsiz Anime',
    japaneseTitle: row.japanese_title ?? undefined,
    image: row.image ?? '',
    score: Number(row.score ?? 0),
    myScore: Number(row.my_score ?? 0),
    episodes: Math.max(0, Number(row.episodes ?? 0)),
    watchedEpisodes: watched,
    format: row.format || 'TV',
    status: row.status,
    year: Math.max(0, Number(row.year ?? 0)),
    isFavorite: Boolean(row.is_favorite),
    createdAt: row.created_at,
  };
}

export const supabaseFriendsService = {
  /**
   * Fetches incoming/outgoing pending requests and accepted friends via friend_overview().
   */
  async fetchFriendsDashboard(): Promise<FriendsDashboardData> {
    const userId = await resolveActiveSessionUserId();

    const [overviewRes, pendingRes] = await Promise.all([
      supabase!.rpc('friend_overview'),
      supabase!
        .from('friendships')
        .select('*')
        .eq('status', 'pending')
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
        .order('created_at', { ascending: false }),
    ]);

    if (overviewRes.error) {
      throw toFriendlyFriendsError(overviewRes.error, 'Arkadaş listesi alınamadı');
    }
    if (pendingRes.error) {
      throw toFriendlyFriendsError(pendingRes.error, 'Arkadaşlık istekleri alınamadı');
    }

    const pendingRows = (pendingRes.data ?? []) as FriendshipRow[];
    const otherUserIds = Array.from(
      new Set(
        pendingRows
          .map((row) =>
            row.requester_id === userId ? row.addressee_id : row.requester_id
          )
          .filter(Boolean)
      )
    );

    const profileMap = new Map<string, ProfileRow>();
    if (otherUserIds.length > 0) {
      const profilesRes = await supabase!
        .from('profiles')
        .select('id, username, display_name, avatar_url, created_at, updated_at')
        .in('id', otherUserIds);

      if (profilesRes.error) {
        throw toFriendlyFriendsError(
          profilesRes.error,
          'İstek profil bilgileri alınamadı'
        );
      }

      for (const p of (profilesRes.data ?? []) as ProfileRow[]) {
        profileMap.set(p.id, p);
      }
    }

    const incomingRequests: FriendRequestItem[] = [];
    const outgoingRequests: FriendRequestItem[] = [];

    for (const row of pendingRows) {
      const isOutgoing = row.requester_id === userId;
      const otherId = isOutgoing ? row.addressee_id : row.requester_id;
      const prof = profileMap.get(otherId);

      const item: FriendRequestItem = {
        friendshipId: row.id,
        createdAt: row.created_at,
        user: {
          id: otherId,
          username: prof?.username ?? null,
          displayName: buildDisplayName(prof?.display_name, prof?.username),
          avatarUrl: resolveAvatarPublicUrl(prof?.avatar_url),
        },
      };

      if (isOutgoing) {
        outgoingRequests.push(item);
      } else {
        incomingRequests.push(item);
      }
    }

    const friends = ((overviewRes.data ?? []) as FriendOverviewRpcRow[])
      .map(mapOverviewRow)
      .filter((item): item is FriendOverviewItem => item !== null);

    return {
      incomingRequests,
      outgoingRequests,
      friends,
    };
  },

  /**
   * Searches users via RPC search_users(p_q) when query has at least 3 chars.
   */
  async searchUsers(query: string): Promise<FriendUserProfile[]> {
    const userId = await resolveActiveSessionUserId();
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      return [];
    }

    const { data, error } = await supabase!.rpc('search_users', {
      p_q: trimmed,
    });

    if (error) {
      throw toFriendlyFriendsError(error, 'Kullanıcı araması başarısız oldu');
    }

    return ((data ?? []) as SearchUserRpcRow[])
      .map(mapSearchUserRow)
      .filter((u): u is FriendUserProfile => u !== null && u.id !== userId);
  },

  /**
   * Inserts a new pending friend request into friendships.
   */
  async sendFriendRequest(targetUserId: string): Promise<void> {
    const userId = await resolveActiveSessionUserId();
    if (targetUserId === userId) {
      throw new Error('Kendinize arkadaşlık isteği gönderemezsiniz.');
    }

    const { error } = await supabase!.from('friendships').insert({
      requester_id: userId,
      addressee_id: targetUserId,
      status: 'pending',
    });

    if (error) {
      throw toFriendlyFriendsError(error, 'Arkadaşlık isteği gönderilemedi');
    }
  },

  /**
   * Accepts an incoming pending friend request.
   */
  async acceptFriendRequest(friendshipId: string | number): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const { error } = await supabase!
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId)
      .eq('addressee_id', userId);

    if (error) {
      throw toFriendlyFriendsError(error, 'Arkadaşlık isteği kabul edilemedi');
    }
  },

  /**
   * Rejects an incoming pending friend request.
   */
  async rejectFriendRequest(friendshipId: string | number): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const { error } = await supabase!
      .from('friendships')
      .delete()
      .eq('id', friendshipId)
      .eq('addressee_id', userId);

    if (error) {
      throw toFriendlyFriendsError(error, 'Arkadaşlık isteği reddedilemedi');
    }
  },

  /**
   * Cancels an outgoing pending friend request.
   */
  async cancelFriendRequest(friendshipId: string | number): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const { error } = await supabase!
      .from('friendships')
      .delete()
      .eq('id', friendshipId)
      .eq('requester_id', userId);

    if (error) {
      throw toFriendlyFriendsError(error, 'Gönderilen istek iptal edilemedi');
    }
  },

  /**
   * Removes an accepted friendship.
   */
  async removeFriend(
    friendUserId: string,
    friendshipId?: string | number
  ): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const query = friendshipId !== undefined
      ? supabase!.from('friendships').delete().eq('id', friendshipId)
      : supabase!
          .from('friendships')
          .delete()
          .or(
            `and(requester_id.eq.${userId},addressee_id.eq.${friendUserId}),and(requester_id.eq.${friendUserId},addressee_id.eq.${userId})`
          );

    const { error } = await query;

    if (error) {
      throw toFriendlyFriendsError(error, 'Arkadaşlıktan çıkarma başarısız oldu');
    }
  },

  /**
   * Fetches read-only anime list for a friend via RPC friend_list(p_friend),
   * sorted by created_at descending (newest added on top).
   */
  async fetchFriendList(friendUserId: string): Promise<FriendAnimeItem[]> {
    await resolveActiveSessionUserId();

    const { data, error } = await supabase!.rpc('friend_list', {
      p_friend: friendUserId,
    });

    if (error) {
      throw toFriendlyFriendsError(error, 'Arkadaş listesi alınamadı');
    }

    const items = ((data ?? []) as FriendListRpcRow[]).map(mapFriendAnimeRow);
    return items.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  },
};
