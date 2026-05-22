import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';
import { SensorData } from '../models/sensor-data.model.js';
import { Alert } from '../models/alert.model.js';
import { checkAndCreateAlert } from './testAlertSystem.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for simulation scenarios');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Kịch bản 1: Cây bị stress nhiệt
const scenario1_HeatStress = async (plant) => {
    console.log('\n🔥 Scenario 1: Heat Stress');
    console.log('   Description: Plant experiencing extreme heat, soil drying out');
    console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const readings = [
        { temperature: 32, airHumidity: 35, light: 95, soilMoisture: 25 },
        { temperature: 35, airHumidity: 30, light: 98, soilMoisture: 18 },
        { temperature: 38, airHumidity: 25, light: 100, soilMoisture: 10 }
    ];

    for (let i = 0; i < readings.length; i++) {
        const reading = readings[i];
        console.log(`   Reading ${i + 1}:`);

        const sensorData = await SensorData.create({
            plantId: plant._id,
            deviceId: plant.deviceId.toString(),
            ...reading
        });

        const alerts = await checkAndCreateAlert(plant, reading);

        console.log(`      🌡️  ${reading.temperature}°C | 💧 ${reading.airHumidity}% | 💡 ${reading.light}% | 🌊 ${reading.soilMoisture}%`);
        console.log(`      🚨 Alerts: ${alerts.length}`);

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return readings.length;
};

// Kịch bản 2: Cây bị khô hạn
const scenario2_Drought = async (plant) => {
    console.log('\n💧 Scenario 2: Drought Stress');
    console.log('   Description: Prolonged dry period, soil moisture critical');
    console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const readings = [
        { temperature: 24, airHumidity: 55, light: 65, soilMoisture: 35 },
        { temperature: 25, airHumidity: 50, light: 70, soilMoisture: 25 },
        { temperature: 26, airHumidity: 45, light: 75, soilMoisture: 15 },
        { temperature: 27, airHumidity: 40, light: 80, soilMoisture: 8 }
    ];

    for (let i = 0; i < readings.length; i++) {
        const reading = readings[i];
        console.log(`   Reading ${i + 1}:`);

        const sensorData = await SensorData.create({
            plantId: plant._id,
            deviceId: plant.deviceId.toString(),
            ...reading
        });

        const alerts = await checkAndCreateAlert(plant, reading);

        console.log(`      🌡️  ${reading.temperature}°C | 💧 ${reading.airHumidity}% | 💡 ${reading.light}% | 🌊 ${reading.soilMoisture}%`);
        console.log(`      🚨 Alerts: ${alerts.length}`);

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return readings.length;
};

// Kịch bản 3: Thiếu ánh sáng
const scenario3_LowLight = async (plant) => {
    console.log('\n🌑 Scenario 3: Insufficient Light');
    console.log('   Description: Plant in low-light area, needs supplemental lighting');
    console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const readings = [
        { temperature: 22, airHumidity: 65, light: 40, soilMoisture: 55 },
        { temperature: 21, airHumidity: 68, light: 25, soilMoisture: 58 },
        { temperature: 20, airHumidity: 70, light: 15, soilMoisture: 60 }
    ];

    for (let i = 0; i < readings.length; i++) {
        const reading = readings[i];
        console.log(`   Reading ${i + 1}:`);

        const sensorData = await SensorData.create({
            plantId: plant._id,
            deviceId: plant.deviceId.toString(),
            ...reading
        });

        const alerts = await checkAndCreateAlert(plant, reading);

        console.log(`      🌡️  ${reading.temperature}°C | 💧 ${reading.airHumidity}% | 💡 ${reading.light}% | 🌊 ${reading.soilMoisture}%`);
        console.log(`      🚨 Alerts: ${alerts.length}`);

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return readings.length;
};

// Kịch bản 4: Độ ẩm quá cao
const scenario4_HighHumidity = async (plant) => {
    console.log('\n💦 Scenario 4: High Humidity/Overwatering');
    console.log('   Description: Risk of root rot, fungal diseases');
    console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const readings = [
        { temperature: 22, airHumidity: 85, light: 70, soilMoisture: 75 },
        { temperature: 22, airHumidity: 90, light: 65, soilMoisture: 85 },
        { temperature: 21, airHumidity: 95, light: 60, soilMoisture: 95 }
    ];

    for (let i = 0; i < readings.length; i++) {
        const reading = readings[i];
        console.log(`   Reading ${i + 1}:`);

        const sensorData = await SensorData.create({
            plantId: plant._id,
            deviceId: plant.deviceId.toString(),
            ...reading
        });

        const alerts = await checkAndCreateAlert(plant, reading);

        console.log(`      🌡️  ${reading.temperature}°C | 💧 ${reading.airHumidity}% | 💡 ${reading.light}% | 🌊 ${reading.soilMoisture}%`);
        console.log(`      🚨 Alerts: ${alerts.length}`);

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return readings.length;
};

// Kịch bản 5: Điều kiện lý tưởng
const scenario5_OptimalConditions = async (plant) => {
    console.log('\n✨ Scenario 5: Optimal Growing Conditions');
    console.log('   Description: Perfect conditions for plant growth');
    console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const readings = [
        { temperature: 22, airHumidity: 65, light: 75, soilMoisture: 55 },
        { temperature: 23, airHumidity: 66, light: 76, soilMoisture: 56 },
        { temperature: 22, airHumidity: 64, light: 74, soilMoisture: 54 }
    ];

    for (let i = 0; i < readings.length; i++) {
        const reading = readings[i];
        console.log(`   Reading ${i + 1}:`);

        const sensorData = await SensorData.create({
            plantId: plant._id,
            deviceId: plant.deviceId.toString(),
            ...reading
        });

        const alerts = await checkAndCreateAlert(plant, reading);

        console.log(`      🌡️  ${reading.temperature}°C | 💧 ${reading.airHumidity}% | 💡 ${reading.light}% | 🌊 ${reading.soilMoisture}%`);
        if (alerts.length === 0) {
            console.log(`      ✅ No alerts - Optimal conditions!`);
        } else {
            console.log(`      🚨 Alerts: ${alerts.length}`);
        }

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return readings.length;
};

// Chạy toàn bộ kịch bản
const runAllScenarios = async () => {
    try {
        // 1. Tìm user
        const user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        if (!user) {
            console.error('❌ User not found');
            return;
        }

        const userId = user._id;

        // 2. Lấy các cây
        const plants = await Plant.find({ userId }).limit(5);
        if (plants.length === 0) {
            console.error('❌ No plants found');
            return;
        }

        console.log('\n🌍 COMPREHENSIVE SIMULATION SCENARIOS');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // 3. Định nghĩa các kịch bản
        const scenarios = [
            { name: 'Heat Stress', fn: scenario1_HeatStress, plant: plants[0] },
            { name: 'Drought', fn: scenario2_Drought, plant: plants[1] },
            { name: 'Low Light', fn: scenario3_LowLight, plant: plants.length > 2 ? plants[2] : plants[0] },
            { name: 'High Humidity', fn: scenario4_HighHumidity, plant: plants.length > 3 ? plants[3] : plants[0] },
            { name: 'Optimal', fn: scenario5_OptimalConditions, plant: plants.length > 4 ? plants[4] : plants[0] }
        ];

        console.log(`🎬 Running ${scenarios.length} simulation scenarios...\n`);

        let totalReadings = 0;

        for (const scenario of scenarios) {
            console.log(`\n${'='.repeat(50)}`);
            const readings = await scenario.fn(scenario.plant);
            totalReadings += readings;
            console.log(`   ✅ Scenario completed`);
        }

        // 4. Thống kê
        console.log(`\n${'='.repeat(50)}\n`);
        console.log('📊 SIMULATION STATISTICS\n');

        const totalSensorData = await SensorData.countDocuments({ });
        const totalAlerts = await Alert.countDocuments({ userId });
        const criticalAlerts = await Alert.countDocuments({ userId, severity: 'critical' });
        const warningAlerts = await Alert.countDocuments({ userId, severity: 'warning' });

        console.log(`   📈 Total sensor readings (all): ${totalSensorData}`);
        console.log(`   📊 Total alerts generated: ${totalAlerts}`);
        console.log(`   🔴 Critical alerts: ${criticalAlerts}`);
        console.log(`   🟡 Warning alerts: ${warningAlerts}`);
        console.log(`   🌱 Scenarios run: ${scenarios.length}\n`);

        console.log('✅ All scenarios completed successfully!\n');

    } catch (error) {
        console.error('❌ Error during simulation:', error);
    } finally {
        await mongoose.connection.close();
    }
};

// Chạy các kịch bản
connectDB().then(() => runAllScenarios());

export {
    runAllScenarios,
    scenario1_HeatStress,
    scenario2_Drought,
    scenario3_LowLight,
    scenario4_HighHumidity,
    scenario5_OptimalConditions
};
