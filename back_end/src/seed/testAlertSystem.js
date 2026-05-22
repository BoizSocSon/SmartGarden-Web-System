import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';
import { SensorData } from '../models/sensor-data.model.js';
import { Alert } from '../models/alert.model.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for alert testing');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Hàm kiểm tra ngưỡng và tạo cảnh báo
const checkAndCreateAlert = async (plant, sensorData) => {
    const alerts = [];

    // Kiểm tra nhiệt độ
    if (sensorData.temperature < plant.optimalTemperatureMin || 
        sensorData.temperature > plant.optimalTemperatureMax) {
        const severity = sensorData.temperature < plant.optimalTemperatureMin - 5 ||
                        sensorData.temperature > plant.optimalTemperatureMax + 5 ? 'critical' : 'warning';
        
        alerts.push({
            alertType: 'temperature',
            severity,
            currentValue: sensorData.temperature,
            optimalMin: plant.optimalTemperatureMin,
            optimalMax: plant.optimalTemperatureMax,
            message: `🌡️ Nhiệt độ ${sensorData.temperature}°C nằm ngoài phạm vi tối ưu (${plant.optimalTemperatureMin}°C - ${plant.optimalTemperatureMax}°C)`
        });
    }

    // Kiểm tra độ ẩm không khí
    if (sensorData.airHumidity < plant.optimalAirHumidityMin || 
        sensorData.airHumidity > plant.optimalAirHumidityMax) {
        const severity = sensorData.airHumidity < plant.optimalAirHumidityMin - 10 ? 'critical' : 'warning';
        
        alerts.push({
            alertType: 'humidity',
            severity,
            currentValue: sensorData.airHumidity,
            optimalMin: plant.optimalAirHumidityMin,
            optimalMax: plant.optimalAirHumidityMax,
            message: `💧 Độ ẩm ${sensorData.airHumidity}% nằm ngoài phạm vi tối ưu (${plant.optimalAirHumidityMin}% - ${plant.optimalAirHumidityMax}%)`
        });
    }

    // Kiểm tra ánh sáng
    if (sensorData.light < plant.optimalLightMin || 
        sensorData.light > plant.optimalLightMax) {
        const severity = sensorData.light < plant.optimalLightMin ? 'warning' : 'good';
        
        alerts.push({
            alertType: 'light',
            severity,
            currentValue: sensorData.light,
            optimalMin: plant.optimalLightMin,
            optimalMax: plant.optimalLightMax,
            message: `💡 Cường độ ánh sáng ${sensorData.light}% nằm ngoài phạm vi tối ưu (${plant.optimalLightMin}% - ${plant.optimalLightMax}%)`
        });
    }

    // Kiểm tra độ ẩm đất
    if (sensorData.soilMoisture < plant.optimalSoilMoistureMin || 
        sensorData.soilMoisture > plant.optimalSoilMoistureMax) {
        const severity = sensorData.soilMoisture < plant.optimalSoilMoistureMin - 10 ? 'critical' : 'warning';
        
        alerts.push({
            alertType: 'soilMoisture',
            severity,
            currentValue: sensorData.soilMoisture,
            optimalMin: plant.optimalSoilMoistureMin,
            optimalMax: plant.optimalSoilMoistureMax,
            message: `🌊 Độ ẩm đất ${sensorData.soilMoisture}% nằm ngoài phạm vi tối ưu (${plant.optimalSoilMoistureMin}% - ${plant.optimalSoilMoistureMax}%)`
        });
    }

    // Lưu các cảnh báo vào database
    const createdAlerts = [];
    for (const alert of alerts) {
        try {
            const newAlert = await Alert.create({
                plantId: plant._id,
                userId: plant.userId,
                ...alert
            });
            createdAlerts.push(newAlert);
        } catch (error) {
            console.error('❌ Error creating alert:', error.message);
        }
    }

    return createdAlerts;
};

// Hàm test hệ thống cảnh báo
const testAlertSystem = async () => {
    try {
        // 1. Tìm user
        let user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        if (!user) {
            console.error('❌ User not found');
            return;
        }

        const userId = user._id;

        // 2. Lấy các cây
        const plants = await Plant.find({ userId }).limit(3);
        if (plants.length === 0) {
            console.error('❌ No plants found');
            return;
        }

        console.log('\n🧪 TEST ALERT SYSTEM\n');
        console.log(`📊 Testing with ${plants.length} plants\n`);

        // 3. Test các kịch bản cảnh báo khác nhau
        const testScenarios = [
            {
                name: 'Nhiệt độ quá cao',
                sensorData: {
                    temperature: 40, // Vượt ngưỡng tối đa
                    airHumidity: 65,
                    light: 75,
                    soilMoisture: 55
                }
            },
            {
                name: 'Nhiệt độ quá thấp',
                sensorData: {
                    temperature: 10, // Dưới ngưỡng tối thiểu
                    airHumidity: 65,
                    light: 75,
                    soilMoisture: 55
                }
            },
            {
                name: 'Độ ẩm không khí quá thấp (cảnh báo)',
                sensorData: {
                    temperature: 22,
                    airHumidity: 25, // Dưới ngưỡng tối thiểu
                    light: 75,
                    soilMoisture: 55
                }
            },
            {
                name: 'Thiếu ánh sáng',
                sensorData: {
                    temperature: 22,
                    airHumidity: 65,
                    light: 15, // Dưới ngưỡng tối thiểu
                    soilMoisture: 55
                }
            },
            {
                name: 'Đất quá khô (cảnh báo nghiêm trọng)',
                sensorData: {
                    temperature: 22,
                    airHumidity: 65,
                    light: 75,
                    soilMoisture: 10 // Quá khô
                }
            },
            {
                name: 'Các chỉ số bình thường',
                sensorData: {
                    temperature: 22,
                    airHumidity: 65,
                    light: 75,
                    soilMoisture: 55
                }
            }
        ];

        // 4. Chạy các kịch bản test
        for (let i = 0; i < plants.length; i++) {
            const plant = plants[i];
            const scenario = testScenarios[i];

            console.log(`\n📌 Plant: ${plant.plantName} (ID: ${plant._id})`);
            console.log(`   Type: ${plant.plantType}`);
            console.log(`   Scenario: ${scenario.name}`);
            console.log(`   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

            // Tạo dữ liệu cảm biến
            const sensorData = await SensorData.create({
                plantId: plant._id,
                deviceId: plant.deviceId.toString(),
                ...scenario.sensorData
            });

            console.log(`   📊 Sensor Data:`);
            console.log(`      • Temperature: ${scenario.sensorData.temperature}°C`);
            console.log(`      • Humidity: ${scenario.sensorData.airHumidity}%`);
            console.log(`      • Light: ${scenario.sensorData.light}%`);
            console.log(`      • Soil Moisture: ${scenario.sensorData.soilMoisture}%`);

            // Kiểm tra ngưỡng và tạo cảnh báo
            const createdAlerts = await checkAndCreateAlert(plant, scenario.sensorData);

            // Cập nhật giá trị hiện tại của cây
            await Plant.updateOne(
                { _id: plant._id },
                {
                    currentTemperature: scenario.sensorData.temperature,
                    currentAirHumidity: scenario.sensorData.airHumidity,
                    currentLight: scenario.sensorData.light,
                    currentSoilMoisture: scenario.sensorData.soilMoisture
                }
            );

            if (createdAlerts.length > 0) {
                console.log(`\n   🚨 Alerts Created: ${createdAlerts.length}`);
                createdAlerts.forEach(alert => {
                    const severityIcon = alert.severity === 'critical' ? '🔴' : 
                                        alert.severity === 'warning' ? '🟡' : '🟢';
                    console.log(`      ${severityIcon} [${alert.severity.toUpperCase()}] ${alert.message}`);
                });
            } else {
                console.log(`   ✅ No alerts - All parameters are within optimal range!`);
            }
        }

        // 5. Hiển thị thống kê cảnh báo
        console.log(`\n\n📈 ALERT STATISTICS\n`);
        const totalAlerts = await Alert.countDocuments({ userId });
        const criticalAlerts = await Alert.countDocuments({ userId, severity: 'critical' });
        const warningAlerts = await Alert.countDocuments({ userId, severity: 'warning' });
        const unreadAlerts = await Alert.countDocuments({ userId, isRead: false });

        console.log(`   📊 Total Alerts: ${totalAlerts}`);
        console.log(`   🔴 Critical: ${criticalAlerts}`);
        console.log(`   🟡 Warning: ${warningAlerts}`);
        console.log(`   📬 Unread: ${unreadAlerts}`);

        console.log('\n✅ Alert system test completed successfully!\n');

    } catch (error) {
        console.error('❌ Error during alert testing:', error);
    } finally {
        await mongoose.connection.close();
    }
};

// Chạy test
connectDB().then(() => testAlertSystem());

export { testAlertSystem, checkAndCreateAlert };
