import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useAuth } from '@/context/AuthContext';
import { useAnime } from '@/context/AnimeContext';
import { resolveAvatarPublicUrl } from '@/services/supabaseProfileService';

interface UserAvatarProps {
  size?: number;
  borderColor?: string;
  borderWidth?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared profile avatar reading directly from AuthContext.
 * Renders profile.avatar_url when available; falls back to the user's initial
 * (or 'M' in guest mode) on missing URL or image load error.
 */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  size = 36,
  borderColor = '#FFBE1A',
  borderWidth = 1.5,
  style,
}) => {
  const { user, profile } = useAuth();
  const { isDarkMode } = useAnime();
  const [hasError, setHasError] = useState(false);

  const resolvedUrl = user ? resolveAvatarPublicUrl(profile?.avatar_url) : null;

  useEffect(() => {
    setHasError(false);
  }, [resolvedUrl]);

  const displayName = user
    ? profile?.display_name?.trim() ||
      profile?.username?.trim() ||
      user.email?.split('@')[0] ||
      'Kullanıcı'
    : 'Misafir';

  const initial = displayName.slice(0, 1).toUpperCase();
  const fallbackBg = isDarkMode ? '#2A2C32' : '#F4F4F5';
  const radius = size / 2;

  if (resolvedUrl && !hasError) {
    return (
      <Image
        source={{ uri: resolvedUrl }}
        style={[
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderWidth,
            borderColor,
          },
          style as never,
        ]}
        contentFit="cover"
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallbackContainer,
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth,
          borderColor,
          backgroundColor: fallbackBg,
        },
        style,
      ]}>
      <Text
        style={[
          styles.initialText,
          { fontSize: Math.max(13, Math.round(size * 0.4)) },
        ]}>
        {initial}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  fallbackContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    fontWeight: '800',
    color: '#FFBE1A',
  },
});
