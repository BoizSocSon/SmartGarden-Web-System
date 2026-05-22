import { Plant } from '../models/plant.model.js';
import { SensorData } from '../models/sensor-data.model.js';
import { Alert } from '../models/alert.model.js';
import { ActionNeeded } from '../models/action-needed.model.js';
import { Device } from '../models/device.model.js';
import hivemqService from '../services/hivemq.service.js';

const createPlant = async (req, res) => {
    try {
        const userId = req.user.id;
        const { plantName, deviceId, plantType, description, imageUrl, optimalSettings } = req.body;

        if (!plantName || !deviceId || !plantType) {
            return res.status(400).json({
                message: "Vui lòng cung cấp tên cây, deviceId và loại cây"
            });
        }

        const newPlant = new Plant({
            plantName,
            userId,
            deviceId,
            plantType,
            description: description || '',
            imageUrl: imageUrl || null,
            ...(optimalSettings && {
                optimalTemperatureMin: optimalSettings.temperatureMin || 20,
                optimalTemperatureMax: optimalSettings.temperatureMax || 30,
                optimalAirHumidityMin: optimalSettings.airHumidityMin || 40,
                optimalAirHumidityMax: optimalSettings.airHumidityMax || 80,
                optimalLightMin: optimalSettings.lightMin || 30,
                optimalLightMax: optimalSettings.lightMax || 100,
                optimalSoilMoistureMin: optimalSettings.soilMoistureMin || 30,
                optimalSoilMoistureMax: optimalSettings.soilMoistureMax || 70,
            })
        });

        await newPlant.save();

        return res.status(201).json({
            message: "Tạo cây thành công",
            plant: newPlant
        });

    } catch (error) {
        console.error('Error creating plant:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const getAllPlants = async (req, res) => {
    try {
        const userId = req.user.id;

        const plants = await Plant.find({ userId }).populate('deviceId');

        return res.status(200).json({
            message: "Lấy danh sách cây thành công",
            plants
        });

    } catch (error) {
        console.error('Error fetching plants:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const getPlantById = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;

        const plant = await Plant.findById(plantId).populate('deviceId');

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xem cây này"
            });
        }

        return res.status(200).json({
            message: "Lấy thông tin cây thành công",
            plant
        });

    } catch (error) {
        console.error('Error fetching plant:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const updatePlant = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;
        const { plantName, description, imageUrl, optimalSettings, autoMode, manualLight, manualTemperature, manualAirHumidity, manualSoilMoisture } = req.body;

        const plant = await Plant.findById(plantId);

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật cây này"
            });
        }

        if (plantName) plant.plantName = plantName;
        if (description) plant.description = description;
        if (imageUrl) plant.imageUrl = imageUrl;

        if (typeof autoMode === 'boolean') plant.autoMode = autoMode;
        if (manualLight !== undefined) plant.manualLight = manualLight;
        if (manualTemperature !== undefined) plant.manualTemperature = manualTemperature;
        if (manualAirHumidity !== undefined) plant.manualAirHumidity = manualAirHumidity;
        if (manualSoilMoisture !== undefined) plant.manualSoilMoisture = manualSoilMoisture;

        if (optimalSettings) {
            plant.optimalTemperatureMin = optimalSettings.temperatureMin || plant.optimalTemperatureMin;
            plant.optimalTemperatureMax = optimalSettings.temperatureMax || plant.optimalTemperatureMax;
            plant.optimalAirHumidityMin = optimalSettings.airHumidityMin || plant.optimalAirHumidityMin;
            plant.optimalAirHumidityMax = optimalSettings.airHumidityMax || plant.optimalAirHumidityMax;
            plant.optimalLightMin = optimalSettings.lightMin || plant.optimalLightMin;
            plant.optimalLightMax = optimalSettings.lightMax || plant.optimalLightMax;
            plant.optimalSoilMoistureMin = optimalSettings.soilMoistureMin || plant.optimalSoilMoistureMin;
            plant.optimalSoilMoistureMax = optimalSettings.soilMoistureMax || plant.optimalSoilMoistureMax;
        }

        await plant.save();

        return res.status(200).json({
            message: "Cập nhật cây thành công",
            plant
        });

    } catch (error) {
        console.error('Error updating plant:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const deletePlant = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;

        const plant = await Plant.findById(plantId);

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xóa cây này"
            });
        }

        await Plant.findByIdAndDelete(plantId);

        return res.status(200).json({
            message: "Xóa cây thành công"
        });

    } catch (error) {
        console.error('Error deleting plant:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const getSensorDataHistory = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;
        const { days = 7 } = req.query;

        const plant = await Plant.findById(plantId);

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xem dữ liệu này"
            });
        }

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const sensorData = await SensorData.find({
            plantId,
            createdAt: { $gte: startDate }
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Lấy dữ liệu cảm biến thành công",
            data: sensorData
        });

    } catch (error) {
        console.error('Error fetching sensor data:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const updateAutoMode = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;
        const { autoMode } = req.body;

        if (typeof autoMode !== 'boolean') {
            return res.status(400).json({
                message: "autoMode phải là giá trị boolean"
            });
        }

        const plant = await Plant.findById(plantId);

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật cây này"
            });
        }

        plant.autoMode = autoMode;
        await plant.save();

        return res.status(200).json({
            message: "Cập nhật chế độ thành công",
            plant
        });

    } catch (error) {
        console.error('Error updating auto mode:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const uploadPlantImage = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;

        if (!req.file) {
            return res.status(400).json({
                message: "Vui lòng cung cấp một tệp hình ảnh"
            });
        }

        const plant = await Plant.findById(plantId);

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật cây này"
            });
        }

        // Convert file buffer to base64 data URL
        const base64Image = req.file.buffer.toString('base64');
        const mimeType = req.file.mimetype;
        const dataUrl = `data:${mimeType};base64,${base64Image}`;

        plant.imageUrl = dataUrl;
        await plant.save();

        return res.status(200).json({
            message: "Tải ảnh lên thành công",
            imageUrl: plant.imageUrl
        });

    } catch (error) {
        console.error('Error uploading image:', error);
        return res.status(500).json({
            message: "Lỗi server khi tải ảnh"
        });
    }
};

const sendDeviceControl = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;
        const { light, soilMoisture, temperature } = req.body;

        // Validate input
        if (light === undefined || soilMoisture === undefined) {
            return res.status(400).json({
                message: "Vui lòng cung cấp các giá trị light và soilMoisture (0-100)"
            });
        }

        if (light < 0 || light > 100 || soilMoisture < 0 || soilMoisture > 100) {
            return res.status(400).json({
                message: "Các giá trị phải trong khoảng 0-100"
            });
        }

        // Get plant
        const plant = await Plant.findById(plantId).populate('deviceId');

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật cây này"
            });
        }

        // Get device
        if (!plant.deviceId) {
            return res.status(404).json({
                message: "Cây không có device được liên kết"
            });
        }

        const device = await Device.findById(plant.deviceId);
        if (!device) {
            return res.status(404).json({
                message: "Device không tồn tại"
            });
        }

        // Store control command in device for future reference
        device.pendingControl = {
            light: parseInt(light),
            soilMoisture: parseInt(soilMoisture),
            temperature: temperature || null,
            timestamp: new Date(),
            status: 'pending'
        };
        device.lastControlTime = new Date();
        await device.save();

        // Also update plant's manual values
        plant.manualLight = parseInt(light);
        plant.manualSoilMoisture = parseInt(soilMoisture);
        if (temperature !== undefined) plant.manualTemperature = temperature;
        await plant.save();

        // 🌱 Gửi lệnh qua MQTT tới ESP32
        console.log(`[Plant Controller] 📤 Gửi lệnh điều khiển tới ESP32 qua MQTT`);
        const mqttResult = await hivemqService.sendSensorCommand(light, soilMoisture, temperature);

        if (!mqttResult) {
            console.warn(`[Plant Controller] ⚠️  Không thể gửi MQTT command, nhưng đã lưu lệnh vào database`);
        }

        return res.status(200).json({
            message: "Lệnh điều khiển đã được gửi. ESP32 sẽ nhận lệnh trong vài giây",
            control: {
                light: parseInt(light),
                soilMoisture: parseInt(soilMoisture),
                temperature: temperature || null,
                deviceId: device._id,
                espDeviceId: device.espDeviceId,
                sentVia: 'MQTT',
                sentAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('Error sending device control:', error);
        return res.status(500).json({
            message: "Lỗi server khi gửi lệnh điều khiển"
        });
    }
};

const getPlantWithLatestSensorData = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;

        const plant = await Plant.findById(plantId).populate('deviceId');

        if (!plant) {
            return res.status(404).json({
                message: "Cây không tồn tại"
            });
        }

        if (plant.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xem cây này"
            });
        }

        // Get latest sensor data
        const latestSensorData = await SensorData.findOne({ plantId }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Lấy thông tin cây và dữ liệu cảm biến thành công",
            plant: {
                ...plant.toObject(),
                latestSensorData: latestSensorData || null
            }
        });

    } catch (error) {
        console.error('Error fetching plant with sensor data:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

export {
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
};
