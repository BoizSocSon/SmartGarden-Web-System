import mongoose, {Schema} from "mongoose";

const deviceSchema = new Schema(
    {
        deviceId: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            minLength: 3,
            maxLength: 30,
        },

        userId: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            minLength: 3,
            maxLength: 30,
        },

        deviceName: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            minLength: 3,
            maxLength: 30,
        },

        // Mã thiết bị thực từ ESP32
        espDeviceId: {
            type: String,
            required: false,
            default: null,
            lowercase: true,
            trim: true,
            minLength: 3,
            maxLength: 30,
        },

        status: {
            type: String,
            enum: ['online', 'offline', 'inactive'],
            default: 'inactive',
        },

        lastHeartbeat: {
            type: Date,
            default: null,
        },

        // Lệnh điều khiển chờ xử lý từ frontend
        pendingControl: {
            type: {
                light: Number,           // 0-100
                soilMoisture: Number,    // 0-100
                timestamp: Date,
                status: {
                    type: String,
                    enum: ['pending', 'acknowledged', 'executed'],
                    default: 'pending'
                },
                acknowledgedAt: Date
            },
            default: null
        },

        // Thời gian lệnh điều khiển cuối cùng được gửi
        lastControlTime: {
            type: Date,
            default: null
        },

        // Chế độ tự động/thủ công
        autoMode: {
            type: Boolean,
            default: true
        }

    }
);

export const Device = mongoose.model('Device', deviceSchema);