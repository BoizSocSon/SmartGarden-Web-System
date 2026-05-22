import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';
import { SensorData } from '../models/sensor-data.model.js';
import { Alert } from '../models/alert.model.js';
import { ActionNeeded } from '../models/action-needed.model.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for comprehensive test');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Hàm reset dữ liệu test
const resetTestData = async (userId) => {
    try {
        // Xóa tất cả dữ liệu cảm biến
        await SensorData.deleteMany({ });
        
        // Xóa tất cả cảnh báo
        await Alert.deleteMany({ userId });
        
        // Xóa tất cả actions needed
        await ActionNeeded.deleteMany({ userId });

        console.log('✅ Test data cleared\n');
    } catch (error) {
        console.error('❌ Error clearing test data:', error);
    }
};

// Hàm chạy toàn bộ test suite
const runComprehensiveTests = async () => {
    try {
        // 1. Kết nối database
        console.log('🔧 Setting up test environment...\n');
        
        const user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        if (!user) {
            console.error('❌ Test user not found. Please run seedTestData.js first.');
            return;
        }

        const userId = user._id;

        // 2. Reset dữ liệu cũ
        await resetTestData(userId);

        // 3. Cập nhật trạng thái device
        console.log('📱 Updating device statuses...');
        const devicesOnline = await Device.updateMany(
            { userId },
            { status: 'online', lastHeartbeat: new Date() }
        );
        console.log(`✅ Updated ${devicesOnline.modifiedCount} devices to online\n`);

        // 4. Lấy thông tin cây
        const plants = await Plant.find({ userId }).limit(5);
        console.log(`🌱 Found ${plants.length} plants for testing\n`);

        if (plants.length === 0) {
            console.log('❌ No plants found. Please create plants first.');
            return;
        }

        // 5. Test alert system
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🚨 TEST 1: ALERT SYSTEM');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // Tạo dữ liệu cảm biến với vấn đề
        const problematicReadings = [
            {
                plantId: plants[0]._id,
                data: {
                    temperature: 40, // Quá nóng
                    airHumidity: 40,
                    light: 80,
                    soilMoisture: 50
                },
                description: 'Heat stress detected'
            },
            {
                plantId: plants[1]._id,
                data: {
                    temperature: 22,
                    airHumidity: 50,
                    light: 20, // Thiếu ánh sáng
                    soilMoisture: 55
                },
                description: 'Insufficient light'
            },
            {
                plantId: plants[2]._id,
                data: {
                    temperature: 22,
                    airHumidity: 65,
                    light: 70,
                    soilMoisture: 8 // Đất quá khô
                },
                description: 'Soil too dry'
            }
        ];

        for (const reading of problematicReadings) {
            const plant = plants.find(p => p._id.toString() === reading.plantId.toString());
            console.log(`📌 Plant: ${plant.plantName}`);
            console.log(`   Issue: ${reading.description}\n`);

            // Lưu dữ liệu cảm biến
            const sensorData = await SensorData.create({
                plantId: reading.plantId,
                deviceId: plant.deviceId.toString(),
                ...reading.data
            });

            // Kiểm tra ngưỡng
            const alerts = [];

            if (reading.data.temperature > plant.optimalTemperatureMax + 5) {
                alerts.push(
                    await Alert.create({
                        plantId: reading.plantId,
                        userId,
                        alertType: 'temperature',
                        severity: 'critical',
                        currentValue: reading.data.temperature,
                        optimalMin: plant.optimalTemperatureMin,
                        optimalMax: plant.optimalTemperatureMax,
                        message: `🌡️ Temperature critical: ${reading.data.temperature}°C`
                    })
                );
            }

            if (reading.data.light < plant.optimalLightMin) {
                alerts.push(
                    await Alert.create({
                        plantId: reading.plantId,
                        userId,
                        alertType: 'light',
                        severity: 'warning',
                        currentValue: reading.data.light,
                        optimalMin: plant.optimalLightMin,
                        optimalMax: plant.optimalLightMax,
                        message: `💡 Insufficient light: ${reading.data.light}%`
                    })
                );
            }

            if (reading.data.soilMoisture < plant.optimalSoilMoistureMin - 20) {
                alerts.push(
                    await Alert.create({
                        plantId: reading.plantId,
                        userId,
                        alertType: 'soilMoisture',
                        severity: 'critical',
                        currentValue: reading.data.soilMoisture,
                        optimalMin: plant.optimalSoilMoistureMin,
                        optimalMax: plant.optimalSoilMoistureMax,
                        message: `💧 Soil moisture critical: ${reading.data.soilMoisture}%`
                    })
                );
            }

            // Cập nhật plant
            await Plant.updateOne(
                { _id: reading.plantId },
                {
                    currentTemperature: reading.data.temperature,
                    currentAirHumidity: reading.data.airHumidity,
                    currentLight: reading.data.light,
                    currentSoilMoisture: reading.data.soilMoisture
                }
            );

            console.log(`   Alerts Created: ${alerts.length}`);
            alerts.forEach(alert => {
                const icon = alert.severity === 'critical' ? '🔴' : '🟡';
                console.log(`   ${icon} ${alert.alertType}: ${alert.message}`);
            });
            console.log();
        }

        // 6. Test manual mode
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🎮 TEST 2: MANUAL MODE');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        if (plants.length > 0) {
            const testPlant = plants[0];
            console.log(`📌 Plant: ${testPlant.plantName}`);
            console.log(`   Switching to manual mode...\n`);

            const updatedPlant = await Plant.findByIdAndUpdate(
                testPlant._id,
                {
                    autoMode: false,
                    manualLight: 80,
                    manualTemperature: 24,
                    manualAirHumidity: 70,
                    manualSoilMoisture: 60
                },
                { new: true }
            );

            console.log(`   ✅ Mode: MANUAL`);
            console.log(`   Light: ${updatedPlant.manualLight}%`);
            console.log(`   Temperature: ${updatedPlant.manualTemperature}°C`);
            console.log(`   Humidity: ${updatedPlant.manualAirHumidity}%`);
            console.log(`   Soil Moisture: ${updatedPlant.manualSoilMoisture}%\n`);

            // Switch back to auto
            const backToAuto = await Plant.findByIdAndUpdate(
                testPlant._id,
                { autoMode: true },
                { new: true }
            );

            console.log(`   🔄 Switching back to AUTO mode`);
            console.log(`   Mode: ${backToAuto.autoMode ? 'AUTO' : 'MANUAL'}\n`);
        }

        // 7. Test device status
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📡 TEST 3: DEVICE STATUS HANDLING');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        const devices = await Device.find({ userId }).limit(3);

        for (let i = 0; i < devices.length; i++) {
            const device = devices[i];
            const status = i % 3 === 0 ? 'online' : i % 3 === 1 ? 'offline' : 'inactive';

            await Device.updateOne(
                { _id: device._id },
                { 
                    status,
                    lastHeartbeat: status === 'offline' ? null : new Date()
                }
            );

            const icon = status === 'online' ? '🟢' : status === 'offline' ? '🔴' : '⚪';
            console.log(`${icon} Device: ${device.deviceName}`);
            console.log(`   Status: ${status}`);
            console.log(`   Last Heartbeat: ${status === 'online' || status === 'inactive' ? new Date().toISOString() : 'N/A'}\n`);
        }

        // 8. Thống kê cuối cùng
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📊 TEST SUMMARY');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        const totalSensorData = await SensorData.countDocuments({ });
        const totalAlerts = await Alert.countDocuments({ userId });
        const criticalAlerts = await Alert.countDocuments({ userId, severity: 'critical' });
        const warningAlerts = await Alert.countDocuments({ userId, severity: 'warning' });
        const unreadAlerts = await Alert.countDocuments({ userId, isRead: false });

        const onlineDevices = await Device.countDocuments({ userId, status: 'online' });
        const offlineDevices = await Device.countDocuments({ userId, status: 'offline' });
        const manualPlants = await Plant.countDocuments({ userId, autoMode: false });
        const autoPlants = await Plant.countDocuments({ userId, autoMode: true });

        console.log('📈 Sensor Data:');
        console.log(`   • Total readings: ${totalSensorData}\n`);

        console.log('🚨 Alerts:');
        console.log(`   • Total: ${totalAlerts}`);
        console.log(`   • Critical: ${criticalAlerts}`);
        console.log(`   • Warning: ${warningAlerts}`);
        console.log(`   • Unread: ${unreadAlerts}\n`);

        console.log('📡 Devices:');
        console.log(`   • Online: ${onlineDevices}`);
        console.log(`   • Offline: ${offlineDevices}\n`);

        console.log('🌱 Plants:');
        console.log(`   • Auto Mode: ${autoPlants}`);
        console.log(`   • Manual Mode: ${manualPlants}\n`);

        console.log('✅ All comprehensive tests completed successfully!\n');

    } catch (error) {
        console.error('❌ Error during comprehensive test:', error);
        console.error(error.stack);
    } finally {
        await mongoose.connection.close();
    }
};

// Chạy test
connectDB().then(() => runComprehensiveTests());

export { runComprehensiveTests, resetTestData };
