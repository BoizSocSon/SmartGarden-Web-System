// Threshold Configuration for Alert System
// Cấu hình ngưỡng cho hệ thống cảnh báo

export const THRESHOLD_CONFIG = {
    // Cấu hình chung
    ALERT_TIMEOUT_CHECK_INTERVAL: 60000, // Kiểm tra timeout mỗi 60 giây (ms)
    DEVICE_HEARTBEAT_TIMEOUT: 300000, // Device offline nếu không có heartbeat trong 5 phút (ms)
    DUPLICATE_ALERT_TIMEOUT: 3600000, // Không tạo alert trùng trong 1 giờ (ms)

    // Ngưỡng cảnh báo cho các loại cảm biến
    ALERT_THRESHOLDS: {
        // Nhiệt độ (độ C)
        TEMPERATURE: {
            CRITICAL_OFFSET: 5, // Critical nếu vượt/dưới ngưỡng > 5°C
            WARNING_OFFSET: 2,  // Warning nếu vượt/dưới ngưỡng > 2°C
            MESSAGE_CRITICAL: 'Nhiệt độ nguy hiểm',
            MESSAGE_WARNING: 'Nhiệt độ không tối ưu'
        },

        // Độ ẩm không khí (%)
        HUMIDITY: {
            CRITICAL_LOW_OFFSET: 15,  // Critical nếu dưới tối thiểu > 15%
            WARNING_LOW_OFFSET: 5,    // Warning nếu dưới tối thiểu > 5%
            CRITICAL_HIGH_OFFSET: 20, // Critical nếu vượt tối đa > 20%
            WARNING_HIGH_OFFSET: 10,  // Warning nếu vượt tối đa > 10%
            MESSAGE_CRITICAL_LOW: 'Độ ẩm nguy hiểm thấp - Rủi ro cứng cáp',
            MESSAGE_CRITICAL_HIGH: 'Độ ẩm nguy hiểm cao - Rủi ro nấm mốc',
            MESSAGE_WARNING_LOW: 'Độ ẩm thấp',
            MESSAGE_WARNING_HIGH: 'Độ ẩm cao'
        },

        // Ánh sáng (%)
        LIGHT: {
            CRITICAL_OFFSET: 30,  // Critical nếu dưới tối thiểu > 30%
            WARNING_OFFSET: 10,   // Warning nếu dưới tối thiểu > 10%
            MESSAGE_CRITICAL: 'Ánh sáng quá tối - Cây bị stress',
            MESSAGE_WARNING: 'Ánh sáng không đủ - Cây có thể bị yếu'
        },

        // Độ ẩm đất (%)
        SOIL_MOISTURE: {
            CRITICAL_LOW_OFFSET: 20,  // Critical nếu dưới tối thiểu > 20%
            WARNING_LOW_OFFSET: 10,   // Warning nếu dưới tối thiểu > 10%
            CRITICAL_HIGH_OFFSET: 30, // Critical nếu vượt tối đa > 30%
            WARNING_HIGH_OFFSET: 15,  // Warning nếu vượt tối đa > 15%
            MESSAGE_CRITICAL_LOW: 'Đất quá khô - Cây có thể chết',
            MESSAGE_CRITICAL_HIGH: 'Đất quá ướt - Rủi ro thối rễ',
            MESSAGE_WARNING_LOW: 'Đất khô - Cần tưới nước',
            MESSAGE_WARNING_HIGH: 'Đất ướt - Hạn chế tưới nước'
        }
    },

    // Cấu hình mặc định cho các loại cây
    DEFAULT_PLANT_SETTINGS: {
        // Cây hoa hồng
        'Rose': {
            optimalTemperatureMin: 18,
            optimalTemperatureMax: 25,
            optimalAirHumidityMin: 60,
            optimalAirHumidityMax: 80,
            optimalLightMin: 70,
            optimalLightMax: 100,
            optimalSoilMoistureMin: 40,
            optimalSoilMoistureMax: 70
        },
        // Cây lan
        'Orchid': {
            optimalTemperatureMin: 20,
            optimalTemperatureMax: 28,
            optimalAirHumidityMin: 50,
            optimalAirHumidityMax: 70,
            optimalLightMin: 50,
            optimalLightMax: 80,
            optimalSoilMoistureMin: 30,
            optimalSoilMoistureMax: 50
        },
        // Xương rồng
        'Cactus': {
            optimalTemperatureMin: 15,
            optimalTemperatureMax: 35,
            optimalAirHumidityMin: 20,
            optimalAirHumidityMax: 40,
            optimalLightMin: 80,
            optimalLightMax: 100,
            optimalSoilMoistureMin: 10,
            optimalSoilMoistureMax: 30
        },
        // Rau xanh
        'Vegetables': {
            optimalTemperatureMin: 18,
            optimalTemperatureMax: 25,
            optimalAirHumidityMin: 50,
            optimalAirHumidityMax: 70,
            optimalLightMin: 60,
            optimalLightMax: 90,
            optimalSoilMoistureMin: 50,
            optimalSoilMoistureMax: 75
        },
        // Cây cảnh lá xanh
        'Foliage': {
            optimalTemperatureMin: 16,
            optimalTemperatureMax: 26,
            optimalAirHumidityMin: 40,
            optimalAirHumidityMax: 60,
            optimalLightMin: 40,
            optimalLightMax: 70,
            optimalSoilMoistureMin: 35,
            optimalSoilMoistureMax: 60
        }
    },

    // Cấu hình severity classification
    SEVERITY_LEVELS: {
        CRITICAL: {
            level: 3,
            color: 'red',
            icon: '🔴',
            priority: 'highest',
            action_required: true,
            notify: true
        },
        WARNING: {
            level: 2,
            color: 'yellow',
            icon: '🟡',
            priority: 'high',
            action_required: false,
            notify: true
        },
        GOOD: {
            level: 1,
            color: 'green',
            icon: '🟢',
            priority: 'low',
            action_required: false,
            notify: false
        }
    },

    // Cấu hình device status
    DEVICE_STATUS: {
        ONLINE: {
            status: 'online',
            icon: '🟢',
            description: 'Thiết bị hoạt động bình thường'
        },
        OFFLINE: {
            status: 'offline',
            icon: '🔴',
            description: 'Thiết bị mất kết nối'
        },
        INACTIVE: {
            status: 'inactive',
            icon: '⚪',
            description: 'Thiết bị chưa kích hoạt'
        }
    },

    // Cấu hình chế độ cây
    PLANT_MODES: {
        AUTO: {
            mode: 'auto',
            description: 'Chế độ tự động điều chỉnh theo ngưỡng tối ưu',
            automatic: true
        },
        MANUAL: {
            mode: 'manual',
            description: 'Chế độ thủ công - User kiểm soát tất cả',
            automatic: false
        }
    },

    // Cấu hình lấy mẫu dữ liệu
    SAMPLING_CONFIG: {
        ESP32_INTERVAL: 30000, // ESP32 gửi dữ liệu mỗi 30 giây (ms)
        ALERT_CHECK_INTERVAL: 60000, // Kiểm tra cảnh báo mỗi 60 giây (ms)
        DATA_RETENTION_DAYS: 90, // Giữ dữ liệu trong 90 ngày
        ALERT_RETENTION_DAYS: 30, // Giữ cảnh báo trong 30 ngày
        BATCH_SIZE: 100 // Xử lý batch 100 reading cùng một lúc
    },

    // Cấu hình thông báo
    NOTIFICATION_CONFIG: {
        ENABLE_EMAIL: false,
        ENABLE_SMS: false,
        ENABLE_PUSH: true,
        CRITICAL_ALERT_REPEAT_INTERVAL: 300000, // Nhắc lại sau 5 phút nếu alert vẫn critical
        MAX_NOTIFICATIONS_PER_HOUR: 10 // Giới hạn 10 notifications/giờ
    }
};

// Hàm tính severity
export const calculateSeverity = (currentValue, optimalMin, optimalMax, sensorType) => {
    const config = THRESHOLD_CONFIG.ALERT_THRESHOLDS[sensorType];

    if (!config) return 'good';

    // Kiểm tra critical
    if (sensorType === 'TEMPERATURE') {
        if (currentValue < optimalMin - config.CRITICAL_OFFSET || 
            currentValue > optimalMax + config.CRITICAL_OFFSET) {
            return 'critical';
        }
    } else if (sensorType === 'HUMIDITY') {
        if (currentValue < optimalMin - config.CRITICAL_LOW_OFFSET ||
            currentValue > optimalMax + config.CRITICAL_HIGH_OFFSET) {
            return 'critical';
        }
    } else if (sensorType === 'LIGHT') {
        if (currentValue < optimalMin - config.CRITICAL_OFFSET) {
            return 'critical';
        }
    } else if (sensorType === 'SOIL_MOISTURE') {
        if (currentValue < optimalMin - config.CRITICAL_LOW_OFFSET ||
            currentValue > optimalMax + config.CRITICAL_HIGH_OFFSET) {
            return 'critical';
        }
    }

    // Kiểm tra warning
    if (currentValue < optimalMin || currentValue > optimalMax) {
        return 'warning';
    }

    return 'good';
};

// Hàm generate message
export const generateAlertMessage = (alertType, currentValue, optimalMin, optimalMax, severity) => {
    const config = THRESHOLD_CONFIG.ALERT_THRESHOLDS[alertType];
    if (!config) return 'Cảnh báo không xác định';

    if (severity === 'critical') {
        return config[`MESSAGE_CRITICAL`] || `${alertType} nguy hiểm`;
    } else if (severity === 'warning') {
        return config[`MESSAGE_WARNING`] || `${alertType} không tối ưu`;
    }

    return `${alertType}: ${currentValue} (Tối ưu: ${optimalMin}-${optimalMax})`;
};

export default THRESHOLD_CONFIG;
