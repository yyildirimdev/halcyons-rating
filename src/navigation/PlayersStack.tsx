import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import PlayerDetailScreen from '../screens/PlayerDetailScreen';
import PlayersScreen from '../screens/PlayersScreen';
import RatingScreen from '../screens/RatingScreen';
import TestEntryScreen from '../screens/TestEntryScreen';
import { colors } from '../theme';

// Oyuncular sekmesinin içindeki ekranlar: liste -> profil -> puan ver / test gir
export type PlayersStackParams = {
  Liste: undefined;
  Detay: { playerId: number; playerName: string };
  Rating: { playerId: number; playerName: string };
  Test: { playerId: number; playerName: string };
};

const Stack = createNativeStackNavigator<PlayersStackParams>();

export default function PlayersStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen name="Liste" component={PlayersScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Detay"
        component={PlayerDetailScreen}
        options={({ route }) => ({ title: route.params.playerName })}
      />
      <Stack.Screen
        name="Rating"
        component={RatingScreen}
        options={({ route }) => ({ title: 'Haftalık Puan · ' + route.params.playerName })}
      />
      <Stack.Screen
        name="Test"
        component={TestEntryScreen}
        options={({ route }) => ({ title: 'Test Sonucu · ' + route.params.playerName })}
      />
    </Stack.Navigator>
  );
}
