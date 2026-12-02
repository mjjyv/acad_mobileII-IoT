import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { navigateToAlertDetail } from '@/navigation/navigationRef';
import { apiClient } from '../network/apiClient';

export const SAFETY_CRITICAL_CHANNEL_ID = 'safety_critical';
export const RULE_WARNING_CHANNEL_ID = 'rule_warning';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export interface PushListenersCleanup {
  remove: () => void;
}

export interface IncomingAlertParams {
  alertType: string;
  severity: string;
  message: string;
  createdAt: string;
  deviceCode: string;
}

export type WebPermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported';

function resolveChannelId(alertType: string, severity: string): string {
  const sev = severity.toUpperCase();
  const type = alertType.toUpperCase();
  if (
    sev === 'CRITICAL' ||
    sev === 'HIGH' ||
    type === 'INTRUSION' ||
    type === 'GAS_LEAK' ||
    type === 'POWER_LOSS' ||
    type === 'KEYPAD_FAIL'
  ) {
    return SAFETY_CRITICAL_CHANNEL_ID;
  }
  return RULE_WARNING_CHANNEL_ID;
}

function formatAlertTitle(alertType: string, severity: string, deviceCode: string): string {
  const sev = severity.toUpperCase();
  if (alertType === 'GAS_LEAK') return `[KHẨN CẤP · ${sev}] Rò rỉ Gas/Khói (${deviceCode})`;
  if (alertType === 'INTRUSION') return `[AN NINH · ${sev}] Phát hiện mở cửa (${deviceCode})`;
  if (alertType === 'HIGH_PM25') return `[MÔI TRƯỜNG · ${sev}] Bụi PM2.5 cao (${deviceCode})`;
  if (alertType === 'HIGH_TEMP') return `[NHIỆT ĐỘ · ${sev}] Nhiệt độ cao (${deviceCode})`;
  if (alertType === 'POWER_LOSS') return `[NGUỒN ĐIỆN · ${sev}] Mất điện lưới (${deviceCode})`;
  if (alertType === 'KEYPAD_FAIL') return `[KEYPAD · ${sev}] Sai mã PIN 3 lần (${deviceCode})`;
  if (alertType === 'RULE_TRIGGERED') return `[LUẬT TỰ ĐỘNG · ${sev}] Cảnh báo (${deviceCode})`;
  return `[SMARTHOME · ${sev}] ${alertType}`;
}

function handleNotificationData(
  rawData: Record<string, unknown> | undefined,
  fallbackTitle?: string | null,
  fallbackBody?: string | null
) {
  const alertType = String(rawData?.alertType || fallbackTitle || 'SECURITY_ALERT');
  const severity = String(rawData?.severity || 'HIGH');
  const message = String(
    rawData?.message || fallbackBody || 'Phát hiện sự kiện an ninh hoặc môi trường bất thường.'
  );
  const createdAt = String(rawData?.createdAt || new Date().toISOString());
  const deviceCode = String(rawData?.deviceCode || 'ESP32_SH_01');

  navigateToAlertDetail({
    alertType,
    severity,
    message,
    createdAt,
    deviceCode,
  });
}

export async function configureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Promise.all([
    Notifications.setNotificationChannelAsync(SAFETY_CRITICAL_CHANNEL_ID, {
      name: 'Cảnh báo An toàn & An ninh Khẩn cấp',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 350, 200, 350],
      lightColor: '#C81E1E',
      bypassDnd: true,
      sound: 'default',
    }),
    Notifications.setNotificationChannelAsync(RULE_WARNING_CHANNEL_ID, {
      name: 'Cảnh báo Luật Tự động & Nhắc nhở',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 220],
      lightColor: '#D97706',
      sound: 'default',
    }),
  ]);
}

export function getWebNotificationPermission(): WebPermissionStatus {
  if (Platform.OS !== 'web') return 'unsupported';
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestWebNotificationPermission(): Promise<WebPermissionStatus> {
  if (getWebNotificationPermission() === 'unsupported') return 'unsupported';
  const result = await window.Notification.requestPermission();
  return result;
}

export async function registerDevicePushToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  try {
    await configureNotificationChannels();

    if (!Device.isDevice) {
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const easProjectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas
        ?.projectId ?? Constants.easConfig?.projectId;

    let tokenValue: string | null = null;
    try {
      const expoToken = await Notifications.getExpoPushTokenAsync(
        easProjectId ? { projectId: easProjectId } : undefined
      );
      tokenValue = expoToken.data;
    } catch {
      try {
        const deviceToken = await Notifications.getDevicePushTokenAsync();
        tokenValue = String(deviceToken.data);
      } catch {
        tokenValue = null;
      }
    }

    if (tokenValue && tokenValue.length >= 10) {
      await apiClient.post('/notifications/token', {
        token: tokenValue,
        platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
      });
    }
    return tokenValue;
  } catch {
    return null;
  }
}

export async function unregisterDevicePushToken(token: string | null): Promise<void> {
  if (!token || Platform.OS === 'web') return;
  try {
    await apiClient.delete('/notifications/token', { data: { token } });
  } catch {
    // Bỏ qua lỗi mạng khi đăng xuất
  }
}

function playWebAlertTone(severity: IncomingAlertParams['severity']): void {
  if (typeof window === 'undefined') return;
  try {
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const notes = severity === 'CRITICAL' ? [880, 1174.66, 880] : [659.25, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.14;
      osc.type = severity === 'CRITICAL' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.13);
    });

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, notes.length * 140 + 250);
  } catch {
    // Bỏ qua nếu trình duyệt chặn AudioContext trước khi người dùng tương tác
  }
}

export async function notifyIncomingMqttAlert(params: IncomingAlertParams): Promise<void> {
  const title = formatAlertTitle(params.alertType, params.severity, params.deviceCode);

  if (Platform.OS === 'web') {
    playWebAlertTone(params.severity);
    if (getWebNotificationPermission() === 'granted') {
      const n = new window.Notification(title, {
        body: params.message,
        tag: `${params.deviceCode}-${params.alertType}`,
      });
      n.onclick = () => {
        window.focus?.();
        navigateToAlertDetail(params);
        n.close();
      };
    }
    return;
  }

  try {
    const channelId = resolveChannelId(params.alertType, params.severity);
    await configureNotificationChannels();
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body: params.message,
        sound: 'default',
        data: { ...params },
        ...(Platform.OS === 'android' ? { channelId } : {}),
      },
      trigger: null,
    });
  } catch {
    // Không làm gián đoạn luồng MQTT nếu thiết bị từ chối quyền thông báo
  }
}

export function setupThreeStatePushListeners(
  onForegroundAlert?: (title: string, body: string) => void
): PushListenersCleanup {
  if (Platform.OS === 'web') {
    return { remove: () => {} };
  }

  // 1. Foreground: app đang mở
  const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
    const title = notification.request.content.title || 'Cảnh báo SmartHome';
    const body = notification.request.content.body || '';
    onForegroundAlert?.(title, body);
  });

  // 2. Background: người dùng chạm vào thông báo để mở app
  const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
    const content = response.notification.request.content;
    handleNotificationData(
      content.data as Record<string, unknown> | undefined,
      content.title,
      content.body
    );
  });

  // 3. Terminated (Killed): kiểm tra thông báo đã khởi chạy app từ trạng thái tắt hẳn
  void Notifications.getLastNotificationResponseAsync().then((lastResponse) => {
    if (!lastResponse) return;
    const content = lastResponse.notification.request.content;
    setTimeout(() => {
      handleNotificationData(
        content.data as Record<string, unknown> | undefined,
        content.title,
        content.body
      );
    }, 400);
  });

  return {
    remove: () => {
      receivedSub.remove();
      responseSub.remove();
    },
  };
}

export async function triggerLocalTestAlert(deviceCode: string): Promise<void> {
  const sample: IncomingAlertParams = {
    alertType: 'INTRUSION',
    severity: 'CRITICAL',
    message: 'Cảnh báo thử nghiệm thông báo & Deep Link tới màn Chi tiết sự cố.',
    deviceCode,
    createdAt: new Date().toISOString(),
  };

  if (Platform.OS === 'web') {
    if (getWebNotificationPermission() === 'default') {
      await requestWebNotificationPermission();
    }
    await notifyIncomingMqttAlert(sample);
    navigateToAlertDetail(sample);
    return;
  }

  await notifyIncomingMqttAlert(sample);
}
