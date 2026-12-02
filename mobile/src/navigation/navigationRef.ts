import { createNavigationContainerRef, type NavigatorScreenParams } from '@react-navigation/native';
import type { ChartMetricKey } from '@/features/dashboard/domain/entities';

export type MainTabParamList = {
  Dashboard: undefined;
  Charts: { metric?: ChartMetricKey } | undefined;
  Security: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToCharts(metric?: ChartMetricKey) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', {
      screen: 'Charts',
      params: metric ? { metric } : undefined,
    });
  }
}

export function navigateToSecurity() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'Security' });
  }
}

export function navigateToSettings() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'Settings' });
  }
}
