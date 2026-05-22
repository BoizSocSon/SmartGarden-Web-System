import express from 'express';

const app = express();

// CORS Middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});

app.use(express.json());

import userRoutes from './routes/user.route.js';
import deviceRoutes from './routes/device.route.js';
import plantRoutes from './routes/plant.route.js';
import alertRoutes from './routes/alert.route.js';
import actionNeededRoutes from './routes/action-needed.route.js';
import systemActionRoutes from './routes/system-action.route.js';
import espDataRoutes from './routes/esp-data.route.js';
import notificationRoutes from './routes/notification.route.js';
import hivemqRoutes from './routes/hivemq.route.js';

app.use('/api/users', userRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/actions', actionNeededRoutes);
app.use('/api/system-actions', systemActionRoutes);
app.use('/api/esp', espDataRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/hivemq', hivemqRoutes);

export default app;