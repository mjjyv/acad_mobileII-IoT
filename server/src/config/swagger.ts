export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'SmartHome IoT Cloud API',
    version: '1.0.0',
    description:
      'RESTful API bổ trợ cho EMQX Cloud Serverless (MQTTS :8883 / WSS :8084), lưu trữ Supabase PostgreSQL và Push Notification (Upstash BullMQ + FCM).',
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check & MQTT Broker status (UptimeRobot ping)',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/api/v1/auth/login': {
      post: {
        summary: 'Đăng nhập lấy JWT & cấu hình MQTT WSS',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'admin@smarthome.local' },
                  password: { type: 'string', example: 'Admin123!' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'JWT & MQTT connection metadata' } },
      },
    },
    '/api/v1/devices/{code}/latest': {
      get: {
        summary: 'Lấy snapshot cảm biến mới nhất (Redis Cache / PostgreSQL)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } }],
        responses: { '200': { description: 'Latest device telemetry & state' } },
      },
    },
    '/api/v1/sensors/history': {
      get: {
        summary: 'Truy vấn lịch sử cảm biến vẽ biểu đồ',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'deviceCode', in: 'query', schema: { type: 'string', example: 'ESP32_SH_01' } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 100 } },
        ],
        responses: { '200': { description: 'Sensor history list' } },
      },
    },
    '/api/v1/devices/{code}/access-logs': {
      get: {
        summary: 'Lấy nhật ký ra vào & cảnh báo an ninh',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
        ],
        responses: { '200': { description: 'Access log items' } },
      },
    },
    '/api/v1/devices/{code}/control': {
      post: {
        summary: 'Điều khiển Relay, An ninh, Đèn RGB (Dimming/Màu) & Rèm Servo (MQTT QoS 1)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  relayState: { type: 'boolean', example: true },
                  manualOverride: { type: 'boolean', example: true },
                  securityArmed: { type: 'boolean', example: true },
                  lightOn: { type: 'boolean', example: true },
                  lightBrightness: { type: 'integer', minimum: 0, maximum: 100, example: 80 },
                  lightMode: { type: 'string', enum: ['WARM', 'NEUTRAL', 'COOL'], example: 'WARM' },
                  shadePercent: { type: 'integer', minimum: 0, maximum: 100, example: 100 },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Command published' } },
      },
    },
    '/api/v1/devices/{code}/rules': {
      get: {
        summary: 'Danh sách luật tự động hóa',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } }],
        responses: { '200': { description: 'Automation rules' } },
      },
      post: {
        summary: 'Tạo luật tự động hóa mới',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['metric', 'operator', 'thresholdValue', 'actionType'],
                properties: {
                  metric: {
                    type: 'string',
                    enum: ['pm25', 'soil_moisture', 'temperature', 'ups_voltage', 'gas_ppm'],
                  },
                  operator: { type: 'string', enum: ['GT', 'LT', 'EQ'] },
                  thresholdValue: { type: 'number', example: 150 },
                  actionType: { type: 'string', enum: ['RELAY_ON', 'RELAY_OFF', 'PUSH_ALERT'] },
                  isActive: { type: 'boolean', default: true },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Rule created' } },
      },
    },
    '/api/v1/devices/{code}/scenes/{sceneId}': {
      post: {
        summary: 'Kích hoạt kịch bản sống Smart Scene (HOME | AWAY | NIGHT)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } },
          {
            name: 'sceneId',
            in: 'path',
            required: true,
            schema: { type: 'string', enum: ['HOME', 'AWAY', 'NIGHT'], example: 'HOME' },
          },
        ],
        responses: { '200': { description: 'Scene executed' } },
      },
    },
    '/api/v1/devices/{code}/rules/{ruleId}': {
      put: {
        summary: 'Cập nhật luật tự động hóa',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } },
          { name: 'ruleId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Rule updated' } },
      },
      delete: {
        summary: 'Xóa luật tự động hóa',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } },
          { name: 'ruleId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Rule deleted' } },
      },
    },
    '/api/v1/devices/{code}/pin': {
      put: {
        summary: 'Đổi mã PIN 4 chữ số cho Keypad 3x4',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'ESP32_SH_01' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['pinCode'],
                properties: { pinCode: { type: 'string', pattern: '^\\d{4}$', example: '2580' } },
              },
            },
          },
        },
        responses: { '200': { description: 'PIN updated' } },
      },
    },
    '/api/v1/notifications/token': {
      post: {
        summary: 'Đăng ký / làm mới FCM Device Token',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token'],
                properties: {
                  token: { type: 'string' },
                  platform: { type: 'string', enum: ['ANDROID', 'IOS'], default: 'ANDROID' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Token registered' } },
      },
      delete: {
        summary: 'Vô hiệu hóa FCM Device Token khi đăng xuất',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token'],
                properties: { token: { type: 'string' } },
              },
            },
          },
        },
        responses: { '200': { description: 'Token deactivated' } },
      },
    },
  },
};
