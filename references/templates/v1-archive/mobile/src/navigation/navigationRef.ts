import { createNavigationContainerRef, type NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Dashboard: undefined;
  Charts: undefined;
  Security: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  AlertDetail: {
    alertType: string;
    severity: string;
    message: string;
    createdAt: string;
    deviceCode: string;
  };
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToAlertDetail(params: RootStackParamList['AlertDetail']) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('AlertDetail', params);
  }
}

export function navigateToSettings() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'Settings' });
  }
}
