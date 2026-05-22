import express from 'express';
import { authenticateToken } from '../middleware/auth.middleware.js';
import {
    getSystemActions,
    getSystemActionById,
    recordSystemAction
} from '../controllers/system-action.controller.js';

const router = express.Router();

// Protected routes
router.get('/', authenticateToken, getSystemActions);
router.get('/:actionId', authenticateToken, getSystemActionById);
router.post('/', authenticateToken, recordSystemAction);

export default router;
