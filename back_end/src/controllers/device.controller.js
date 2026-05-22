import { Device } from '../models/device.model.js';
import jwt from 'jsonwebtoken';

const createDevice = async (req, res) => {
    try {
        const { deviceName } = req.body;
        const userId = req.user.id; // Lấy userId từ token được xác thực

        // Kiểm tra các trường bắt buộc
        if (!deviceName) {
            return res.status(400).json({
                message: "Vui lòng cung cấp tên device"
            });
        }

        if (!userId) {
            return res.status(401).json({
                message: "User không được xác thực"
            });
        }

        const existingDevice = await Device.findOne({ deviceName: deviceName.toLowerCase().trim(), userId: userId.toString() });
        if (existingDevice) {
            return res.status(400).json({
                message: "Device đã tồn tại cho user này"
            });
        }

        // Tạo deviceId duy nhất (ví dụ: dùng timestamp + random string)
        const deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Tạo device mới
        const newDevice = new Device({
            deviceId,
            userId: userId.toString(),
            deviceName: deviceName.toLowerCase().trim(),
            status: 'inactive' // Mặc định là inactive
        });

        // Lưu device vào database
        await newDevice.save();

        return res.status(201).json({
            message: "Tạo device thành công",
            device: {
                id: newDevice._id,
                deviceId: newDevice.deviceId,
                userId: newDevice.userId,
                deviceName: newDevice.deviceName,
                status: newDevice.status
            }
        });

    } catch (error) {
        // Xử lý lỗi duplicate key
        if (error?.code === 11000) {
            return res.status(400).json({
                message: "DeviceId đã tồn tại"
            });
        }

        console.error('Error creating device:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const activeDevice = async (req, res) => {
    try {
        const { deviceId, deviceName } = req.body;

        // Kiểm tra dữ liệu bắt buộc
        if (!deviceId || !deviceName) {
            return res.status(400).json({
                message: "Vui lòng cung cấp deviceId và deviceName"
            });
        }

        // Tìm hoặc tạo device
        let device = await Device.findOne({ deviceId: deviceId.toLowerCase().trim() });

        if (device) {
            // Device đã tồn tại - update status thành online
            device.status = 'online';
            device.lastHeartbeat = new Date();
            await device.save();
        } else {
            // Device chưa tồn tại - tạo mới
            device = new Device({
                deviceId: deviceId.toLowerCase().trim(),
                deviceName: deviceName.toLowerCase().trim(),
                userId: 'esp32_default', // Có thể lấy từ token nếu ESP32 được gán cho user
                status: 'online',
                lastHeartbeat: new Date()
            });
            await device.save();
        }

        // Cấp JWT token cho ESP32 (tùy chọn)
        const token = jwt.sign(
            { deviceId: device.deviceId, type: 'device' },
            process.env.JWT_SECRET || 'your_secret_key',
            { expiresIn: '30d' }
        );

        return res.status(200).json({
            message: "Device activated successfully",
            device: {
                id: device._id,
                deviceId: device.deviceId,
                deviceName: device.deviceName,
                status: device.status,
                token: token // ESP32 dùng token này cho các request sau
            }
        });

    } catch (error) {
        console.error('Error activating device:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
}

const updateDevice = async (req, res) => {
    try {
        const { deviceId } = req.params;
        const { deviceName, status } = req.body;
        const userId = req.user.id;

        // Kiểm tra deviceId
        if (!deviceId) {
            return res.status(400).json({
                message: "Vui lòng cung cấp deviceId"
            });
        }

        // Tìm device theo deviceId
        const device = await Device.findOne({ deviceId: deviceId.toLowerCase().trim() });

        if (!device) {
            return res.status(404).json({
                message: "Device không tồn tại"
            });
        }

        // Kiểm tra quyền sở hữu device
        if (device.userId !== userId.toString() && device.userId !== 'esp32_default') {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật device này"
            });
        }

        // Cập nhật các trường được phép
        if (deviceName) {
            device.deviceName = deviceName.toLowerCase().trim();
        }

        if (status && ['online', 'offline', 'inactive'].includes(status)) {
            device.status = status;
        }

        // Lưu thay đổi
        await device.save();

        return res.status(200).json({
            message: "Cập nhật device thành công",
            device: {
                id: device._id,
                deviceId: device.deviceId,
                userId: device.userId,
                deviceName: device.deviceName,
                status: device.status,
                lastHeartbeat: device.lastHeartbeat
            }
        });

    } catch (error) {
        console.error('Error updating device:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
}

const deleteDevice = async (req, res) => {
    try {
        const { deviceId } = req.params;
        const userId = req.user.id;

        // Kiểm tra deviceId
        if (!deviceId) {
            return res.status(400).json({
                message: "Vui lòng cung cấp deviceId"
            });
        }

        // Tìm device theo deviceId
        const device = await Device.findOne({ deviceId: deviceId.toLowerCase().trim() });

        if (!device) {
            return res.status(404).json({
                message: "Device không tồn tại"
            });
        }

        // Kiểm tra quyền sở hữu device
        if (device.userId !== userId.toString() && device.userId !== 'esp32_default') {
            return res.status(403).json({
                message: "Bạn không có quyền xóa device này"
            });
        }

        // Xóa device
        await Device.deleteOne({ deviceId: deviceId.toLowerCase().trim() });

        return res.status(200).json({
            message: "Xóa device thành công",
            deviceId: device.deviceId
        });

    } catch (error) {
        console.error('Error deleting device:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
}

/**
 * ESP32 gọi để lấy lệnh điều khiển chờ xử lý
 * GET /api/devices/{deviceName}/pending-control
 */
const getPendingControl = async (req, res) => {
    try {
        const { deviceName } = req.params;

        if (!deviceName) {
            return res.status(400).json({
                message: "Vui lòng cung cấp tên device"
            });
        }

        // Tìm device theo deviceName (được gửi từ ESP32)
        const device = await Device.findOne({ deviceName: deviceName.toLowerCase().trim() });

        if (!device) {
            return res.status(404).json({
                message: "Device không tồn tại",
                control: null
            });
        }

        // Nếu không có lệnh chờ, trả về thông báo
        if (!device.pendingControl || device.pendingControl.status !== 'pending') {
            return res.status(200).json({
                message: "Không có lệnh chờ xử lý",
                control: null,
                mode: device.autoMode ? 'auto' : 'manual'
            });
        }

        // Trả về lệnh chờ
        const control = device.pendingControl;

        // Đánh dấu là đã được gửi cho ESP32 (acknowledged)
        device.pendingControl.status = 'acknowledged';
        device.pendingControl.acknowledgedAt = new Date();
        await device.save();

        return res.status(200).json({
            message: "Lệnh điều khiển có sẵn",
            control: {
                light: control.light,
                soilMoisture: control.soilMoisture,
                timestamp: control.timestamp,
                id: device._id
            },
            mode: 'manual'
        });

    } catch (error) {
        console.error('Error getting pending control:', error);
        return res.status(500).json({
            message: "Lỗi server khi lấy lệnh điều khiển"
        });
    }
}

export { createDevice, activeDevice, updateDevice, deleteDevice, getPendingControl };