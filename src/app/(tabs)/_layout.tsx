import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import React from 'react';

import { LifeOSColors } from '@/constants/lifeosTheme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: LifeOSColors.surface,
          borderTopColor: LifeOSColors.border,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: LifeOSColors.textPrimary,
        tabBarInactiveTintColor: LifeOSColors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Opravila',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'checkbox' : 'checkbox-outline'}
              size={size}
              color={typeof color === 'string' ? color : LifeOSColors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="navade"
        options={{
          title: 'Navade',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'repeat' : 'repeat-outline'}
              size={size}
              color={typeof color === 'string' ? color : LifeOSColors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="napredek"
        options={{
          title: 'Napredek',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'stats-chart' : 'stats-chart-outline'}
              size={size}
              color={typeof color === 'string' ? color : LifeOSColors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={size}
              color={typeof color === 'string' ? color : LifeOSColors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
