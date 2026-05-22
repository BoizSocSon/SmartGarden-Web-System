import { Alert } from '../models/alert.model.js';

const getAlerts = async (req, res) => {
    try {
        const userId = req.user.id;
        const { unreadOnly = false, isResolved = false } = req.query;

        const filter = { userId };
        if (unreadOnly === 'true') filter.isRead = false;
        if (isResolved === 'true') filter.isResolved = true;

        const alerts = await Alert.find(filter).populate('plantId').sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Lấy danh sách cảnh báo thành công",
            alerts
        });

    } catch (error) {
        console.error('Error fetching alerts:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const getAlertById = async (req, res) => {
    try {
        const { alertId } = req.params;
        const userId = req.user.id;

        const alert = await Alert.findById(alertId).populate('plantId');

        if (!alert) {
            return res.status(404).json({
                message: "Cảnh báo không tồn tại"
            });
        }

        if (alert.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xem cảnh báo này"
            });
        }

        return res.status(200).json({
            message: "Lấy thông tin cảnh báo thành công",
            alert
        });

    } catch (error) {
        console.error('Error fetching alert:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const markAlertAsRead = async (req, res) => {
    try {
        const { alertId } = req.params;
        const userId = req.user.id;

        const alert = await Alert.findById(alertId);

        if (!alert) {
            return res.status(404).json({
                message: "Cảnh báo không tồn tại"
            });
        }

        if (alert.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật cảnh báo này"
            });
        }

        alert.isRead = true;
        await alert.save();

        return res.status(200).json({
            message: "Đánh dấu cảnh báo đã đọc thành công",
            alert
        });

    } catch (error) {
        console.error('Error marking alert as read:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const markAlertAsResolved = async (req, res) => {
    try {
        const { alertId } = req.params;
        const userId = req.user.id;

        const alert = await Alert.findById(alertId);

        if (!alert) {
            return res.status(404).json({
                message: "Cảnh báo không tồn tại"
            });
        }

        if (alert.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật cảnh báo này"
            });
        }

        alert.isResolved = true;
        alert.resolvedAt = new Date();
        await alert.save();

        return res.status(200).json({
            message: "Cảnh báo đã được giải quyết",
            alert
        });

    } catch (error) {
        console.error('Error resolving alert:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const deleteAlert = async (req, res) => {
    try {
        const { alertId } = req.params;
        const userId = req.user.id;

        const alert = await Alert.findById(alertId);

        if (!alert) {
            return res.status(404).json({
                message: "Cảnh báo không tồn tại"
            });
        }

        if (alert.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xóa cảnh báo này"
            });
        }

        await Alert.findByIdAndDelete(alertId);

        return res.status(200).json({
            message: "Xóa cảnh báo thành công"
        });

    } catch (error) {
        console.error('Error deleting alert:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

export {
    getAlerts,
    getAlertById,
    markAlertAsRead,
    markAlertAsResolved,
    deleteAlert
};
