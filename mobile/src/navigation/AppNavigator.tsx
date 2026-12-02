import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { setupThreeStatePushListeners } from '@/core/services/pushNotificationService';
import { colors } from '@/core/theme/tokens';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { DashboardScreen } from '@/features/dashboard/presentation/screens/DashboardScreen';
import { SensorChartScreen } from '@/features/dashboard/presentation/screens/SensorChartScreen';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { AlertDetailScreen } from '@/features/security/presentation/screens/AlertDetailScreen';
import { SecurityScreen } from '@/features/security/presentation/screens/SecurityScreen';
import { SettingsScreen } from '@/features/security/presentation/screens/SettingsScreen';
import { navigationRef, type RootStackParamList } from './navigationRef';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { mqttWsUrl, mqttUser, mqttPass, deviceCode } = useAuthStore();
  const { initRealtime, pushLiveAlert } = useDashboardStore();

  useEffect(() => {
    void initRealtime({
      wsUrl: mqttWsUrl,
      username: mqttUser,
      password: mqttPass,
      deviceCode,
    });

    const cleanup = setupThreeStatePushListeners((title, body) => {
      pushLiveAlert({
        alertType: title,
        severity: 'HIGH',
        message: body,
        createdAt: new Date().toISOString(),
      });
    });

    return () => {
      cleanup.remove();
    };
  }, [deviceCode, initRealtime, mqttPass, mqttUser, mqttWsUrl, pushLiveAlert]);

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Giám sát',
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 16, opacity: focused ? 1 : 0.65 }}>🏠</Text>
          ),
        }}
      />
      <Tab.Screen
        name="Charts"
        component={SensorChartScreen}
        options={{
          title: 'Biểu đồ',
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 16, opacity: focused ? 1 : 0.65 }}>📈</Text>
          ),
        }}
      />
      <Tab.Screen
        name="Security"
        component={SecurityScreen}
        options={{
          title: 'An ninh',
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 16, opacity: focused ? 1 : 0.65 }}>🛡️</Text>
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Cài đặt',
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 16, opacity: focused ? 1 : 0.65 }}>⚙️</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { hydrated, accessToken, hydrate } = useAuthStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={{
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.bg,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.primary,
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.textPrimary,
        }}
      >
        {accessToken ? (
          <>
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AlertDetail"
              component={AlertDetailScreen}
              options={{ title: 'Chi tiết Cảnh báo' }}
            />
          </>
        ) : (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
