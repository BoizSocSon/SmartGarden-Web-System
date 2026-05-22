import express from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth.middleware.js';
import {
    createPlant,
    getAllPlants,
    getPlantById,
    getPlantWithLatestSensorData,
    updatePlant,
    deletePlant,
    getSensorDataHistory,
    updateAutoMode,
    uploadPlantImage,
    sendDeviceControl
} from '../controllers/plant.controller.js';

const router = express.Router();

// Configure multer for image upload
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Vui lòng tải lên một tệp hình ảnh'));
        }
    }
});

// Protected routes
router.post('/', authenticateToken, createPlant);
router.get('/', authenticateToken, getAllPlants);
router.get('/:plantId', authenticateToken, getPlantById);
router.get('/:plantId/with-sensor-data', authenticateToken, getPlantWithLatestSensorData);  // 🌱 New endpoint for plant + latest sensor data
router.put('/:plantId', authenticateToken, updatePlant);
router.delete('/:plantId', authenticateToken, deletePlant);
router.get('/:plantId/sensor-data', authenticateToken, getSensorDataHistory);
router.patch('/:plantId/auto-mode', authenticateToken, updateAutoMode);
router.post('/:plantId/upload-image', authenticateToken, upload.single('image'), uploadPlantImage);
router.post('/:plantId/device-control', authenticateToken, sendDeviceControl);

export default router;
