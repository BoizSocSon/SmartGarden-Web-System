import mongoose, { Schema } from "mongoose";

const alertSchema = new Schema(
    {
        plantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Plant',
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        alertType: {
            type: String,
            enum: ['temperature', 'humidity', 'light', 'soilMoisture'],
            required: true,
        },

        severity: {
            type: String,
            enum: ['critical', 'warning', 'good'],
            default: 'warning',
        },

        currentValue: {
            type: Number,
            required: true,
        },

        optimalMin: {
            type: Number,
            required: true,
        },

        optimalMax: {
            type: Number,
            required: true,
        },

        message: {
            type: String,
            required: true,
        },

        isRead: {
            type: Boolean,
            default: false,
        },

        isResolved: {
            type: Boolean,
            default: false,
        },

        resolvedAt: {
            type: Date,
            default: null,
        }
    },
    {
        timestamps: true,
    }
);

export const Alert = mongoose.model('Alert', alertSchema);
