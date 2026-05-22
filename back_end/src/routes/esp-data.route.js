import { Router } from 'express';
import {
    handleESPData,
    getLatestData,
    getDataHistory,
    getDeviceStatus,
    testConnection
} from '../controllers/esp-data.controller.js';

const router = Router();

/**
 * ESP gửi dữ liệu lên
 * POST /api/esp/data
 */
router.post('/data', handleESPData);

/**
 * Lấy dữ liệu sensor gần nhất
 * GET /api/esp/latest-data/:deviceName
 */
router.get('/latest-data/:deviceName', getLatestData);

/**
 * Lấy lịch sử dữ liệu
 * GET /api/esp/data-history/:deviceName?limit=50&offset=0
 */
router.get('/data-history/:deviceName', getDataHistory);

/**
 * Kiểm tra status device
 * GET /api/esp/device-status/:deviceName
 */
router.get('/device-status/:deviceName', getDeviceStatus);

/**
 * Test endpoint
 * GET /api/esp/test
 */
router.get('/test', testConnection);

export default router;
