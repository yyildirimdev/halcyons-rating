import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CalendarScreen from '../screens/CalendarScreen';
import EventDetailScreen from '../screens/EventDetailScreen';
import EventFormScreen from '../screens/EventFormScreen';
import { colors } from '../theme';

// Takvim sekmesinin içindeki ekranlar: liste -> etkinlik ekle / etkinlik detayı
export type CalendarStackParams = {
  Liste: undefined;
  Ekle: undefined;
  Etkinlik: { eventId: number };
};

const Stack = createNativeStackNavigator<CalendarStackParams>();

export default function CalendarStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen name="Liste" component={CalendarScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Ekle" component={EventFormScreen} options={{ title: 'Yeni Etkinlik' }} />
      <Stack.Screen name="Etkinlik" component={EventDetailScreen} options={{ title: 'Etkinlik' }} />
    </Stack.Navigator>
  );
}
