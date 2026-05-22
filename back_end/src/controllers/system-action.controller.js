import { SystemAction } from '../models/system-action.model.js';

const getSystemActions = async (req, res) => {
    try {
        const userId = req.user.id;
        const { plantId, days = 7 } = req.query;

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const filter = { userId, createdAt: { $gte: startDate } };
        if (plantId) filter.plantId = plantId;

        const actions = await SystemAction.find(filter)
            .populate('plantId')
            .populate('deviceId')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Lấy lịch sử hành động hệ thống thành công",
            actions
        });

    } catch (error) {
        console.error('Error fetching system actions:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const getSystemActionById = async (req, res) => {
    try {
        const { actionId } = req.params;
        const userId = req.user.id;

        const action = await SystemAction.findById(actionId)
            .populate('plantId')
            .populate('deviceId');

        if (!action) {
            return res.status(404).json({
                message: "Hành động không tồn tại"
            });
        }

        if (action.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xem hành động này"
            });
        }

        return res.status(200).json({
            message: "Lấy thông tin hành động thành công",
            action
        });

    } catch (error) {
        console.error('Error fetching system action:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const recordSystemAction = async (req, res) => {
    try {
        const userId = req.user.id;
        const { plantId, deviceId, actionType, description, triggeredBy, parameters } = req.body;

        if (!plantId || !deviceId || !actionType || !description) {
            return res.status(400).json({
                message: "Vui lòng cung cấp đầy đủ thông tin"
            });
        }

        const newAction = new SystemAction({
            plantId,
            deviceId,
            userId,
            actionType,
            description,
            triggeredBy: triggeredBy || 'system_auto',
            status: 'executed',
            parameters: parameters || {}
        });

        await newAction.save();

        return res.status(201).json({
            message: "Ghi nhận hành động thành công",
            action: newAction
        });

    } catch (error) {
        console.error('Error recording system action:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

export {
    getSystemActions,
    getSystemActionById,
    recordSystemAction
};
