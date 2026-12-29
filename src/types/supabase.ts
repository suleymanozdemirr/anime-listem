export type AnimeListStatus =
  | 'watching'
  | 'completed'
  | 'plan_to_watch'
  | 'on_hold'
  | 'dropped';

export type ProfileRow = {
  id: string;
  username: string | null;
  display_name?: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type UserAnimeRow = {
  id: number;
  user_id: string;
  anime_id: string;
  title: string;
  japanese_title: string | null;
  image: string | null;
  score: number;
  my_score: number;
  episodes: number;
  watched_episodes: number;
  current_episode: number;
  current_season: number;
  format: string;
  status: AnimeListStatus;
  genres: string[];
  year: number;
  season: string | null;
  airing: boolean;
  studio: string | null;
  synopsis: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
};

export type FriendshipStatus = 'pending' | 'accepted' | 'rejected';

export type FriendshipRow = {
  id: string | number;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at?: string;
};

export type SearchUserRpcRow = {
  id?: string;
  user_id?: string;
  username: string | null;
  display_name?: string | null;
  avatar_url: string | null;
};

export type FriendOverviewRpcRow = {
  friend_id?: string;
  user_id?: string;
  id?: string;
  friendship_id?: string | number | null;
  username: string | null;
  display_name?: string | null;
  avatar_url: string | null;
  anime_count?: number | null;
  total_anime?: number | null;
  series_count?: number | null;
  watched_episodes?: number | null;
  episodes_watched?: number | null;
  total_episodes?: number | null;
  last_anime_title?: string | null;
  latest_anime_title?: string | null;
  last_added_title?: string | null;
  last_anime_added_at?: string | null;
  last_added_at?: string | null;
  latest_added_at?: string | null;
  last_updated_at?: string | null;
};

export type FriendListRpcRow = {
  id?: number | string;
  anime_id: string;
  title: string;
  japanese_title?: string | null;
  image?: string | null;
  score?: number | null;
  my_score?: number | null;
  episodes?: number | null;
  watched_episodes?: number | null;
  current_episode?: number | null;
  format?: string | null;
  status: AnimeListStatus;
  year?: number | null;
  is_favorite?: boolean | null;
  created_at: string;
  updated_at?: string | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
        };
        Update: {
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      user_anime_list: {
        Row: UserAnimeRow;
        Insert: {
          user_id: string;
          anime_id: string;
          title?: string;
          japanese_title?: string | null;
          image?: string | null;
          score?: number;
          my_score?: number;
          episodes?: number;
          watched_episodes?: number;
          current_episode?: number;
          current_season?: number;
          format?: string;
          status?: AnimeListStatus;
          genres?: string[];
          year?: number;
          season?: string | null;
          airing?: boolean;
          studio?: string | null;
          synopsis?: string | null;
          is_favorite?: boolean;
        };
        Update: {
          title?: string;
          japanese_title?: string | null;
          image?: string | null;
          score?: number;
          my_score?: number;
          episodes?: number;
          watched_episodes?: number;
          current_episode?: number;
          current_season?: number;
          format?: string;
          status?: AnimeListStatus;
          genres?: string[];
          year?: number;
          season?: string | null;
          airing?: boolean;
          studio?: string | null;
          synopsis?: string | null;
          is_favorite?: boolean;
        };
        Relationships: [];
      };
      friendships: {
        Row: FriendshipRow;
        Insert: {
          requester_id: string;
          addressee_id: string;
          status?: FriendshipStatus;
        };
        Update: {
          status?: FriendshipStatus;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      search_users: {
        Args: {
          p_q: string;
        };
        Returns: SearchUserRpcRow[];
      };
      friend_overview: {
        Args: Record<PropertyKey, never>;
        Returns: FriendOverviewRpcRow[];
      };
      friend_list: {
        Args: {
          p_friend: string;
        };
        Returns: FriendListRpcRow[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export interface SupabaseConnectionResult {
  ok: boolean;
  message: string;
}
