import jwt from 'jsonwebtoken';

const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1]; // Bearer token
    
    if (!token) {
        return res.status(401).json({
            message: "Vui lòng cung cấp token"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // { id: userId }
        next();
    } catch (error) {
        console.error('Error verifying token:', error);
        return res.status(403).json({
            message: "Token không hợp lệ hoặc đã hết hạn"
        });
    }
};

export { authenticateToken };
