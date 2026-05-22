import mqtt from 'mqtt';
import axios from 'axios';

/**
 * HiveMQ MQTT Service
 * Kết nối đến HiveMQ Cloud Broker, nhận dữ liệu sensor từ các topic
 * và đẩy vào backend server
 */

class HiveMQService {
    constructor() {
        this.client = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 10;
        this.reconnectDelay = 5000; // 5 seconds
    }

    /**
     * Khởi tạo kết nối MQTT với HiveMQ
     */
    async connect() {
        try {
            let brokerUrl = process.env.HIVEMQ_BROKER_URL || 'mqtt://localhost:1883';
            const username = process.env.HIVEMQ_USERNAME || 'Nam2109+';
            const password = process.env.HIVEMQ_PASSWORD || 'Nam21092k5=';

            // 🔧 Fallback: Add protocol if missing
            if (!brokerUrl.includes('://')) {
                console.log('[HiveMQ] ⚠️  URL không có protocol, tự động thêm mqtts://');
                brokerUrl = `mqtts://${brokerUrl}`;
            }

            // 🔧 Fallback: Add port if missing for HiveMQ Cloud
            if (brokerUrl.includes('hivemq.cloud') && !brokerUrl.includes(':')) {
                brokerUrl = brokerUrl.replace('mqtts://', 'mqtts://') + ':8883';
                console.log('[HiveMQ] ⚠️  URL không có port, tự động thêm :8883 cho HiveMQ Cloud');
            }

            console.log('[HiveMQ] Kết nối đến broker:', brokerUrl);

            this.client = mqtt.connect(brokerUrl, {
                username: username,
                password: password,
                clientId: `SmartGarden_Backend_${Date.now()}`,
                clean: true,
                reconnectPeriod: this.reconnectDelay,
                connectTimeout: 30000,
                keepalive: 60
            });

            // Khi kết nối thành công
            this.client.on('connect', () => {
                console.log('[HiveMQ] ✓ Kết nối thành công');
                this.isConnected = true;
                this.reconnectAttempts = 0;
                this.subscribeToTopics();
            });

            // Khi nhận được message
            this.client.on('message', async (topic, message) => {
                try {
                    await this.handleMessage(topic, message);
                } catch (error) {
                    console.error('[HiveMQ] Lỗi xử lý message:', error.message);
                }
            });

            // Xử lý lỗi
            this.client.on('error', (error) => {
                console.error('[HiveMQ] Lỗi kết nối:', error.message);
            });

            // Khi kết nối bị mất
            this.client.on('offline', () => {
                console.warn('[HiveMQ] Mất kết nối với broker');
                this.isConnected = false;
            });

            // Khi tái kết nối
            this.client.on('reconnect', () => {
                console.log('[HiveMQ] Đang tái kết nối...');
                this.reconnectAttempts++;
            });

        } catch (error) {
            console.error('[HiveMQ] Lỗi khởi tạo:', error.message);
            this.reconnectAttempts++;

            if (this.reconnectAttempts < this.maxReconnectAttempts) {
                console.log(`[HiveMQ] Sẽ tái kết nối trong ${this.reconnectDelay / 1000}s (lần ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
                setTimeout(() => this.connect(), this.reconnectDelay);
            } else {
                console.error('[HiveMQ] Đã vượt quá số lần tái kết nối tối đa');
            }
        }
    }

    /**
     * Đăng ký nhận tin từ các topic
     * Topics pattern:
     * - smartgarden/tree1/sensor - dữ liệu cảm biến của cây 1
     * - smartgarden/+/sensor - tất cả cây
     * - SmartFarm/Report - dữ liệu từ ESP32 (không cần sửa ESP code)
     */
    subscribeToTopics() {
        const topics = [
            'smartgarden/tree1/sensor',      // Cây 1 dữ liệu cảm biến
            'smartgarden/tree1/status',      // Trạng thái cây 1
            'smartgarden/+/sensor',          // Tất cả cây
            'smartgarden/+/status',          // Trạng thái tất cả cây
            'smartgarden/system/+',          // Tin nhắn hệ thống
            'SmartFarm/Report'               // 🌱 ESP32 sensor data (định dạng riêng)
        ];

        topics.forEach(topic => {
            this.client.subscribe(topic, (err) => {
                if (err) {
                    console.error(`[HiveMQ] Lỗi đăng ký topic ${topic}:`, err.message);
                } else {
                    console.log(`[HiveMQ] ✓ Đã đăng ký: ${topic}`);
                }
            });
        });
    }

    /**
     * Xử lý message nhận được từ HiveMQ
     * @param {string} topic - Topic của message
     * @param {Buffer} message - Nội dung message
     */
    async handleMessage(topic, message) {
        try {
            const data = JSON.parse(message.toString());
            console.log(`[HiveMQ] Nhận message từ ${topic}:`, data);

            // Xử lý theo loại topic
            if (topic === 'SmartFarm/Report') {
                // 🌱 Handle ESP32 sensor data format
                await this.handleSmartFarmReport(topic, data);
            } else if (topic.includes('/sensor')) {
                await this.handleSensorData(topic, data);
            } else if (topic.includes('/status')) {
                await this.handleStatusData(topic, data);
            }
        } catch (error) {
            console.error(`[HiveMQ] Lỗi parse JSON từ topic ${topic}:`, error.message);
            console.log('Raw message:', message.toString());
        }
    }

    /**
     * Xử lý dữ liệu cảm biến từ topic sensor
     * ⚠️ MQTT DATA ALWAYS MAPS TO PLANT 1 (Cây 1)
     * 
     * Format dữ liệu:
     * {
     *   "deviceName": "Cây 1",           // Optional - sẽ được override thành "Cây 1"
     *   "espDeviceId": "ESP32_001",      // Optional - sẽ được generate từ topic nếu không có
     *   "temperature": 25.5,
     *   "airHumidity": 65,
     *   "light": 80,
     *   "soilMoisture": 55
     * }
     */
    async handleSensorData(topic, data) {
        try {
            // 🌱 MQTT Data ALWAYS goes to Plant 1 (Cây 1)
            // Không phụ thuộc vào topic hay data.deviceName
            const deviceName = 'Cây 1';
            
            // Extract espDeviceId from data or generate from topic
            let espDeviceId = data.espDeviceId;
            if (!espDeviceId) {
                // Nếu không có espDeviceId, generate từ topic và timestamp
                // Ví dụ: topic = "smartgarden/tree1/sensor" -> "mqtt_tree1"
                const topicParts = topic.split('/');
                const treeIdentifier = topicParts[1] || 'default';
                espDeviceId = `mqtt_${treeIdentifier}_${Math.random().toString(36).substr(2, 9)}`;
            }

            // Chuẩn bị dữ liệu gửi đến backend
            // Flag: source='mqtt' để controller biết đây là MQTT data
            const sensorPayload = {
                deviceName: deviceName,  // Always "Cây 1" for MQTT data
                espDeviceId: espDeviceId,
                temperature: data.temperature || 0,
                airHumidity: data.airHumidity || 0,
                light: data.light || 0,
                soilMoisture: data.soilMoisture || 0,
                anomalies: data.anomalies || [],
                alerts: data.alerts || [],
                source: 'mqtt',  // Marker để ESP data controller biết đây là từ MQTT
                mqttTopic: topic
            };

            console.log(`[HiveMQ] 🌱 Đẩy dữ liệu MQTT đến PLANT 1 (Cây 1):`, sensorPayload);

            // Gửi dữ liệu đến ESP endpoint của backend
            const response = await axios.post(
                `${process.env.BACKEND_API_URL || 'http://localhost:3000'}/api/esp/data`,
                sensorPayload,
                {
                    timeout: 10000,
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log(`[HiveMQ] ✓ Dữ liệu MQTT đã được lưu cho Cây 1`);
            return response.data;

        } catch (error) {
            if (error.response) {
                console.error(`[HiveMQ] Backend lỗi (${error.response.status}):`, error.response.data);
            } else if (error.request) {
                console.error('[HiveMQ] Không nhận được phản hồi từ backend');
            } else {
                console.error('[HiveMQ] Lỗi gửi dữ liệu:', error.message);
            }
        }
    }

    /**
     * Xử lý dữ liệu từ ESP32 (SmartFarm/Report)
     * 🌱 Chuyển đổi định dạng ESP sang định dạng backend
     * 
     * Định dạng từ ESP:
     * {
     *   "Tem": 25.5,
     *   "Humi": 65,
     *   "Lux": 80,
     *   "Soil Raw": 550
     * }
     * 
     * Hoặc khi có lỗi cảm biến:
     * {
     *   "Tem": "ERROR",
     *   "Humi": "ERROR",
     *   "Lux": 80,
     *   "Soil Raw": "ERROR"
     * }
     * 
     * Chuyển thành định dạng backend:
     * {
     *   "deviceName": "Cây 1",
     *   "espDeviceId": "SmartFarm_ESP32",
     *   "temperature": 25.5,
     *   "airHumidity": 65,
     *   "light": 80,
     *   "soilMoisture": 550,
     *   "sensorStatus": {
     *     "temperature": true/false,
     *     "airHumidity": true/false,
     *     "light": true/false,
     *     "soilMoisture": true/false
     *   }
     * }
     */
    async handleSmartFarmReport(topic, data) {
        try {
            console.log(`[HiveMQ] 🌱 Xử lý dữ liệu ESP từ SmartFarm/Report`);

            // Track which sensors are working and which have errors
            const temValue = data['Tem'];
            const humiValue = data['Humi'];
            const luxValue = data['Lux'];
            const soilValue = data['Soil Raw'];

            const isTemWorking = temValue !== undefined && temValue !== 'ERROR';
            const isHumiWorking = humiValue !== undefined && humiValue !== 'ERROR';
            const isLuxWorking = luxValue !== undefined && luxValue !== 'ERROR';
            const isSoilWorking = soilValue !== undefined && soilValue !== 'ERROR';

            // Track disconnected sensors
            const disconnectedSensors = [];
            if (!isTemWorking) disconnectedSensors.push('temperature');
            if (!isHumiWorking) disconnectedSensors.push('airHumidity');
            if (!isLuxWorking) disconnectedSensors.push('light');
            if (!isSoilWorking) disconnectedSensors.push('soilMoisture');

            if (disconnectedSensors.length > 0) {
                console.warn(`[HiveMQ] ⚠️  Cảm biến bị lỗi: ${disconnectedSensors.join(', ')}`);
            }

            // Chuyển đổi định dạng từ ESP thành định dạng backend
            const sensorPayload = {
                deviceName: 'Cây 1',  // Always go to Plant 1
                espDeviceId: 'SmartFarm_ESP32',
                // Convert field names: Tem → temperature, Humi → airHumidity, Lux → light, Soil Raw → soilMoisture
                temperature: isTemWorking ? parseFloat(temValue) : 0,
                airHumidity: isHumiWorking ? parseFloat(humiValue) : 0,
                light: isLuxWorking ? parseFloat(luxValue) : 0,
                soilMoisture: isSoilWorking ? parseFloat(soilValue) : 0,
                // Sensor status: true = working, false = error/disconnected
                sensorStatus: {
                    temperature: isTemWorking,
                    airHumidity: isHumiWorking,
                    light: isLuxWorking,
                    soilMoisture: isSoilWorking
                },
                disconnectedSensors: disconnectedSensors,
                anomalies: [],
                alerts: [],
                source: 'mqtt',
                mqttTopic: topic
            };

            console.log(`[HiveMQ] 📊 Dữ liệu ESP được chuyển đổi:`, sensorPayload);

            // Gửi dữ liệu đến backend
            const response = await axios.post(
                `${process.env.BACKEND_API_URL || 'http://localhost:3000'}/api/esp/data`,
                sensorPayload,
                {
                    timeout: 10000,
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log(`[HiveMQ] ✓ Dữ liệu SmartFarm/Report đã được lưu vào Cây 1`);
            return response.data;

        } catch (error) {
            if (error.response) {
                console.error(`[HiveMQ] Backend lỗi (${error.response.status}):`, error.response.data);
            } else if (error.request) {
                console.error('[HiveMQ] Không nhận được phản hồi từ backend');
            } else {
                console.error('[HiveMQ] Lỗi xử lý SmartFarm/Report:', error.message);
            }
        }
    }

    /**
     * Xử lý dữ liệu trạng thái từ topic status
     */
    async handleStatusData(topic, data) {
        console.log(`[HiveMQ] Dữ liệu trạng thái từ ${topic}:`, data);
        // TODO: Xử lý dữ liệu trạng thái nếu cần (ví dụ: online/offline status)
    }

    /**
     * Gửi message tới một topic MQTT
     * @param {string} topic - Topic đích
     * @param {object} payload - Dữ liệu gửi đi
     * @param {object} options - Tùy chọn MQTT
     */
    async publish(topic, payload, options = {}) {
        if (!this.isConnected) {
            console.warn('[HiveMQ] Chưa kết nối, không thể publish');
            return false;
        }

        try {
            const message = JSON.stringify(payload);
            this.client.publish(topic, message, {
                qos: options.qos || 1,
                retain: options.retain || false,
                ...options
            });

            console.log(`[HiveMQ] ✓ Đã publish tới ${topic}:`, payload);
            return true;
        } catch (error) {
            console.error('[HiveMQ] Lỗi publish:', error.message);
            return false;
        }
    }

    /**
     * Gửi lệnh điều khiển cảm biến tới ESP32
     * Các lệnh được gửi tới topic "Server/Command"
     * 
     * Format command:
     * {
     *   "commandType": "setSensorControl",
     *   "desireLux": 80,           // 0-100 (light control)
     *   "desireSoilRaw": 550,      // Soil moisture ADC value
     *   "desireTem": 25,           // Desired temperature (for future use)
     *   "timestamp": "2024-01-01T00:00:00.000Z"
     * }
     */
    async sendSensorCommand(light, soilMoisture, temperature = null) {
        const topic = 'Server/Command';
        
        const payload = {
            commandType: 'setSensorControl',
            desireLux: Math.max(0, Math.min(100, parseInt(light))),
            desireSoilRaw: Math.max(0, Math.min(4095, parseInt(soilMoisture * 40.95))), // Convert 0-100 to 0-4095 ADC
            desireTem: temperature || null,
            timestamp: new Date().toISOString()
        };

        console.log(`[HiveMQ] 📤 Gửi lệnh điều khiển tới ESP32:`, payload);
        return this.publish(topic, payload, { qos: 1, retain: false });
    }

    /**
     * Gửi lệnh điều khiển tổng quát (công tắc, chế độ tự động, v.v.)
     * 
     * Format command:
     * {
     *   "commandType": "control",
     *   "action": "enableAutoMode" | "disableAutoMode" | "pumpOn" | "pumpOff" | etc,
     *   "params": { ... }
     * }
     */
    async sendControlCommand(action, params = {}) {
        const topic = 'Server/Command';
        
        const payload = {
            commandType: 'control',
            action,
            params: {
                ...params,
                timestamp: new Date().toISOString()
            }
        };

        console.log(`[HiveMQ] 📤 Gửi lệnh ${action}:`, payload);
        return this.publish(topic, payload, { qos: 1, retain: false });
    }

    /**
     * Gửi message ping để kiểm tra kết nối ESP32
     */
    async sendPing() {
        const topic = 'Server/Command';
        const payload = {
            commandType: 'ping',
            timestamp: new Date().toISOString()
        };

        console.log(`[HiveMQ] 📤 Gửi ping tới ESP32`);
        return this.publish(topic, payload, { qos: 1, retain: false });
    }

    /**
     * Gửi lệnh điều khiển
     * Ví dụ: bật/tắt máy bơm, chiếu sáng tự động
     */
    async sendCommand(treeId, command, params = {}) {
        const topic = `smartgarden/${treeId}/command`;
        const payload = {
            command,
            params,
            timestamp: new Date().toISOString()
        };

        return this.publish(topic, payload);
    }

    /**
     * Đóng kết nối MQTT
     */
    disconnect() {
        if (this.client) {
            this.client.end();
            this.isConnected = false;
            console.log('[HiveMQ] ✓ Đóng kết nối');
        }
    }

    /**
     * Lấy trạng thái kết nối
     */
    getStatus() {
        return {
            isConnected: this.isConnected,
            reconnectAttempts: this.reconnectAttempts,
            brokerUrl: process.env.HIVEMQ_BROKER_URL
        };
    }
}

// Singleton instance
export const hivemqService = new HiveMQService();

export default hivemqService;
