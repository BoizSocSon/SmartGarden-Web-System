import { Router } from 'express';
import { createDevice, activeDevice, updateDevice, deleteDevice, getPendingControl } from '../controllers/device.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/', authenticateToken, createDevice);
router.post('/activate', activeDevice); // ESP32 gọi lần đầu tiên (không cần token)
router.put('/:id/active', authenticateToken, activeDevice);
router.put('/:id', authenticateToken, updateDevice);
router.delete('/:id', authenticateToken, deleteDevice);
router.get('/:deviceName/pending-control', getPendingControl); // ESP32 gọi để lấy lệnh điều khiển (không cần token)

export default router;