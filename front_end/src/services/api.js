import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (data) => api.post('/users/register', data),
  login: (email, password) => api.post('/users/login', { email, password }),
  googleLogin: (idToken) => api.post('/users/google-login', { idToken }),
};

// Plant API
export const plantAPI = {
  create: (data) => api.post('/plants', data),
  getAll: () => api.get('/plants'),
  getById: (id) => api.get(`/plants/${id}`),
  getWithLatestSensorData: (id) => api.get(`/plants/${id}/with-sensor-data`),  // 🌱 New endpoint for plant + latest sensor data
  update: (id, data) => api.put(`/plants/${id}`, data),
  delete: (id) => api.delete(`/plants/${id}`),
  getSensorData: (id, days = 7) => api.get(`/plants/${id}/sensor-data?days=${days}`),
  updateAutoMode: (id, autoMode) => api.patch(`/plants/${id}/auto-mode`, { autoMode }),
  uploadImage: (id, file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post(`/plants/${id}/upload-image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  sendDeviceControl: (id, controlData) => api.post(`/plants/${id}/device-control`, controlData),
};

// Alert API
export const alertAPI = {
  getAll: (unreadOnly = false) => api.get(`/alerts?unreadOnly=${unreadOnly}`),
  getById: (id) => api.get(`/alerts/${id}`),
  markAsRead: (id) => api.patch(`/alerts/${id}/read`),
  markAsResolved: (id) => api.patch(`/alerts/${id}/resolve`),
  delete: (id) => api.delete(`/alerts/${id}`),
};

// Action API
export const actionAPI = {
  getAll: (plantId = null) => {
    if (plantId) {
      return api.get(`/actions?plantId=${plantId}`);
    }
    return api.get('/actions');
  },
  getByPlant: (plantId) => api.get(`/actions/plant/${plantId}`),
  complete: (id) => api.patch(`/actions/${id}/complete`),
  delete: (id) => api.delete(`/actions/${id}`),
};

// System Action API
export const systemActionAPI = {
  getAll: (days = 7) => api.get(`/system-actions?days=${days}`),
  getById: (id) => api.get(`/system-actions/${id}`),
  record: (data) => api.post('/system-actions', data),
};

// Notification API
export const notificationAPI = {
  getAll: (unreadOnly = false, limit = 20, offset = 0) => api.get(`/notifications?unreadOnly=${unreadOnly}&limit=${limit}&offset=${offset}`),
  getById: (id) => api.get(`/notifications/${id}`),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAsHandled: (id) => api.patch(`/notifications/${id}/handled`),
  delete: (id) => api.delete(`/notifications/${id}`),
  deleteAllRead: () => api.delete('/notifications'),
  create: (data) => api.post('/notifications', data),
};

// Device API
export const deviceAPI = {
  getAll: () => api.get('/devices'),
  create: (data) => api.post('/devices', data),
  update: (id, data) => api.put(`/devices/${id}`, data),
  delete: (id) => api.delete(`/devices/${id}`),
};

// 🌱 MQTT/HiveMQ API
export const mqttAPI = {
  getStatus: () => api.get('/hivemq/status'),
  sendSensorControl: (light, soilMoisture, temperature = null) => 
    api.post('/hivemq/sensor-control', { light, soilMoisture, temperature }),
  sendControlCommand: (action, params = {}) => 
    api.post('/hivemq/control', { action, params }),
  sendCommand: (treeId, command, params = {}) => 
    api.post('/hivemq/command', { treeId, command, params }),
  publish: (topic, payload) => 
    api.post('/hivemq/publish', { topic, payload }),
};

export default api;
