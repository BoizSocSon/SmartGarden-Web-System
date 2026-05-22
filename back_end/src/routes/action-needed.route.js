import express from 'express';
import { authenticateToken } from '../middleware/auth.middleware.js';
import {
    getActionNeeded,
    getActionNeededByPlant,
    completeAction,
    deleteAction
} from '../controllers/action-needed.controller.js';

const router = express.Router();

// Protected routes
router.get('/', authenticateToken, getActionNeeded);
router.get('/plant/:plantId', authenticateToken, getActionNeededByPlant);
router.patch('/:actionId/complete', authenticateToken, completeAction);
router.delete('/:actionId', authenticateToken, deleteAction);

export default router;
