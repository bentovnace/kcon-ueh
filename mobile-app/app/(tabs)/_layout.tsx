import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Flame, LayoutGrid } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRIMITIVES, THEMES } from '../../src/theme/tokens';
import { useKconStore } from '../../src/store/kconStore';
import { QuickViewBottomSheet } from '../../src/components/organisms';

function KconTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: tokens.surfaceGlassStrong,
          borderTopColor: tokens.borderGlass,
          paddingBottom: Math.max(10, insets.bottom),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.title === 'string' ? options.title : route.name;
        const isFocused = state.index === index;
        const color = isFocused ? tokens.brand : tokens.textSecondary;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            style={styles.item}
          >
            {route.name === 'index' ? (
              <Flame size={20} color={color} />
            ) : (
              <LayoutGrid size={20} color={color} />
            )}
            <Text style={[styles.label, { color }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <KconTabBar {...props} />}
      >
        <Tabs.Screen name="index" options={{ title: 'Cơ hội' }} />
        <Tabs.Screen name="widgets" options={{ title: 'Widget & Notify' }} />
      </Tabs>
      <QuickViewBottomSheet />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 12,
    elevation: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  label: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
    lineHeight: 16,
  },
});
