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
const LOCAL_RULE_COOLDOWN_MS = 60_000;
const localRuleCooldowns: Record<string, number> = {};

interface PersistedUiPrefs {
  dataSourceMode: DataSourceMode;
  autoSpikesEnabled: boolean;
  logFilter: LogFilter;
}

async function saveUiPrefs(prefs: PersistedUiPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Bỏ qua nếu thiết bị hạn chế lưu trữ cục bộ
  }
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
  accessLogs: AccessLogItem[];
  logsLoading: boolean;
  logsError: string | null;
  prefsHydrated: boolean;
  logFilter: LogFilter;
  relayReason: string | null;
  hydratePrefs: () => Promise<void>;
  setLogFilter: (filter: LogFilter) => void;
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
  accessLogs: [],
  logsLoading: false,
  logsError: null,
  prefsHydrated: false,
  logFilter: 'ALL',
  relayReason: null,

  hydratePrefs: async () => {
    try {
      const raw = await AsyncStorage.getItem(UI_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedUiPrefs>;
        const nextMode: DataSourceMode =
          parsed.dataSourceMode === 'SIMULATION' ||
          parsed.dataSourceMode === 'AUTO' ||
          parsed.dataSourceMode === 'LIVE_ONLY'
            ? parsed.dataSourceMode
            : 'LIVE_ONLY';
        const nextAutoSpikes =
          typeof parsed.autoSpikesEnabled === 'boolean' ? parsed.autoSpikesEnabled : true;
        const nextFilter: LogFilter =
          parsed.logFilter === 'SECURITY' || parsed.logFilter === 'CONTROL'
            ? parsed.logFilter
            : 'ALL';

        set({
          dataSourceMode: nextMode,
          telemetrySource: nextMode === 'SIMULATION' ? 'SIMULATED' : 'POSTGRES_SNAPSHOT',
          autoSpikesEnabled: nextAutoSpikes,
          logFilter: nextFilter,
          prefsHydrated: true,
        });
        return;
      }
    } catch {
      // Dùng mặc định nếu đọc AsyncStorage lỗi
    }
    set({ prefsHydrated: true });
  },

  setLogFilter: (logFilter) => {
    set({ logFilter });
    const { dataSourceMode, autoSpikesEnabled } = get();
    void saveUiPrefs({ dataSourceMode, autoSpikesEnabled, logFilter });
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
        const { dataSourceMode } = get();
        const realTelemetry: SensorTelemetry = {
          ...payload.sensors,
          door1Open: payload.security.door1Open,
          door2Open: payload.security.door2Open,
          recordedAt: new Date().toISOString(),
        };

        set((s) => {
          const keepSimulated = s.dataSourceMode === 'SIMULATION';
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
          };
        });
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
        set((s) => ({
          device: {
            ...s.device,
            lightOn: light.lightOn,
            lightBrightness: light.brightness,
            lightMode: light.mode,
          },
        }));
      },
      onShadeState: (shadePercent) => {
        set((s) => ({ device: { ...s.device, shadePercent } }));
      },
      onAlert: (alert) => {
        const nowIso = new Date().toISOString();
        const entry: SecurityAlert = {
          alertType: alert.alertType,
          severity: alert.severity,
          message: alert.message,
          createdAt: nowIso,
        };
        set((s) => ({
          recentAlerts: [entry, ...s.recentAlerts].slice(0, 20),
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
          isFetchingLatest: false,
        };
      });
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
          telemetrySource: s.device.isOnline ? 'LIVE_MQTT' : 'POSTGRES_SNAPSHOT',
        };
      }

      return { dataSourceMode: mode, activeSpike: null };
    });

    const { autoSpikesEnabled, logFilter } = get();
    void saveUiPrefs({ dataSourceMode: mode, autoSpikesEnabled, logFilter });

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
    void saveUiPrefs({ dataSourceMode, autoSpikesEnabled: enabled, logFilter });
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
    let simRelayState = intrusionActive ? true : result.relayState;
    let simRelayReason: string | null = intrusionActive
      ? 'Còi/Đèn báo động xâm nhập (Mô phỏng)'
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

    if (!intrusionActive) {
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
      recentAlerts:
        incomingAlerts.length > 0
          ? [...incomingAlerts, ...s.recentAlerts].slice(0, 20)
          : s.recentAlerts,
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
        relayState: result.relayState,
      },
      recentAlerts: [manualAlert, ...s.recentAlerts].slice(0, 20),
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
          recentAlerts: evalRes.alerts[0]
            ? [evalRes.alerts[0], ...prev.recentAlerts].slice(0, 20)
            : prev.recentAlerts,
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
          recentAlerts: evalRes.alerts[0]
            ? [evalRes.alerts[0], ...prev.recentAlerts].slice(0, 20)
            : prev.recentAlerts,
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
    if (state.dataSourceMode === 'SIMULATION') {
      set((s) => ({
        device: { ...s.device, relayState: nextState },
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
    if (state.dataSourceMode === 'SIMULATION') {
      set((s) => ({
        device: {
          ...s.device,
          securityArmed: nextArmed,
          relayState: !nextArmed && (s.telemetry?.door1Open || s.telemetry?.door2Open)
            ? false
            : s.device.relayState,
        },
        relayReason:
          !nextArmed && (state.telemetry?.door1Open || state.telemetry?.door2Open)
            ? null
            : s.relayReason,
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
      recentAlerts: intrusionAlert
        ? [intrusionAlert, ...s.recentAlerts].slice(0, 20)
        : s.recentAlerts,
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
      recentAlerts: [alert, ...s.recentAlerts].slice(0, 20),
      toastAlert: alert,
    }));
  },

  dismissToastAlert: () => set({ toastAlert: null }),
}));
