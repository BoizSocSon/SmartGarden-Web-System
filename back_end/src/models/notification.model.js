import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema(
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

        // Loại thông báo AI
        notificationType: {
            type: String,
            enum: [
                'ai_water_prediction',      // AI dự đoán tưới nước
                'ai_anomaly_detection',     // AI phát hiện bất thường
                'ai_care_recommendation',   // AI khuyến nghị chăm sóc
                'ai_environment_forecast'   // AI dự đoán môi trường
            ],
            required: true,
        },

        // Tiêu đề thông báo
        title: {
            type: String,
            required: true,
        },

        // Nội dung chi tiết
        message: {
            type: String,
            required: true,
        },

        // Mức độ ưu tiên
        priority: {
            type: String,
            enum: ['low', 'medium', 'high', 'critical'],
            default: 'medium',
        },

        // Dữ liệu liên quan
        data: {
            type: mongoose.Schema.Types.Mixed,
            required: false,
        },

        // Đã đọc chưa
        isRead: {
            type: Boolean,
            default: false,
        },

        // Đã xử lý chưa
        isHandled: {
            type: Boolean,
            default: false,
        },

        // Thời gian xử lý
        handledAt: {
            type: Date,
            default: null,
        }
    },
    {
        timestamps: true,
    }
);

// Index cho các truy vấn phổ biến
notificationSchema.index({ plantId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
