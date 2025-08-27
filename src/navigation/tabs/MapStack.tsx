import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { DirectionsScreen, MapScreen } from '@screens';
import React from 'react';

import { MapStackParamList } from '../types';

export type MapStackScreenProps<T extends keyof MapStackParamList> = NativeStackScreenProps<
  MapStackParamList,
  T
>;

const Stack = createNativeStackNavigator<MapStackParamList>();

export default function MapStack() {
  return (
    <Stack.Navigator>
      <Stack.Group screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MapScreen" component={MapScreen} options={{ title: 'Mapa' }} />
        <Stack.Screen
          name="DirectionsScreen"
          component={DirectionsScreen}
          options={{ title: 'Directions' }}
        />
      </Stack.Group>
    </Stack.Navigator>
  );
}
