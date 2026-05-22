import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Plant } from '../models/plant.model.js';
import { Device } from '../models/device.model.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://smartgarden:Smartgarden123@cluster0.w7vfb.mongodb.net/smartgarden?retryWrites=true&w=majority';

const showDeviceNames = async () => {
    try {
        console.log('🔗 Đang kết nối MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Kết nối thành công!\n');

        const plants = await Plant.find().populate('deviceId');
        
        if (plants.length === 0) {
            console.log('⚠️  Không có cây nào');
            await mongoose.connection.close();
            return;
        }

        console.log('📋 ========================================');
        console.log('   Plant Names → Device Names');
        console.log('========================================\n');

        plants.forEach((plant, index) => {
            const deviceName = plant.deviceId ? plant.deviceId.deviceName : '❌ Không liên kết';
            console.log(`${index + 1}. "${plant.plantName}" → "${deviceName}"`);
        });

        console.log('\n📝 Hãy sử dụng tên trong cột phải (Device Names) cho CSV file:');
        console.log('   deviceName column = Device Names ở trên\n');

    } catch (error) {
        console.error('❌ Lỗi:', error.message);
    } finally {
        await mongoose.connection.close();
    }
};

showDeviceNames();
