import { Router } from 'express';
import {
    getHiveMQStatus,
    sendCommand,
    sendSensorCommand,
    sendControlCommand,
    publishMessage
} from '../controllers/hivemq.controller.js';

const router = Router();

/**
 * Kiểm tra trạng thái kết nối HiveMQ
 * GET /api/hivemq/status
 */
router.get('/status', getHiveMQStatus);

/**
 * 🌱 Gửi lệnh điều khiển cảm biến tới ESP32
 * POST /api/hivemq/sensor-control
 * Body: { light: 0-100, soilMoisture: 0-100, temperature?: number }
 */
router.post('/sensor-control', sendSensorCommand);

/**
 * 🌱 Gửi lệnh điều khiển tổng quát
 * POST /api/hivemq/control
 * Body: { action: "enableAutoMode" | "disableAutoMode" | etc, params?: object }
 */
router.post('/control', sendControlCommand);

/**
 * Gửi lệnh điều khiển tới device
 * POST /api/hivemq/command
 * Body: { treeId, command, params }
 */
router.post('/command', sendCommand);

/**
 * Publish message tới topic MQTT
 * POST /api/hivemq/publish
 * Body: { topic, payload }
 */
router.post('/publish', publishMessage);

export default router;
