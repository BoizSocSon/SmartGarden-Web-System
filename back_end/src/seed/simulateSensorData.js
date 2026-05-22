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
        console.log('✅ MongoDB connected for sensor simulation');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Hàm generate dữ liệu cảm biến có biến động (mô phỏng ESP32 gửi lên)
const generateSensorReading = (optimal, deviation = 5) => {
    // Tạo dữ liệu với biến động nhỏ quanh giá trị tối ưu
    const randomDeviation = (Math.random() - 0.5) * deviation * 2;
    const baseValue = (optimal.min + optimal.max) / 2;
    const value = Math.max(optimal.min - 10, Math.min(optimal.max + 10, baseValue + randomDeviation));
    return Math.round(value * 10) / 10;
};

// Hàm kiểm tra ngưỡng và tạo cảnh báo
const checkThresholdsAndCreateAlerts = async (plant, sensorData) => {
    const alerts = [];

    // Kiểm tra nhiệt độ
    if (sensorData.temperature < plant.optimalTemperatureMin || 
        sensorData.temperature > plant.optimalTemperatureMax) {
        const severity = sensorData.temperature < plant.optimalTemperatureMin - 5 ||
                        sensorData.temperature > plant.optimalTemperatureMax + 5 ? 'critical' : 'warning';
        
        const existingAlert = await Alert.findOne({
            plantId: plant._id,
            alertType: 'temperature',
            isResolved: false
        });

        if (!existingAlert) {
            const alert = await Alert.create({
                plantId: plant._id,
                userId: plant.userId,
                alertType: 'temperature',
                severity,
                currentValue: sensorData.temperature,
                optimalMin: plant.optimalTemperatureMin,
                optimalMax: plant.optimalTemperatureMax,
                message: `🌡️ Nhiệt độ ${sensorData.temperature}°C nằm ngoài phạm vi tối ưu`
            });
            alerts.push(alert);
        }
    }

    // Kiểm tra độ ẩm không khí
    if (sensorData.airHumidity < plant.optimalAirHumidityMin || 
        sensorData.airHumidity > plant.optimalAirHumidityMax) {
        const severity = sensorData.airHumidity < plant.optimalAirHumidityMin - 10 ? 'critical' : 'warning';
        
        const existingAlert = await Alert.findOne({
            plantId: plant._id,
            alertType: 'humidity',
            isResolved: false
        });

        if (!existingAlert) {
            const alert = await Alert.create({
                plantId: plant._id,
                userId: plant.userId,
                alertType: 'humidity',
                severity,
                currentValue: sensorData.airHumidity,
                optimalMin: plant.optimalAirHumidityMin,
                optimalMax: plant.optimalAirHumidityMax,
                message: `💧 Độ ẩm ${sensorData.airHumidity}% nằm ngoài phạm vi tối ưu`
            });
            alerts.push(alert);
        }
    }

    // Kiểm tra ánh sáng
    if (sensorData.light < plant.optimalLightMin) {
        const severity = sensorData.light < plant.optimalLightMin - 20 ? 'critical' : 'warning';
        
        const existingAlert = await Alert.findOne({
            plantId: plant._id,
            alertType: 'light',
            isResolved: false
        });

        if (!existingAlert) {
            const alert = await Alert.create({
                plantId: plant._id,
                userId: plant.userId,
                alertType: 'light',
                severity,
                currentValue: sensorData.light,
                optimalMin: plant.optimalLightMin,
                optimalMax: plant.optimalLightMax,
                message: `💡 Cường độ ánh sáng ${sensorData.light}% quá thấp`
            });
            alerts.push(alert);
        }
    }

    // Kiểm tra độ ẩm đất
    if (sensorData.soilMoisture < plant.optimalSoilMoistureMin) {
        const severity = sensorData.soilMoisture < plant.optimalSoilMoistureMin - 15 ? 'critical' : 'warning';
        
        const existingAlert = await Alert.findOne({
            plantId: plant._id,
            alertType: 'soilMoisture',
            isResolved: false
        });

        if (!existingAlert) {
            const alert = await Alert.create({
                plantId: plant._id,
                userId: plant.userId,
                alertType: 'soilMoisture',
                severity,
                currentValue: sensorData.soilMoisture,
                optimalMin: plant.optimalSoilMoistureMin,
                optimalMax: plant.optimalSoilMoistureMax,
                message: `🌊 Đất khô - Độ ẩm ${sensorData.soilMoisture}% quá thấp`
            });
            alerts.push(alert);
        }
    }

    return alerts;
};

// Hàm mô phỏng dữ liệu từ ESP32
const simulateESP32SensorData = async (durationInSeconds = 60, intervalInSeconds = 10) => {
    try {
        const user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        if (!user) {
            console.error('❌ User not found');
            return;
        }

        const plants = await Plant.find({ userId: user._id });
        if (plants.length === 0) {
            console.error('❌ No plants found');
            return;
        }

        // Cập nhật trạng thái device thành online
        await Device.updateMany(
            { userId: user._id },
            { status: 'online', lastHeartbeat: new Date() }
        );

        console.log('\n🌐 ESP32 SENSOR DATA SIMULATION');
        console.log(`📊 Simulating for ${durationInSeconds} seconds with ${intervalInSeconds}s interval\n`);

        const startTime = Date.now();
        let iterations = 0;

        // Mô phỏng dữ liệu liên tục từ ESP32
        while (Date.now() - startTime < durationInSeconds * 1000) {
            iterations++;
            const timestamp = new Date();
            console.log(`\n[${timestamp.toLocaleTimeString()}] 📡 Iteration ${iterations}`);
            console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

            // Xử lý mỗi cây
            for (const plant of plants) {
                try {
                    // Generate dữ liệu cảm biến mô phỏng ESP32
                    const sensorData = {
                        temperature: generateSensorReading({
                            min: plant.optimalTemperatureMin,
                            max: plant.optimalTemperatureMax
                        }),
                        airHumidity: generateSensorReading({
                            min: plant.optimalAirHumidityMin,
                            max: plant.optimalAirHumidityMax
                        }),
                        light: generateSensorReading({
                            min: plant.optimalLightMin,
                            max: plant.optimalLightMax
                        }),
                        soilMoisture: generateSensorReading({
                            min: plant.optimalSoilMoistureMin,
                            max: plant.optimalSoilMoistureMax
                        })
                    };

                    // Lưu dữ liệu cảm biến
                    const savedSensorData = await SensorData.create({
                        plantId: plant._id,
                        deviceId: plant.deviceId.toString(),
                        ...sensorData
                    });

                    // Cập nhật giá trị hiện tại của cây
                    await Plant.updateOne(
                        { _id: plant._id },
                        {
                            currentTemperature: sensorData.temperature,
                            currentAirHumidity: sensorData.airHumidity,
                            currentLight: sensorData.light,
                            currentSoilMoisture: sensorData.soilMoisture
                        }
                    );

                    // Kiểm tra ngưỡng và tạo cảnh báo nếu cần
                    const alerts = await checkThresholdsAndCreateAlerts(plant, sensorData);

                    // Hiển thị thông tin
                    console.log(`\n   🌱 ${plant.plantName}`);
                    console.log(`      Temperature: ${sensorData.temperature}°C (${plant.optimalTemperatureMin}-${plant.optimalTemperatureMax}°C)`);
                    console.log(`      Humidity: ${sensorData.airHumidity}% (${plant.optimalAirHumidityMin}-${plant.optimalAirHumidityMax}%)`);
                    console.log(`      Light: ${sensorData.light}% (${plant.optimalLightMin}-${plant.optimalLightMax}%)`);
                    console.log(`      Soil: ${sensorData.soilMoisture}% (${plant.optimalSoilMoistureMin}-${plant.optimalSoilMoistureMax}%)`);

                    if (alerts.length > 0) {
                        console.log(`      🚨 ${alerts.length} alert(s) generated`);
                    }

                } catch (error) {
                    console.error(`      ❌ Error processing ${plant.plantName}:`, error.message);
                }
            }

            // Đợi trước khi gửi lần tiếp theo (mô phỏng khoảng thời gian ESP32 gửi dữ liệu)
            if (Date.now() - startTime < durationInSeconds * 1000) {
                console.log(`\n⏳ Waiting ${intervalInSeconds}s for next reading...`);
                await new Promise(resolve => setTimeout(resolve, intervalInSeconds * 1000));
            }
        }

        console.log(`\n✅ Simulation completed! (${iterations} iterations)\n`);

        // Hiển thị thống kê
        console.log('📊 SIMULATION STATISTICS:');
        console.log(`   • Total readings: ${iterations * plants.length}`);
        const totalAlerts = await Alert.countDocuments({ userId: user._id });
        console.log(`   • Total alerts generated: ${totalAlerts}`);
        console.log(`   • Plants monitored: ${plants.length}\n`);

    } catch (error) {
        console.error('❌ Error during simulation:', error);
    } finally {
        await mongoose.connection.close();
    }
};

// Chạy mô phỏng
// Tham số: durationInSeconds (mặc định 60s), intervalInSeconds (mặc định 10s)
connectDB().then(() => simulateESP32SensorData(120, 15)); // Chạy 120 giây, mỗi 15 giây lấy một lần dữ liệu

export { simulateESP32SensorData, generateSensorReading, checkThresholdsAndCreateAlerts };
