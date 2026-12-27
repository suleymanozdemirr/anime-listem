import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useAnime } from '@/context/AnimeContext';
import { MoonIcon, SunIcon } from '@/components/icons/AppIcons';
import { UserAvatar } from '@/components/anime/UserAvatar';

const APP_ICON = require('../../../assets/images/app-logo.jpg');

interface HeaderProps {
  onProfilePress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onProfilePress }) => {
  const { isDarkMode, toggleTheme } = useAnime();

  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const iconColor = isDarkMode ? '#F4F4F5' : '#27272A';
  const iconBg = isDarkMode ? '#27272A' : '#F4F4F5';
  const iconBorder = isDarkMode ? '#32353E' : '#E4E4E7';

  return (
    <View style={styles.container}>
      {/* Left: App Icon */}
      <View style={styles.brandContainer}>
        <Image
          source={APP_ICON}
          style={styles.brandIcon}
          contentFit="cover"
        />
      </View>

      {/* Right: Actions */}
      <View style={styles.actionsContainer}>
        {/* Theme Switcher Button */}
        <Pressable
          style={({ pressed }) => [
            styles.iconButton,
            { backgroundColor: iconBg, borderColor: iconBorder },
            pressed && styles.pressed,
          ]}
          onPress={toggleTheme}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={isDarkMode ? 'Aydınlık temaya geç' : 'Koyu temaya geç'}>
          {isDarkMode ? (
            <SunIcon size={18} color="#FFBE1A" />
          ) : (
            <MoonIcon size={18} color="#27272A" cutoutColor={iconBg} />
          )}
        </Pressable>

        {/* User Profile Avatar */}
        <Pressable
          style={({ pressed }) => [
            styles.avatarContainer,
            pressed && styles.pressed,
          ]}
          onPress={onProfilePress}
          hitSlop={8}>
          <UserAvatar
            size={36}
            borderColor={isDarkMode ? '#32353E' : '#E4E4E7'}
            borderWidth={1.5}
          />
          <View style={styles.onlineDot} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginLeft: 2,
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E4E4E7',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.94 }],
  },
});
