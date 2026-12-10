import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import {
  DefaultTheme,
  type LinkingOptions,
  NavigationContainer,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Svg, { Circle, Path } from 'react-native-svg';
import { GlobalAlertToast } from '@/core/components/GlobalAlertToast';
import { NavbarStatusControls } from '@/core/components/NavbarStatusControls';
import { RecentEventsHeaderButton } from '@/core/components/RecentEventsHeaderButton';
import {
  registerDevicePushToken,
  setupThreeStatePushListeners,
} from '@/core/services/pushNotificationService';
import { colors, typography } from '@/core/theme/tokens';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { ControlsScreen } from '@/features/controls/presentation/screens/ControlsScreen';
import { DashboardScreen } from '@/features/dashboard/presentation/screens/DashboardScreen';
import { SensorChartScreen } from '@/features/dashboard/presentation/screens/SensorChartScreen';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { AlertDetailScreen } from '@/features/security/presentation/screens/AlertDetailScreen';
import { ArchitectureScreen } from '@/features/security/presentation/screens/ArchitectureScreen';
import { Lab3GuideScreen } from '@/features/security/presentation/screens/Lab3GuideScreen';
import { SecurityScreen } from '@/features/security/presentation/screens/SecurityScreen';
import { SettingsScreen } from '@/features/security/presentation/screens/SettingsScreen';
import {
  type MainTabParamList,
  navigationRef,
  type RootStackParamList,
} from './navigationRef';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['smarthomeiot://'],
  config: {
    screens: {
      Login: 'login',
      Architecture: 'architecture',
      Lab3Guide: 'lab3-guide',
      AlertDetail: 'alert',
      MainTabs: {
        path: '',
        screens: {
          Dashboard: '',
          Controls: 'controls',
          Charts: 'charts',
          Security: 'security',
          Settings: 'settings',
        },
      },
    },
  },
};

function HomeTabIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ControlsTabIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChartTabIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 3v18h18M7 15l4-4 3 3 6-7"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ShieldTabIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l7 3v5c0 5-3.5 9.2-7 10.5C8.5 20.2 5 16 5 11V6l7-3z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 12l1.8 1.8L15 10"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SettingsTabIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={1.8} />
      <Path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function MainTabs() {
  const { mqttWsUrl, mqttUser, mqttPass, deviceCode, setPushToken } = useAuthStore();
  const { initRealtime, stepSimulation, pushLiveAlert } = useDashboardStore();

  useEffect(() => {
    void initRealtime({
      wsUrl: mqttWsUrl,
      username: mqttUser,
      password: mqttPass,
      deviceCode,
    });
  }, [deviceCode, initRealtime, mqttPass, mqttUser, mqttWsUrl]);

  useEffect(() => {
    const simTimer = setInterval(() => {
      stepSimulation();
    }, 2500);
    return () => clearInterval(simTimer);
  }, [stepSimulation]);

  useEffect(() => {
    void registerDevicePushToken().then((token) => {
      if (token) {
        setPushToken(token);
      }
    });

    const sub = setupThreeStatePushListeners((title, body) => {
      pushLiveAlert({
        alertType: title,
        severity: 'CRITICAL',
        message: body,
        createdAt: new Date().toISOString(),
      });
    });

    return () => {
      sub.remove();
    };
  }, [pushLiveAlert, setPushToken]);

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            elevation: 0,
            shadowOpacity: 0,
          },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: {
            fontFamily: typography.serif,
            fontSize: 20,
            fontWeight: '700',
          },
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <NavbarStatusControls />
              <RecentEventsHeaderButton />
            </View>
          ),
          headerRightContainerStyle: {
            paddingRight: 12,
          },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            elevation: 0,
            height: 68,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarItemStyle: {
            paddingVertical: 2,
            paddingHorizontal: 0,
          },
          tabBarActiveTintColor: colors.textPrimary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{
            title: 'Giám sát',
            tabBarIcon: ({ color }) => <HomeTabIcon color={color} />,
          }}
        />
        <Tab.Screen
          name="Controls"
          component={ControlsScreen}
          options={{
            title: 'Điều khiển',
            tabBarIcon: ({ color }) => <ControlsTabIcon color={color} />,
          }}
        />
        <Tab.Screen
          name="Charts"
          component={SensorChartScreen}
          options={{
            title: 'Biểu đồ',
            tabBarIcon: ({ color }) => <ChartTabIcon color={color} />,
          }}
        />
        <Tab.Screen
          name="Security"
          component={SecurityScreen}
          options={{
            title: 'An ninh',
            tabBarIcon: ({ color }) => <ShieldTabIcon color={color} />,
          }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            title: 'Cài đặt',
            tabBarIcon: ({ color }) => <SettingsTabIcon color={color} />,
          }}
        />
      </Tab.Navigator>
      <GlobalAlertToast />
    </View>
  );
}

export function AppNavigator() {
  const { hydrated, accessToken, hydrate } = useAuthStore();
  const { prefsHydrated, hydratePrefs } = useDashboardStore();

  useEffect(() => {
    void Promise.all([hydrate(), hydratePrefs()]);
  }, [hydrate, hydratePrefs]);

  if (!hydrated || !prefsHydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.textPrimary} />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      linking={linking}
      theme={{
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.bg,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.textPrimary,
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
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="AlertDetail"
              component={AlertDetailScreen}
              options={{
                title: 'Chi tiết cảnh báo',
                headerTitleStyle: {
                  fontFamily: typography.serif,
                  fontSize: 18,
                  fontWeight: '700',
                },
              }}
            />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        )}
        <Stack.Screen
          name="Architecture"
          component={ArchitectureScreen}
          options={{
            title: 'Kiến trúc hệ thống',
            headerTitleStyle: {
              fontFamily: typography.serif,
              fontSize: 18,
              fontWeight: '700',
            },
          }}
        />
        <Stack.Screen
          name="Lab3Guide"
          component={Lab3GuideScreen}
          options={{
            title: 'Phân tích Lab 3 (Mobile & Web)',
            headerTitleStyle: {
              fontFamily: typography.serif,
              fontSize: 18,
              fontWeight: '700',
            },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
