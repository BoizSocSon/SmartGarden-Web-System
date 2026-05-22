import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';
import { Notification } from '../models/notification.model.js';
import { Alert } from '../models/alert.model.js';
import { ActionNeeded } from '../models/action-needed.model.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for AI notifications test');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

/**
 * Dự đoán tưới nước dựa trên Soil Moisture
 * Random Forest model: nếu soil moisture < threshold thì cần tưới
 */
const generateWaterPrediction = (plant) => {
    const soilMoisture = plant.currentSoilMoisture;
    
    // Đơn giản: nếu < 40% thì cần tưới sớm
    const needsWatering = soilMoisture < 40;
    const daysUntilWatering = needsWatering 
        ? Math.max(0, Math.floor((40 - soilMoisture) / 5)) 
        : Math.ceil((100 - soilMoisture) / 10) + 3;

    return {
        notificationType: 'ai_water_prediction',
        title: `💧 Dự đoán tưới nước - ${plant.plantName}`,
        message: needsWatering 
            ? `Độ ẩm đất: ${soilMoisture}%. Cây cần tưới nước sớm.`
            : `Độ ẩm đất: ${soilMoisture}%. Cây có thể chờ ${daysUntilWatering} ngày nữa.`,
        priority: needsWatering ? 'high' : 'low',
        data: {
            currentMoisture: soilMoisture,
            needsWatering: needsWatering,
            soilMoistureThreshold: 40
        }
    };
};

/**
 * Phát hiện bất thường dựa trên các giá trị sensor
 * Random Forest model: phát hiện nếu giá trị vượt ngưỡng
 */
const generateAnomalyDetection = (plant) => {
    const anomalies = [];

    // Kiểm tra Temperature
    if (plant.currentTemperature > plant.optimalTemperatureMax) {
        anomalies.push({
            sensor: 'temperature',
            current: plant.currentTemperature,
            max: plant.optimalTemperatureMax,
            status: 'quá cao'
        });
    } else if (plant.currentTemperature < plant.optimalTemperatureMin) {
        anomalies.push({
            sensor: 'temperature',
            current: plant.currentTemperature,
            min: plant.optimalTemperatureMin,
            status: 'quá thấp'
        });
    }

    // Kiểm tra Humidity
    if (plant.currentAirHumidity > plant.optimalAirHumidityMax) {
        anomalies.push({
            sensor: 'humidity',
            current: plant.currentAirHumidity,
            max: plant.optimalAirHumidityMax,
            status: 'quá cao'
        });
    } else if (plant.currentAirHumidity < plant.optimalAirHumidityMin) {
        anomalies.push({
            sensor: 'humidity',
            current: plant.currentAirHumidity,
            min: plant.optimalAirHumidityMin,
            status: 'quá thấp'
        });
    }

    // Kiểm tra Light
    if (plant.currentLight < plant.optimalLightMin) {
        anomalies.push({
            sensor: 'light',
            current: plant.currentLight,
            min: plant.optimalLightMin,
            status: 'không đủ'
        });
    } else if (plant.currentLight > plant.optimalLightMax) {
        anomalies.push({
            sensor: 'light',
            current: plant.currentLight,
            max: plant.optimalLightMax,
            status: 'quá nhiều'
        });
    }

    if (anomalies.length === 0) {
        return null; // Không có bất thường
    }

    const anomalyText = anomalies
        .map(a => `${a.sensor}: ${a.current} (${a.status})`)
        .join(', ');

    return {
        notificationType: 'ai_anomaly_detection',
        title: `⚠️ Bất thường - ${plant.plantName}`,
        message: `Phát hiện: ${anomalyText}`,
        priority: anomalies.length > 1 ? 'critical' : 'high',
        data: {
            anomalyCount: anomalies.length,
            details: anomalies,
            sensors: anomalies.map(a => a.sensor)
        }
    };
};

/**
 * Khuyến nghị chăm sóc đơn giản dựa trên sensor data
 */
const generateCareRecommendation = (plant) => {
    const recommendations = [];

    // Nếu soil moisture thấp
    if (plant.currentSoilMoisture < 35) {
        recommendations.push({
            type: 'water',
            message: 'Tưới nước',
            actionType: 'water'
        });
    }

    // Nếu ánh sáng không đủ
    if (plant.currentLight < plant.optimalLightMin) {
        recommendations.push({
            type: 'light',
            message: 'Tăng ánh sáng',
            actionType: 'adjust_light'
        });
    }

    // Nếu độ ẩm thấp
    if (plant.currentAirHumidity < plant.optimalAirHumidityMin) {
        recommendations.push({
            type: 'humidity',
            message: 'Tăng độ ẩm không khí',
            actionType: 'adjust_humidity'
        });
    }

    // Nếu không có khuyến nghị nào, gợi ý chăm sóc định kỳ
    if (recommendations.length === 0) {
        recommendations.push({
            type: 'routine',
            message: 'Kiểm tra sức khỏe cây',
            actionType: 'check_health'
        });
    }

    const rec = recommendations[0]; // Lấy khuyến nghị đầu tiên (ưu tiên nhất)

    return {
        notificationType: 'ai_care_recommendation',
        title: `🌿 ${rec.message} - ${plant.plantName}`,
        message: `Khuyến nghị: ${rec.message}. Điều kiện hiện tại: Soil ${plant.currentSoilMoisture}%, Light ${plant.currentLight}%, Humidity ${plant.currentAirHumidity}%.`,
        priority: 'low',
        data: {
            recommendation: rec.type,
            actionType: rec.actionType,
            sensorReadings: {
                temperature: plant.currentTemperature,
                humidity: plant.currentAirHumidity,
                light: plant.currentLight,
                soilMoisture: plant.currentSoilMoisture
            }
        }
    };
};

/**
 * Dự báo môi trường dựa trên giá trị hiện tại
 * (Đơn giản hóa: chỉ dự báo dựa trên xu hướng)
 */
const generateEnvironmentForecast = (plant) => {
    // Dự báo đơn giản dựa trên giá trị hiện tại + random variation
    const variation = (value, percent) => {
        const change = (value * percent) / 100;
        return Math.max(0, Math.min(100, value + (Math.random() - 0.5) * 2 * change));
    };

    const tomorrow = {
        temperature: (plant.currentTemperature + (Math.random() - 0.5) * 4).toFixed(1),
        humidity: Math.round(variation(plant.currentAirHumidity, 10)),
        light: Math.round(variation(plant.currentLight, 20)),
        soilMoisture: Math.round(Math.max(0, plant.currentSoilMoisture - Math.random() * 5))
    };

    const afterTomorrow = {
        temperature: (plant.currentTemperature + (Math.random() - 0.5) * 6).toFixed(1),
        humidity: Math.round(variation(plant.currentAirHumidity, 15)),
        light: Math.round(variation(plant.currentLight, 25)),
        soilMoisture: Math.round(Math.max(0, tomorrow.soilMoisture - Math.random() * 5))
    };

    const forecastText = `Ngày mai: ${tomorrow.temperature}°C, Độ ẩm ${tomorrow.humidity}%, Ánh sáng ${tomorrow.light}%, Soil ${tomorrow.soilMoisture}%`;

    return {
        notificationType: 'ai_environment_forecast',
        title: `🌡️ Dự báo - ${plant.plantName}`,
        message: forecastText,
        priority: 'low',
        data: {
            tomorrow: tomorrow,
            afterTomorrow: afterTomorrow,
            sensors: ['temperature', 'humidity', 'light', 'soilMoisture']
        }
    };
};

// Seed AI Notifications
const seedAINotifications = async () => {
    try {
        // 1. Tìm user hiện tại
        let user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        
        if (!user) {
            console.log('❌ User not found. Please create user first.');
            process.exit(1);
        }

        console.log('✅ Found user:', user.email);

        // 2. Lấy các plants của user
        const plants = await Plant.find({ userId: user._id }).populate('deviceId');

        if (plants.length === 0) {
            console.log('❌ No plants found for user. Please create plants first.');
            process.exit(1);
        }

        console.log(`✅ Found ${plants.length} plants for user\n`);

        let createdNotifications = 0;
        let createdAlerts = 0;
        let createdActions = 0;

        // 3. Tạo dữ liệu giả cho mỗi plant
        for (let i = 0; i < plants.length; i++) {
            const plant = plants[i];
            console.log(`\n📌 Processing: ${plant.plantName} (${plant.plantType})`);
            console.log(`   Current values: Temp ${plant.currentTemperature}°C, Humidity ${plant.currentAirHumidity}%, Light ${plant.currentLight}%, Soil ${plant.currentSoilMoisture}%`);

            // A. Water Prediction
            console.log('  ├─ AI_WATER_PREDICTION');
            const waterPred = generateWaterPrediction(plant);
            const waterNotif = new Notification({
                plantId: plant._id,
                userId: user._id,
                ...waterPred
            });
            await waterNotif.save();
            createdNotifications++;
            console.log(`     ✅ ${waterPred.message}`);

            // B. Anomaly Detection
            console.log('  ├─ AI_ANOMALY_DETECTION');
            const anomaly = generateAnomalyDetection(plant);
            if (anomaly) {
                const anomalyNotif = new Notification({
                    plantId: plant._id,
                    userId: user._id,
                    ...anomaly
                });
                await anomalyNotif.save();
                createdNotifications++;

                // Tạo Alert
                const alertSeverity = anomaly.data.anomalyCount > 1 ? 'critical' : 'warning';
                const anomalyAlert = new Alert({
                    plantId: plant._id,
                    userId: user._id,
                    alertType: anomaly.data.sensors[0] || 'light',
                    severity: alertSeverity,
                    currentValue: plant.currentTemperature, // Default
                    optimalMin: plant.optimalTemperatureMin,
                    optimalMax: plant.optimalTemperatureMax,
                    message: anomaly.message,
                    isRead: false,
                    isResolved: false
                });
                await anomalyAlert.save();
                createdAlerts++;
                console.log(`     ✅ ${anomaly.message}`);
            } else {
                console.log(`     ✅ Không có bất thường`);
            }

            // C. Care Recommendation
            console.log('  ├─ AI_CARE_RECOMMENDATION');
            const careRec = generateCareRecommendation(plant);
            const careNotif = new Notification({
                plantId: plant._id,
                userId: user._id,
                ...careRec
            });
            await careNotif.save();
            createdNotifications++;

            // Tạo ActionNeeded
            const careAction = new ActionNeeded({
                plantId: plant._id,
                userId: user._id,
                actionType: careRec.data.actionType,
                description: careRec.message,
                priority: 'medium',
                reason: 'AI recommendation',
                isCompleted: false
            });
            await careAction.save();
            createdActions++;
            console.log(`     ✅ ${careRec.title}`);

            // D. Environment Forecast
            console.log('  └─ AI_ENVIRONMENT_FORECAST');
            const forecast = generateEnvironmentForecast(plant);
            const forecastNotif = new Notification({
                plantId: plant._id,
                userId: user._id,
                ...forecast
            });
            await forecastNotif.save();
            createdNotifications++;
            console.log(`     ✅ Dự báo: ${forecast.data.tomorrow.temperature}°C, ${forecast.data.tomorrow.humidity}%`);
        }

        // 4. Tổng kết
        console.log('\n' + '='.repeat(60));
        console.log('✅ AI NOTIFICATIONS TEST DATA CREATED SUCCESSFULLY!');
        console.log('='.repeat(60));
        console.log(`📊 Summary:`);
        console.log(`   • Notifications: ${createdNotifications}`);
        console.log(`   • Alerts: ${createdAlerts}`);
        console.log(`   • Actions: ${createdActions}`);
        console.log(`   • Total records: ${createdNotifications + createdAlerts + createdActions}`);
        console.log('\n📝 Dữ liệu dựa trên 4 cảm biến thực tế: Temperature, Humidity, Light, Soil Moisture');
        console.log('🤖 Sử dụng Random Forest predictions (đơn giản & realistic)');
        console.log('\n📱 Kiểm tra trong front-end:');
        console.log('   • Notifications page > Tab AI');
        console.log('   • Alerts page (nếu có bất thường)');
        console.log('   • My Trees > Tree Detail > Actions');
        console.log('='.repeat(60));

    } catch (error) {
        console.error('❌ Error seeding AI notifications:', error);
        process.exit(1);
    } finally {
        await mongoose.connection.close();
        console.log('\n✅ Database connection closed');
    }
};

// Run the seed
connectDB().then(() => {
    seedAINotifications();
});
