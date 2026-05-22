import mongoose, { Schema } from "mongoose";

const systemActionSchema = new Schema(
    {
        plantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Plant',
            required: true,
        },

        deviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Device',
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        actionType: {
            type: String,
            enum: ['pump_on', 'pump_off', 'light_on', 'light_off', 'fan_on', 'fan_off', 'heater_on', 'heater_off'],
            required: true,
        },

        description: {
            type: String,
            required: true,
        },

        triggeredBy: {
            type: String,
            enum: ['system_auto', 'user_manual'],
            default: 'system_auto',
        },

        status: {
            type: String,
            enum: ['pending', 'executed', 'failed'],
            default: 'executed',
        },

        parameters: {
            type: mongoose.Schema.Types.Mixed,
            required: false,
        }
    },
    {
        timestamps: true,
    }
);

export const SystemAction = mongoose.model('SystemAction', systemActionSchema);
