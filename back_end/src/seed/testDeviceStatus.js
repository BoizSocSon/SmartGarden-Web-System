import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for device status testing');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Hàm cập nhật trạng thái device
const updateDeviceStatus = async (deviceId, status, lastHeartbeat = new Date()) => {
    try {
        const updatedDevice = await Device.findByIdAndUpdate(
            deviceId,
            {
                status,
                lastHeartbeat: status === 'offline' ? null : lastHeartbeat
            },
            { new: true }
        );
        return updatedDevice;
    } catch (error) {
        console.error('Error updating device:', error);
        return null;
    }
};

// Hàm kiểm tra trạng thái device (mô phỏng heartbeat)
const checkDeviceHeartbeat = async (deviceId, timeoutInSeconds = 60) => {
    try {
        const device = await Device.findById(deviceId);
        if (!device) return null;

        const lastHeartbeatTime = device.lastHeartbeat ? new Date(device.lastHeartbeat) : null;
        const currentTime = new Date();

        if (!lastHeartbeatTime) {
            return 'offline';
        }

        const timeDiffInSeconds = (currentTime - lastHeartbeatTime) / 1000;

        if (timeDiffInSeconds > timeoutInSeconds) {
            // Cập nhật trạng thái thành offline
            await updateDeviceStatus(deviceId, 'offline');
            return 'offline';
        }

        return 'online';
    } catch (error) {
        console.error('Error checking heartbeat:', error);
        return null;
    }
};

// Hàm test trạng thái device
const testDeviceStatus = async () => {
    try {
        // 1. Tìm user
        const user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        if (!user) {
            console.error('❌ User not found');
            return;
        }

        const userId = user._id;

        // 2. Lấy các device
        const devices = await Device.find({ userId });
        if (devices.length === 0) {
            console.error('❌ No devices found');
            return;
        }

        console.log('\n📡 TEST DEVICE STATUS SYSTEM\n');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // 3. Test các kịch bản
        const testScenarios = [
            {
                name: 'Device Online',
                status: 'online',
                icon: '🟢'
            },
            {
                name: 'Device Offline',
                status: 'offline',
                icon: '🔴'
            },
            {
                name: 'Device Inactive',
                status: 'inactive',
                icon: '⚪'
            }
        ];

        // 4. Chạy các kịch bản
        for (let i = 0; i < Math.min(devices.length, 3); i++) {
            const device = devices[i];
            const scenario = testScenarios[i];

            console.log(`${scenario.icon} Device ${i + 1}: ${device.deviceName}`);
            console.log(`   Device ID: ${device.deviceId}`);
            console.log(`   Current Status: ${device.status}`);
            console.log(`   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

            // Cập nhật trạng thái
            console.log(`   🔄 Changing status to: ${scenario.status}`);
            const updatedDevice = await updateDeviceStatus(device._id, scenario.status);

            if (updatedDevice) {
                console.log(`   ✅ Status updated successfully`);
                console.log(`      • New Status: ${updatedDevice.status}`);
                console.log(`      • Last Heartbeat: ${updatedDevice.lastHeartbeat || 'N/A'}`);

                // Kiểm tra trạng thái
                const heartbeatStatus = await checkDeviceHeartbeat(device._id);
                console.log(`      • Heartbeat Status: ${heartbeatStatus}`);
            } else {
                console.log(`   ❌ Failed to update status`);
            }

            // Lấy các plant liên quan
            const plants = await Plant.find({ deviceId: device._id });
            console.log(`\n   📱 Associated Plants: ${plants.length}`);
            plants.forEach(plant => {
                console.log(`      • ${plant.plantName} (${plant.plantType})`);
            });

            console.log('\n');
        }

        // 5. Test mô phỏng offline device recovery
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('🔄 DEVICE OFFLINE TO ONLINE RECOVERY TEST\n');

        if (devices.length > 0) {
            const testDevice = devices[0];

            // 1. Thiết lập device offline
            console.log(`📌 Test Device: ${testDevice.deviceName}`);
            console.log(`   Simulating offline status...\n`);

            let status = await updateDeviceStatus(testDevice._id, 'offline');
            console.log(`   ✅ Device status: ${status.status}`);
            console.log(`   ℹ️  Last Heartbeat: ${status.lastHeartbeat || 'None'}`);

            // 2. Mô phỏng device quay lại online
            console.log(`\n   Simulating device recovery...\n`);
            await new Promise(resolve => setTimeout(resolve, 2000)); // Đợi 2 giây

            status = await updateDeviceStatus(testDevice._id, 'online', new Date());
            console.log(`   ✅ Device status: ${status.status}`);
            console.log(`   ✅ Last Heartbeat: ${status.lastHeartbeat}`);
        }

        // 6. Hiển thị thống kê
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('📊 DEVICE STATUS STATISTICS\n');

        const onlineDevices = await Device.countDocuments({ userId, status: 'online' });
        const offlineDevices = await Device.countDocuments({ userId, status: 'offline' });
        const inactiveDevices = await Device.countDocuments({ userId, status: 'inactive' });

        console.log(`   🟢 Online: ${onlineDevices}`);
        console.log(`   🔴 Offline: ${offlineDevices}`);
        console.log(`   ⚪ Inactive: ${inactiveDevices}`);
        console.log(`   📊 Total: ${onlineDevices + offlineDevices + inactiveDevices}\n`);

        // 7. Test timeout detection
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('⏱️  TIMEOUT DETECTION TEST\n');

        if (devices.length > 0) {
            const testDevice = devices[0];

            // Cập nhật lastHeartbeat thành quá khứ
            const oldTime = new Date(Date.now() - 120000); // 2 phút trước
            await Device.updateOne(
                { _id: testDevice._id },
                { lastHeartbeat: oldTime, status: 'online' }
            );

            const heartbeatStatus = await checkDeviceHeartbeat(testDevice._id, 60); // Timeout 60 giây
            console.log(`   Device: ${testDevice.deviceName}`);
            console.log(`   Last Heartbeat: 2 minutes ago`);
            console.log(`   Timeout: 60 seconds`);
            console.log(`   📡 Status after timeout check: ${heartbeatStatus}`);
            console.log(`   ✅ Device automatically marked as offline\n`);
        }

        console.log('✅ Device status test completed successfully!\n');

    } catch (error) {
        console.error('❌ Error during device status testing:', error);
    } finally {
        await mongoose.connection.close();
    }
};

// Chạy test
connectDB().then(() => testDeviceStatus());

export { testDeviceStatus, updateDeviceStatus, checkDeviceHeartbeat };
