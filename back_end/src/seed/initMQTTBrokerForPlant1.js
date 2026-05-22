import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Device } from '../models/device.model.js';
import { Plant } from '../models/plant.model.js';

config();

/**
 * 🌱 MQTT Broker Initialization Script for Plant 1
 * 
 * Mục đích: Khởi tạo device và plant mặc định cho MQTT Broker
 * - Tạo device "Cây 1" nếu chưa tồn tại
 * - Gắn device với Plant 1
 * - Đảm bảo MQTT data luôn được đẩy vào Plant 1
 * 
 * Cách chạy: node src/seed/initMQTTBrokerForPlant1.js
 */

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Initialize MQTT Device for Plant 1
const initMQTTBroker = async () => {
    try {
        console.log('\n🌱 Initializing MQTT Broker for Plant 1...\n');

        // Step 0: Get or create a system user for MQTT
        console.log('📋 Step 0: Checking for system user...');
        let systemUser = await User.findOne({ email: 'mqtt@system.local' });
        
        if (!systemUser) {
            console.log('⚠️  System user not found. Using first available user...');
            systemUser = await User.findOne();
            
            if (!systemUser) {
                console.log('❌ No users found in system!');
                console.log('📝 Please create a user first, then run this script again.');
                return;
            }
        }
        console.log(`✓ Using user: ${systemUser.email}`);

        // Step 1: Check if device "Cây 1" exists
        console.log('\n📋 Step 1: Checking for existing device "Cây 1"...');
        let device = await Device.findOne({ deviceName: 'cây 1' });

        if (device) {
            console.log('✓ Device "Cây 1" already exists:', device._id);
        } else {
            console.log('⚠️  Device "Cây 1" not found. Creating...');
            device = await Device.create({
                deviceId: 'mqtt_plant_1',
                userId: systemUser._id.toString(),
                deviceName: 'cây 1',
                espDeviceId: 'mqtt_default',
                status: 'online',
                autoMode: true
            });
            console.log('✓ Device "Cây 1" created:', device._id);
        }

        // Step 2: Find or get first Plant that needs a device
        console.log('\n📋 Step 2: Checking for Plant to link with device...');
        
        // First, try to find a plant already linked to this device
        let plant = await Plant.findOne({ deviceId: device._id });
        
        if (!plant) {
            // Try to find the first plant of the system user
            plant = await Plant.findOne({ userId: systemUser._id }).sort({ createdAt: 1 });
            
            if (!plant) {
                // Try to find any plant
                plant = await Plant.findOne().sort({ createdAt: 1 });
            }
        }

        if (!plant) {
            console.log('⚠️  No plants found in system.');
            console.log('📝 Please create a plant on the dashboard first, then run this script again.');
            console.log('   This script will then link it automatically.\n');
            return;
        }

        console.log(`✓ Found plant: "${plant.plantName}"`);

        // Step 3: Link device to plant (update plant's deviceId)
        console.log('\n🔗 Step 3: Linking device to plant...');
        if (!plant.deviceId || plant.deviceId.toString() !== device._id.toString()) {
            plant.deviceId = device._id;
            await plant.save();
            console.log(`✓ Plant "${plant.plantName}" linked to device "Cây 1"`);
        } else {
            console.log(`✓ Plant already linked to device "Cây 1"`);
        }

        // Step 4: Display final configuration
        console.log('\n' + '='.repeat(60));
        console.log('🎉 MQTT Broker Configuration Complete!');
        console.log('='.repeat(60));
        console.log('\n📊 Configuration Summary:');
        console.log(`  Device Name: ${device.deviceName}`);
        console.log(`  Device ID: ${device._id}`);
        console.log(`  Device User: ${systemUser.email}`);
        console.log(`  Plant Name: ${plant.plantName}`);
        console.log(`  Plant ID: ${plant._id}`);
        console.log(`  Status: online`);
        console.log('\n📡 HiveMQ Broker Configuration:');
        console.log(`  URL: ${process.env.HIVEMQ_BROKER_URL || 'mqtt://localhost:1883'}`);
        console.log(`  Username: ${process.env.HIVEMQ_USERNAME || 'Nam2109+'}`);
        console.log(`  Subscribed Topics:`);
        console.log(`    - smartgarden/tree1/sensor`);
        console.log(`    - smartgarden/+/sensor`);
        console.log(`    - smartgarden/+/status`);
        console.log('\n💡 Data Flow:');
        console.log(`  1. MQTT Broker sends data to topic`);
        console.log(`  2. Backend receives data via HiveMQ Service`);
        console.log(`  3. Data is automatically routed to device "Cây 1"`);
        console.log(`  4. Plant "${plant.plantName}" receives sensor readings`);
        console.log(`  5. Frontend displays data in Dashboard`);
        console.log('\n✅ All set! Start your backend server and test with HiveMQ Broker.\n');

    } catch (error) {
        console.error('❌ Error during initialization:', error);
        process.exit(1);
    } finally {
        await mongoose.connection.close();
        console.log('Database connection closed.\n');
    }
};

// Main execution
connectDB().then(() => initMQTTBroker());
