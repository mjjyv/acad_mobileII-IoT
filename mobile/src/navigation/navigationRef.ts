import { createNavigationContainerRef, type NavigatorScreenParams } from '@react-navigation/native';
import type { ChartMetricKey } from '@/features/dashboard/domain/entities';

export interface AlertDetailParams {
  alertType: string;
  severity: string;
  message: string;
  createdAt: string;
  deviceCode: string;
}

export type MainTabParamList = {
  Dashboard: undefined;
  Controls: undefined;
  Charts: { metric?: ChartMetricKey } | undefined;
  Security: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  AlertDetail: AlertDetailParams;
  Architecture: undefined;
  Lab3Guide: undefined;
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToDashboard() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'Dashboard' });
  }
}

export function navigateToArchitecture() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('Architecture');
  }
}

export function navigateToLab3Guide() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('Lab3Guide');
  }
}

export function navigateToCharts(metric?: ChartMetricKey) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', {
      screen: 'Charts',
      params: metric ? { metric } : undefined,
    });
  }
}

export function navigateToControls() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'Controls' });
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

export function navigateToAlertDetail(params: AlertDetailParams) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('AlertDetail', params);
  }
}
