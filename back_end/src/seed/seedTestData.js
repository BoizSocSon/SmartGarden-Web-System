import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';
import { SensorData } from '../models/sensor-data.model.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for seeding');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Tạo dữ liệu test
const seedTestData = async () => {
    try {
        // 1. Tìm user đã tạo (hoangnhatnamkiller21092k5@gmail.com)
        let user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        
        if (!user) {
            console.log('❌ User not found. Creating test user...');
            user = await User.create({
                firstName: 'Nguyễn',
                lastName: 'Văn An',
                userName: 'nguyenvanan123',
                email: 'hoangnhatnamkiller21092k5@gmail.com',
                password: 'password123'
            });
            console.log('✅ Test user created');
        } else {
            console.log('✅ Found existing user:', user.email);
        }

        const userId = user._id.toString();

        // 2. Tạo 3 ESP Devices
        console.log('\n📱 Creating 3 ESP Sensors...');
        
        const devices = [];
        const deviceConfigs = [
            { name: 'ESP_GARDEN_001', type: 'Cây hoa hồng' },
            { name: 'ESP_GARDEN_002', type: 'Cây lan' },
            { name: 'ESP_GARDEN_003', type: 'Cây xương rồng' }
        ];

        for (const config of deviceConfigs) {
            let device = await Device.findOne({ deviceName: config.name.toLowerCase() });
            
            if (!device) {
                device = await Device.create({
                    deviceId: `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    userId: userId,
                    deviceName: config.name.toLowerCase(),
                    status: 'online',
                    lastHeartbeat: new Date()
                });
                console.log(`  ✅ Created device: ${config.name}`);
            } else {
                console.log(`  ℹ️  Device already exists: ${config.name}`);
            }
            devices.push({ device, type: config.type });
        }

        // 3. Tạo 3 Plants
        console.log('\n🌱 Creating 3 Plants...');
        
        const plantConfigs = [
            {
                plantName: 'Hoa Hồng Đỏ',
                plantType: 'Rose (Hoa hồng)',
                description: 'Cây hoa hồng đỏ tươi, thích ánh sáng và độ ẩm cao',
                optimalSettings: {
                    temperatureMin: 18,
                    temperatureMax: 25,
                    airHumidityMin: 60,
                    airHumidityMax: 80,
                    lightMin: 70,
                    lightMax: 100,
                    soilMoistureMin: 40,
                    soilMoistureMax: 70
                },
                imageUrl: 'https://via.placeholder.com/300?text=Rose'
            },
            {
                plantName: 'Lan Trắng',
                plantType: 'Orchid (Lan)',
                description: 'Cây lan trắng tinh tế, yêu cầu điều kiện khí hậu ổn định',
                optimalSettings: {
                    temperatureMin: 20,
                    temperatureMax: 28,
                    airHumidityMin: 50,
                    airHumidityMax: 70,
                    lightMin: 50,
                    lightMax: 80,
                    soilMoistureMin: 30,
                    soilMoistureMax: 50
                },
                imageUrl: 'https://via.placeholder.com/300?text=Orchid'
            },
            {
                plantName: 'Xương Rồng Vàng',
                plantType: 'Cactus (Xương rồng)',
                description: 'Cây xương rồng vàng, chịu hạn tốt, ít chăm sóc',
                optimalSettings: {
                    temperatureMin: 15,
                    temperatureMax: 30,
                    airHumidityMin: 20,
                    airHumidityMax: 40,
                    lightMin: 80,
                    lightMax: 100,
                    soilMoistureMin: 10,
                    soilMoistureMax: 30
                },
                imageUrl: 'https://via.placeholder.com/300?text=Cactus'
            }
        ];

        const plants = [];
        for (let i = 0; i < deviceConfigs.length; i++) {
            const config = plantConfigs[i];
            const device = devices[i].device;

            let plant = await Plant.findOne({ 
                userId: userId,
                deviceId: device._id,
                plantName: config.plantName
            });

            if (!plant) {
                plant = await Plant.create({
                    plantName: config.plantName,
                    userId: userId,
                    deviceId: device._id,
                    plantType: config.plantType,
                    description: config.description,
                    imageUrl: config.imageUrl,
                    optimalTemperatureMin: config.optimalSettings.temperatureMin,
                    optimalTemperatureMax: config.optimalSettings.temperatureMax,
                    optimalAirHumidityMin: config.optimalSettings.airHumidityMin,
                    optimalAirHumidityMax: config.optimalSettings.airHumidityMax,
                    optimalLightMin: config.optimalSettings.lightMin,
                    optimalLightMax: config.optimalSettings.lightMax,
                    optimalSoilMoistureMin: config.optimalSettings.soilMoistureMin,
                    optimalSoilMoistureMax: config.optimalSettings.soilMoistureMax,
                    currentTemperature: 23,
                    currentAirHumidity: 65,
                    currentLight: 75,
                    currentSoilMoisture: 50,
                    autoMode: true
                });
                console.log(`  ✅ Created plant: ${config.plantName}`);
            } else {
                console.log(`  ℹ️  Plant already exists: ${config.plantName}`);
            }
            plants.push({ plant, config, device });
        }

        // 4. Tạo dữ liệu cảm biến (7 ngày dữ liệu, 5 điểm dữ liệu mỗi ngày)
        console.log('\n📊 Creating sensor data (7 days)...');
        
        const now = new Date();
        let totalSensorData = 0;

        for (const { plant, config, device } of plants) {
            const existingData = await SensorData.countDocuments({ plantId: plant._id });
            
            if (existingData === 0) {
                const sensorDataArray = [];

                for (let day = 6; day >= 0; day--) {
                    for (let reading = 0; reading < 5; reading++) {
                        const timestamp = new Date(now);
                        timestamp.setDate(timestamp.getDate() - day);
                        timestamp.setHours(Math.floor(reading * 24 / 5) + 6);
                        timestamp.setMinutes(Math.floor(Math.random() * 60));

                        // Tạo dữ liệu với biến động ngẫu nhiên
                        const baseTemp = (config.optimalSettings.temperatureMin + config.optimalSettings.temperatureMax) / 2;
                        const baseHumidity = (config.optimalSettings.airHumidityMin + config.optimalSettings.airHumidityMax) / 2;
                        const baseLight = (config.optimalSettings.lightMin + config.optimalSettings.lightMax) / 2;
                        const baseMoisture = (config.optimalSettings.soilMoistureMin + config.optimalSettings.soilMoistureMax) / 2;

                        const sensorData = {
                            plantId: plant._id,
                            deviceId: device.deviceId,
                            temperature: baseTemp + (Math.random() - 0.5) * 4,
                            airHumidity: Math.max(0, Math.min(100, baseHumidity + (Math.random() - 0.5) * 20)),
                            light: Math.max(0, Math.min(100, baseLight + (Math.random() - 0.5) * 30)),
                            soilMoisture: Math.max(0, Math.min(100, baseMoisture + (Math.random() - 0.5) * 20)),
                            createdAt: timestamp,
                            updatedAt: timestamp
                        };

                        sensorDataArray.push(sensorData);
                    }
                }

                await SensorData.insertMany(sensorDataArray);
                totalSensorData += sensorDataArray.length;
                console.log(`  ✅ Created ${sensorDataArray.length} sensor readings for ${plant.plantName}`);
            } else {
                console.log(`  ℹ️  Sensor data already exists for ${plant.plantName} (${existingData} readings)`);
            }
        }

        console.log('\n' + '='.repeat(60));
        console.log('✅ SEED DATA CREATED SUCCESSFULLY!');
        console.log('='.repeat(60));
        console.log(`👤 User: ${user.email} (${user._id})`);
        console.log(`📱 Devices created: ${devices.length}`);
        console.log(`🌱 Plants created: ${plants.length}`);
        console.log(`📊 Total sensor data points: ${totalSensorData}`);
        console.log('\n📋 Device Details:');
        devices.forEach((d, i) => {
            console.log(`  ${i + 1}. ${d.device.deviceName} (ID: ${d.device.deviceId})`);
        });
        console.log('\n🌱 Plant Details:');
        plants.forEach((p, i) => {
            console.log(`  ${i + 1}. ${p.plant.plantName}`);
            console.log(`     - Type: ${p.config.plantType}`);
            console.log(`     - Device: ${p.device.deviceName}`);
            console.log(`     - Temp range: ${p.config.optimalSettings.temperatureMin}°C - ${p.config.optimalSettings.temperatureMax}°C`);
            console.log(`     - Humidity range: ${p.config.optimalSettings.airHumidityMin}% - ${p.config.optimalSettings.airHumidityMax}%`);
        });
        console.log('='.repeat(60));

    } catch (error) {
        console.error('❌ Error seeding data:', error);
    } finally {
        await mongoose.disconnect();
        console.log('✅ Database disconnected');
        process.exit(0);
    }
};

// Chạy seed
connectDB().then(() => seedTestData());
