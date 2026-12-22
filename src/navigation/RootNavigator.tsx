import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import AnnouncementsScreen from '../screens/AnnouncementsScreen';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import { colors } from '../theme';
import CalendarStack from './CalendarStack';
import CoachReviewStack from './CoachReviewStack';
import PlayersStack from './PlayersStack';

const Tab = createBottomTabNavigator();

const icon = (emoji: string) => () => <Text style={{ fontSize: 18 }}>{emoji}</Text>;

// Giriş yoksa Login, varsa alt menülü ana yapı gösterilir.
// "Koçlarım" sekmesi sadece oyunculara görünür (koç değerlendirme formu).
export default function RootNavigator() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  if (!user) return <LoginScreen />;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.accent, borderTopWidth: 2, height: 56 + insets.bottom, paddingBottom: insets.bottom + 6, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tab.Screen name="Ana Sayfa" component={HomeScreen} options={{ tabBarIcon: icon('🏠') }} />
      <Tab.Screen name="Oyuncular" component={PlayersStack} options={{ tabBarIcon: icon('🏈') }} />
      <Tab.Screen name="Takvim" component={CalendarStack} options={{ tabBarIcon: icon('📅') }} />
      <Tab.Screen name="Duyurular" component={AnnouncementsScreen} options={{ tabBarIcon: icon('📢') }} />
      {user.role === 'player' && (
        <Tab.Screen name="Koçlarım" component={CoachReviewStack} options={{ tabBarIcon: icon('📋') }} />
      )}
    </Tab.Navigator>
  );
}
