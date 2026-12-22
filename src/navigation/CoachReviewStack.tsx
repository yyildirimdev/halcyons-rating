import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CoachReviewFormScreen from '../screens/CoachReviewFormScreen';
import CoachReviewListScreen from '../screens/CoachReviewListScreen';
import { colors } from '../theme';

// Koçlarım sekmesi (sadece oyuncular): koç listesi -> değerlendirme formu
export type CoachReviewStackParams = {
  Liste: undefined;
  Form: { coachId: number; coachName: string };
};

const Stack = createNativeStackNavigator<CoachReviewStackParams>();

export default function CoachReviewStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen name="Liste" component={CoachReviewListScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Form"
        component={CoachReviewFormScreen}
        options={({ route }) => ({ title: 'Koç Değerlendirme · ' + route.params.coachName })}
      />
    </Stack.Navigator>
  );
}
