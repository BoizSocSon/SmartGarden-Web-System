import { ActionNeeded } from '../models/action-needed.model.js';

const getActionNeeded = async (req, res) => {
    try {
        const userId = req.user.id;
        const { plantId, completed = false } = req.query;

        const filter = { userId };
        if (plantId) filter.plantId = plantId;
        if (completed === 'false') filter.isCompleted = false;

        const actions = await ActionNeeded.find(filter)
            .populate('plantId')
            .sort({ priority: -1, createdAt: -1 });

        return res.status(200).json({
            message: "Lấy danh sách hành động cần thiết thành công",
            actions
        });

    } catch (error) {
        console.error('Error fetching action needed:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const getActionNeededByPlant = async (req, res) => {
    try {
        const { plantId } = req.params;
        const userId = req.user.id;

        const actions = await ActionNeeded.find({ plantId, userId, isCompleted: false })
            .sort({ priority: -1, createdAt: -1 });

        return res.status(200).json({
            message: "Lấy hành động cần thiết của cây thành công",
            actions
        });

    } catch (error) {
        console.error('Error fetching plant actions:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const completeAction = async (req, res) => {
    try {
        const { actionId } = req.params;
        const userId = req.user.id;

        const action = await ActionNeeded.findById(actionId);

        if (!action) {
            return res.status(404).json({
                message: "Hành động không tồn tại"
            });
        }

        if (action.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền cập nhật hành động này"
            });
        }

        action.isCompleted = true;
        action.completedAt = new Date();
        await action.save();

        return res.status(200).json({
            message: "Đánh dấu hành động đã hoàn thành",
            action
        });

    } catch (error) {
        console.error('Error completing action:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

const deleteAction = async (req, res) => {
    try {
        const { actionId } = req.params;
        const userId = req.user.id;

        const action = await ActionNeeded.findById(actionId);

        if (!action) {
            return res.status(404).json({
                message: "Hành động không tồn tại"
            });
        }

        if (action.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Bạn không có quyền xóa hành động này"
            });
        }

        await ActionNeeded.findByIdAndDelete(actionId);

        return res.status(200).json({
            message: "Xóa hành động thành công"
        });

    } catch (error) {
        console.error('Error deleting action:', error);
        return res.status(500).json({
            message: "Lỗi server"
        });
    }
};

export {
    getActionNeeded,
    getActionNeededByPlant,
    completeAction,
    deleteAction
};
