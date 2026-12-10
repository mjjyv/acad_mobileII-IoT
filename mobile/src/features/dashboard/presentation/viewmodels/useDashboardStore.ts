import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { buildDeviceTopics } from '@/core/config/env';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { type MqttConnectionStatus, mqttService } from '@/core/network/mqttService';
import { notifyIncomingMqttAlert } from '@/core/services/pushNotificationService';
import { deviceRepository } from '../../data/deviceRepository';
import type {
  AccessLogItem,
  AutomationRule,
  ChartMetricKey,
  CreateRulePayload,
  LightMode,
  SceneId,
  SecurityAlert,
  SensorHistoryPoint,
  SensorTelemetry,
  SmartHomeDevice,
  UpdateRulePayload,
} from '../../domain/entities';
import { formatOperatorSymbol, getRuleMetricMeta } from '../../domain/ruleMeta';
import {
  type ActiveSpike,
  advanceSimulationTick,
  createBaselineTelemetry,
  createSpikeEvent,
  generateSimulatedWarmupSeries,
} from '../../domain/sensorSimulator';

export type DataSourceMode = 'AUTO' | 'SIMULATION' | 'LIVE_ONLY';
export type TelemetrySourceKind = 'SIMULATED' | 'LIVE_MQTT' | 'POSTGRES_SNAPSHOT';
export type LogFilter = 'ALL' | 'SECURITY' | 'CONTROL';

const MAX_TREND_POINTS = 30;
const LIVE_MQTT_HOLD_MS = 15000;
const UI_PREFS_STORAGE_KEY = 'smarthome_ui_prefs_v1';
const RECENT_ALERTS_STORAGE_KEY = 'smarthome_recent_alerts_v1';
const CHECKED_LOGS_STORAGE_KEY = 'smarthome_checked_logs_v1';
const MAX_RECENT_ALERTS = 25;
const MAX_CHECKED_LOGS = 200;
const LOCAL_RULE_COOLDOWN_MS = 60_000;
const localRuleCooldowns: Record<string, number> = {};

interface PersistedUiPrefs {
  dataSourceMode: DataSourceMode;
  autoSpikesEnabled: boolean;
  logFilter: LogFilter;
}

interface PersistedRecentAlerts {
  recentAlerts: SecurityAlert[];
  unreadAlertCount: number;
}

async function saveStorageJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Bỏ qua nếu thiết bị hạn chế lưu trữ cục bộ
  }
}

function appendPersistedAlerts(
  existing: SecurityAlert[],
  incoming: SecurityAlert[],
  currentUnread: number
): PersistedRecentAlerts {
  if (incoming.length === 0) {
    return { recentAlerts: existing, unreadAlertCount: currentUnread };
  }
  const nextAlerts = [...incoming, ...existing].slice(0, MAX_RECENT_ALERTS);
  const nextUnread = Math.min(MAX_RECENT_ALERTS, currentUnread + incoming.length);
  void saveStorageJson(RECENT_ALERTS_STORAGE_KEY, {
    recentAlerts: nextAlerts,
    unreadAlertCount: nextUnread,
  });
  return { recentAlerts: nextAlerts, unreadAlertCount: nextUnread };
}

function readRuleTelemetryValue(
  telemetry: SensorTelemetry,
  metric: AutomationRule['metric']
): number | null {
  switch (metric) {
    case 'temperature':
      return telemetry.temperature;
    case 'pm25':
      return telemetry.pm25;
    case 'gas_ppm':
      return telemetry.gasPpm;
    case 'soil_moisture':
      return telemetry.soilMoisture;
    case 'ups_voltage':
      return telemetry.upsVoltage;
    default:
      return null;
  }
}

function matchesRuleCondition(
  value: number,
  operator: AutomationRule['operator'],
  threshold: number
): boolean {
  if (operator === 'GT') return value > threshold;
  if (operator === 'LT') return value < threshold;
  return Math.abs(value - threshold) < 0.001;
}

function getRuleSeverity(metric: AutomationRule['metric']): SecurityAlert['severity'] {
  if (metric === 'gas_ppm' || metric === 'ups_voltage') return 'CRITICAL';
  if (metric === 'soil_moisture') return 'MEDIUM';
  return 'HIGH';
}

const LIVE_ALERT_DEDUP_MS = 30000;
const liveAlertCooldowns: Record<string, number> = {};
let lastAutoPumpOffSentAt = 0;

function markAlertDispatched(alertType: string) {
  liveAlertCooldowns[alertType] = Date.now();
}

function canDispatchLiveAlert(alertType: string): boolean {
  const last = liveAlertCooldowns[alertType] ?? 0;
  return Date.now() - last >= LIVE_ALERT_DEDUP_MS;
}

function detectLiveThresholdAlerts(
  prev: SensorTelemetry | null,
  next: SensorTelemetry,
  securityArmed: boolean
): SecurityAlert[] {
  const alerts: SecurityAlert[] = [];
  const nowIso = new Date().toISOString();

  const check = (
    type: string,
    severity: SecurityAlert['severity'],
    isBreached: boolean,
    wasBreached: boolean,
    message: string
  ) => {
    if (!isBreached) {
      return;
    }
    if (!wasBreached && canDispatchLiveAlert(type)) {
      markAlertDispatched(type);
      alerts.push({ alertType: type, severity, message, createdAt: nowIso });
    }
  };

  check(
    'GAS_LEAK',
    'CRITICAL',
    next.gasPpm > 600,
    prev ? prev.gasPpm > 600 : false,
    `Khí Gas / Khói đạt ${next.gasPpm} ppm (> 600 ppm)!`
  );
  check(
    'HIGH_PM25',
    'HIGH',
    next.pm25 > 150,
    prev ? prev.pm25 > 150 : false,
    `Bụi mịn PM2.5 đạt ${next.pm25} µg/m³ (> 150 µg/m³)!`
  );
  check(
    'HIGH_TEMP',
    'HIGH',
    next.temperature > 38,
    prev ? prev.temperature > 38 : false,
    `Nhiệt độ phòng đạt ${next.temperature.toFixed(1)} °C (> 38 °C)!`
  );
  check(
    'POWER_LOSS',
    'CRITICAL',
    next.upsVoltage < 3.3,
    prev ? prev.upsVoltage < 3.3 : false,
    `Nguồn dự phòng UPS sụt còn ${next.upsVoltage.toFixed(2)} V (< 3.30 V)!`
  );
  check(
    'INTRUSION',
    'CRITICAL',
    securityArmed && (next.door1Open || next.door2Open),
    prev ? securityArmed && (prev.door1Open || prev.door2Open) : false,
    `Phát hiện ${next.door1Open ? 'Cửa chính' : 'Cửa phụ'} mở khi đang bật bảo vệ!`
  );

  return alerts;
}

function dispatchLocalNotification(deviceCode: string, alert: SecurityAlert): void {
  void notifyIncomingMqttAlert({
    deviceCode,
    alertType: alert.alertType,
    severity: alert.severity,
    message: alert.message,
    createdAt: alert.createdAt,
  });
}

function evaluateLocalSimulationRules(params: {
  telemetry: SensorTelemetry;
  rules: AutomationRule[];
  relayState: boolean;
  relayReason: string | null;
}): {
  alerts: SecurityAlert[];
  nextRelayState: boolean;
  nextRelayReason: string | null;
} {
  const alerts: SecurityAlert[] = [];
  let nextRelayState = params.relayState;
  let nextRelayReason = params.relayReason;
  const now = Date.now();

  for (const rule of params.rules) {
    if (!rule.isActive) continue;
    const val = readRuleTelemetryValue(params.telemetry, rule.metric);
    if (val === null) continue;

    if (!matchesRuleCondition(val, rule.operator, rule.thresholdValue)) {
      delete localRuleCooldowns[rule.id];
      continue;
    }

    const lastFired = localRuleCooldowns[rule.id] ?? 0;
    if (now - lastFired < LOCAL_RULE_COOLDOWN_MS) continue;
    localRuleCooldowns[rule.id] = now;

    const meta = getRuleMetricMeta(rule.metric);
    const op = formatOperatorSymbol(rule.operator);
    const baseMsg = `[Mô phỏng] ${meta.label} đạt ${val} ${meta.unit} (vi phạm luật ${op} ${rule.thresholdValue} ${meta.unit}).`;

    if (rule.actionType === 'PUSH_ALERT') {
      alerts.push({
        alertType: 'RULE_TRIGGERED',
        severity: getRuleSeverity(rule.metric),
        message: baseMsg,
        createdAt: new Date(now).toISOString(),
      });
    } else if (rule.actionType === 'RELAY_ON' && !nextRelayState) {
      nextRelayState = true;
      nextRelayReason = `Luật tự động: ${meta.label} ${op} ${rule.thresholdValue} ${meta.unit}`;
    } else if (rule.actionType === 'RELAY_OFF' && nextRelayState) {
      nextRelayState = false;
      nextRelayReason = null;
    }
  }

  return { alerts, nextRelayState, nextRelayReason };
}

function toHistoryPoint(telemetry: SensorTelemetry, prefix: string): SensorHistoryPoint {
  return {
    id: `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    ...telemetry,
  };
}

function appendHistoryPoint(
  history: SensorHistoryPoint[],
  point: SensorHistoryPoint
): SensorHistoryPoint[] {
  const next = [...history, point];
  return next.length > MAX_TREND_POINTS ? next.slice(next.length - MAX_TREND_POINTS) : next;
}

const SCENE_PRESETS: Record<
  SceneId,
  {
    label: string;
    relayState: boolean;
    securityArmed: boolean;
    lightOn: boolean;
    lightBrightness: number;
    lightMode: LightMode;
    shadePercent: number;
  }
> = {
  HOME: {
    label: 'Về nhà',
    relayState: true,
    securityArmed: false,
    lightOn: true,
    lightBrightness: 100,
    lightMode: 'WARM',
    shadePercent: 100,
  },
  AWAY: {
    label: 'Ra ngoài',
    relayState: false,
    securityArmed: true,
    lightOn: false,
    lightBrightness: 0,
    lightMode: 'NEUTRAL',
    shadePercent: 0,
  },
  NIGHT: {
    label: 'Ban đêm',
    relayState: false,
    securityArmed: true,
    lightOn: true,
    lightBrightness: 25,
    lightMode: 'WARM',
    shadePercent: 0,
  },
};

interface DashboardStore {
  mqttStatus: MqttConnectionStatus;
  mqttError: string | null;
  device: SmartHomeDevice;
  telemetry: SensorTelemetry | null;
  liveHistory: SensorHistoryPoint[];
  dataSourceMode: DataSourceMode;
  telemetrySource: TelemetrySourceKind;
  autoSpikesEnabled: boolean;
  activeSpike: ActiveSpike | null;
  simCooldownTicks: number;
  lastLiveMqttAt: number;
  recentAlerts: SecurityAlert[];
  toastAlert: SecurityAlert | null;
  isFetchingLatest: boolean;
  apiError: string | null;
  rules: AutomationRule[];
  rulesLoading: boolean;
  rulesError: string | null;
  relayPending: boolean;
  armedPending: boolean;
  lightPending: boolean;
  shadePending: boolean;
  scenePending: SceneId | null;
  activeSceneId: SceneId | null;
  accessLogs: AccessLogItem[];
  logsLoading: boolean;
  logsError: string | null;
  prefsHydrated: boolean;
  logFilter: LogFilter;
  relayReason: string | null;
  simManualRelayOverride: boolean;
  unreadAlertCount: number;
  checkedLogIds: string[];
  hydratePrefs: () => Promise<void>;
  setLogFilter: (filter: LogFilter) => void;
  markAllAlertsRead: () => void;
  clearRecentAlerts: () => void;
  toggleLogChecked: (logId: string) => void;
  initRealtime: (params: {
    wsUrl: string;
    username: string;
    password: string;
    deviceCode: string;
  }) => Promise<void>;
  refreshLatest: (deviceCode: string) => Promise<void>;
  setDataSourceMode: (mode: DataSourceMode) => void;
  setAutoSpikesEnabled: (enabled: boolean) => void;
  stepSimulation: () => void;
  triggerManualSpike: (metric?: ChartMetricKey) => void;
  fetchRules: (deviceCode: string) => Promise<void>;
  addRule: (deviceCode: string, payload: CreateRulePayload) => Promise<AutomationRule>;
  editRule: (
    deviceCode: string,
    ruleId: string,
    payload: UpdateRulePayload
  ) => Promise<AutomationRule>;
  removeRule: (deviceCode: string, ruleId: string) => Promise<void>;
  toggleRelay: (nextState: boolean) => Promise<void>;
  toggleSecurityArmed: (nextArmed: boolean) => Promise<void>;
  updateLight: (params: {
    lightOn?: boolean;
    brightness?: number;
    mode?: LightMode;
  }) => Promise<void>;
  updateShade: (shadePercent: number) => Promise<void>;
  triggerScene: (sceneId: SceneId) => Promise<void>;
  toggleSimulatedDoor: (door: 1 | 2) => void;
  silenceIntrusionAlarm: () => Promise<void>;
  fetchAccessLogs: (deviceCode: string, limit?: number) => Promise<void>;
  updateKeypadPin: (deviceCode: string, pinCode: string) => Promise<void>;
  pushLiveAlert: (alert: SecurityAlert) => void;
  dismissToastAlert: () => void;
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  mqttStatus: 'DISCONNECTED',
  mqttError: null,
  device: {
    deviceCode: 'ESP32_SH_01',
    isOnline: false,
    relayState: false,
    securityArmed: true,
    lightOn: false,
    lightBrightness: 80,
    lightMode: 'NEUTRAL',
    shadePercent: 0,
    lastSeenAt: null,
  },
  telemetry: null,
  liveHistory: [],
  dataSourceMode: 'LIVE_ONLY',
  telemetrySource: 'POSTGRES_SNAPSHOT',
  autoSpikesEnabled: true,
  activeSpike: null,
  simCooldownTicks: 2,
  lastLiveMqttAt: 0,
  recentAlerts: [],
  toastAlert: null,
  isFetchingLatest: false,
  apiError: null,
  rules: [],
  rulesLoading: false,
  rulesError: null,
  relayPending: false,
  armedPending: false,
  lightPending: false,
  shadePending: false,
  scenePending: null,
  activeSceneId: null,
  accessLogs: [],
  logsLoading: false,
  logsError: null,
  prefsHydrated: false,
  logFilter: 'ALL',
  relayReason: null,
  simManualRelayOverride: false,
  unreadAlertCount: 0,
  checkedLogIds: [],

  hydratePrefs: async () => {
    try {
      const [prefsRaw, alertsRaw, checkedRaw] = await Promise.all([
        AsyncStorage.getItem(UI_PREFS_STORAGE_KEY),
        AsyncStorage.getItem(RECENT_ALERTS_STORAGE_KEY),
        AsyncStorage.getItem(CHECKED_LOGS_STORAGE_KEY),
      ]);

      const patch: Partial<DashboardStore> = { prefsHydrated: true };

      if (prefsRaw) {
        const parsed = JSON.parse(prefsRaw) as Partial<PersistedUiPrefs>;
        const nextMode: DataSourceMode =
          parsed.dataSourceMode === 'SIMULATION' ||
          parsed.dataSourceMode === 'AUTO' ||
          parsed.dataSourceMode === 'LIVE_ONLY'
            ? parsed.dataSourceMode
            : 'LIVE_ONLY';
        patch.dataSourceMode = nextMode;
        patch.telemetrySource = nextMode === 'SIMULATION' ? 'SIMULATED' : 'POSTGRES_SNAPSHOT';
        patch.autoSpikesEnabled =
          typeof parsed.autoSpikesEnabled === 'boolean' ? parsed.autoSpikesEnabled : true;
        patch.logFilter =
          parsed.logFilter === 'SECURITY' || parsed.logFilter === 'CONTROL'
            ? parsed.logFilter
            : 'ALL';
      }

      if (alertsRaw) {
        const parsedAlerts = JSON.parse(alertsRaw) as Partial<PersistedRecentAlerts>;
        if (Array.isArray(parsedAlerts.recentAlerts)) {
          patch.recentAlerts = parsedAlerts.recentAlerts.slice(0, MAX_RECENT_ALERTS);
        }
        if (typeof parsedAlerts.unreadAlertCount === 'number') {
          patch.unreadAlertCount = Math.max(0, parsedAlerts.unreadAlertCount);
        }
      }

      if (checkedRaw) {
        const parsedChecked = JSON.parse(checkedRaw) as unknown;
        if (Array.isArray(parsedChecked)) {
          patch.checkedLogIds = parsedChecked
            .filter((item): item is string => typeof item === 'string')
            .slice(0, MAX_CHECKED_LOGS);
        }
      }

      set(patch);
      return;
    } catch {
      // Dùng mặc định nếu đọc AsyncStorage lỗi
    }
    set({ prefsHydrated: true });
  },

  setLogFilter: (logFilter) => {
    set({ logFilter });
    const { dataSourceMode, autoSpikesEnabled } = get();
    void saveStorageJson(UI_PREFS_STORAGE_KEY, { dataSourceMode, autoSpikesEnabled, logFilter });
  },

  markAllAlertsRead: () => {
    set({ unreadAlertCount: 0 });
    void saveStorageJson(RECENT_ALERTS_STORAGE_KEY, {
      recentAlerts: get().recentAlerts,
      unreadAlertCount: 0,
    });
  },

  clearRecentAlerts: () => {
    set({ recentAlerts: [], unreadAlertCount: 0 });
    void saveStorageJson(RECENT_ALERTS_STORAGE_KEY, {
      recentAlerts: [],
      unreadAlertCount: 0,
    });
  },

  toggleLogChecked: (logId) => {
    const current = get().checkedLogIds;
    const exists = current.includes(logId);
    const next = exists
      ? current.filter((id) => id !== logId)
      : [logId, ...current].slice(0, MAX_CHECKED_LOGS);
    set({ checkedLogIds: next });
    void saveStorageJson(CHECKED_LOGS_STORAGE_KEY, next);
  },

  initRealtime: async ({ wsUrl, username, password, deviceCode }) => {
    set((s) => ({
      device: { ...s.device, deviceCode },
    }));

    mqttService.setListeners({
      onStatusChange: (mqttStatus, errMsg) => {
        set({ mqttStatus, mqttError: errMsg ?? null });
      },
      onDeviceLwt: (isOnline) => {
        set((s) => ({
          device: {
            ...s.device,
            isOnline,
            lastSeenAt: new Date().toISOString(),
          },
        }));
      },
      onTelemetry: (payload) => {
        const prevState = get();
        const realTelemetry: SensorTelemetry = {
          ...payload.sensors,
          door1Open: payload.security.door1Open,
          door2Open: payload.security.door2Open,
          recordedAt: new Date().toISOString(),
        };

        const keepSimulated = prevState.dataSourceMode === 'SIMULATION';
        const triggeredLiveAlerts = keepSimulated
          ? []
          : detectLiveThresholdAlerts(
              prevState.telemetrySource === 'LIVE_MQTT' ? prevState.telemetry : null,
              realTelemetry,
              payload.security.securityArmed
            );

        set((s) => {
          const baseUpdate = {
            lastLiveMqttAt: Date.now(),
            device: {
              ...s.device,
              deviceCode: payload.deviceCode,
              isOnline: true,
              relayState: keepSimulated ? s.device.relayState : payload.relayState,
              securityArmed: keepSimulated ? s.device.securityArmed : payload.security.securityArmed,
              lightOn: payload.light?.on ?? s.device.lightOn,
              lightBrightness: payload.light?.brightness ?? s.device.lightBrightness,
              lightMode: payload.light?.mode ?? s.device.lightMode,
              shadePercent: payload.shadePercent ?? s.device.shadePercent,
              lastSeenAt: realTelemetry.recordedAt,
            },
          };

          if (keepSimulated) {
            return baseUpdate;
          }

          return {
            ...baseUpdate,
            telemetrySource: 'LIVE_MQTT',
            activeSpike: null,
            relayReason: payload.relayState ? 'Đang bật (ESP32 đồng bộ)' : null,
            telemetry: realTelemetry,
            liveHistory: appendHistoryPoint(s.liveHistory, toHistoryPoint(realTelemetry, 'mqtt')),
            ...(triggeredLiveAlerts.length > 0
              ? {
                  ...appendPersistedAlerts(s.recentAlerts, triggeredLiveAlerts, s.unreadAlertCount),
                  toastAlert: triggeredLiveAlerts[0],
                }
              : {}),
          };
        });

        for (const liveAlert of triggeredLiveAlerts) {
          dispatchLocalNotification(payload.deviceCode || prevState.device.deviceCode, liveAlert);
        }

        // Bảo vệ Hysteresis ngay từ Client: nếu đất >= 45% mà Relay vẫn đang bật (không phải báo động cửa), tự gửi lệnh tắt bơm
        const liveIntrusion =
          payload.security.securityArmed &&
          (payload.security.door1Open || payload.security.door2Open);
        if (
          !keepSimulated &&
          realTelemetry.soilMoisture >= 45 &&
          payload.relayState &&
          !liveIntrusion &&
          Date.now() - lastAutoPumpOffSentAt >= 4000
        ) {
          lastAutoPumpOffSentAt = Date.now();
          const targetCode = payload.deviceCode || prevState.device.deviceCode;
          const topics = buildDeviceTopics(targetCode);
          mqttService.publishCommand(
            topics.cmdRelay,
            { relayState: false, manualOverride: false },
            1
          );
          void deviceRepository
            .controlDevice(targetCode, { relayState: false, manualOverride: false })
            .catch(() => {});
        }
      },
      onRelayState: (relayState) => {
        set((s) => {
          if (s.dataSourceMode === 'SIMULATION') {
            return { relayPending: false };
          }
          return {
            relayPending: false,
            relayReason: relayState ? 'Đang bật (ESP32 xác nhận)' : null,
            device: { ...s.device, relayState },
          };
        });
      },
      onSecurityState: (securityArmed) => {
        const currentArmed = get().device.securityArmed;
        set((s) => ({
          armedPending: false,
          device: { ...s.device, securityArmed },
        }));
        if (currentArmed !== securityArmed) {
          void get().fetchAccessLogs(get().device.deviceCode);
        }
      },
      onLightState: (light) => {
        set((s) => {
          if (s.dataSourceMode === 'SIMULATION') {
            return { lightPending: false };
          }
          return {
            lightPending: false,
            device: {
              ...s.device,
              lightOn: light.lightOn,
              lightBrightness: light.brightness,
              lightMode: light.mode,
            },
          };
        });
      },
      onShadeState: (shadePercent) => {
        set((s) => {
          if (s.dataSourceMode === 'SIMULATION') {
            return { shadePending: false };
          }
          return {
            shadePending: false,
            device: { ...s.device, shadePercent },
          };
        });
      },
      onAlert: (alert) => {
        markAlertDispatched(alert.alertType);
        const nowIso = new Date().toISOString();
        const entry: SecurityAlert = {
          alertType: alert.alertType,
          severity: alert.severity,
          message: alert.message,
          createdAt: nowIso,
        };
        set((s) => ({
          ...appendPersistedAlerts(s.recentAlerts, [entry], s.unreadAlertCount),
          toastAlert: entry,
        }));
        void notifyIncomingMqttAlert({
          alertType: alert.alertType,
          severity: alert.severity,
          message: alert.message,
          createdAt: nowIso,
          deviceCode: alert.deviceCode || get().device.deviceCode,
        });
        void get().fetchAccessLogs(get().device.deviceCode);
      },
    });

    mqttService.connect({ wsUrl, username, password, deviceCode });
    await Promise.all([get().refreshLatest(deviceCode), get().fetchRules(deviceCode)]);

    const { dataSourceMode, device, liveHistory, telemetry } = get();
    if (
      dataSourceMode === 'SIMULATION' ||
      (dataSourceMode === 'AUTO' && !device.isOnline)
    ) {
      if (liveHistory.length < 5) {
        const warmup = generateSimulatedWarmupSeries(telemetry, 20);
        set({
          liveHistory: warmup,
          telemetry: warmup[warmup.length - 1],
          telemetrySource: 'SIMULATED',
        });
      } else {
        get().stepSimulation();
      }
    }
  },

  refreshLatest: async (deviceCode: string) => {
    set({ isFetchingLatest: true, apiError: null });
    try {
      const [{ device, telemetry }, dbHistory] = await Promise.all([
        deviceRepository.getLatest(deviceCode),
        deviceRepository.getHistory(deviceCode, 20).catch(() => [] as SensorHistoryPoint[]),
      ]);

      const prevState = get();
      const prevTelemetry = prevState.telemetry;
      const prevKeepSimulated =
        prevState.dataSourceMode === 'SIMULATION' ||
        (prevState.dataSourceMode === 'AUTO' &&
          !device.isOnline &&
          prevState.telemetrySource === 'SIMULATED');

      let snapshotAlert: SecurityAlert | null = null;
      if (
        !prevKeepSimulated &&
        prevState.mqttStatus !== 'CONNECTED' &&
        prevTelemetry &&
        telemetry
      ) {
        if (telemetry.temperature > 38 && prevTelemetry.temperature <= 38) {
          snapshotAlert = {
            alertType: 'HIGH_TEMP',
            severity: 'HIGH',
            message: `Nhiệt độ phòng đạt ${telemetry.temperature.toFixed(1)} °C (> 38 °C)!`,
            createdAt: telemetry.recordedAt,
          };
        } else if (telemetry.gasPpm > 600 && prevTelemetry.gasPpm <= 600) {
          snapshotAlert = {
            alertType: 'GAS_LEAK',
            severity: 'CRITICAL',
            message: `Phát hiện khí Gas / Khói đạt ${telemetry.gasPpm} ppm (> 600 ppm)!`,
            createdAt: telemetry.recordedAt,
          };
        } else if (telemetry.pm25 > 150 && prevTelemetry.pm25 <= 150) {
          snapshotAlert = {
            alertType: 'HIGH_PM25',
            severity: 'HIGH',
            message: `Bụi mịn PM2.5 đạt ${telemetry.pm25} µg/m³ (> 150 µg/m³)!`,
            createdAt: telemetry.recordedAt,
          };
        } else if (telemetry.upsVoltage < 3.3 && prevTelemetry.upsVoltage >= 3.3) {
          snapshotAlert = {
            alertType: 'POWER_LOSS',
            severity: 'CRITICAL',
            message: `Nguồn dự phòng UPS sụt xuống ${telemetry.upsVoltage.toFixed(2)} V (< 3.30 V)!`,
            createdAt: telemetry.recordedAt,
          };
        }
      }

      set((s) => {
        const keepSimulated =
          s.dataSourceMode === 'SIMULATION' ||
          (s.dataSourceMode === 'AUTO' && !device.isOnline && s.telemetrySource === 'SIMULATED');

        const chronologicalDb = [...dbHistory].reverse();
        const nextHistory =
          s.liveHistory.length > 0
            ? s.liveHistory
            : chronologicalDb.length > 0
              ? chronologicalDb
              : telemetry
                ? [toHistoryPoint(telemetry, 'snap')]
                : [];

        return {
          device: keepSimulated
            ? {
                ...device,
                relayState: s.device.relayState,
                securityArmed: s.device.securityArmed,
                lightOn: s.device.lightOn,
                lightBrightness: s.device.lightBrightness,
                lightMode: s.device.lightMode,
                shadePercent: s.device.shadePercent,
              }
            : device,
          telemetry: keepSimulated ? s.telemetry : (telemetry ?? s.telemetry),
          liveHistory: nextHistory,
          telemetrySource: keepSimulated
            ? 'SIMULATED'
            : device.isOnline
              ? 'LIVE_MQTT'
              : 'POSTGRES_SNAPSHOT',
          relayReason: keepSimulated
            ? s.relayReason
            : device.relayState
              ? 'Đang bật (ESP32 / Snapshot)'
              : null,
          ...(snapshotAlert
            ? appendPersistedAlerts(s.recentAlerts, [snapshotAlert], s.unreadAlertCount)
            : {}),
          toastAlert: snapshotAlert ?? s.toastAlert,
          isFetchingLatest: false,
        };
      });

      if (snapshotAlert) {
        dispatchLocalNotification(deviceCode, snapshotAlert);
        void get().fetchAccessLogs(deviceCode);
      }
    } catch (err) {
      set({
        isFetchingLatest: false,
        apiError: extractApiErrorMessage(err),
      });
    }
  },

  setDataSourceMode: (mode) => {
    set((s) => {
      if (mode === 'SIMULATION') {
        const warmup =
          s.telemetrySource !== 'SIMULATED' || s.liveHistory.length < 5
            ? generateSimulatedWarmupSeries(s.telemetry, 20)
            : s.liveHistory;
        return {
          dataSourceMode: mode,
          telemetrySource: 'SIMULATED',
          liveHistory: warmup,
          telemetry: warmup[warmup.length - 1] ?? s.telemetry,
        };
      }

      if (mode === 'LIVE_ONLY') {
        return {
          dataSourceMode: mode,
          activeSpike: null,
          relayReason: null,
          simManualRelayOverride: false,
          telemetrySource: s.device.isOnline ? 'LIVE_MQTT' : 'POSTGRES_SNAPSHOT',
        };
      }

      return { dataSourceMode: mode, activeSpike: null };
    });

    const { autoSpikesEnabled, logFilter } = get();
    void saveStorageJson(UI_PREFS_STORAGE_KEY, {
      dataSourceMode: mode,
      autoSpikesEnabled,
      logFilter,
    });

    if (mode === 'LIVE_ONLY') {
      void get().refreshLatest(get().device.deviceCode);
    }
  },

  setAutoSpikesEnabled: (enabled) => {
    set((s) => ({
      autoSpikesEnabled: enabled,
      activeSpike: enabled ? s.activeSpike : null,
    }));
    const { dataSourceMode, logFilter } = get();
    void saveStorageJson(UI_PREFS_STORAGE_KEY, {
      dataSourceMode,
      autoSpikesEnabled: enabled,
      logFilter,
    });
  },

  stepSimulation: () => {
    const state = get();
    if (state.dataSourceMode === 'LIVE_ONLY') return;

    const liveMqttActive =
      state.device.isOnline && Date.now() - state.lastLiveMqttAt < LIVE_MQTT_HOLD_MS;
    if (state.dataSourceMode === 'AUTO' && liveMqttActive) return;

    // Seed baseline Random Walk curve on first switch from flat snapshot
    if (state.telemetrySource !== 'SIMULATED') {
      const warmup = generateSimulatedWarmupSeries(state.telemetry, 20);
      set({
        liveHistory: warmup,
        telemetry: warmup[warmup.length - 1],
        telemetrySource: 'SIMULATED',
      });
      return;
    }

    const result = advanceSimulationTick({
      currentTelemetry: state.telemetry,
      currentRelay: state.device.relayState,
      activeSpike: state.activeSpike,
      cooldownTicks: state.simCooldownTicks,
      allowAutoSpikes: state.autoSpikesEnabled,
    });

    const intrusionActive =
      (result.telemetry.door1Open || result.telemetry.door2Open) && state.device.securityArmed;
    const wetSoilForceOff = !intrusionActive && result.telemetry.soilMoisture >= 45;
    let simRelayState = intrusionActive
      ? true
      : wetSoilForceOff
        ? false
        : state.simManualRelayOverride
          ? state.device.relayState
          : result.relayState;
    let simRelayReason: string | null = intrusionActive
      ? 'Còi/Đèn báo động xâm nhập (Mô phỏng)'
      : wetSoilForceOff
        ? null
        : state.simManualRelayOverride
          ? state.relayReason || 'Điều khiển thủ công [Mô phỏng]'
        : result.telemetry.soilMoisture < 30 && result.relayState
          ? 'Bơm tưới tự động (Đất < 30%)'
          : result.relayState
            ? state.relayReason
            : null;

    const ruleEval = evaluateLocalSimulationRules({
      telemetry: result.telemetry,
      rules: state.rules,
      relayState: simRelayState,
      relayReason: simRelayReason,
    });

    if (!intrusionActive && !state.simManualRelayOverride) {
      simRelayState = ruleEval.nextRelayState;
      simRelayReason = ruleEval.nextRelayReason;
    }

    const incomingAlerts: SecurityAlert[] = [
      ...(result.newAlert ? [result.newAlert] : []),
      ...ruleEval.alerts,
    ];
    const leadAlert = incomingAlerts[0] ?? null;

    set((s) => ({
      telemetrySource: 'SIMULATED',
      telemetry: result.telemetry,
      activeSpike: result.activeSpike,
      simCooldownTicks: result.cooldownTicks,
      liveHistory: appendHistoryPoint(s.liveHistory, toHistoryPoint(result.telemetry, 'sim')),
      relayReason: simRelayReason,
      device: {
        ...s.device,
        relayState: simRelayState,
      },
      ...appendPersistedAlerts(s.recentAlerts, incomingAlerts, s.unreadAlertCount),
      toastAlert: leadAlert ?? s.toastAlert,
    }));

    if (leadAlert) {
      dispatchLocalNotification(state.device.deviceCode, leadAlert);
    }
  },

  triggerManualSpike: (metric) => {
    const state = get();
    const spike = createSpikeEvent(metric);

    const warmupHistory =
      state.telemetrySource !== 'SIMULATED'
        ? generateSimulatedWarmupSeries(state.telemetry, 20)
        : state.liveHistory;

    const baseTelemetry = warmupHistory[warmupHistory.length - 1] ?? state.telemetry;
    const result = advanceSimulationTick({
      currentTelemetry: baseTelemetry,
      currentRelay: state.device.relayState,
      activeSpike: spike,
      cooldownTicks: 0,
      allowAutoSpikes: false,
    });

    const manualAlert: SecurityAlert = {
      alertType: spike.alertType,
      severity: spike.severity,
      message: spike.message,
      createdAt: new Date().toISOString(),
    };

    set((s) => ({
      dataSourceMode: s.dataSourceMode === 'LIVE_ONLY' ? 'SIMULATION' : s.dataSourceMode,
      telemetrySource: 'SIMULATED',
      telemetry: result.telemetry,
      activeSpike: spike,
      simCooldownTicks: 4,
      liveHistory: appendHistoryPoint(warmupHistory, toHistoryPoint(result.telemetry, 'spike')),
      device: {
        ...s.device,
        relayState: s.simManualRelayOverride ? s.device.relayState : result.relayState,
      },
      ...appendPersistedAlerts(s.recentAlerts, [manualAlert], s.unreadAlertCount),
      toastAlert: manualAlert,
    }));

    void notifyIncomingMqttAlert({
      deviceCode: state.device.deviceCode,
      alertType: manualAlert.alertType,
      severity: manualAlert.severity,
      message: manualAlert.message,
      createdAt: manualAlert.createdAt,
    });
  },

  fetchRules: async (deviceCode: string) => {
    set({ rulesLoading: true, rulesError: null });
    try {
      const rules = await deviceRepository.getRules(deviceCode);
      set({ rules, rulesLoading: false });
    } catch (err) {
      set({
        rulesLoading: false,
        rulesError: extractApiErrorMessage(err),
      });
    }
  },

  addRule: async (deviceCode, payload) => {
    const created = await deviceRepository.createRule(deviceCode, payload);
    delete localRuleCooldowns[created.id];
    const nextRules = [...get().rules, created];
    set({ rules: nextRules });

    const s = get();
    if (s.telemetrySource === 'SIMULATED' && s.telemetry && created.isActive) {
      const evalRes = evaluateLocalSimulationRules({
        telemetry: s.telemetry,
        rules: [created],
        relayState: s.device.relayState,
        relayReason: s.relayReason,
      });
      if (evalRes.alerts[0] || evalRes.nextRelayState !== s.device.relayState) {
        set((prev) => ({
          device: { ...prev.device, relayState: evalRes.nextRelayState },
          relayReason: evalRes.nextRelayReason,
          ...appendPersistedAlerts(prev.recentAlerts, evalRes.alerts, prev.unreadAlertCount),
          toastAlert: evalRes.alerts[0] ?? prev.toastAlert,
        }));
        if (evalRes.alerts[0]) {
          dispatchLocalNotification(s.device.deviceCode, evalRes.alerts[0]);
        }
      }
    }
    return created;
  },

  editRule: async (deviceCode, ruleId, payload) => {
    const updated = await deviceRepository.updateRule(deviceCode, ruleId, payload);
    delete localRuleCooldowns[updated.id];
    set((s) => ({
      rules: s.rules.map((r) => (r.id === ruleId ? updated : r)),
    }));

    const s = get();
    if (s.telemetrySource === 'SIMULATED' && s.telemetry && updated.isActive) {
      const evalRes = evaluateLocalSimulationRules({
        telemetry: s.telemetry,
        rules: [updated],
        relayState: s.device.relayState,
        relayReason: s.relayReason,
      });
      if (evalRes.alerts[0] || evalRes.nextRelayState !== s.device.relayState) {
        set((prev) => ({
          device: { ...prev.device, relayState: evalRes.nextRelayState },
          relayReason: evalRes.nextRelayReason,
          ...appendPersistedAlerts(prev.recentAlerts, evalRes.alerts, prev.unreadAlertCount),
          toastAlert: evalRes.alerts[0] ?? prev.toastAlert,
        }));
        if (evalRes.alerts[0]) {
          dispatchLocalNotification(s.device.deviceCode, evalRes.alerts[0]);
        }
      }
    }
    return updated;
  },

  removeRule: async (deviceCode, ruleId) => {
    await deviceRepository.deleteRule(deviceCode, ruleId);
    delete localRuleCooldowns[ruleId];
    set((s) => ({
      rules: s.rules.filter((r) => r.id !== ruleId),
    }));
  },

  toggleRelay: async (nextState) => {
    const state = get();
    const deviceCode = state.device.deviceCode;
    if (state.telemetrySource === 'SIMULATED' || state.dataSourceMode === 'SIMULATION') {
      set((s) => ({
        device: { ...s.device, relayState: nextState },
        simManualRelayOverride: nextState,
        relayReason: nextState ? 'Điều khiển thủ công [Mô phỏng]' : null,
      }));
      return;
    }

    const topics = buildDeviceTopics(deviceCode);
    set({ relayPending: true, apiError: null });
    mqttService.publishCommand(
      topics.cmdRelay,
      { relayState: nextState, manualOverride: true },
      1
    );
    try {
      const res = await deviceRepository.controlDevice(deviceCode, {
        relayState: nextState,
        manualOverride: true,
      });
      set((s) => ({
        device: { ...s.device, relayState: res.updatedState.relayState },
        relayReason: res.updatedState.relayState ? 'Điều khiển thủ công từ App' : null,
      }));
      void get().fetchAccessLogs(deviceCode);
    } catch (err) {
      set({ apiError: extractApiErrorMessage(err) });
    } finally {
      set({ relayPending: false });
    }
  },

  toggleSecurityArmed: async (nextArmed) => {
    const state = get();
    const deviceCode = state.device.deviceCode;
    if (state.telemetrySource === 'SIMULATED' || state.dataSourceMode === 'SIMULATION') {
      const clearIntrusion =
        !nextArmed && Boolean(state.telemetry?.door1Open || state.telemetry?.door2Open);
      set((s) => ({
        device: {
          ...s.device,
          securityArmed: nextArmed,
          relayState: clearIntrusion ? false : s.device.relayState,
        },
        simManualRelayOverride: clearIntrusion ? false : s.simManualRelayOverride,
        relayReason: clearIntrusion ? null : s.relayReason,
      }));
      return;
    }

    const topics = buildDeviceTopics(deviceCode);
    set({ armedPending: true, apiError: null });
    mqttService.publishCommand(
      topics.cmdSecurity,
      { securityArmed: nextArmed },
      1
    );
    try {
      const res = await deviceRepository.controlDevice(deviceCode, {
        securityArmed: nextArmed,
      });
      set((s) => ({
        device: { ...s.device, securityArmed: res.updatedState.securityArmed },
      }));
      void get().fetchAccessLogs(deviceCode);
    } catch (err) {
      set({ apiError: extractApiErrorMessage(err) });
    } finally {
      set({ armedPending: false });
    }
  },

  updateLight: async ({ lightOn, brightness, mode }) => {
    const state = get();
    const nextLightOn = lightOn ?? state.device.lightOn;
    const nextBrightness = Math.max(
      0,
      Math.min(100, Math.round(brightness ?? state.device.lightBrightness))
    );
    const nextMode = mode ?? state.device.lightMode;

    if (state.telemetrySource === 'SIMULATED' || state.dataSourceMode === 'SIMULATION') {
      set((s) => ({
        activeSceneId: null,
        device: {
          ...s.device,
          lightOn: nextLightOn,
          lightBrightness: nextBrightness,
          lightMode: nextMode,
        },
      }));
      return;
    }

    const deviceCode = state.device.deviceCode;
    const topics = buildDeviceTopics(deviceCode);
    set({ lightPending: true, apiError: null, activeSceneId: null });
    mqttService.publishCommand(
      topics.cmdLight,
      { lightOn: nextLightOn, brightness: nextBrightness, mode: nextMode },
      1
    );

    try {
      const res = await deviceRepository.controlDevice(deviceCode, {
        lightOn: nextLightOn,
        lightBrightness: nextBrightness,
        lightMode: nextMode,
      });
      set((s) => ({
        device: {
          ...s.device,
          lightOn: res.updatedState.light?.on ?? nextLightOn,
          lightBrightness: res.updatedState.light?.brightness ?? nextBrightness,
          lightMode: res.updatedState.light?.mode ?? nextMode,
        },
      }));
      void get().fetchAccessLogs(deviceCode);
    } catch (err) {
      set({ apiError: extractApiErrorMessage(err) });
    } finally {
      set({ lightPending: false });
    }
  },

  updateShade: async (shadePercent) => {
    const state = get();
    const clamped = Math.max(0, Math.min(100, Math.round(shadePercent)));

    if (state.telemetrySource === 'SIMULATED' || state.dataSourceMode === 'SIMULATION') {
      set((s) => ({
        activeSceneId: null,
        device: {
          ...s.device,
          shadePercent: clamped,
        },
      }));
      return;
    }

    const deviceCode = state.device.deviceCode;
    const topics = buildDeviceTopics(deviceCode);
    set({ shadePending: true, apiError: null, activeSceneId: null });
    mqttService.publishCommand(topics.cmdShade, { shadePercent: clamped }, 1);

    try {
      const res = await deviceRepository.controlDevice(deviceCode, {
        shadePercent: clamped,
      });
      set((s) => ({
        device: {
          ...s.device,
          shadePercent: res.updatedState.shadePercent ?? clamped,
        },
      }));
      void get().fetchAccessLogs(deviceCode);
    } catch (err) {
      set({ apiError: extractApiErrorMessage(err) });
    } finally {
      set({ shadePending: false });
    }
  },

  triggerScene: async (sceneId) => {
    const state = get();
    const preset = SCENE_PRESETS[sceneId];

    if (state.telemetrySource === 'SIMULATED' || state.dataSourceMode === 'SIMULATION') {
      set((s) => ({
        activeSceneId: sceneId,
        simManualRelayOverride: preset.relayState,
        relayReason: preset.relayState ? `Kịch bản "${preset.label}" [Mô phỏng]` : null,
        device: {
          ...s.device,
          relayState: preset.relayState,
          securityArmed: preset.securityArmed,
          lightOn: preset.lightOn,
          lightBrightness: preset.lightBrightness,
          lightMode: preset.lightMode,
          shadePercent: preset.shadePercent,
        },
      }));
      return;
    }

    const deviceCode = state.device.deviceCode;
    set({ scenePending: sceneId, apiError: null });
    try {
      const res = await deviceRepository.runScene(deviceCode, sceneId);
      set((s) => ({
        activeSceneId: sceneId,
        relayReason: res.updatedState.relayState ? `Kịch bản "${preset.label}"` : null,
        device: {
          ...s.device,
          relayState: res.updatedState.relayState,
          securityArmed: res.updatedState.securityArmed,
          lightOn: res.updatedState.light.on,
          lightBrightness: res.updatedState.light.brightness,
          lightMode: res.updatedState.light.mode,
          shadePercent: res.updatedState.shadePercent,
        },
      }));
      void get().fetchAccessLogs(deviceCode);
    } catch (err) {
      set({ apiError: extractApiErrorMessage(err) });
    } finally {
      set({ scenePending: null });
    }
  },

  toggleSimulatedDoor: (door) => {
    const state = get();
    const baseTelemetry = state.telemetry ?? createBaselineTelemetry();
    const nextOpen = door === 1 ? !baseTelemetry.door1Open : !baseTelemetry.door2Open;
    const nextTelemetry: SensorTelemetry = {
      ...baseTelemetry,
      door1Open: door === 1 ? nextOpen : baseTelemetry.door1Open,
      door2Open: door === 2 ? nextOpen : baseTelemetry.door2Open,
      recordedAt: new Date().toISOString(),
    };

    const triggeredIntrusion = nextOpen && state.device.securityArmed;
    const intrusionAlert: SecurityAlert | null = triggeredIntrusion
      ? {
          alertType: 'INTRUSION',
          severity: 'CRITICAL',
          message:
            door === 1
              ? '[Mô phỏng] Cửa chính (Hall 1) mở trái phép khi đang bật An ninh!'
              : '[Mô phỏng] Cửa sổ (Hall 2) mở trái phép khi đang bật An ninh!',
          createdAt: nextTelemetry.recordedAt,
        }
      : null;

    set((s) => ({
      dataSourceMode: s.dataSourceMode === 'LIVE_ONLY' ? 'SIMULATION' : s.dataSourceMode,
      telemetrySource: 'SIMULATED',
      telemetry: nextTelemetry,
      device: {
        ...s.device,
        relayState: triggeredIntrusion ? true : s.device.relayState,
      },
      relayReason: triggeredIntrusion
        ? 'Còi/Đèn báo động xâm nhập (Mô phỏng)'
        : s.relayReason,
      ...(intrusionAlert
        ? appendPersistedAlerts(s.recentAlerts, [intrusionAlert], s.unreadAlertCount)
        : {}),
      toastAlert: intrusionAlert ?? s.toastAlert,
    }));

    if (intrusionAlert) {
      dispatchLocalNotification(state.device.deviceCode, intrusionAlert);
    }
  },

  silenceIntrusionAlarm: async () => {
    const state = get();
    if (state.telemetrySource === 'SIMULATED') {
      set((s) => ({
        device: {
          ...s.device,
          relayState: false,
          securityArmed: false,
        },
        simManualRelayOverride: false,
        relayReason: null,
        toastAlert: null,
      }));
      return;
    }

    state.dismissToastAlert();
    if (state.device.relayState) {
      await get().toggleRelay(false);
    }
    if (state.device.securityArmed) {
      await get().toggleSecurityArmed(false);
    }
  },

  fetchAccessLogs: async (deviceCode, limit = 50) => {
    set({ logsLoading: true, logsError: null });
    try {
      const accessLogs = await deviceRepository.getAccessLogs(deviceCode, limit);
      set({ accessLogs, logsLoading: false });
    } catch (err) {
      set({
        logsLoading: false,
        logsError: extractApiErrorMessage(err),
      });
    }
  },

  updateKeypadPin: async (deviceCode, pinCode) => {
    await deviceRepository.updatePin(deviceCode, pinCode);
    await get().fetchAccessLogs(deviceCode);
  },

  pushLiveAlert: (alert) => {
    set((s) => ({
      ...appendPersistedAlerts(s.recentAlerts, [alert], s.unreadAlertCount),
      toastAlert: alert,
    }));
  },

  dismissToastAlert: () => set({ toastAlert: null }),
}));
