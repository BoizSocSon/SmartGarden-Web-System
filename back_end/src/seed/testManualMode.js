import mongoose from 'mongoose';
import { config } from 'dotenv';
import { User } from '../models/user.model.js';
import { Plant } from '../models/plant.model.js';

config();

// Kết nối tới MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected for manual mode testing');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    }
};

// Hàm đặt chế độ thủ công cho cây
const setPlantToManualMode = async (plantId, manualSettings) => {
    try {
        const updatedPlant = await Plant.findByIdAndUpdate(
            plantId,
            {
                autoMode: false,
                manualLight: manualSettings.light,
                manualTemperature: manualSettings.temperature,
                manualAirHumidity: manualSettings.humidity,
                manualSoilMoisture: manualSettings.soilMoisture
            },
            { new: true }
        );
        return updatedPlant;
    } catch (error) {
        console.error('Error updating plant:', error);
        return null;
    }
};

// Hàm đặt chế độ tự động cho cây
const setPlantToAutoMode = async (plantId) => {
    try {
        const updatedPlant = await Plant.findByIdAndUpdate(
            plantId,
            { autoMode: true },
            { new: true }
        );
        return updatedPlant;
    } catch (error) {
        console.error('Error updating plant:', error);
        return null;
    }
};

// Hàm test chế độ thủ công
const testManualMode = async () => {
    try {
        // 1. Tìm user
        const user = await User.findOne({ email: 'hoangnhatnamkiller21092k5@gmail.com' });
        if (!user) {
            console.error('❌ User not found');
            return;
        }

        const userId = user._id;

        // 2. Lấy các cây
        const plants = await Plant.find({ userId }).limit(3);
        if (plants.length === 0) {
            console.error('❌ No plants found');
            return;
        }

        console.log('\n🎮 TEST MANUAL MODE SYSTEM\n');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // 3. Test các kịch bản chế độ thủ công
        const testScenarios = [
            {
                name: 'Chế độ ánh sáng cao',
                settings: {
                    light: 100,
                    temperature: 24,
                    humidity: 65,
                    soilMoisture: 60
                }
            },
            {
                name: 'Chế độ tiết kiệm năng lượng',
                settings: {
                    light: 30,
                    temperature: 20,
                    humidity: 50,
                    soilMoisture: 40
                }
            },
            {
                name: 'Chế độ ưa ẩm',
                settings: {
                    light: 70,
                    temperature: 25,
                    humidity: 85,
                    soilMoisture: 70
                }
            }
        ];

        // 4. Chạy các kịch bản test
        for (let i = 0; i < plants.length; i++) {
            const plant = plants[i];
            const scenario = testScenarios[i];

            console.log(`📌 Plant ${i + 1}: ${plant.plantName}`);
            console.log(`   Type: ${plant.plantType}`);
            console.log(`   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

            // Test chuyển sang chế độ thủ công
            console.log(`   🔄 Switching to Manual Mode: ${scenario.name}`);
            const updatedPlant = await setPlantToManualMode(plant._id, scenario.settings);

            if (updatedPlant) {
                console.log(`   ✅ Successfully switched to manual mode`);
                console.log(`\n   📊 Manual Settings Applied:`);
                console.log(`      • Light Level: ${updatedPlant.manualLight}%`);
                console.log(`      • Temperature: ${updatedPlant.manualTemperature}°C`);
                console.log(`      • Air Humidity: ${updatedPlant.manualAirHumidity}%`);
                console.log(`      • Soil Moisture: ${updatedPlant.manualSoilMoisture}%`);
                console.log(`      • Mode: ${updatedPlant.autoMode ? 'AUTO' : 'MANUAL'}`);
            } else {
                console.log(`   ❌ Failed to switch to manual mode`);
            }

            // Hiển thị so sánh với chế độ tự động
            console.log(`\n   📋 Comparison with Optimal Settings:`);
            console.log(`      • Temperature: ${updatedPlant.optimalTemperatureMin}-${updatedPlant.optimalTemperatureMax}°C`);
            console.log(`      • Air Humidity: ${updatedPlant.optimalAirHumidityMin}-${updatedPlant.optimalAirHumidityMax}%`);
            console.log(`      • Light: ${updatedPlant.optimalLightMin}-${updatedPlant.optimalLightMax}%`);
            console.log(`      • Soil Moisture: ${updatedPlant.optimalSoilMoistureMin}-${updatedPlant.optimalSoilMoistureMax}%`);

            console.log('\n');
        }

        // 5. Test chuyển lại chế độ tự động
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('🔄 SWITCHING BACK TO AUTO MODE\n');

        for (let i = 0; i < plants.length; i++) {
            const plant = plants[i];
            console.log(`📌 Plant ${i + 1}: ${plant.plantName}`);

            const updatedPlant = await setPlantToAutoMode(plant._id);

            if (updatedPlant && updatedPlant.autoMode) {
                console.log(`   ✅ Successfully switched back to AUTO mode`);
                console.log(`   Mode: ${updatedPlant.autoMode ? 'AUTO' : 'MANUAL'}\n`);
            } else {
                console.log(`   ❌ Failed to switch to auto mode\n`);
            }
        }

        // 6. Hiển thị thống kê
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('📈 MANUAL MODE STATISTICS\n');

        const autoModePlants = await Plant.countDocuments({ userId, autoMode: true });
        const manualModePlants = await Plant.countDocuments({ userId, autoMode: false });

        console.log(`   • Plants in AUTO mode: ${autoModePlants}`);
        console.log(`   • Plants in MANUAL mode: ${manualModePlants}`);
        console.log(`   • Total plants: ${autoModePlants + manualModePlants}\n`);

        console.log('✅ Manual mode test completed successfully!\n');

    } catch (error) {
        console.error('❌ Error during manual mode testing:', error);
    } finally {
        await mongoose.connection.close();
    }
};

// Chạy test
connectDB().then(() => testManualMode());

export { testManualMode, setPlantToManualMode, setPlantToAutoMode };
