import { Router } from 'express';
import { mqttService } from '../services/mqtt.service';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    mqttConnected: mqttService.isConnected(),
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
