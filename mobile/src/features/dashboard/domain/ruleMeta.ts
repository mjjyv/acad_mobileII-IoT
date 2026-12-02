import type { AutomationRule, RuleMetric } from './entities';

export interface RuleMetricMeta {
  key: RuleMetric;
  label: string;
  unit: string;
  defaultThreshold: string;
  defaultOperator: 'GT' | 'LT';
  rangeHint: string;
}

export const RULE_METRIC_OPTIONS: RuleMetricMeta[] = [
  {
    key: 'gas_ppm',
    label: 'Khí Gas / Khói (MQ2)',
    unit: 'ppm',
    defaultThreshold: '600',
    defaultOperator: 'GT',
    rangeHint: '0–1000 ppm (ngưỡng an toàn 600)',
  },
  {
    key: 'pm25',
    label: 'Bụi mịn PM2.5',
    unit: 'µg/m³',
    defaultThreshold: '150',
    defaultOperator: 'GT',
    rangeHint: '0–500 µg/m³ (ngưỡng an toàn 150)',
  },
  {
    key: 'soil_moisture',
    label: 'Độ ẩm đất',
    unit: '%',
    defaultThreshold: '30',
    defaultOperator: 'LT',
    rangeHint: '0–100 % (tự tưới < 30%)',
  },
  {
    key: 'temperature',
    label: 'Nhiệt độ phòng',
    unit: '°C',
    defaultThreshold: '38',
    defaultOperator: 'GT',
    rangeHint: '-20–80 °C (ngưỡng nóng > 38)',
  },
  {
    key: 'ups_voltage',
    label: 'Nguồn dự phòng UPS',
    unit: 'V',
    defaultThreshold: '3.3',
    defaultOperator: 'LT',
    rangeHint: '0–24 V (pin yếu < 3.30 V)',
  },
];

export const RULE_OPERATOR_OPTIONS: { key: 'GT' | 'LT'; symbol: string; label: string }[] = [
  { key: 'GT', symbol: '>', label: 'Lớn hơn (>)' },
  { key: 'LT', symbol: '<', label: 'Nhỏ hơn (<)' },
];

export const RULE_ACTION_OPTIONS: { key: AutomationRule['actionType']; label: string }[] = [
  { key: 'PUSH_ALERT', label: 'Gửi Push cảnh báo' },
  { key: 'RELAY_ON', label: 'Bật Relay tải' },
  { key: 'RELAY_OFF', label: 'Tắt Relay tải' },
];

export function getRuleMetricMeta(metric: RuleMetric): RuleMetricMeta {
  return RULE_METRIC_OPTIONS.find((item) => item.key === metric) ?? RULE_METRIC_OPTIONS[0];
}

export function formatOperatorSymbol(operator: AutomationRule['operator']): string {
  if (operator === 'GT') return '>';
  if (operator === 'LT') return '<';
  return '=';
}

export function formatRuleAction(actionType: AutomationRule['actionType']): string {
  if (actionType === 'RELAY_ON') return 'Bật Relay tải';
  if (actionType === 'RELAY_OFF') return 'Tắt Relay tải';
  return 'Gửi Push cảnh báo';
}

export function formatRuleSummary(rule: AutomationRule): string {
  const meta = getRuleMetricMeta(rule.metric);
  return `${meta.label} ${formatOperatorSymbol(rule.operator)} ${rule.thresholdValue} ${meta.unit} → ${formatRuleAction(rule.actionType)}`;
}
