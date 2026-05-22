import express from 'express';
import { authenticateToken } from '../middleware/auth.middleware.js';
import {
    getNotifications,
    getNotificationById,
    markAsRead,
    markAsHandled,
    deleteNotification,
    deleteAllRead,
    createNotification
} from '../controllers/notification.controller.js';

const router = express.Router();

// Protected routes
router.get('/', authenticateToken, getNotifications);
router.get('/:notificationId', authenticateToken, getNotificationById);
router.patch('/:notificationId/read', authenticateToken, markAsRead);
router.patch('/:notificationId/handled', authenticateToken, markAsHandled);
router.delete('/:notificationId', authenticateToken, deleteNotification);
router.delete('/', authenticateToken, deleteAllRead);

// Internal route for creating notifications (used by esp-data, alert system, etc.)
router.post('/', createNotification);

export default router;
