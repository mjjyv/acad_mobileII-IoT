import { Platform } from 'react-native';

export const API_PRESETS = {
  local: 'http://localhost:3100/api/v1',
  render: 'https://smarthome-iot-server.onrender.com/api/v1',
} as const;

export const DEFAULT_CONFIG = {
  apiBaseUrl:
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    (Platform.OS === 'web' ? API_PRESETS.local : API_PRESETS.render),
  mqttWsUrl:
    process.env.EXPO_PUBLIC_MQTT_WS_URL ||
    'wss://yfdc22a2.ala.asia-southeast1.emqxsl.com:8084/mqtt',
  mqttUser: process.env.EXPO_PUBLIC_MQTT_USER || 'homeowner_01',
  mqttPass: process.env.EXPO_PUBLIC_MQTT_PASS || '',
  deviceCode: process.env.EXPO_PUBLIC_DEFAULT_DEVICE_CODE || 'ESP32_SH_01',
} as const;

export function buildDeviceTopics(deviceCode: string) {
  const prefix = `smarthome/${deviceCode}`;
  return {
    wildcard: `${prefix}/#`,
    status: `${prefix}/status`,
    telemetry: `${prefix}/telemetry`,
    alerts: `${prefix}/alerts`,
    cmdRelay: `${prefix}/cmd/relay`,
    cmdSecurity: `${prefix}/cmd/security`,
    cmdLight: `${prefix}/cmd/light`,
    cmdShade: `${prefix}/cmd/shade`,
    stateRelay: `${prefix}/state/relay`,
    stateSecurity: `${prefix}/state/security`,
    stateLight: `${prefix}/state/light`,
    stateShade: `${prefix}/state/shade`,
  };
}
