import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';
import { SensorData } from '../models/sensor-data.model.js';
import { Alert } from '../models/alert.model.js';
import { User } from '../models/user.model.js';
import { calculateSeverity, generateAlertMessage } from '../config/thresholds.js';
import { convertSoilMoistureADCToPercent, convertLightLuxToPercent } from '../config/constant.js';

/**
 * ESP gửi dữ liệu lên hệ thống
 * Yêu cầu:
 * {
 *   deviceName: "Cây 1",           // Tên device trên web (để match)
 *   espDeviceId: "ABC123DEF456",   // Mã thực của ESP32
 *   temperature: 25.5,
 *   airHumidity: 65,
 *   light: 80,
 *   soilMoisture: 55,
 *   anomalies: [                   // Danh sách bất thường từ AI nhúng
 *     {
 *       type: "temperature",
 *       message: "Nhiệt độ quá cao",
 *       severity: "critical"
 *     }
 *   ],
 *   alerts: [                      // Danh sách cảnh báo từ AI nhúng
 *     {
 *       type: "soilMoisture",
 *       message: "Đất quá khô - cần tưới nước",
 *       severity: "warning"
 *     }
 *   ]
 * }
 */
const handleESPData = async (req, res) => {
    try {
        const { deviceName, espDeviceId, temperature, airHumidity, light, soilMoisture, anomalies = [], alerts = [], source = null, mqttTopic = null, sensorStatus = {}, disconnectedSensors = [] } = req.body;

        // Validate required fields
        if (!deviceName || !espDeviceId) {
            return res.status(400).json({
                message: "deviceName và espDeviceId là bắt buộc",
                required: ['deviceName', 'espDeviceId']
            });
        }

        if (temperature === undefined || airHumidity === undefined || light === undefined || soilMoisture === undefined) {
            return res.status(400).json({
                message: "Tất cả dữ liệu cảm biến là bắt buộc (temperature, airHumidity, light, soilMoisture)"
            });
        }

        // 🌱 MQTT DATA HANDLING - ALWAYS BINDS TO PLANT 1
        if (source === 'mqtt') {
            console.log(`[ESP-Data] 📡 MQTT Data nhận được từ topic: ${mqttTopic}`);
            
            // Bước 1: Tìm hoặc tạo device "Cây 1" cho MQTT
            let device = await Device.findOne({ deviceName: 'cây 1' });
            
            if (!device) {
                console.log('[ESP-Data] 🌱 Tạo default device cho MQTT: Cây 1');
                // Get a default user for MQTT device
                const firstUser = await User.findOne() || { _id: 'mqtt_system', email: 'mqtt@system' };
                
                device = await Device.create({
                    deviceId: 'mqtt_plant_1',
                    userId: firstUser._id?.toString() || 'mqtt_system',
                    deviceName: 'cây 1',
                    espDeviceId: espDeviceId,
                    status: 'online',
                    autoMode: true
                });
                console.log('[ESP-Data] ✓ Device Cây 1 đã được tạo');
            } else {
                // Update existing device
                device.espDeviceId = espDeviceId;
                device.status = 'online';
                device.lastHeartbeat = new Date();
                await device.save();
            }

            // Bước 2: Tìm plant gắn với device "Cây 1"
            let plant = await Plant.findOne({ deviceId: device._id });

            // Nếu không có plant, tìm plant đầu tiên để gán device
            if (!plant) {
                console.log('[ESP-Data] 🌱 Tìm plant để gắn với device Cây 1');
                
                // Tìm plant đầu tiên (theo thứ tự tạo)
                plant = await Plant.findOne().sort({ createdAt: 1 });
                
                if (!plant) {
                    console.error('[ESP-Data] ❌ Không tìm thấy plant nào trong hệ thống');
                    return res.status(500).json({
                        message: "Hệ thống chưa được cấu hình. Vui lòng tạo cây trên dashboard trước."
                    });
                }
                
                // Gắn plant với device
                plant.deviceId = device._id;
                await plant.save();
                console.log(`[ESP-Data] ✓ Plant "${plant.plantName}" đã được gắn với device Cây 1`);
            }

            // Bước 3: Chuyển đổi soil moisture từ ADC thành phần trăm
            // 🌱 Chuyển đổi soil moisture từ ADC thành phần trăm
            const soilMoisturePercent = convertSoilMoistureADCToPercent(soilMoisture);
            console.log(`[ESP-Data] 🌱 Soil Moisture: ADC ${soilMoisture} -> ${soilMoisturePercent}%`);

            // Bước 4: Chuyển đổi ánh sáng từ lux thành phần trăm
            // 💡 Chuyển đổi ánh sáng từ lux thành phần trăm
            const lightPercent = convertLightLuxToPercent(light);
            console.log(`[ESP-Data] 💡 Light: ${light}lux -> ${lightPercent}%`);

            // Bước 5: Cập nhật dữ liệu hiện tại của plant - đi kèm với sensor status
            plant.currentTemperature = temperature;
            plant.currentAirHumidity = airHumidity;
            plant.currentLight = lightPercent;
            plant.currentSoilMoisture = soilMoisturePercent;
            
            // Cập nhật sensor status và list cảm biến bị ngắt kết nối
            if (sensorStatus && typeof sensorStatus === 'object') {
                plant.sensorStatus = {
                    temperature: sensorStatus.temperature !== false,
                    airHumidity: sensorStatus.airHumidity !== false,
                    light: sensorStatus.light !== false,
                    soilMoisture: sensorStatus.soilMoisture !== false
                };
            }
            plant.disconnectedSensors = disconnectedSensors || [];
            
            await plant.save();

            // Bước 6: Lưu sensor data vào database - đi kèm với sensor status
            const sensorDataRecord = new SensorData({
                plantId: plant._id,
                deviceId: device.espDeviceId || device.deviceId,
                temperature,
                airHumidity,
                light: lightPercent,
                soilMoisture: soilMoisturePercent,
                sensorStatus: sensorStatus.temperature !== false && sensorStatus.airHumidity !== false && sensorStatus.light !== false && sensorStatus.soilMoisture !== false 
                    ? {
                        temperature: sensorStatus.temperature !== false,
                        airHumidity: sensorStatus.airHumidity !== false,
                        light: sensorStatus.light !== false,
                        soilMoisture: sensorStatus.soilMoisture !== false
                    }
                    : sensorStatus,
                disconnectedSensors: disconnectedSensors || []
            });
            await sensorDataRecord.save();

            // Bước 6.5: Tạo alert cho các cảm biến bị ngắt kết nối
            if (Array.isArray(disconnectedSensors) && disconnectedSensors.length > 0) {
                console.log(`[ESP-Data] ⚠️  Phát hiện cảm biến bị lỗi/ngắt kết nối: ${disconnectedSensors.join(', ')}`);
                
                for (const sensorName of disconnectedSensors) {
                    // Check if alert already exists in the last hour
                    const oneHourAgo = new Date(Date.now() - 3600000);
                    const existingAlert = await Alert.findOne({
                        plantId: plant._id,
                        alertType: 'sensor_disconnected',
                        createdAt: { $gte: oneHourAgo },
                        isResolved: false,
                        message: { $regex: sensorName }
                    });

                    if (!existingAlert) {
                        const sensorDisplayName = {
                            'temperature': 'Cảm biến nhiệt độ',
                            'airHumidity': 'Cảm biến độ ẩm không khí',
                            'light': 'Cảm biến ánh sáng',
                            'soilMoisture': 'Cảm biến độ ẩm đất'
                        }[sensorName] || sensorName;

                        const disconnectAlert = new Alert({
                            plantId: plant._id,
                            userId: plant.userId,
                            alertType: 'sensor_disconnected',
                            severity: 'critical',
                            currentValue: 'DISCONNECTED',
                            message: `⚠️ ${sensorDisplayName} bị ngắt kết nối hoặc lỗi`,
                            isRead: false,
                            isResolved: false
                        });
                        await disconnectAlert.save();
                        console.log(`[ESP-Data] ✓ Alert tạo cho ${sensorName}`);
                    }
                }
            }

            // Bước 7: Xử lý anomalies và alerts từ MQTT
            const processedAlerts = [];

            // Xử lý anomalies
            if (Array.isArray(anomalies) && anomalies.length > 0) {
                for (const anomaly of anomalies) {
                    const alertType = anomaly.type?.toUpperCase();
                    if (!alertType) continue;

                    const oneHourAgo = new Date(Date.now() - 3600000);
                    const existingAlert = await Alert.findOne({
                        plantId: plant._id,
                        alertType: alertType.toLowerCase(),
                        createdAt: { $gte: oneHourAgo },
                        isResolved: false
                    });

                    if (!existingAlert) {
                        const newAlert = new Alert({
                            plantId: plant._id,
                            userId: plant.userId,
                            alertType: alertType.toLowerCase(),
                            severity: anomaly.severity || 'warning',
                            currentValue: getSensorValue(alertType, temperature, airHumidity, light, soilMoisture),
                            optimalMin: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Min`],
                            optimalMax: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Max`],
                            message: anomaly.message || `Bất thường: ${alertType}`,
                            isRead: false,
                            isResolved: false
                        });
                        await newAlert.save();
                        processedAlerts.push(newAlert);
                    }
                }
            }

            // Xử lý alerts từ MQTT
            if (Array.isArray(alerts) && alerts.length > 0) {
                for (const alert of alerts) {
                    const alertType = alert.type?.toUpperCase();
                    if (!alertType) continue;

                    const oneHourAgo = new Date(Date.now() - 3600000);
                    const existingAlert = await Alert.findOne({
                        plantId: plant._id,
                        alertType: alertType.toLowerCase(),
                        createdAt: { $gte: oneHourAgo },
                        isResolved: false
                    });

                    if (!existingAlert) {
                        const newAlert = new Alert({
                            plantId: plant._id,
                            userId: plant.userId,
                            alertType: alertType.toLowerCase(),
                            severity: alert.severity || 'warning',
                            currentValue: getSensorValue(alertType, temperature, airHumidity, light, soilMoisture),
                            optimalMin: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Min`],
                            optimalMax: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Max`],
                            message: alert.message || `Cảnh báo: ${alertType}`,
                            isRead: false,
                            isResolved: false
                        });
                        await newAlert.save();
                        processedAlerts.push(newAlert);
                    }
                }
            }

            // Bước 8: Response thành công
            return res.status(200).json({
                message: "📡 Dữ liệu MQTT đã được lưu vào Plant 1",
                dataSource: 'mqtt',
                mqttTopic: mqttTopic,
                data: {
                    device: {
                        deviceId: device._id,
                        deviceName: device.deviceName,
                        espDeviceId: device.espDeviceId,
                        status: device.status
                    },
                    plant: {
                        plantId: plant._id,
                        plantName: plant.plantName,
                        currentTemperature: plant.currentTemperature,
                        currentAirHumidity: plant.currentAirHumidity,
                        currentLight: plant.currentLight,
                        currentSoilMoisture: plant.currentSoilMoisture
                    },
                    sensorData: {
                        id: sensorDataRecord._id,
                        temperature,
                        airHumidity,
                        light,
                        soilMoisture,
                        sensorStatus: sensorDataRecord.sensorStatus,
                        disconnectedSensors: sensorDataRecord.disconnectedSensors,
                        savedAt: sensorDataRecord.createdAt
                    },
                    alertsCreated: processedAlerts.length,
                    disconnectedSensorsAlert: disconnectedSensors.length > 0 ? `⚠️ Cảm biến bị lỗi: ${disconnectedSensors.join(', ')}` : null
                }
            });
        }

        // 📱 REGULAR ESP DATA HANDLING - Original logic
        // Bước 1: Tìm device theo deviceName (tên trên web)
        let device = await Device.findOne({ deviceName: deviceName.toLowerCase().trim() });

        if (!device) {
            return res.status(404).json({
                message: `Device với tên "${deviceName}" không tồn tại. Vui lòng tạo device trên web trước.`,
                hint: "Tạo device trên dashboard web trước khi ESP kết nối"
            });
        }

        // Bước 2: Lần đầu nhận được tín hiệu từ ESP, cập nhật espDeviceId
        const isFirstConnection = !device.lastHeartbeat; // Lần đầu kết nối
        if (isFirstConnection) {
            device.espDeviceId = espDeviceId;
            device.status = 'online';
        } else if (device.espDeviceId !== espDeviceId) {
            // ESP khác cùng tên device - cảnh báo
            console.warn(`Device "${deviceName}" nhận được dữ liệu từ ESP khác: ${device.espDeviceId} -> ${espDeviceId}`);
        }

        device.lastHeartbeat = new Date();
        device.status = 'online';
        await device.save();

        // Bước 3: Tìm plant gắn với device này
        const plant = await Plant.findOne({ deviceId: device._id });

        if (!plant) {
            return res.status(404).json({
                message: `Không tìm thấy cây gắn với device "${deviceName}"`
            });
        }

        // Bước 4: Chuyển đổi soil moisture từ ADC thành phần trăm
        // 🌱 Chuyển đổi soil moisture từ ADC thành phần trăm
        const soilMoisturePercent = convertSoilMoistureADCToPercent(soilMoisture);
        console.log(`[ESP-Data] 🌱 Soil Moisture: ADC ${soilMoisture} -> ${soilMoisturePercent}%`);

        // Bước 5: Chuyển đổi ánh sáng từ lux thành phần trăm
        // 💡 Chuyển đổi ánh sáng từ lux thành phần trăm
        const lightPercent = convertLightLuxToPercent(light);
        console.log(`[ESP-Data] 💡 Light: ${light}lux -> ${lightPercent}%`);

        // Bước 6: Cập nhật dữ liệu hiện tại của plant
        plant.currentTemperature = temperature;
        plant.currentAirHumidity = airHumidity;
        plant.currentLight = lightPercent;
        plant.currentSoilMoisture = soilMoisturePercent;
        await plant.save();

        // Bước 7: Lưu sensor data vào database
        const sensorDataRecord = new SensorData({
            plantId: plant._id,
            deviceId: device.espDeviceId || device.deviceId,
            temperature,
            airHumidity,
            light: lightPercent,
            soilMoisture: soilMoisturePercent
        });
        await sensorDataRecord.save();

        // Bước 8: Xử lý anomalies và alerts từ ESP
        const processedAlerts = [];

        // Xử lý anomalies
        if (Array.isArray(anomalies) && anomalies.length > 0) {
            for (const anomaly of anomalies) {
                const alertType = anomaly.type?.toUpperCase();
                if (!alertType) continue;

                // Kiểm tra xem alert này đã tồn tại chưa (trong 1 tiếng)
                const oneHourAgo = new Date(Date.now() - 3600000);
                const existingAlert = await Alert.findOne({
                    plantId: plant._id,
                    alertType: alertType.toLowerCase(),
                    createdAt: { $gte: oneHourAgo },
                    isResolved: false
                });

                if (!existingAlert) {
                    const newAlert = new Alert({
                        plantId: plant._id,
                        userId: plant.userId,
                        alertType: alertType.toLowerCase(),
                        severity: anomaly.severity || 'warning',
                        currentValue: getSensorValue(alertType, temperature, airHumidity, light, soilMoisture),
                        optimalMin: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Min`],
                        optimalMax: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Max`],
                        message: anomaly.message || `Bất thường: ${alertType}`,
                        isRead: false,
                        isResolved: false
                    });
                    await newAlert.save();
                    processedAlerts.push(newAlert);
                }
            }
        }

        // Xử lý alerts từ ESP
        if (Array.isArray(alerts) && alerts.length > 0) {
            for (const alert of alerts) {
                const alertType = alert.type?.toUpperCase();
                if (!alertType) continue;

                const oneHourAgo = new Date(Date.now() - 3600000);
                const existingAlert = await Alert.findOne({
                    plantId: plant._id,
                    alertType: alertType.toLowerCase(),
                    createdAt: { $gte: oneHourAgo },
                    isResolved: false
                });

                if (!existingAlert) {
                    const newAlert = new Alert({
                        plantId: plant._id,
                        userId: plant.userId,
                        alertType: alertType.toLowerCase(),
                        severity: alert.severity || 'warning',
                        currentValue: getSensorValue(alertType, temperature, airHumidity, light, soilMoisture),
                        optimalMin: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Min`],
                        optimalMax: plant[`optimal${alertType.charAt(0).toUpperCase() + alertType.slice(1)}Max`],
                        message: alert.message || `Cảnh báo: ${alertType}`,
                        isRead: false,
                        isResolved: false
                    });
                    await newAlert.save();
                    processedAlerts.push(newAlert);
                }
            }
        }

        // Bước 9: Response thành công
        return res.status(200).json({
            message: isFirstConnection ? "Device kết nối thành công lần đầu" : "Dữ liệu đã được lưu thành công",
            data: {
                device: {
                    deviceId: device._id,
                    deviceName: device.deviceName,
                    espDeviceId: device.espDeviceId,
                    status: device.status
                },
                plant: {
                    plantId: plant._id,
                    plantName: plant.plantName,
                    currentTemperature: plant.currentTemperature,
                    currentAirHumidity: plant.currentAirHumidity,
                    currentLight: plant.currentLight,
                    currentSoilMoisture: plant.currentSoilMoisture
                },
                sensorData: {
                    id: sensorDataRecord._id,
                    temperature,
                    airHumidity,
                    light,
                    soilMoisture,
                    savedAt: sensorDataRecord.createdAt
                },
                alertsCreated: processedAlerts.length,
                isFirstConnection
            }
        });

    } catch (error) {
        console.error('Error handling ESP data:', error);
        return res.status(500).json({
            message: "Lỗi server khi xử lý dữ liệu từ ESP",
            error: error.message
        });
    }
};

/**
 * Lấy giá trị cảm biến dựa trên loại
 */
const getSensorValue = (sensorType, temperature, airHumidity, light, soilMoisture) => {
    const type = sensorType?.toUpperCase();
    switch (type) {
        case 'TEMPERATURE':
            return temperature;
        case 'HUMIDITY':
        case 'AIRHUMIDITY':
            return airHumidity;
        case 'LIGHT':
            return light;
        case 'SOILMOISTURE':
            return soilMoisture;
        default:
            return 0;
    }
};

/**
 * Lấy dữ liệu sensor gần nhất của device
 * GET /api/esp/latest-data/:deviceName
 */
const getLatestData = async (req, res) => {
    try {
        const { deviceName } = req.params;

        if (!deviceName) {
            return res.status(400).json({
                message: "deviceName là bắt buộc"
            });
        }

        // Tìm device
        const device = await Device.findOne({ deviceName: deviceName.toLowerCase().trim() });
        if (!device) {
            return res.status(404).json({
                message: `Device "${deviceName}" không tồn tại`
            });
        }

        // Tìm plant
        const plant = await Plant.findOne({ deviceId: device._id });
        if (!plant) {
            return res.status(404).json({
                message: `Không tìm thấy cây gắn với device này`
            });
        }

        // Lấy dữ liệu sensor gần nhất
        const latestData = await SensorData.findOne({ plantId: plant._id }).sort({ createdAt: -1 });

        return res.status(200).json({
            device: {
                deviceId: device._id,
                deviceName: device.deviceName,
                espDeviceId: device.espDeviceId,
                status: device.status,
                lastHeartbeat: device.lastHeartbeat
            },
            plant: {
                plantId: plant._id,
                plantName: plant.plantName
            },
            latestData: latestData || null
        });

    } catch (error) {
        console.error('Error getting latest data:', error);
        return res.status(500).json({
            message: "Lỗi server",
            error: error.message
        });
    }
};

/**
 * Lấy lịch sử dữ liệu sensor
 * GET /api/esp/data-history/:deviceName?limit=50&offset=0
 */
const getDataHistory = async (req, res) => {
    try {
        const { deviceName } = req.params;
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;

        if (!deviceName) {
            return res.status(400).json({
                message: "deviceName là bắt buộc"
            });
        }

        // Tìm device
        const device = await Device.findOne({ deviceName: deviceName.toLowerCase().trim() });
        if (!device) {
            return res.status(404).json({
                message: `Device "${deviceName}" không tồn tại`
            });
        }

        // Tìm plant
        const plant = await Plant.findOne({ deviceId: device._id });
        if (!plant) {
            return res.status(404).json({
                message: `Không tìm thấy cây gắn với device này`
            });
        }

        // Lấy lịch sử dữ liệu
        const total = await SensorData.countDocuments({ plantId: plant._id });
        const history = await SensorData.find({ plantId: plant._id })
            .sort({ createdAt: -1 })
            .skip(offset)
            .limit(limit);

        return res.status(200).json({
            device: {
                deviceId: device._id,
                deviceName: device.deviceName
            },
            plant: {
                plantId: plant._id,
                plantName: plant.plantName
            },
            pagination: {
                total,
                limit,
                offset,
                pages: Math.ceil(total / limit)
            },
            data: history
        });

    } catch (error) {
        console.error('Error getting data history:', error);
        return res.status(500).json({
            message: "Lỗi server",
            error: error.message
        });
    }
};

/**
 * Kiểm tra status của device từ ESP
 * GET /api/esp/device-status/:deviceName
 */
const getDeviceStatus = async (req, res) => {
    try {
        const { deviceName } = req.params;

        if (!deviceName) {
            return res.status(400).json({
                message: "deviceName là bắt buộc"
            });
        }

        const device = await Device.findOne({ deviceName: deviceName.toLowerCase().trim() });
        if (!device) {
            return res.status(404).json({
                message: `Device "${deviceName}" không tồn tại`
            });
        }

        // Kiểm tra xem device có online không (heartbeat trong 5 phút)
        const fiveMinutesAgo = new Date(Date.now() - 300000);
        const isOnline = device.lastHeartbeat && device.lastHeartbeat > fiveMinutesAgo;

        return res.status(200).json({
            device: {
                deviceId: device._id,
                deviceName: device.deviceName,
                espDeviceId: device.espDeviceId,
                status: device.status,
                isOnline: isOnline,
                lastHeartbeat: device.lastHeartbeat,
                isFirstConnection: !device.espDeviceId
            }
        });

    } catch (error) {
        console.error('Error getting device status:', error);
        return res.status(500).json({
            message: "Lỗi server",
            error: error.message
        });
    }
};

/**
 * Test endpoint để kiểm tra kết nối
 * POST /api/esp/test
 */
const testConnection = async (req, res) => {
    try {
        return res.status(200).json({
            message: "API đã sẵn sàng nhận dữ liệu từ ESP32",
            timestamp: new Date(),
            endpoint: "/api/esp/data",
            method: "POST",
            expectedPayload: {
                deviceName: "string",
                espDeviceId: "string",
                temperature: "number",
                airHumidity: "number",
                light: "number",
                soilMoisture: "number",
                anomalies: "array (optional)",
                alerts: "array (optional)"
            }
        });
    } catch (error) {
        console.error('Error in test connection:', error);
        return res.status(500).json({
            message: "Lỗi server",
            error: error.message
        });
    }
};

export {
    handleESPData,
    getLatestData,
    getDataHistory,
    getDeviceStatus,
    testConnection
};
