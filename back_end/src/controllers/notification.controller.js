import { Notification } from '../models/notification.model.js';

/**
 * Lấy danh sách thông báo AI
 */
const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const { unreadOnly = false, notificationType = null, limit = 20, offset = 0 } = req.query;

        const filter = { userId };
        if (unreadOnly === 'true') filter.isRead = false;
        if (notificationType) filter.notificationType = notificationType;

        const notifications = await Notification.find(filter)
            .populate('plantId', 'plantName plantType')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(offset));

        const total = await Notification.countDocuments(filter);

        return res.status(200).json({
            message: "Lấy danh sách thông báo thành công",
            notifications,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
                pages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Error fetching notifications:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

/**
 * Lấy thông báo theo ID
 */
const getNotificationById = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.id;

        const notification = await Notification.findById(notificationId).populate('plantId');

        if (!notification) {
            return res.status(404).json({
                message: "Thông báo không tồn tại"
            });
        }

        if (notification.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xem thông báo này"
            });
        }

        // Đánh dấu là đã đọc
        if (!notification.isRead) {
            notification.isRead = true;
            await notification.save();
        }

        return res.status(200).json({
            message: "Lấy thông báo thành công",
            notification
        });

    } catch (error) {
        console.error('Error fetching notification:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

/**
 * Đánh dấu thông báo là đã đọc
 */
const markAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.id;

        const notification = await Notification.findById(notificationId);

        if (!notification) {
            return res.status(404).json({
                message: "Thông báo không tồn tại"
            });
        }

        if (notification.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật thông báo này"
            });
        }

        notification.isRead = true;
        await notification.save();

        return res.status(200).json({
            message: "Đánh dấu thông báo đã đọc thành công",
            notification
        });

    } catch (error) {
        console.error('Error marking notification as read:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

/**
 * Đánh dấu thông báo là đã xử lý
 */
const markAsHandled = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.id;

        const notification = await Notification.findById(notificationId);

        if (!notification) {
            return res.status(404).json({
                message: "Thông báo không tồn tại"
            });
        }

        if (notification.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật thông báo này"
            });
        }

        notification.isHandled = true;
        notification.handledAt = new Date();
        await notification.save();

        return res.status(200).json({
            message: "Đánh dấu thông báo đã xử lý thành công",
            notification
        });

    } catch (error) {
        console.error('Error marking notification as handled:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

/**
 * Xóa thông báo
 */
const deleteNotification = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.id;

        const notification = await Notification.findById(notificationId);

        if (!notification) {
            return res.status(404).json({
                message: "Thông báo không tồn tại"
            });
        }

        if (notification.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xóa thông báo này"
            });
        }

        await Notification.findByIdAndDelete(notificationId);

        return res.status(200).json({
            message: "Xóa thông báo thành công"
        });

    } catch (error) {
        console.error('Error deleting notification:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

/**
 * Xóa tất cả thông báo đã đọc
 */
const deleteAllRead = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await Notification.deleteMany({ userId, isRead: true });

        return res.status(200).json({
            message: "Xóa tất cả thông báo đã đọc thành công",
            deletedCount: result.deletedCount
        });

    } catch (error) {
        console.error('Error deleting read notifications:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

/**
 * Lấy thống kê thông báo (admin/internal use)
 */
const createNotification = async (req, res) => {
    try {
        const { plantId, userId, notificationType, title, message, priority = 'medium', data = {} } = req.body;

        if (!plantId || !userId || !notificationType || !title || !message) {
            return res.status(400).json({
                message: "Vui lòng cung cấp đầy đủ thông tin"
            });
        }

        const notification = new Notification({
            plantId,
            userId,
            notificationType,
            title,
            message,
            priority,
            data
        });

        await notification.save();

        return res.status(201).json({
            message: "Tạo thông báo thành công",
            notification
        });

    } catch (error) {
        console.error('Error creating notification:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

export {
    getNotifications,
    getNotificationById,
    markAsRead,
    markAsHandled,
    deleteNotification,
    deleteAllRead,
    createNotification
};
