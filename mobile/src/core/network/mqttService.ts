import { Client, Message } from 'paho-mqtt';
import type { z } from 'zod';
import { buildDeviceTopics } from '../config/env';
import {
  mqttAlertSchema,
  mqttLightStateSchema,
  mqttRelayStateSchema,
  mqttSecurityStateSchema,
  mqttShadeStateSchema,
  mqttTelemetrySchema,
} from '../utils/validators';

export type MqttConnectionStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING';

export type TelemetryPayload = z.infer<typeof mqttTelemetrySchema>;
export type AlertPayload = z.infer<typeof mqttAlertSchema>;
export type LightStatePayload = z.infer<typeof mqttLightStateSchema>;

export interface MqttConnectParams {
  wsUrl: string;
  username: string;
  password: string;
  deviceCode: string;
}

export interface MqttListeners {
  onStatusChange?: (status: MqttConnectionStatus, errorMessage?: string) => void;
  onDeviceLwt?: (isOnline: boolean) => void;
  onTelemetry?: (data: TelemetryPayload) => void;
  onRelayState?: (relayState: boolean) => void;
  onSecurityState?: (securityArmed: boolean) => void;
  onLightState?: (light: LightStatePayload) => void;
  onShadeState?: (shadePercent: number) => void;
  onAlert?: (alert: AlertPayload) => void;
}

function parseWsEndpoint(wsUrl: string) {
  const parsed = new URL(wsUrl);
  const useSSL = parsed.protocol === 'wss:';
  const port = parsed.port ? Number(parsed.port) : useSSL ? 8084 : 8083;
  const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/mqtt';
  return {
    host: parsed.hostname,
    port,
    path,
    useSSL,
  };
}

class MqttService {
  private client: Client | null = null;
  private status: MqttConnectionStatus = 'DISCONNECTED';
  private listeners: MqttListeners = {};
  private lastParams: MqttConnectParams | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private manualDisconnect = false;

  setListeners(listeners: MqttListeners) {
    this.listeners = listeners;
  }

  getStatus(): MqttConnectionStatus {
    return this.status;
  }

  private setStatus(status: MqttConnectionStatus, errorMessage?: string) {
    this.status = status;
    this.listeners.onStatusChange?.(status, errorMessage);
  }

  connect(params: MqttConnectParams) {
    this.clearReconnectTimer();
    this.manualDisconnect = false;

    const cleanParams: MqttConnectParams = {
      wsUrl: params.wsUrl.trim(),
      username: params.username.trim(),
      password: params.password.trim(),
      deviceCode: params.deviceCode.trim(),
    };
    this.lastParams = cleanParams;

    if (!cleanParams.password) {
      this.reconnectAttempt = 0;
      this.setStatus(
        'DISCONNECTED',
        `Chưa nhập mật khẩu MQTT (${cleanParams.username}). Vào tab Cài đặt để nhập.`
      );
      return;
    }

    this.disconnectInternal();

    try {
      const endpoint = parseWsEndpoint(cleanParams.wsUrl);
      const clientId = `rn_${cleanParams.username}_${Math.random().toString(16).slice(2, 8)}`;
      const client = new Client(endpoint.host, endpoint.port, endpoint.path, clientId);
      this.client = client;

      client.onConnectionLost = (responseObject) => {
        if (this.manualDisconnect) {
          this.setStatus('DISCONNECTED');
          return;
        }
        const reason = responseObject?.errorMessage || 'Mất kết nối Broker';
        this.scheduleReconnect(reason);
      };

      client.onMessageArrived = (message: Message) => {
        this.handleIncomingMessage(
          message.destinationName,
          message.payloadString,
          cleanParams.deviceCode
        );
      };

      this.setStatus(this.reconnectAttempt > 0 ? 'RECONNECTING' : 'CONNECTING');

      client.connect({
        useSSL: endpoint.useSSL,
        userName: cleanParams.username,
        password: cleanParams.password,
        mqttVersion: 4,
        cleanSession: true,
        keepAliveInterval: 30,
        timeout: 15,
        onSuccess: () => {
          this.reconnectAttempt = 0;
          this.setStatus('CONNECTED');
          const topics = buildDeviceTopics(cleanParams.deviceCode);
          client.subscribe(topics.wildcard, { qos: 1 });
        },
        onFailure: (err) => {
          const msg = err?.errorMessage || 'Kết nối EMQX WSS thất bại';
          const isAuthFailure =
            /return code:\s*[45]\b/i.test(msg) ||
            /bad user name or password/i.test(msg) ||
            /not authorized/i.test(msg);

          if (isAuthFailure) {
            this.reconnectAttempt = 0;
            this.setStatus(
              'DISCONNECTED',
              `Sai Username hoặc Password MQTT (${cleanParams.username}). Hãy kiểm tra lại trong tab Cài đặt.`
            );
            return;
          }

          this.scheduleReconnect(msg);
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi cấu hình MQTT WSS URL';
      this.setStatus('DISCONNECTED', msg);
    }
  }

  private scheduleReconnect(reason: string) {
    if (this.manualDisconnect || !this.lastParams) return;
    this.reconnectAttempt += 1;
    const delayMs = Math.min(30000, 1000 * Math.pow(2, Math.min(this.reconnectAttempt - 1, 5)));
    this.setStatus('RECONNECTING', `${reason} — thử lại sau ${Math.round(delayMs / 1000)}s`);
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (this.lastParams && !this.manualDisconnect) {
        this.connect(this.lastParams);
      }
    }, delayMs);
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private disconnectInternal() {
    if (this.client) {
      try {
        if (this.client.isConnected()) {
          this.client.disconnect();
        }
      } catch {
        // Bỏ qua lỗi ngắt kết nối cũ
      }
      this.client = null;
    }
  }

  disconnect() {
    this.manualDisconnect = true;
    this.reconnectAttempt = 0;
    this.clearReconnectTimer();
    this.disconnectInternal();
    this.setStatus('DISCONNECTED');
  }

  publishCommand(topic: string, payload: Record<string, unknown>, qos: 0 | 1 = 1): boolean {
    if (!this.client || !this.client.isConnected()) {
      return false;
    }
    try {
      const msg = new Message(JSON.stringify(payload));
      msg.destinationName = topic;
      msg.qos = qos;
      msg.retained = false;
      this.client.send(msg);
      return true;
    } catch {
      return false;
    }
  }

  private handleIncomingMessage(topic: string, rawPayload: string, deviceCode: string) {
    const topics = buildDeviceTopics(deviceCode);

    if (topic === topics.status) {
      const normalized = rawPayload.trim().toLowerCase();
      if (normalized === 'online') {
        this.listeners.onDeviceLwt?.(true);
      } else if (normalized === 'offline') {
        this.listeners.onDeviceLwt?.(false);
      }
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawPayload);
    } catch {
      return;
    }

    if (topic === topics.telemetry) {
      const result = mqttTelemetrySchema.safeParse(parsedJson);
      if (result.success) {
        this.listeners.onDeviceLwt?.(true);
        this.listeners.onTelemetry?.(result.data);
      }
      return;
    }

    if (topic === topics.stateRelay) {
      const result = mqttRelayStateSchema.safeParse(parsedJson);
      if (result.success) {
        this.listeners.onRelayState?.(result.data.relayState);
      }
      return;
    }

    if (topic === topics.stateSecurity) {
      const result = mqttSecurityStateSchema.safeParse(parsedJson);
      if (result.success) {
        this.listeners.onSecurityState?.(result.data.securityArmed);
      }
      return;
    }

    if (topic === topics.stateLight) {
      const result = mqttLightStateSchema.safeParse(parsedJson);
      if (result.success) {
        this.listeners.onLightState?.(result.data);
      }
      return;
    }

    if (topic === topics.stateShade) {
      const result = mqttShadeStateSchema.safeParse(parsedJson);
      if (result.success) {
        this.listeners.onShadeState?.(result.data.shadePercent);
      }
      return;
    }

    if (topic === topics.alerts) {
      const result = mqttAlertSchema.safeParse(parsedJson);
      if (result.success) {
        this.listeners.onAlert?.(result.data);
      }
    }
  }
}

export const mqttService = new MqttService();
