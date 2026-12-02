[← Chương trước](./03-broker-backend-api.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./05-uml-react-native-arch.md)

# CHƯƠNG 4: HỆ THỐNG CẢNH BÁO THỜI GIAN THỰC – PUSH NOTIFICATION

## 4.1. Kiến trúc phân tầng qua Cloud Push Gateway (FCM / APNs)

Khi ứng dụng **React Native** thu nhỏ (*Background*) hoặc tắt hoàn toàn khỏi RAM (*Terminated/Killed*), hệ điều hành di động (Android Doze Mode / iOS Jetsam) sẽ tạm dừng kết nối WebSocket MQTT của ứng dụng. Để đảm bảo cảnh báo an ninh khẩn cấp (`INTRUSION`, sai PIN 3 lần, mất điện UPS, bụi PM2.5 vượt ngưỡng) đến được người dùng tức thì ở mọi trạng thái, hệ thống sử dụng kiến trúc lai qua **Cloud Push Gateway (FCM / APNs)**:

```mermaid
flowchart LR
    subgraph Backend["Backend Service (Render + Upstash Redis/BullMQ)"]
        Sub["MQTT Subscriber (MQTTS :8883)"]
        Rule["Rule Engine"]
        Queue["BullMQ on Upstash Redis (rediss://)"]
        Worker["Push Dispatcher Worker"]
        Sub --> Rule --> Queue --> Worker
    end

    subgraph Gateways["Cloud Push Gateways"]
        FCM["Google FCM v1 API\n(HTTPS + OAuth 2.0)"]
        APNs["Apple APNs Gateway\n(HTTP/2 + .p8 JWT)"]
    end

    subgraph Mobile["React Native Device"]
        OSDaemon["OS Persistent Daemon\n(Google Play Services / apsd)"]
        Tray["Notification Tray / Lockscreen"]
        RN["React Native App\n(@react-native-firebase/messaging + Notifee)"]
        OSDaemon -->|"Vẽ tự động khi Background / Killed"| Tray
        OSDaemon <-->|"Native Bridge / JSI"| RN
    end

    Worker -->|"Android Tokens"| FCM
    Worker -->|"iOS Tokens"| APNs
    FCM -->|"Persistent TLS Socket"| OSDaemon
    APNs -->|"Persistent TLS Socket"| OSDaemon
```

> [!IMPORTANT] **Lưu ý vận hành gói Free của Render:** Render Free Web Service sẽ tự ngủ đông (*spin-down*) sau 15 phút không có truy cập HTTP, làm gián đoạn kết nối `MQTT Subscriber` và `BullMQ Push Worker`. Cần cấu hình dịch vụ ping định kỳ (như **UptimeRobot** hoặc Cron-job) gọi `GET https://smarthome-api.onrender.com/health` mỗi **10 phút** để giữ dịch vụ luôn thức 24/7 trong giai đoạn vận hành và bảo vệ đồ án.

### Đặc tả Hybrid JSON Payload (gửi qua `firebase-admin`)

```json
{
  "token": "fcm_device_token_example_react_native",
  "notification": {
    "title": "[CẢNH BÁO AN NINH] Phát hiện mở cửa trái phép!",
    "body": "Cửa chính (Hall 1) vừa mở khi hệ thống đang bật chế độ bảo vệ."
  },
  "data": {
    "alertType": "INTRUSION",
    "deviceCode": "ESP32_SH_01",
    "screen": "AlertDetail",
    "alertId": "9042",
    "timestamp": "1796110925"
  },
  "android": {
    "priority": "high",
    "notification": {
      "channelId": "safety_critical",
      "sound": "default"
    }
  },
  "apns": {
    "headers": { "apns-priority": "10" },
    "payload": { "aps": { "sound": "default", "badge": 1 } }
  }
}
```

---

## 4.2. Cơ chế hàng đợi & Xử lý bất đồng bộ (BullMQ & Upstash Redis)

1. **Job Enqueue (`< 2ms`):** Khi MQTT Subscriber nhận bản tin `smarthome/+/alerts` hoặc Rule Engine (`RULE_TRIGGERED`) phát hiện vi phạm ngưỡng (lưu thêm `ACCESS_LOGS` và phát trực tiếp qua `.../alerts`), Server đẩy Job vào hàng đợi `push-notifications` trên **Upstash Redis (`rediss://`)** hỗ trợ đồng thời **Firebase FCM/APNs** (`Native Dev Build`) và **Expo Push Service** (`exp.host`) trên 2 kênh **`safety_critical`** / **`rule_warning`**.
2. **Batch Chunking:** Worker trích xuất các token `is_active = true`, chia lô tối đa **500 tokens/request** (`sendEachForMulticast`).
3. **Exponential Backoff Retry:** Nếu Gateway trả về lỗi tạm thời (`503` / `429`), BullMQ tự động thử lại theo chu kỳ tăng dần $2\text{s} \rightarrow 4\text{s} \rightarrow 8\text{s}$.

---

## 4.3. Quản trị vòng đời Device Token

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Unregistered: Cài đặt React Native App
    Unregistered --> Active: Xin quyền OK & POST /notifications/token
    state Active {
        [*] --> Valid
        Valid --> Refreshed: messaging().onTokenRefresh()
        Refreshed --> Valid: Cập nhật Token mới lên Server
    }
    Active --> Inactive: Người dùng Đăng xuất (is_active = false)
    Active --> Pruned: Gateway báo UNREGISTERED (404/410)
    Inactive --> [*]
    Pruned --> [*]
```

---

## 4.4. Xử lý phân nhánh 3 trạng thái trên React Native (`messaging` + `notifee`)

```mermaid
sequenceDiagram
    autonumber
    participant OSDaemon as OS Persistent Daemon
    participant Tray as System Notification Tray
    participant RN as React Native (JS/Native Thread)
    participant Nav as React Navigation

    OSDaemon->>Tray: Nhận gói tin cảnh báo từ FCM / APNs

    alt Trạng thái 1: Foreground (App đang mở)
        Note over Tray: OS không tự vẽ banner khi App ở Foreground
        OSDaemon->>RN: Kích hoạt messaging().onMessage(remoteMessage)
        RN->>RN: Gọi notifee.displayNotification() với AndroidImportance.HIGH
        RN-->>RN: Hiển thị Heads-up Banner ngay trên màn hình
    else Trạng thái 2: Background (App thu nhỏ)
        Tray-->>Tray: OS tự vẽ thông báo & chạy setBackgroundMessageHandler
        Tray->>RN: Người dùng chạm thông báo
        RN->>RN: Kích hoạt messaging().onNotificationOpenedApp(msg)
        RN->>Nav: navigationRef.navigate(msg.data.screen, params)
    else Trạng thái 3: Terminated / Killed (App tắt hoàn toàn)
        Tray-->>Tray: OS tự vẽ thông báo lên màn hình khóa
        Tray->>RN: Người dùng chạm thông báo -> OS Cold Start App
        RN->>RN: Gọi messaging().getInitialNotification() sau khi Nav sẵn sàng
        RN->>Nav: Điều hướng thẳng tới màn hình AlertDetail
    end
```

> [!IMPORTANT] **Quy tắc bắt buộc với React Native Background Handler:** Phải đăng ký `messaging().setBackgroundMessageHandler(async remoteMessage => { ... })` ở **top-level trong `index.js`** (trước `AppRegistry.registerComponent`) để đảm bảo xử lý nền hoạt động ngay cả khi ứng dụng chưa mount cây giao diện React.

---

[← Chương trước](./03-broker-backend-api.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./05-uml-react-native-arch.md)
