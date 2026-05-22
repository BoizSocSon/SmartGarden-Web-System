import mongoose, { Schema } from "mongoose";

const actionNeededSchema = new Schema(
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

        actionType: {
            type: String,
            enum: ['water', 'adjust_light', 'adjust_temperature', 'adjust_humidity', 'check_health', 'fertilize'],
            required: true,
        },

        description: {
            type: String,
            required: true,
        },

        priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium',
        },

        isCompleted: {
            type: Boolean,
            default: false,
        },

        completedAt: {
            type: Date,
            default: null,
        },

        reason: {
            type: String,
            required: false,
            trim: true,
        }
    },
    {
        timestamps: true,
    }
);

export const ActionNeeded = mongoose.model('ActionNeeded', actionNeededSchema);
