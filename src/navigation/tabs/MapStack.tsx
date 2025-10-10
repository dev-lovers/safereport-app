import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { DirectionsScreen, MapScreen, PlaceSearchScreen } from '@screens';
import { MapStackParamList } from '@types';
import React from 'react';

export type MapStackScreenProps<T extends keyof MapStackParamList> = NativeStackScreenProps<
  MapStackParamList,
  T
>;

const Stack = createNativeStackNavigator<MapStackParamList>();

export default function MapStack() {
  return (
    <Stack.Navigator initialRouteName="MapScreen">
      <Stack.Group screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MapScreen" component={MapScreen} options={{ title: 'Mapa' }} />
        <Stack.Screen
          name="DirectionsScreen"
          component={DirectionsScreen}
          options={{ title: 'Directions' }}
        />
        <Stack.Screen
          name="PlaceSearchScreen"
          component={PlaceSearchScreen}
          options={{ title: 'PlaceSearch' }}
        />
      </Stack.Group>
    </Stack.Navigator>
  );
}
