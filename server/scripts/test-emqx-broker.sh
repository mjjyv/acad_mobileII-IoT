#!/usr/bin/env bash
# ==============================================================================
# Kịch bản kiểm thử EMQX Cloud Serverless (Bài Lab 2: B2, B3, B4)
# Kiểm chứng: TLS :8883, Auth, QoS 1, Retain Flag, ACL (MQTT v5 Reason Code), Đa Client
# ==============================================================================
set -u

HOST="${MQTT_HOST:-yfdc22a2.ala.asia-southeast1.emqxsl.com}"
PORT="${MQTT_PORT:-8883}"
CAPATH="/etc/ssl/certs"
DEVICE_CODE="${DEFAULT_DEVICE_CODE:-ESP32_SH_01}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="${SCRIPT_DIR}/../mosquitto/log"
mkdir -p "${LOG_DIR}"
LOG_FILE="${LOG_DIR}/broker-verification-$(date +%Y%m%d-%H%M%S).log"

echo "=== EMQX CLOUD SERVERLESS VERIFICATION ===" | tee "${LOG_FILE}"
echo "Host: ${HOST}:${PORT} | Device: ${DEVICE_CODE}" | tee -a "${LOG_FILE}"
echo "Log output: ${LOG_FILE}" | tee -a "${LOG_FILE}"
echo "" | tee -a "${LOG_FILE}"

# Nhập mật khẩu an toàn (không lưu vào file script hay Git)
if [[ -z "${PASS_ESP32:-}" ]]; then
  read -r -s -p "Nhập mật khẩu user [esp32_sh_01]: " PASS_ESP32
  echo ""
fi
if [[ -z "${PASS_HOMEOWNER:-}" ]]; then
  read -r -s -p "Nhập mật khẩu user [homeowner_01]: " PASS_HOMEOWNER
  echo ""
fi
if [[ -z "${PASS_BACKEND:-}" ]]; then
  read -r -s -p "Nhập mật khẩu user [backend_service]: " PASS_BACKEND
  echo ""
fi

run_logged() {
  local title="$1"
  shift
  echo "----------------------------------------------------------------" | tee -a "${LOG_FILE}"
  echo "[TEST] ${title}" | tee -a "${LOG_FILE}"
  "$@" 2>&1 | tee -a "${LOG_FILE}" || true
  echo "" | tee -a "${LOG_FILE}"
}

# 1. Kiểm thử từ chối kết nối ẩn danh (Authentication)
run_logged "1. Anonymous Connection Rejection (Expect: bad user name or password)" \
  mosquitto_sub -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -t "smarthome/${DEVICE_CODE}/status" -W 3 -d

# 2. Kiểm thử cờ Retain & QoS 1 (homeowner_01 đọc trạng thái status)
run_logged "2. Retain Flag Check on /status (homeowner_01)" \
  mosquitto_sub -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -u "homeowner_01" -P "${PASS_HOMEOWNER}" \
  -t "smarthome/${DEVICE_CODE}/status" -q 1 -C 1 -W 5 -v

# 3. Kiểm thử phân quyền ACL (B3 / TC-05): homeowner_01 cố Publish vào /telemetry (Expect: Not authorized / rc=135 ở MQTTv5)
run_logged "3. ACL Deny Check: homeowner_01 publish to /telemetry (Expect: Not authorized)" \
  mosquitto_pub -V mqttv5 -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -u "homeowner_01" -P "${PASS_HOMEOWNER}" \
  -t "smarthome/${DEVICE_CODE}/telemetry" -m '{"tampered":true}' -q 1 -d

# 4. Kiểm thử Publish hợp lệ (homeowner_01 gửi lệnh vào /cmd/relay với QoS 1)
run_logged "4. Valid Publish QoS 1: homeowner_01 -> /cmd/relay" \
  mosquitto_pub -V mqttv5 -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -u "homeowner_01" -P "${PASS_HOMEOWNER}" \
  -t "smarthome/${DEVICE_CODE}/cmd/relay" -m '{"relayState":false,"manualOverride":false}' -q 1 -d

# 5. Kiểm thử nhiều Client kết nối đồng thời (homeowner_01 + backend_service cùng Subscribe /state/relay)
echo "----------------------------------------------------------------" | tee -a "${LOG_FILE}"
echo "[TEST] 5. Multi-Client Concurrent Subscribe (homeowner_01 & backend_service)" | tee -a "${LOG_FILE}"
mosquitto_sub -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -u "homeowner_01" -P "${PASS_HOMEOWNER}" \
  -t "smarthome/${DEVICE_CODE}/state/relay" -q 1 -C 1 -W 6 -v \
  | sed 's/^/[Client homeowner_01] /' >> "${LOG_FILE}" 2>&1 &
PID1=$!

mosquitto_sub -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -u "backend_service" -P "${PASS_BACKEND}" \
  -t "smarthome/${DEVICE_CODE}/state/relay" -q 1 -C 1 -W 6 -v \
  | sed 's/^/[Client backend_service] /' >> "${LOG_FILE}" 2>&1 &
PID2=$!

sleep 2
mosquitto_pub -V mqttv5 -h "${HOST}" -p "${PORT}" --capath "${CAPATH}" \
  -u "esp32_sh_01" -P "${PASS_ESP32}" \
  -t "smarthome/${DEVICE_CODE}/state/relay" -m '{"relayState":false}' -q 1 -r >> "${LOG_FILE}" 2>&1 || true

wait "${PID1}" "${PID2}" 2>/dev/null || true
tail -n 5 "${LOG_FILE}"
echo "----------------------------------------------------------------" | tee -a "${LOG_FILE}"
echo "HOÀN TẤT KIỂM THỬ. Xem toàn bộ log tại: ${LOG_FILE}"
