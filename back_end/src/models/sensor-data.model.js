import mongoose from "mongoose";

const sensorDataSchema = new mongoose.Schema(
    {
        plantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Plant',
            required: true
        },

        deviceId: {
            type: String,
            required: true
        },

        temperature: {
            type: Number,
            required: true
        },

        airHumidity: {
            type: Number,
            required: true
        },

        light: {
            type: Number,
            required: true
        },

        soilMoisture: {
            type: Number,
            required: true
        },

        // Sensor error/status tracking
        sensorStatus: {
            type: {
                temperature: {
                    type: Boolean,
                    default: true  // true = working, false = error/disconnected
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

        // Track which sensors had errors in this data point
        disconnectedSensors: {
            type: [String],  // Array of sensor names that were disconnected: ['temperature', 'light', etc]
            default: []
        }
    },
    {
        timestamps: true
    }
);

// Create index for efficient queries
sensorDataSchema.index({ plantId: 1, createdAt: -1 });

export const SensorData = mongoose.model('SensorData', sensorDataSchema);
