/**
 * Script để kiểm tra và gửi dữ liệu mock từ HiveMQ
 * 
 * Sử dụng:
 * 1. Đảm bảo server đang chạy
 * 2. Chạy: node src/seed/testHiveMQIntegration.js
 * 
 * Script này sẽ:
 * - Gửi dữ liệu cảm biến mock cho cây 1
 * - Kiểm tra trạng thái kết nối HiveMQ
 * - Gửi một lệnh điều khiển thử nghiệm
 */

import axios from 'axios';

const BACKEND_URL = 'http://localhost:3000';
const MQTT_BROKER_URL = process.env.HIVEMQ_BROKER_URL || 'mqtt://localhost:1883';

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🧪 HiveMQ Integration Test');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

// Test 1: Kiểm tra trạng thái HiveMQ
const checkHiveMQStatus = async () => {
    try {
        console.log('\n📊 [Test 1] Kiểm tra trạng thái HiveMQ...');
        const response = await axios.get(`${BACKEND_URL}/api/hivemq/status`);
        console.log('✓ Trạng thái HiveMQ:', response.data.status);
        return response.data.status.isConnected;
    } catch (error) {
        console.error('✗ Lỗi kiểm tra HiveMQ:', error.message);
        return false;
    }
};

// Test 2: Gửi dữ liệu cảm biến thử nghiệm
const sendMockSensorData = async () => {
    try {
        console.log('\n📡 [Test 2] Gửi dữ liệu cảm biến mock cho Cây 1...');

        // Dữ liệu mock được tạo từ các giá trị cảm biến ngẫu nhiên
        const mockData = {
            deviceName: 'Cây 1',
            espDeviceId: 'HIVEMQ_TEST_001',
            temperature: 24 + Math.random() * 5,           // 24-29°C
            airHumidity: 60 + Math.random() * 20,          // 60-80%
            light: 40 + Math.random() * 50,                // 40-90 lux
            soilMoisture: 50 + Math.random() * 30,         // 50-80%
            timestamp: new Date().toISOString()
        };

        console.log('📦 Payload:', mockData);

        // Gửi thông qua API endpoint
        const response = await axios.post(
            `${BACKEND_URL}/api/esp/data`,
            mockData
        );

        console.log('✓ Dữ liệu đã được gửi thành công');
        console.log('📝 Response:', response.data);
        return true;
    } catch (error) {
        if (error.response) {
            console.error('✗ Backend error:', error.response.data);
        } else {
            console.error('✗ Lỗi gửi dữ liệu:', error.message);
        }
        return false;
    }
};

// Test 3: Gửi lệnh điều khiển
const sendControlCommand = async () => {
    try {
        console.log('\n🎛️  [Test 3] Gửi lệnh điều khiển đến Cây 1...');

        const command = {
            treeId: 'tree1',
            command: 'auto_mode',
            params: {
                enabled: true,
                thresholds: {
                    minMoisture: 40,
                    maxMoisture: 80
                }
            }
        };

        console.log('📦 Payload:', command);

        const response = await axios.post(
            `${BACKEND_URL}/api/hivemq/command`,
            command
        );

        console.log('✓ Lệnh đã được gửi thành công');
        console.log('📝 Response:', response.data);
        return true;
    } catch (error) {
        if (error.response) {
            console.error('✗ Error:', error.response.data);
        } else {
            console.error('✗ Lỗi gửi lệnh:', error.message);
        }
        return false;
    }
};

// Test 4: Gửi multiple data points (mô phỏng dữ liệu liên tục)
const sendMultipleSensorReadings = async (count = 5) => {
    try {
        console.log(`\n📊 [Test 4] Gửi ${count} điểm dữ liệu cảm biến liên tục...`);

        for (let i = 1; i <= count; i++) {
            const mockData = {
                deviceName: 'Cây 1',
                espDeviceId: 'HIVEMQ_TEST_001',
                temperature: 24 + Math.random() * 5,
                airHumidity: 60 + Math.random() * 20,
                light: 40 + Math.random() * 50,
                soilMoisture: 50 + Math.random() * 30,
                timestamp: new Date().toISOString()
            };

            console.log(`  ⏱️  Lần ${i}/${count}:`, {
                temp: mockData.temperature.toFixed(1),
                humidity: mockData.airHumidity.toFixed(1),
                light: mockData.light.toFixed(1),
                moisture: mockData.soilMoisture.toFixed(1)
            });

            const response = await axios.post(
                `${BACKEND_URL}/api/esp/data`,
                mockData
            );

            // Delay giữa các lần gửi
            if (i < count) {
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }

        console.log(`✓ Đã gửi ${count} điểm dữ liệu thành công`);
        return true;
    } catch (error) {
        console.error('✗ Lỗi gửi dữ liệu:', error.message);
        return false;
    }
};

// Test 5: Publish trực tiếp tới MQTT topic
const publishToMQTTTopic = async () => {
    try {
        console.log('\n📨 [Test 5] Publish message tới MQTT topic...');

        const payload = {
            deviceName: 'Cây 1',
            espDeviceId: 'HIVEMQ_TEST_001',
            temperature: 25.5,
            airHumidity: 65,
            light: 80,
            soilMoisture: 55,
            timestamp: new Date().toISOString()
        };

        const message = {
            topic: 'smartgarden/tree1/sensor',
            payload: payload
        };

        console.log('📦 Publishing:', message);

        const response = await axios.post(
            `${BACKEND_URL}/api/hivemq/publish`,
            message
        );

        console.log('✓ Message đã được publish thành công');
        console.log('📝 Response:', response.data);
        return true;
    } catch (error) {
        if (error.response) {
            console.error('✗ Error:', error.response.data);
        } else {
            console.error('✗ Lỗi publish:', error.message);
        }
        return false;
    }
};

// Main test runner
const runTests = async () => {
    console.log(`\n🚀 Khởi động test suite...\n`);

    const results = {
        status: await checkHiveMQStatus(),
        singleData: await sendMockSensorData(),
        command: await sendControlCommand(),
        multipleData: await sendMultipleSensorReadings(3),
        mqttPublish: await publishToMQTTTopic()
    };

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 Test Results Summary:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✓ HiveMQ Status:', results.status ? '✅ Connected' : '❌ Not Connected');
    console.log('✓ Single Sensor Data:', results.singleData ? '✅ Passed' : '❌ Failed');
    console.log('✓ Control Command:', results.command ? '✅ Passed' : '❌ Failed');
    console.log('✓ Multiple Readings:', results.multipleData ? '✅ Passed' : '❌ Failed');
    console.log('✓ MQTT Publish:', results.mqttPublish ? '✅ Passed' : '❌ Failed');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const allPassed = Object.values(results).every(r => r === true);
    process.exit(allPassed ? 0 : 1);
};

// Run tests
runTests().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
