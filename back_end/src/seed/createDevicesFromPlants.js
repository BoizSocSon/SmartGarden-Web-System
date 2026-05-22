import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Plant } from '../models/plant.model.js';
import { Device } from '../models/device.model.js';
import { fileURLToPath } from 'url';
import path from 'path';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://smartgarden:Smartgarden123@cluster0.w7vfb.mongodb.net/smartgarden?retryWrites=true&w=majority';

const createDevicesFromPlants = async () => {
    try {
        // Connect to MongoDB
        console.log('🔗 Đang kết nối MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Kết nối MongoDB thành công!');

        // Get all plants
        console.log('\n📋 Đang lấy danh sách cây từ cơ sở dữ liệu...');
        const plants = await Plant.find();
        console.log(`✅ Tìm thấy ${plants.length} cây`);

        if (plants.length === 0) {
            console.log('⚠️  Không có cây nào trong cơ sở dữ liệu');
            await mongoose.connection.close();
            return;
        }

        // Create devices for plants that don't have one
        console.log('\n🔄 Đang tạo devices...');
        let created = 0;
        let linked = 0;
        let skipped = 0;

        for (const plant of plants) {
            // Check if device already exists for this plant
            if (plant.deviceId) {
                const device = await Device.findById(plant.deviceId);
                if (device) {
                    console.log(`⏭️  [${plant.plantName}] Device đã tồn tại: ${device.deviceName}`);
                    skipped++;
                    continue;
                }
            }

            // Create new device with unique ID
            const deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const deviceName = plant.plantName.toLowerCase().trim();
            
            // Check if device with this name already exists
            let device = await Device.findOne({ deviceName: deviceName });
            
            if (device) {
                // Device exists but not linked to plant
                if (!plant.deviceId || !plant.deviceId.equals(device._id)) {
                    plant.deviceId = device._id;
                    await plant.save();
                    console.log(`🔗 [${plant.plantName}] Liên kết với device hiện có`);
                    linked++;
                }
                continue;
            }

            // Create new device
            device = new Device({
                deviceId: deviceId,
                deviceName: deviceName,
                userId: plant.userId.toString(),
                status: 'offline',
                lastHeartbeat: null,
                espDeviceId: null,
                manualLightLevel: 50,
                manualTemperature: 25,
                manualAirHumidity: 60,
                manualSoilMoisture: 50,
                autoMode: true
            });

            await device.save();
            console.log(`✅ [${plant.plantName}] Tạo device mới: ${device._id}`);

            // Link device to plant
            plant.deviceId = device._id;
            await plant.save();
            console.log(`🔗 [${plant.plantName}] Liên kết với plant`);

            created++;
        }

        // Summary
        console.log('\n📊 ========================================');
        console.log(`   ✅ Tạo mới: ${created}`);
        console.log(`   🔗 Liên kết: ${linked}`);
        console.log(`   ⏭️  Bỏ qua: ${skipped}`);
        console.log(`   📈 Tổng cộng: ${plants.length}`);
        console.log('========================================\n');

        if (created > 0 || linked > 0) {
            console.log('🎉 Tất cả devices đã được tạo và liên kết thành công!');
            console.log('\n📝 Bước tiếp theo: Chạy lệnh sau để đẩy dữ liệu CSV:');
            console.log('   npm run push:csv\n');
        } else {
            console.log('✅ Tất cả plants đã có devices được liên kết');
            console.log('\n📝 Bạn có thể chạy lệnh để đẩy dữ liệu CSV:');
            console.log('   npm run push:csv\n');
        }

    } catch (error) {
        console.error('❌ Lỗi:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('🔌 Đóng kết nối MongoDB');
    }
};

createDevicesFromPlants();
