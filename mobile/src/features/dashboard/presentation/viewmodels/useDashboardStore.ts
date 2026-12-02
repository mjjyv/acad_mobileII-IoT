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
import {
  type ActiveSpike,
  advanceSimulationTick,
  createSpikeEvent,
  generateSimulatedWarmupSeries,
} from '../../domain/sensorSimulator';

export type DataSourceMode = 'AUTO' | 'SIMULATION' | 'LIVE_ONLY';
export type TelemetrySourceKind = 'SIMULATED' | 'LIVE_MQTT' | 'POSTGRES_SNAPSHOT';

const MAX_TREND_POINTS = 30;
const LIVE_MQTT_HOLD_MS = 15000;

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
          const baseUpdate = {
            lastLiveMqttAt: Date.now(),
            device: {
              ...s.device,
              deviceCode: payload.deviceCode,
              isOnline: true,
              relayState: payload.relayState,
              securityArmed: payload.security.securityArmed,
              lightOn: payload.light?.on ?? s.device.lightOn,
              lightBrightness: payload.light?.brightness ?? s.device.lightBrightness,
              lightMode: payload.light?.mode ?? s.device.lightMode,
              shadePercent: payload.shadePercent ?? s.device.shadePercent,
              lastSeenAt: realTelemetry.recordedAt,
            },
          };

          if (dataSourceMode === 'SIMULATION') {
            return baseUpdate;
          }

          return {
            ...baseUpdate,
            telemetrySource: 'LIVE_MQTT',
            activeSpike: null,
            telemetry: realTelemetry,
            liveHistory: appendHistoryPoint(s.liveHistory, toHistoryPoint(realTelemetry, 'mqtt')),
          };
        });
      },
      onRelayState: (relayState) => {
        set((s) => ({
          relayPending: false,
          device: { ...s.device, relayState },
        }));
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
          device,
          telemetry: keepSimulated ? s.telemetry : (telemetry ?? s.telemetry),
          liveHistory: nextHistory,
          telemetrySource: keepSimulated
            ? 'SIMULATED'
            : device.isOnline
              ? 'LIVE_MQTT'
              : 'POSTGRES_SNAPSHOT',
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
          telemetrySource: s.device.isOnline ? 'LIVE_MQTT' : 'POSTGRES_SNAPSHOT',
        };
      }

      return { dataSourceMode: mode, activeSpike: null };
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

    set((s) => ({
      telemetrySource: 'SIMULATED',
      telemetry: result.telemetry,
      activeSpike: result.activeSpike,
      simCooldownTicks: result.cooldownTicks,
      liveHistory: appendHistoryPoint(s.liveHistory, toHistoryPoint(result.telemetry, 'sim')),
      device: {
        ...s.device,
        relayState: result.relayState,
      },
      recentAlerts: result.newAlert
        ? [result.newAlert, ...s.recentAlerts].slice(0, 20)
        : s.recentAlerts,
      toastAlert: result.newAlert ?? s.toastAlert,
    }));

    if (result.newAlert) {
      void notifyIncomingMqttAlert({
        deviceCode: state.device.deviceCode,
        alertType: result.newAlert.alertType,
        severity: result.newAlert.severity,
        message: result.newAlert.message,
        createdAt: result.newAlert.createdAt,
      });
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
    set((s) => ({ rules: [...s.rules, created] }));
    return created;
  },

  editRule: async (deviceCode, ruleId, payload) => {
    const updated = await deviceRepository.updateRule(deviceCode, ruleId, payload);
    set((s) => ({
      rules: s.rules.map((r) => (r.id === ruleId ? updated : r)),
    }));
    return updated;
  },

  removeRule: async (deviceCode, ruleId) => {
    await deviceRepository.deleteRule(deviceCode, ruleId);
    set((s) => ({
      rules: s.rules.filter((r) => r.id !== ruleId),
    }));
  },

  toggleRelay: async (nextState) => {
    const deviceCode = get().device.deviceCode;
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
      }));
      void get().fetchAccessLogs(deviceCode);
    } catch (err) {
      set({ apiError: extractApiErrorMessage(err) });
    } finally {
      set({ relayPending: false });
    }
  },

  toggleSecurityArmed: async (nextArmed) => {
    const deviceCode = get().device.deviceCode;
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
