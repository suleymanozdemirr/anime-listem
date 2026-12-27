import {
  supabase,
  isSupabaseConfigured,
  resolveActiveSessionUserId,
} from '@/services/supabase';
import type { ProfileRow } from '@/types/supabase';

export const AVATAR_BUCKET = 'avatars';
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

function generateUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export interface AvatarUploadInput {
  uri: string;
  base64?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
}

export interface UploadedAvatarResult {
  publicUrl: string;
  filePath: string;
}

export interface UpdateProfileInput {
  displayName: string;
  username: string;
  avatarUrl?: string | null;
}

/**
 * Validates username format (3-24 chars, lowercase English letters, digits, underscore, no spaces).
 */
export function validateUsername(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return { valid: false, normalized, error: 'Kullanıcı adı boş bırakılamaz.' };
  }
  if (/\s/.test(raw.trim())) {
    return { valid: false, normalized, error: 'Kullanıcı adında boşluk bulunamaz.' };
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error:
        'Kullanıcı adı 3-24 karakter olmalı; yalnızca küçük harf (a-z), rakam (0-9) ve alt çizgi (_) içermelidir.',
    };
  }
  return { valid: true, normalized };
}

export function validateDisplayName(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim();
  if (!normalized) {
    return { valid: false, normalized, error: 'Görünen ad boş bırakılamaz.' };
  }
  if (normalized.length < 2 || normalized.length > 40) {
    return {
      valid: false,
      normalized,
      error: 'Görünen ad 2 ile 40 karakter arasında olmalıdır.',
    };
  }
  return { valid: true, normalized };
}

const resolveImageExtension = (
  uri: string,
  mimeType?: string | null
): { ext: 'jpg' | 'png' | 'webp'; contentType: string } | null => {
  const mime = (mimeType ?? '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return { ext: 'jpg', contentType: 'image/jpeg' };
  }
  if (mime === 'image/png') {
    return { ext: 'png', contentType: 'image/png' };
  }
  if (mime === 'image/webp') {
    return { ext: 'webp', contentType: 'image/webp' };
  }
  if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
    return null;
  }

  const cleanPath = uri.split('?')[0].toLowerCase();
  if (cleanPath.endsWith('.jpg') || cleanPath.endsWith('.jpeg')) {
    return { ext: 'jpg', contentType: 'image/jpeg' };
  }
  if (cleanPath.endsWith('.png')) {
    return { ext: 'png', contentType: 'image/png' };
  }
  if (cleanPath.endsWith('.webp')) {
    return { ext: 'webp', contentType: 'image/webp' };
  }
  return null;
};

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((clean.length * 3) / 4) - padding;
  const bytes = new Uint8Array(byteLength);

  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const e1 = chars.indexOf(clean[i]);
    const e2 = chars.indexOf(clean[i + 1]);
    const e3 = chars.indexOf(clean[i + 2]);
    const e4 = chars.indexOf(clean[i + 3]);

    const c1 = (e1 << 2) | (e2 >> 4);
    const c2 = ((e2 & 15) << 4) | (e3 >> 2);
    const c3 = ((e3 & 3) << 6) | e4;

    if (p < byteLength) bytes[p++] = c1;
    if (p < byteLength && clean[i + 2] !== '=') bytes[p++] = c2;
    if (p < byteLength && clean[i + 3] !== '=') bytes[p++] = c3;
  }
  return bytes;
}

/**
 * Resolves either a full URL or a relative Storage path (`{userId}/avatar.jpg`) into a public URL.
 */
export function resolveAvatarPublicUrl(avatarUrl: string | null | undefined): string | null {
  const trimmed = (avatarUrl ?? '').trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (!supabase || !isSupabaseConfigured) return null;
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(trimmed);
  return data?.publicUrl || null;
}

/**
 * Extracts the storage object path (`{userId}/...`) from a Supabase public avatar URL.
 * Returns null if the URL does not belong to the `avatars` bucket or the user's own folder.
 */
function extractOwnedStoragePath(
  avatarUrl: string | null | undefined,
  userId: string
): string | null {
  if (!avatarUrl) return null;
  const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = avatarUrl.slice(idx + marker.length).split('?')[0];
  if (!rawPath.startsWith(`${userId}/`)) {
    return null;
  }
  return decodeURIComponent(rawPath);
}

export const supabaseProfileService = {
  /**
   * Checks whether a username is available (excluding the current user's own row).
   */
  async checkUsernameAvailable(username: string): Promise<boolean> {
    const userId = await resolveActiveSessionUserId();
    const { valid, normalized } = validateUsername(username);
    if (!valid) return false;

    const { data, error } = await supabase!
      .from('profiles')
      .select('id')
      .eq('username', normalized)
      .neq('id', userId)
      .maybeSingle();

    if (error) {
      return true;
    }
    return data === null;
  },

  /**
   * Uploads a versioned profile avatar into `avatars/<userId>/avatar_<timestamp>.<ext>`
   * and returns its public URL + storage path.
   */
  async uploadAvatar(input: AvatarUploadInput): Promise<UploadedAvatarResult> {
    const userId = await resolveActiveSessionUserId();

    const typeInfo = resolveImageExtension(input.uri, input.mimeType);
    if (!typeInfo) {
      throw new Error('Desteklenmeyen dosya türü. Yalnızca JPEG, PNG veya WebP seçin.');
    }

    if (typeof input.fileSize === 'number' && input.fileSize > MAX_AVATAR_BYTES) {
      throw new Error('Profil fotoğrafı en fazla 5 MB boyutunda olabilir.');
    }

    let fileBytes: Uint8Array;
    if (input.base64) {
      fileBytes = decodeBase64ToUint8Array(input.base64);
    } else {
      const response = await fetch(input.uri);
      const arrayBuffer = await response.arrayBuffer();
      fileBytes = new Uint8Array(arrayBuffer);
    }

    if (fileBytes.byteLength === 0) {
      throw new Error('Seçilen fotoğraf okunamadı. Lütfen başka bir görsel deneyin.');
    }

    if (fileBytes.byteLength > MAX_AVATAR_BYTES) {
      throw new Error('Profil fotoğrafı en fazla 5 MB boyutunda olabilir.');
    }

    const filePath = `${userId}/avatar_${generateUuid()}.${typeInfo.ext}`;
    const { error: uploadError } = await supabase!.storage
      .from(AVATAR_BUCKET)
      .upload(filePath, fileBytes, {
        contentType: typeInfo.contentType,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Fotoğraf yüklenemedi: ${uploadError.message}`);
    }

    const { data: urlData } = supabase!.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(filePath);

    return {
      publicUrl: urlData.publicUrl,
      filePath,
    };
  },

  /**
   * Safely deletes an owned avatar file from `avatars` bucket (best-effort cleanup).
   */
  async deleteOwnedAvatarByUrl(
    avatarUrl: string | null | undefined
  ): Promise<void> {
    if (!avatarUrl) return;
    const userId = await resolveActiveSessionUserId();
    const ownedPath = extractOwnedStoragePath(avatarUrl, userId);
    if (!ownedPath) return;

    await supabase!.storage.from(AVATAR_BUCKET).remove([ownedPath]);
  },

  async deleteOwnedAvatarByPath(filePath: string): Promise<void> {
    const userId = await resolveActiveSessionUserId();
    if (!filePath.startsWith(`${userId}/`)) return;
    await supabase!.storage.from(AVATAR_BUCKET).remove([filePath]);
  },

  /**
   * Updates the authenticated user's profile row in Supabase.
   */
  async updateProfile(input: UpdateProfileInput): Promise<ProfileRow> {
    const userId = await resolveActiveSessionUserId();

    const displayValidation = validateDisplayName(input.displayName);
    if (!displayValidation.valid) {
      throw new Error(displayValidation.error);
    }

    const usernameValidation = validateUsername(input.username);
    if (!usernameValidation.valid) {
      throw new Error(usernameValidation.error);
    }

    const updatePayload: {
      display_name: string;
      username: string;
      avatar_url?: string | null;
    } = {
      display_name: displayValidation.normalized,
      username: usernameValidation.normalized,
    };

    if (input.avatarUrl !== undefined) {
      updatePayload.avatar_url = input.avatarUrl;
    }

    const { data, error } = await supabase!
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select('id, username, display_name, avatar_url, created_at, updated_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Bu kullanıcı adı başka bir kullanıcı tarafından kullanılıyor.');
      }
      if (error.code === '42703') {
        throw new Error(
          'Veritabanında display_name kolonu bulunamadı. Lütfen profil SQL migration kodunu çalıştırın.'
        );
      }
      throw new Error(`Profil güncellenemedi: ${error.message}`);
    }

    if (!data) {
      throw new Error('Profil güncellenemedi.');
    }

    return data;
  },
};
