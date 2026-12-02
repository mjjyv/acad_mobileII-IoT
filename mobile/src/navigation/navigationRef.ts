import { createNavigationContainerRef } from '@react-navigation/native';

export type RootStackParamList = {
  Login: undefined;
  MainTabs: undefined;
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
