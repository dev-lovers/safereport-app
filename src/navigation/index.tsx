import { CustomTabBarButton } from '@components';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { RootTabParamList } from '@types';
import React from 'react';
import { useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import HomeStack from './tabs/HomeStack';
import MapStack from './tabs/MapStack';
import ProfileStack from './tabs/ProfileStack';
import ReportStack from './tabs/ReportStack';

const Tab = createBottomTabNavigator<RootTabParamList>();

export default function TabNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="HomeStack"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.outline,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant ?? colors.outline,
          borderTopWidth: 0.5,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 6,
          paddingTop: 4,
        },
        tabBarButton: props => <CustomTabBarButton {...props} />,
        tabBarIcon: ({ color, size }) => {
          const icons: Record<keyof RootTabParamList, string> = {
            HomeStack: 'home',
            MapStack: 'map',
            ReportStack: 'report',
            ProfileStack: 'person',
          };

          return <MaterialIcons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeStack" component={HomeStack} options={{ title: 'Home' }} />
      <Tab.Screen name="MapStack" component={MapStack} options={{ title: 'Mapa' }} />
      <Tab.Screen name="ReportStack" component={ReportStack} options={{ title: 'Denúncia' }} />
      <Tab.Screen name="ProfileStack" component={ProfileStack} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
