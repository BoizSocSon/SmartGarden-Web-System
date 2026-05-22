import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const API_BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const CSV_FILE = path.join(__dirname, '../../data/sensor-data-simulation.csv');
const DELAY_BETWEEN_REQUESTS = 500;

const readCSVData = () => {
    try {
        const fileContent = fs.readFileSync(CSV_FILE, 'utf-8');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });
        return records;
    } catch (error) {
        console.error('❌ Lỗi khi đọc CSV file:', error.message);
        process.exit(1);
    }
};

const sendDataToServer = async (data) => {
    try {
        const payload = {
            deviceName: data.deviceName,
            espDeviceId: `ESP_${data.deviceName.replace(/\s+/g, '_').toUpperCase()}_001`,
            temperature: parseFloat(data.temperature),
            airHumidity: parseFloat(data.airHumidity),
            light: parseFloat(data.light),
            soilMoisture: parseFloat(data.soilMoisture),
            anomalies: [],
            alerts: []
        };

        const anomalies = [];
        const alerts = [];

        if (payload.temperature > 32) {
            anomalies.push({
                type: 'temperature',
                message: 'Nhiệt độ quá cao (> 32°C)',
                severity: 'warning'
            });
        } else if (payload.temperature < 15) {
            anomalies.push({
                type: 'temperature',
                message: 'Nhiệt độ quá thấp (< 15°C)',
                severity: 'warning'
            });
        }

        if (payload.soilMoisture < 30) {
            alerts.push({
                type: 'soilMoisture',
                message: 'Đất quá khô - cần tưới nước ngay',
                severity: 'high'
            });
        } else if (payload.soilMoisture > 80) {
            alerts.push({
                type: 'soilMoisture',
                message: 'Đất quá ẩm - ngừng tưới',
                severity: 'medium'
            });
        }

        if (payload.light < 20) {
            alerts.push({
                type: 'light',
                message: 'Ánh sáng không đủ',
                severity: 'low'
            });
        }

        if (payload.airHumidity < 30) {
            alerts.push({
                type: 'airHumidity',
                message: 'Độ ẩm không khí thấp',
                severity: 'low'
            });
        } else if (payload.airHumidity > 85) {
            alerts.push({
                type: 'airHumidity',
                message: 'Độ ẩm không khí cao',
                severity: 'low'
            });
        }

        payload.anomalies = anomalies;
        payload.alerts = alerts;

        const response = await axios.post(`${API_BASE_URL}/esp/data`, payload);
        
        return {
            success: true,
            deviceName: data.deviceName,
            response: response.data
        };
    } catch (error) {
        return {
            success: false,
            deviceName: data.deviceName,
            error: error.response?.data?.message || error.message
        };
    }
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const main = async () => {
    console.log('\n🌱 ========================================');
    console.log('   SmartGarden - Sensor Data Simulator');
    console.log('   ========================================\n');

    if (!fs.existsSync(CSV_FILE)) {
        console.error(`❌ Không tìm thấy file CSV: ${CSV_FILE}`);
        process.exit(1);
    }

    console.log(`📄 Đang đọc dữ liệu từ: ${CSV_FILE}`);
    const records = readCSVData();
    console.log(`✅ Đã tìm thấy ${records.length} bản ghi dữ liệu\n`);

    let successCount = 0;
    let failureCount = 0;

    console.log('📤 Đang gửi dữ liệu lên server...');
    console.log(`🔗 API Endpoint: ${API_BASE_URL}/esp/data\n`);

    for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const result = await sendDataToServer(record);

        if (result.success) {
            console.log(`✅ [${i + 1}/${records.length}] ${result.deviceName} - Dữ liệu đã được lưu`);
            successCount++;
        } else {
            console.log(`❌ [${i + 1}/${records.length}] ${result.deviceName} - Lỗi: ${result.error}`);
            failureCount++;
        }

        if (i < records.length - 1) {
            await delay(DELAY_BETWEEN_REQUESTS);
        }
    }

    console.log('\n📊 ========================================');
    console.log(`   ✅ Thành công: ${successCount}`);
    console.log(`   ❌ Thất bại: ${failureCount}`);
    console.log(`   📈 Tổng cộng: ${records.length}`);
    console.log('   ========================================\n');

    if (failureCount === 0) {
        console.log('🎉 Tất cả dữ liệu đã được gửi thành công!\n');
    } else {
        console.log('⚠️  Có một số dữ liệu không được gửi thành công.\n');
    }
};

main();
