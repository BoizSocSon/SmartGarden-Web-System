import express from 'express';
import { authenticateToken } from '../middleware/auth.middleware.js';
import {
    getAlerts,
    getAlertById,
    markAlertAsRead,
    markAlertAsResolved,
    deleteAlert
} from '../controllers/alert.controller.js';

const router = express.Router();

// Protected routes
router.get('/', authenticateToken, getAlerts);
router.get('/:alertId', authenticateToken, getAlertById);
router.patch('/:alertId/read', authenticateToken, markAlertAsRead);
router.patch('/:alertId/resolve', authenticateToken, markAlertAsResolved);
router.delete('/:alertId', authenticateToken, deleteAlert);

export default router;
