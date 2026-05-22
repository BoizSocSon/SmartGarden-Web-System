import { User } from "../models/user.model.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const googleClient = new (await import('google-auth-library')).OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const registerUser = async (req, res) => {
    try {

        const { firstName, lastName, userName, email, password } = req.body;

        if (!firstName || !lastName || !userName || !email || !password) {
            return res.status(400).json({
                message: "Vui lòng điền đầy đủ thông tin"
            })
        }

        const normalizedEmail = email.toLowerCase().trim();
        const normalizedUserName = userName.trim();
        // Kiểm tra xem email hoặc username đã tồn tại chưa
        const existingUser = await User.findOne({ $or: [{email: normalizedEmail}, {userName: normalizedUserName}]});
        if (existingUser) {
            return res.status(400).json({
                message: "Email hoặc username đã tồn tại"
            })
        }

        // Tạo người dùng mới
        const newUser = new User({
            firstName,
            lastName,
            userName: normalizedUserName,
            email: normalizedEmail,
            password
        });

        await newUser.save();

        return res.status(201).json({
            message: "Đăng ký thành công",
            user: {
                id: newUser._id,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                userName: newUser.userName,
                email: newUser.email
            }
        });

    } catch (error) {

        if (error?.code === 11000) {
            return res.status(400).json({
                message: "Email hoặc username đã tồn tại"
            })
        }

        console.error('Error registering user:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })

    }
}

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({
            email: email.toLowerCase(),
        });

        if (!user) {
            return res.status(400).json({
                message: "Email hoặc mật khẩu không đúng"
            })
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({
                message: "Email hoặc mật khẩu không đúng"
            })
        }

        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET is not defined in environment variables');
            return res.status(500).json({
                message: "Lỗi server"
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        )

        return res.status(200).json({
            message: "Đăng nhập thành công",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                userName: user.userName,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Error logging in user:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })
    }
}

const googleLogin = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            return res.status(400).json({
                message: "Vui lòng cung cấp idToken từ Google"
            })
        }

        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (!payload?.email_verified) {
            return res.status(400).json({
                message: "Email chưa được xác minh bởi Google"
            })
        }

        let user = await User.findOne({
            email: payload.email.toLowerCase()
        })

        if (!user) {
            const user = new User({
                firstName: payload.given_name || "",
                lastName: payload.family_name || "",
                userName: (payload.email || "").split("@")[0],
                email: payload.email.toLowerCase(),
                // mark that this user uses Google auth; do not set local password
                googleId: payload.sub
            });
            await user.save();
        } else if (!user.googleId) {
        // Optionally link googleId if user existed by email
            user.googleId = payload.sub;
            await user.save();
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(200).json({
            message: "Đăng nhập với Google thành công",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                userName: user.userName,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Error logging in with Google:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })
    }
}

const logoutUser = async (req, res) => {
    try {
        const {email} = req.body;

        const user = await User.findOne({
            email: email.toLowerCase()
        })

        if (!user) {
            return res.status(400).json({
                message: "Email không tồn tại"
            })
        }

        // Xử lý đăng xuất (ví dụ: xóa token, cập nhật trạng thái người dùng, v.v.)
        res.clearCookie('token', { httpOnly: true, secure: true, sameSite: 'Strict' });
        // Ở đây, chúng ta chỉ trả về phản hồi thành công mà không thực hiện bất kỳ hành động nào khác
        return res.status(200).json({
            message: "Đăng xuất thành công"
        });
    } catch (error) {
        console.error('Error logging out user:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })
    }
}

const getUserById = async (req, res) => {
    try {
        const { id } = req.body;
        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                message: "Người dùng không tồn tại"
            })
        }

        return res.status(200).json({
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                userName: user.userName,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Error fetching user:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })
    }
}

const updateUser = async (req, res) => {
    try {
        
    } catch (error) {
        console.error('Error updating user:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })
    }
}

const deleteUser = async (req, res) => {
    try {

    } catch (error) {
        console.error('Error deleting user:', error);
        return res.status(500).json({
            message: "Lỗi server"
        })
    }
}

export { 
    registerUser,
    loginUser,
    googleLogin,
    logoutUser,
    getUserById,
    updateUser,
    deleteUser
};