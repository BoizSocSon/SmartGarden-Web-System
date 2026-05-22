import dotenv from 'dotenv';
import connectDB from './config/database.js';
import app from './app.js';
import hivemqService from './services/hivemq.service.js';

dotenv.config({
    path: './.env'
})

const startServer = async () => {
    try {
        await connectDB();
        console.log('[SERVER] ✓ Database connected');

        // Khởi tạo kết nối MQTT với HiveMQ
        if (process.env.ENABLE_HIVEMQ === 'true') {
            console.log('[SERVER] Khởi tạo HiveMQ service...');
            await hivemqService.connect();
        } else {
            console.log('[SERVER] HiveMQ được tắt (ENABLE_HIVEMQ=false)');
        }

        app.on('error', (error) => {
            console.error('Server error:', error);
            throw error;
        });

        const server = app.listen(process.env.PORT, () => {
            console.log(`[SERVER] ✓ Server running on port ${process.env.PORT}`);
        });

        // Graceful shutdown
        process.on('SIGTERM', () => {
            console.log('[SERVER] SIGTERM received, shutting down gracefully');
            server.close(() => {
                hivemqService.disconnect();
                process.exit(0);
            });
        });

    } catch (error) {
        console.error('Error starting server:', error);
        process.exit(1);
    }
}

startServer();