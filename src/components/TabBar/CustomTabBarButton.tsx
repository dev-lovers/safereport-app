import React from 'react';
import { GestureResponderEvent, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

interface Props {
  children: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
}

const RADIUS = 24;

function withAlpha(color: string, alpha = 0.12) {
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
  }

  return color;
}

export function CustomTabBarButton({ children, onPress }: Props) {
  const { colors } = useTheme();
  const rippleColor = withAlpha(colors.onSurface, 0.12);

  return (
    <View style={styles.clip}>
      <Pressable
        onPress={onPress}
        android_ripple={{
          color: rippleColor,
          borderless: false,
          radius: RADIUS,
        }}
        style={({ pressed }) => [styles.pressable, { opacity: pressed ? 0.9 : 1 }]}
      >
        <View style={styles.content}>{children}</View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    flex: 1,
    borderRadius: RADIUS,
    overflow: 'hidden',
  },
  pressable: {
    flex: 1,
    borderRadius: RADIUS,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { alignItems: 'center', justifyContent: 'center' },
});
