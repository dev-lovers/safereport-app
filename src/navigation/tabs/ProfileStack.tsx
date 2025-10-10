import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AboutScreen,
  FeedbackScreen,
  PrivacyScreen,
  ProfileScreen,
  SettingsScreen,
} from '@screens';
import { ProfileStackParamList } from '@types';
import React from 'react';

export type ProfileStackScreenProps<T extends keyof ProfileStackParamList> = NativeStackScreenProps<
  ProfileStackParamList,
  T
>;

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator initialRouteName="ProfileScreen">
      <Stack.Group screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="ProfileScreen"
          component={ProfileScreen}
          options={{ title: 'Perfil' }}
        />
        <Stack.Screen
          name="SettingsScreen"
          component={SettingsScreen}
          options={{ title: 'Configurações' }}
        />
        <Stack.Screen
          name="PrivacyScreen"
          component={PrivacyScreen}
          options={{ title: 'Privacidade' }}
        />
        <Stack.Screen
          name="AboutScreen"
          component={AboutScreen}
          options={{ title: 'Sobre o App' }}
        />
        <Stack.Screen
          name="FeedbackScreen"
          component={FeedbackScreen}
          options={{ title: 'Avaliação' }}
        />
      </Stack.Group>
    </Stack.Navigator>
  );
}
