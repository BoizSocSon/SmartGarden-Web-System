import hivemqService from '../services/hivemq.service.js';

/**
 * Lấy trạng thái kết nối HiveMQ
 */
export const getHiveMQStatus = async (req, res) => {
    try {
        const status = hivemqService.getStatus();
        res.status(200).json({
            success: true,
            status
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * 🌱 Gửi lệnh điều khiển cảm biến tới ESP32
 * Body: { light, soilMoisture, temperature? }
 * Ví dụ: { light: 80, soilMoisture: 60, temperature: 25 }
 */
export const sendSensorCommand = async (req, res) => {
    try {
        const { light, soilMoisture, temperature } = req.body;

        // Validate input
        if (light === undefined || soilMoisture === undefined) {
            return res.status(400).json({
                success: false,
                message: "light và soilMoisture là bắt buộc (0-100)"
            });
        }

        // Validate ranges
        if (light < 0 || light > 100 || soilMoisture < 0 || soilMoisture > 100) {
            return res.status(400).json({
                success: false,
                message: "Các giá trị phải trong khoảng 0-100"
            });
        }

        if (temperature && (temperature < -50 || temperature > 80)) {
            return res.status(400).json({
                success: false,
                message: "Nhiệt độ phải trong khoảng -50 đến 80°C"
            });
        }

        // Send MQTT command
        const result = await hivemqService.sendSensorCommand(light, soilMoisture, temperature);

        if (result) {
            res.status(200).json({
                success: true,
                message: `✓ Lệnh điều khiển cảm biến đã được gửi tới ESP32`,
                data: {
                    light: parseInt(light),
                    soilMoisture: parseInt(soilMoisture),
                    temperature: temperature || null,
                    sentAt: new Date().toISOString()
                }
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Không thể gửi lệnh. HiveMQ chưa kết nối."
            });
        }
    } catch (error) {
        console.error('[HiveMQ Controller] Error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * 🌱 Gửi lệnh điều khiển tổng quát
 * Body: { action, params? }
 * Ví dụ: { action: "enableAutoMode" }
 */
export const sendControlCommand = async (req, res) => {
    try {
        const { action, params } = req.body;

        if (!action) {
            return res.status(400).json({
                success: false,
                message: "action là bắt buộc"
            });
        }

        // Send MQTT command
        const result = await hivemqService.sendControlCommand(action, params || {});

        if (result) {
            res.status(200).json({
                success: true,
                message: `✓ Lệnh ${action} đã được gửi tới ESP32`,
                data: {
                    action,
                    params: params || {},
                    sentAt: new Date().toISOString()
                }
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Không thể gửi lệnh. HiveMQ chưa kết nối."
            });
        }
    } catch (error) {
        console.error('[HiveMQ Controller] Error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * Gửi lệnh điều khiển đến device
 * Body: { treeId, command, params }
 * Ví dụ: { treeId: "tree1", command: "pump_on", params: { duration: 30 } }
 */
export const sendCommand = async (req, res) => {
    try {
        const { treeId, command, params } = req.body;

        if (!treeId || !command) {
            return res.status(400).json({
                success: false,
                message: "treeId và command là bắt buộc"
            });
        }

        const result = await hivemqService.sendCommand(treeId, command, params || {});

        if (result) {
            res.status(200).json({
                success: true,
                message: `Lệnh ${command} đã được gửi đến ${treeId}`
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Không thể gửi lệnh. HiveMQ chưa kết nối."
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * Publish một message tới topic
 * Body: { topic, payload }
 */
export const publishMessage = async (req, res) => {
    try {
        const { topic, payload } = req.body;

        if (!topic || !payload) {
            return res.status(400).json({
                success: false,
                message: "topic và payload là bắt buộc"
            });
        }

        const result = await hivemqService.publish(topic, payload);

        if (result) {
            res.status(200).json({
                success: true,
                message: `Message đã được publish tới ${topic}`,
                data: { topic, payload }
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Không thể publish. HiveMQ chưa kết nối."
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
