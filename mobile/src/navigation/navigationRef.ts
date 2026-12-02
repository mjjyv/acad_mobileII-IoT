import { createNavigationContainerRef, type NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Dashboard: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToSettings() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'Settings' });
  }
}
