import { useEffect, useState } from 'react';
import { useSystemActionStore } from '../store';
import { systemActionAPI, notificationAPI } from '../services/api';
import { FiBell, FiTrash2, FiCheck } from 'react-icons/fi';
import './Notifications.css';

function Notifications() {
  const { systemActions, setSystemActions } = useSystemActionStore();
  const [aiNotifications, setAiNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [notificationType, setNotificationType] = useState('system'); // 'system' or 'ai'

  // Fetch both system actions and AI notifications
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [actionsRes, notificationsRes] = await Promise.all([
          systemActionAPI.getAll(),
          notificationAPI.getAll(false, 50, 0)
        ]);
        
        setSystemActions(actionsRes.data.actions || []);
        setAiNotifications(notificationsRes.data.notifications || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [setSystemActions]);

  const getActionIcon = (actionType) => {
    const icons = {
      'pump_on': '💧',
      'pump_off': '🚫',
      'light_on': '💡',
      'light_off': '🌙',
      'fan_on': '🌪️',
      'fan_off': '🚫',
      'heater_on': '🔥',
      'heater_off': '❄️'
    };
    return icons[actionType] || '⚙️';
  };

  const getActionLabel = (actionType) => {
    const labels = {
      'pump_on': 'Bật máy bơm',
      'pump_off': 'Tắt máy bơm',
      'light_on': 'Bật đèn',
      'light_off': 'Tắt đèn',
      'fan_on': 'Bật quạt',
      'fan_off': 'Tắt quạt',
      'heater_on': 'Bật sưởi',
      'heater_off': 'Tắt sưởi'
    };
    return labels[actionType] || actionType;
  };

  const getNotificationIcon = (notificationType) => {
    const icons = {
      'ai_water_prediction': '💧',
      'ai_anomaly_detection': '⚠️',
      'ai_care_recommendation': '🌿',
      'ai_environment_forecast': '🌡️'
    };
    return icons[notificationType] || '🤖';
  };

  const getNotificationLabel = (notificationType) => {
    const labels = {
      'ai_water_prediction': 'Dự đoán tưới nước',
      'ai_anomaly_detection': 'Phát hiện bất thường',
      'ai_care_recommendation': 'Khuyến nghị chăm sóc',
      'ai_environment_forecast': 'Dự báo môi trường'
    };
    return labels[notificationType] || notificationType;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      'critical': '#ff4444',
      'high': '#ff8800',
      'medium': '#ffbb33',
      'low': '#00c853'
    };
    return colors[priority] || '#0099cc';
  };

  const filteredActions = filter === 'all'
    ? systemActions
    : systemActions.filter(a => a.triggeredBy === filter);

  const filteredNotifications = filter === 'all'
    ? aiNotifications
    : aiNotifications.filter(n => !n.isRead);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      setAiNotifications(aiNotifications.map(n => 
        n._id === id ? { ...n, isRead: true } : n
      ));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      await notificationAPI.delete(id);
      setAiNotifications(aiNotifications.filter(n => n._id !== id));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page notifications">
      <div className="page-header">
        <h1 className="page-title">Thông Báo</h1>
      </div>

      <div className="card notifications-container">
        {/* Type tabs */}
        <div className="type-tabs">
          <button
            className={`type-tab ${notificationType === 'system' ? 'active' : ''}`}
            onClick={() => {
              setNotificationType('system');
              setFilter('all');
            }}
          >
            Hệ thống ({systemActions.length})
          </button>
          <button
            className={`type-tab ${notificationType === 'ai' ? 'active' : ''}`}
            onClick={() => {
              setNotificationType('ai');
              setFilter('all');
            }}
          >
            AI ({aiNotifications.length})
          </button>
        </div>

        {/* Filter tabs */}
        {notificationType === 'system' && (
          <div className="filter-tabs">
            <button
              className={`tab ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tất cả
            </button>
            <button
              className={`tab ${filter === 'system_auto' ? 'active' : ''}`}
              onClick={() => setFilter('system_auto')}
            >
              Tự động
            </button>
            <button
              className={`tab ${filter === 'user_manual' ? 'active' : ''}`}
              onClick={() => setFilter('user_manual')}
            >
              Người dùng
            </button>
          </div>
        )}

        {/* System Actions */}
        {notificationType === 'system' && (
          <>
            {filteredActions.length === 0 ? (
              <div className="empty-state">
                <FiBell size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                <p className="empty-state-text">Không có thông báo hệ thống</p>
              </div>
            ) : (
              <div className="notifications-list">
                {filteredActions.map((action) => (
                  <div key={action._id} className="notification-item system-notification">
                    <div className="notification-icon">
                      {getActionIcon(action.actionType)}
                    </div>
                    <div className="notification-content">
                      <h3>
                        {getActionLabel(action.actionType)} - {action.plantId?.plantName}
                      </h3>
                      <p>{action.description}</p>
                      <div className="notification-meta">
                        <span className={`trigger ${action.triggeredBy}`}>
                          {action.triggeredBy === 'system_auto' ? 'Tự động' : 'Thủ công'}
                        </span>
                        <span className="timestamp">
                          {new Date(action.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    </div>
                    <button className="delete-btn">
                      <FiTrash2 />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* AI Notifications */}
        {notificationType === 'ai' && (
          <>
            {filteredNotifications.length === 0 ? (
              <div className="empty-state">
                <FiBell size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                <p className="empty-state-text">Không có thông báo AI</p>
              </div>
            ) : (
              <div className="notifications-list">
                {filteredNotifications.map((notif) => (
                  <div 
                    key={notif._id} 
                    className={`notification-item ai-notification ${notif.isRead ? 'read' : 'unread'}`}
                    style={{ borderLeftColor: getPriorityColor(notif.priority) }}
                  >
                    <div className="notification-icon">
                      {getNotificationIcon(notif.notificationType)}
                    </div>
                    <div className="notification-content">
                      <div className="notification-header">
                        <h3>{notif.title}</h3>
                        <span className={`priority-badge ${notif.priority}`}>
                          {notif.priority}
                        </span>
                      </div>
                      <p>{notif.message}</p>
                      <div className="notification-meta">
                        <span className="type-label">
                          {getNotificationLabel(notif.notificationType)}
                        </span>
                        {notif.plantId && (
                          <span className="plant-label">
                            Cây: {notif.plantId.plantName}
                          </span>
                        )}
                        <span className="timestamp">
                          {new Date(notif.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    </div>
                    <div className="notification-actions">
                      {!notif.isRead && (
                        <button 
                          className="action-btn read-btn"
                          onClick={() => handleMarkAsRead(notif._id)}
                          title="Đánh dấu đã đọc"
                        >
                          <FiCheck />
                        </button>
                      )}
                      <button 
                        className="action-btn delete-btn"
                        onClick={() => handleDeleteNotification(notif._id)}
                        title="Xóa"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Notifications;
