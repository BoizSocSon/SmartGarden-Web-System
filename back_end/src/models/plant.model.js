import mongoose, { Schema } from "mongoose";

const plantSchema = new Schema(
    {
        plantName: {
            type: String,
            required: true,
            trim: true,
            minLength: 2,
            maxLength: 100,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        deviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Device',
            required: true,
        },

        imageUrl: {
            type: String,
            required: false,
            default: null,
        },

        description: {
            type: String,
            required: false,
            trim: true,
            maxLength: 500,
        },

        plantType: {
            type: String,
            required: true,
            trim: true,
            minLength: 2,
            maxLength: 50,
        },

        // Current environmental parameters
        currentTemperature: {
            type: Number,
            required: false,
            default: 0,
        },

        currentAirHumidity: {
            type: Number,
            required: false,
            default: 0,
        },

        currentLight: {
            type: Number,
            required: false,
            default: 0,
        },

        currentSoilMoisture: {
            type: Number,
            required: false,
            default: 0,
        },

        // Optimal ranges
        optimalTemperatureMin: {
            type: Number,
            required: true,
            default: 20,
        },

        optimalTemperatureMax: {
            type: Number,
            required: true,
            default: 30,
        },

        optimalAirHumidityMin: {
            type: Number,
            required: true,
            default: 40,
        },

        optimalAirHumidityMax: {
            type: Number,
            required: true,
            default: 80,
        },

        optimalLightMin: {
            type: Number,
            required: true,
            default: 30,
        },

        optimalLightMax: {
            type: Number,
            required: true,
            default: 100,
        },

        optimalSoilMoistureMin: {
            type: Number,
            required: true,
            default: 30,
        },

        optimalSoilMoistureMax: {
            type: Number,
            required: true,
            default: 70,
        },

        // Auto/Manual mode
        autoMode: {
            type: Boolean,
            default: true,
        },

        // Manual mode settings
        manualLight: {
            type: Number,
            required: false,
            default: 50,
            min: 0,
            max: 100,
        },

        manualTemperature: {
            type: Number,
            required: false,
            default: 25,
        },

        manualAirHumidity: {
            type: Number,
            required: false,
            default: 60,
            min: 0,
            max: 100,
        },

        manualSoilMoisture: {
            type: Number,
            required: false,
            default: 50,
            min: 0,
            max: 100,
        },

        // Alert status
        alertStatus: {
            type: String,
            enum: ['good', 'warning', 'critical'],
            default: 'good',
        },

        // Sensor connection status - tracks if sensors are connected
        sensorStatus: {
            type: {
                temperature: {
                    type: Boolean,
                    default: true  // true = connected, false = disconnected
                },
                airHumidity: {
                    type: Boolean,
                    default: true
                },
                light: {
                    type: Boolean,
                    default: true
                },
                soilMoisture: {
                    type: Boolean,
                    default: true
                }
            },
            default: () => ({
                temperature: true,
                airHumidity: true,
                light: true,
                soilMoisture: true
            })
        },

        // List of currently disconnected sensors
        disconnectedSensors: {
            type: [String],
            default: []
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        lastDataUpdate: {
            type: Date,
            default: null,
        }
    },
    {
        timestamps: true,
    }
);

export const Plant = mongoose.model('Plant', plantSchema);
