import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

interface IconProps {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export const StarIcon: React.FC<IconProps> = ({ size = 14, color = '#FFB800', style }) => (
  <Text style={[{ fontSize: size, color, lineHeight: size * 1.1 }, style]}>★</Text>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 20, color = '#18181B', style }) => (
  <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
    <View
      style={{
        width: size * 0.65,
        height: size * 0.65,
        borderRadius: (size * 0.65) / 2,
        borderWidth: 2,
        borderColor: color,
        top: -1,
        left: -1,
      }}
    />
    <View
      style={{
        position: 'absolute',
        width: 2,
        height: size * 0.38,
        backgroundColor: color,
        transform: [{ rotate: '-45deg' }],
        bottom: size * 0.08,
        right: size * 0.08,
        borderRadius: 1,
      }}
    />
  </View>
);

export const MoonIcon: React.FC<IconProps & { cutoutColor?: string }> = ({
  size = 18,
  color = '#18181B',
  cutoutColor = '#F4F4F5',
  style,
}) => {
  const s = size / 18;
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <View
        style={{
          width: 14 * s,
          height: 14 * s,
          borderRadius: 7 * s,
          backgroundColor: color,
          overflow: 'hidden',
        }}>
        <View
          style={{
            position: 'absolute',
            width: 12 * s,
            height: 12 * s,
            borderRadius: 6 * s,
            backgroundColor: cutoutColor,
            top: -2.5 * s,
            right: -3 * s,
          }}
        />
      </View>
    </View>
  );
};

export const SunIcon: React.FC<IconProps> = ({ size = 18, color = '#FFBE1A', style }) => {
  const s = size / 18;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {/* Center sun disc */}
      <View
        style={{
          width: 7.5 * s,
          height: 7.5 * s,
          borderRadius: 3.75 * s,
          backgroundColor: color,
        }}
      />
      {/* 8 symmetric rays */}
      {rays.map((deg) => (
        <View
          key={deg}
          style={{
            position: 'absolute',
            width: 1.8 * s,
            height: 16.5 * s,
            alignItems: 'center',
            justifyContent: 'space-between',
            transform: [{ rotate: `${deg}deg` }],
          }}>
          <View
            style={{
              width: 1.8 * s,
              height: 2.8 * s,
              borderRadius: 1 * s,
              backgroundColor: color,
            }}
          />
          <View style={{ width: 1.8 * s, height: 2.8 * s }} />
        </View>
      ))}
    </View>
  );
};

export const FilterIcon: React.FC<IconProps> = ({ size = 14, color = '#60646C', style }) => (
  <View style={[{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }, style]}>
    <View style={{ width: size * 0.9, height: 2, backgroundColor: color, marginBottom: 2.5, borderRadius: 1 }} />
    <View style={{ width: size * 0.6, height: 2, backgroundColor: color, marginBottom: 2.5, borderRadius: 1 }} />
    <View style={{ width: size * 0.3, height: 2, backgroundColor: color, borderRadius: 1 }} />
  </View>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 12, color = '#60646C', style }) => (
  <Text style={[{ fontSize: size, color, fontWeight: '700' }, style]}>▾</Text>
);

export const HeartIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 20,
  color = '#EF4444',
  filled = false,
  style,
}) => (
  <View style={style}>
    <DockHeartIcon size={size} color={color} filled={filled} />
  </View>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 16, color = '#18181B', style }) => (
  <Text style={[{ fontSize: size, color, fontWeight: 'bold', lineHeight: size * 1.1 }, style]}>
    +
  </Text>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 16, color = '#60646C', style }) => (
  <Text style={[{ fontSize: size, color, fontWeight: 'bold', lineHeight: size * 1.1 }, style]}>
    ✕
  </Text>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 16, color = '#10B981', style }) => (
  <Text style={[{ fontSize: size, color, fontWeight: 'bold', lineHeight: size * 1.1 }, style]}>
    ✓
  </Text>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 16, color = '#EF4444', style }) => (
  <Text style={[{ fontSize: size, color, lineHeight: size * 1.1 }, style]}>🗑</Text>
);

export const StatsBarIcon: React.FC<IconProps> = ({ size = 16, color = '#3B82F6', style }) => {
  const s = size / 16;
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          paddingHorizontal: 1.5 * s,
          paddingVertical: 1.5 * s,
        },
        style,
      ]}>
      <View style={{ width: 3 * s, height: 6.5 * s, borderRadius: 1 * s, backgroundColor: color }} />
      <View style={{ width: 3 * s, height: 12 * s, borderRadius: 1 * s, backgroundColor: color }} />
      <View style={{ width: 3 * s, height: 4.5 * s, borderRadius: 1 * s, backgroundColor: color }} />
    </View>
  );
};

export const FilterSlidersIcon: React.FC<IconProps> = ({ size = 18, color = '#FFFFFF', style }) => {
  const s = size / 18;
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          justifyContent: 'space-evenly',
          paddingVertical: 1.5 * s,
        },
        style,
      ]}>
      {/* Top row */}
      <View style={{ width: size, height: 2 * s, backgroundColor: color, borderRadius: 1 * s, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: 3.5 * s, width: 3.5 * s, height: 5 * s, borderRadius: 1.5 * s, backgroundColor: color }} />
      </View>
      {/* Middle row */}
      <View style={{ width: size, height: 2 * s, backgroundColor: color, borderRadius: 1 * s, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', right: 3.5 * s, width: 3.5 * s, height: 5 * s, borderRadius: 1.5 * s, backgroundColor: color }} />
      </View>
      {/* Bottom row */}
      <View style={{ width: size, height: 2 * s, backgroundColor: color, borderRadius: 1 * s, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: 6 * s, width: 3.5 * s, height: 5 * s, borderRadius: 1.5 * s, backgroundColor: color }} />
      </View>
    </View>
  );
};

export const EditListIcon: React.FC<IconProps> = ({ size = 18, color = '#A1A1AA', style }) => {
  const s = size / 18;
  return (
    <View style={[{ width: size, height: size, justifyContent: 'center' }, style]}>
      {/* 3 list lines */}
      <View style={{ gap: 2.8 * s }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 * s }}>
          <View style={{ width: 2.2 * s, height: 2.2 * s, borderRadius: 1.1 * s, backgroundColor: color }} />
          <View style={{ width: 10.5 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 * s }}>
          <View style={{ width: 2.2 * s, height: 2.2 * s, borderRadius: 1.1 * s, backgroundColor: color }} />
          <View style={{ width: 7.5 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 * s }}>
          <View style={{ width: 2.2 * s, height: 2.2 * s, borderRadius: 1.1 * s, backgroundColor: color }} />
          <View style={{ width: 6 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
        </View>
      </View>
      {/* Diagonal pencil */}
      <View
        style={{
          position: 'absolute',
          right: 1 * s,
          bottom: 2 * s,
          width: 2.4 * s,
          height: 8.5 * s,
          borderRadius: 1 * s,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
};

// --- DOCK ICONS (Custom Geometric Split-Pill Icons) ---

interface DockIconProps {
  size?: number;
  color?: string;
  filled?: boolean;
  cutoutColor?: string;
}

/** 1. Home Icon (Consistent peaked-roof house silhouette in both active and inactive states) */
export const DockHomeIcon: React.FC<DockIconProps> = ({
  size = 24,
  color = '#FFFFFF',
  filled = false,
  cutoutColor = '#0B0B0E',
}) => {
  const s = size / 24;

  if (filled) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {/* Peaked roof triangle */}
        <View
          style={{
            width: 0,
            height: 0,
            borderLeftWidth: 10.5 * s,
            borderRightWidth: 10.5 * s,
            borderBottomWidth: 8.5 * s,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderBottomColor: color,
          }}
        />
        {/* Solid body with arched doorway cutout */}
        <View
          style={{
            width: 16.5 * s,
            height: 10.5 * s,
            backgroundColor: color,
            borderBottomLeftRadius: 3.2 * s,
            borderBottomRightRadius: 3.2 * s,
            marginTop: -1 * s,
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}>
          <View
            style={{
              width: 5.5 * s,
              height: 6.2 * s,
              backgroundColor: cutoutColor,
              borderTopLeftRadius: 2.75 * s,
              borderTopRightRadius: 2.75 * s,
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Peaked roof outline (two angled slopes) */}
      <View style={{ width: 20 * s, height: 10 * s, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View
          style={{
            width: 13.5 * s,
            height: 13.5 * s,
            borderTopWidth: 2,
            borderLeftWidth: 2,
            borderColor: color,
            transform: [{ translateY: 6.5 * s }, { rotate: '45deg' }],
            borderTopLeftRadius: 2 * s,
          }}
        />
      </View>
      {/* Rectangular walls with open top & doorway */}
      <View
        style={{
          width: 15.5 * s,
          height: 10 * s,
          borderLeftWidth: 2,
          borderRightWidth: 2,
          borderBottomWidth: 2,
          borderColor: color,
          borderBottomLeftRadius: 3 * s,
          borderBottomRightRadius: 3 * s,
          marginTop: -1 * s,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}>
        <View
          style={{
            width: 5 * s,
            height: 5.5 * s,
            borderTopWidth: 1.8,
            borderLeftWidth: 1.8,
            borderRightWidth: 1.8,
            borderColor: color,
            borderTopLeftRadius: 2.5 * s,
            borderTopRightRadius: 2.5 * s,
            marginBottom: -1,
          }}
        />
      </View>
    </View>
  );
};

/** 2. Film Reel / Movie Strip Outline Icon (Optional Listem) */
export const DockFilmIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => {
  const w = size * 0.84;
  const h = size * 0.84;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: w,
          height: h,
          borderRadius: 6.5,
          borderWidth: 1.8,
          borderColor: color,
          flexDirection: 'row',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}>
        {/* Left sprocket track */}
        <View
          style={{
            width: w * 0.28,
            borderRightWidth: 1.8,
            borderColor: color,
            justifyContent: 'space-evenly',
          }}>
          <View style={{ height: 1.6, backgroundColor: color }} />
          <View style={{ height: 1.6, backgroundColor: color }} />
        </View>
        {/* Right sprocket track */}
        <View
          style={{
            width: w * 0.28,
            borderLeftWidth: 1.8,
            borderColor: color,
            justifyContent: 'space-evenly',
          }}>
          <View style={{ height: 1.6, backgroundColor: color }} />
          <View style={{ height: 1.6, backgroundColor: color }} />
        </View>
      </View>
    </View>
  );
};

/** 3. Bell Outline Icon (Optional Notifications) */
export const DockBellIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.68,
          height: size * 0.6,
          borderTopLeftRadius: size * 0.34,
          borderTopRightRadius: size * 0.34,
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          borderWidth: 1.8,
          borderBottomWidth: 0,
          borderColor: color,
          alignItems: 'center',
        }}
      />
      <View
        style={{
          width: size * 0.84,
          height: 2,
          backgroundColor: color,
          borderRadius: 1,
          marginTop: -0.5,
        }}
      />
      <View
        style={{
          width: size * 0.22,
          height: size * 0.14,
          borderBottomLeftRadius: size * 0.11,
          borderBottomRightRadius: size * 0.11,
          borderWidth: 1.6,
          borderTopWidth: 0,
          borderColor: color,
          marginTop: 1,
        }}
      />
    </View>
  );
};

/** 2. Search Icon (Bold magnifying glass with glint when active, clean outline when inactive) */
export const DockSearchIcon: React.FC<DockIconProps> = ({
  size = 24,
  color = '#FFFFFF',
  filled = false,
}) => {
  const s = size / 24;
  const circleSize = 14 * s;
  const stroke = filled ? 2.8 : 2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: circleSize,
          height: circleSize,
          borderRadius: circleSize / 2,
          borderWidth: stroke,
          borderColor: color,
          top: -1.5 * s,
          left: -1.5 * s,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {filled && (
          <View
            style={{
              width: 3.4 * s,
              height: 3.4 * s,
              borderRadius: 1.7 * s,
              backgroundColor: color,
              transform: [{ translateX: -1.2 * s }, { translateY: -1.2 * s }],
            }}
          />
        )}
      </View>
      <View
        style={{
          position: 'absolute',
          width: filled ? 3.2 * s : 2.1 * s,
          height: 7.5 * s,
          backgroundColor: color,
          borderRadius: 2 * s,
          transform: [{ rotate: '-45deg' }],
          bottom: 2.5 * s,
          right: 3 * s,
        }}
      />
    </View>
  );
};

/** 3. Heart / Favori Icon (All children kept strictly inside positive bounds so Android never clips) */
export const DockHeartIcon: React.FC<DockIconProps> = ({
  size = 24,
  color = '#FFFFFF',
  filled = false,
}) => {
  const s = size / 24;
  const box = 24 * s;
  const L = 10.6 * s;
  const baseLeft = 4.2 * s;
  const baseTop = 8.4 * s;
  const stroke = Math.max(1.6, 2 * s);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: box,
          height: box,
          position: 'relative',
          transform: [{ translateY: 1.5 * s }, { rotate: '-45deg' }],
        }}>
        {filled ? (
          <>
            <View
              style={{
                position: 'absolute',
                width: L,
                height: L,
                backgroundColor: color,
                borderBottomLeftRadius: 2 * s,
                top: baseTop,
                left: baseLeft,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: L,
                height: L,
                borderRadius: L / 2,
                backgroundColor: color,
                top: baseTop - L / 2,
                left: baseLeft,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: L,
                height: L,
                borderRadius: L / 2,
                backgroundColor: color,
                top: baseTop,
                left: baseLeft + L / 2,
              }}
            />
          </>
        ) : (
          <>
            {/* Square V bottom-left edges */}
            <View
              style={{
                position: 'absolute',
                width: L,
                height: L,
                top: baseTop,
                left: baseLeft,
                borderLeftWidth: stroke,
                borderBottomWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: 2 * s,
              }}
            />
            {/* Top lobe semicircle */}
            <View
              style={{
                position: 'absolute',
                width: L,
                height: L / 2,
                top: baseTop - L / 2,
                left: baseLeft,
                overflow: 'hidden',
              }}>
              <View
                style={{
                  width: L,
                  height: L,
                  borderRadius: L / 2,
                  borderWidth: stroke,
                  borderColor: color,
                }}
              />
            </View>
            {/* Right lobe semicircle */}
            <View
              style={{
                position: 'absolute',
                width: L / 2,
                height: L,
                top: baseTop,
                left: baseLeft + L,
                overflow: 'hidden',
              }}>
              <View
                style={{
                  width: L,
                  height: L,
                  borderRadius: L / 2,
                  borderWidth: stroke,
                  borderColor: color,
                  marginLeft: -L / 2,
                }}
              />
            </View>
          </>
        )}
      </View>
    </View>
  );
};

/** 4. User Profile Icon (Solid user silhouette when active, circular outline when inactive) */
export const DockProfileIcon: React.FC<DockIconProps> = ({
  size = 24,
  color = '#FFFFFF',
  filled = false,
}) => {
  const s = size / 24;

  if (filled) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {/* Solid head */}
        <View
          style={{
            width: 8.2 * s,
            height: 8.2 * s,
            borderRadius: 4.1 * s,
            backgroundColor: color,
            marginBottom: 2 * s,
          }}
        />
        {/* Solid rounded shoulders dome */}
        <View
          style={{
            width: 16 * s,
            height: 8.2 * s,
            borderTopLeftRadius: 8 * s,
            borderTopRightRadius: 8 * s,
            borderBottomLeftRadius: 3 * s,
            borderBottomRightRadius: 3 * s,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.84,
          height: size * 0.84,
          borderRadius: (size * 0.84) / 2,
          borderWidth: 2,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'flex-end',
          overflow: 'hidden',
        }}>
        {/* Head */}
        <View
          style={{
            width: size * 0.3,
            height: size * 0.3,
            borderRadius: (size * 0.3) / 2,
            borderWidth: 1.8,
            borderColor: color,
            marginBottom: 1.5,
          }}
        />
        {/* Shoulders */}
        <View
          style={{
            width: size * 0.62,
            height: size * 0.27,
            borderTopLeftRadius: (size * 0.62) / 2,
            borderTopRightRadius: (size * 0.62) / 2,
            borderWidth: 1.8,
            borderBottomWidth: 0,
            borderColor: color,
            marginBottom: -1,
          }}
        />
      </View>
    </View>
  );
};

/** Grid 2×2 outline icon (Listem / Browse) */
export const DockGridIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => {
  const cell = size * 0.36;
  const gap = size * 0.08;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: cell, height: cell, borderRadius: 3, borderWidth: 1.8, borderColor: color }} />
        <View style={{ width: cell, height: cell, borderRadius: 3, borderWidth: 1.8, borderColor: color }} />
      </View>
      <View style={{ flexDirection: 'row', gap, marginTop: gap }}>
        <View style={{ width: cell, height: cell, borderRadius: 3, borderWidth: 1.8, borderColor: color }} />
        <View style={{ width: cell, height: cell, borderRadius: 3, borderWidth: 1.8, borderColor: color }} />
      </View>
    </View>
  );
};

/** Smiley face outline icon (Profile) */
export const DockSmileyIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FFFFFF',
}) => {
  const r = size * 0.44;
  const eyeW = size * 0.08;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Circle */}
      <View
        style={{
          width: r * 2,
          height: r * 2,
          borderRadius: r,
          borderWidth: 1.8,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {/* Eyes row */}
        <View style={{ flexDirection: 'row', gap: size * 0.22, marginBottom: size * 0.06 }}>
          <View style={{ width: eyeW, height: eyeW, borderRadius: eyeW / 2, backgroundColor: color }} />
          <View style={{ width: eyeW, height: eyeW, borderRadius: eyeW / 2, backgroundColor: color }} />
        </View>
        {/* Smile — bottom half-circle */}
        <View
          style={{
            width: size * 0.44,
            height: size * 0.22,
            borderBottomLeftRadius: size * 0.22,
            borderBottomRightRadius: size * 0.22,
            borderLeftWidth: 1.6,
            borderRightWidth: 1.6,
            borderBottomWidth: 1.6,
            borderTopWidth: 0,
            borderColor: color,
          }}
        />
      </View>
    </View>
  );
};

export const UsersIcon: React.FC<IconProps> = ({ size = 18, color = '#18181B', style }) => {
  const s = size / 18;
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {/* Primary person */}
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 2.5 * s,
          width: 6 * s,
          height: 6 * s,
          borderRadius: 3 * s,
          borderWidth: 1.7,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 2 * s,
          left: 0.5 * s,
          width: 10 * s,
          height: 5.5 * s,
          borderTopLeftRadius: 5 * s,
          borderTopRightRadius: 5 * s,
          borderWidth: 1.7,
          borderBottomWidth: 0,
          borderColor: color,
        }}
      />
      {/* Secondary person */}
      <View
        style={{
          position: 'absolute',
          top: 3.5 * s,
          right: 2 * s,
          width: 4.8 * s,
          height: 4.8 * s,
          borderRadius: 2.4 * s,
          borderWidth: 1.6,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 2 * s,
          right: 0.5 * s,
          width: 6.5 * s,
          height: 4.5 * s,
          borderTopRightRadius: 4 * s,
          borderWidth: 1.6,
          borderBottomWidth: 0,
          borderLeftWidth: 0,
          borderColor: color,
        }}
      />
    </View>
  );
};

export const LogoBadge: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <View
    style={[
      logoStyles.badge,
      {
        width: size * 1.25,
        height: size * 0.95,
        borderRadius: 6,
      },
    ]}>
    <Text style={logoStyles.text}>ANI</Text>
  </View>
);

const logoStyles = StyleSheet.create({
  badge: {
    backgroundColor: '#059669',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1.5,
    borderColor: '#34D399',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.8,
  },
});
