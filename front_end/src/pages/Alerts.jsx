import { useEffect, useState } from 'react';
import { useAlertStore } from '../store';
import { alertAPI } from '../services/api';
import { FiAlertCircle, FiCheck, FiTrash2 } from 'react-icons/fi';
import './Alerts.css';

function Alerts() {
  const { alerts, setAlerts, removeAlert } = useAlertStore();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const response = await alertAPI.getAll();
        setAlerts(response.data.alerts);
      } catch (error) {
        console.error('Error fetching alerts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, [setAlerts]);

  const handleResolve = async (alertId) => {
    try {
      await alertAPI.markAsResolved(alertId);
      const updatedAlerts = alerts.map(a => a._id === alertId ? { ...a, isResolved: true } : a);
      setAlerts(updatedAlerts);
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  const handleDelete = async (alertId) => {
    try {
      await alertAPI.delete(alertId);
      removeAlert(alertId);
    } catch (error) {
      console.error('Error deleting alert:', error);
    }
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: '#e74c3c',
      warning: '#f39c12',
      good: '#27ae60'
    };
    return colors[severity] || '#3498db';
  };

  const getSeverityLabel = (severity) => {
    const labels = {
      critical: 'Nghiêm trọng',
      warning: 'Cảnh báo',
      good: 'An toàn'
    };
    return labels[severity] || severity;
  };

  const getAlertTypeLabel = (type) => {
    const labels = {
      temperature: 'Nhiệt độ',
      humidity: 'Độ ẩm không khí',
      light: 'Ánh sáng',
      soilMoisture: 'Độ ẩm đất'
    };
    return labels[type] || type;
  };

  const filteredAlerts = filter === 'all'
    ? alerts
    : filter === 'unresolved'
      ? alerts.filter(a => !a.isResolved)
      : alerts.filter(a => a.severity === filter);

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
    <div className="page alerts">
      <div className="page-header">
        <h1 className="page-title">Cảnh Báo</h1>
      </div>

      <div className="card alerts-container">
        <div className="filter-tabs">
          <button
            className={`tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tất cả
          </button>
          <button
            className={`tab ${filter === 'unresolved' ? 'active' : ''}`}
            onClick={() => setFilter('unresolved')}
          >
            Chưa giải quyết
          </button>
          <button
            className={`tab ${filter === 'critical' ? 'active' : ''}`}
            onClick={() => setFilter('critical')}
          >
            Nghiêm trọng
          </button>
          <button
            className={`tab ${filter === 'warning' ? 'active' : ''}`}
            onClick={() => setFilter('warning')}
          >
            Cảnh báo
          </button>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="empty-state">
            <FiAlertCircle size={48} style={{ opacity: 0.3, marginBottom: 16, color: '#2ecc71' }} />
            <p className="empty-state-text">Không có cảnh báo</p>
          </div>
        ) : (
          <div className="alerts-list">
            {filteredAlerts.map((alert) => (
              <div
                key={alert._id}
                className={`alert-item ${alert.isResolved ? 'resolved' : ''}`}
                style={{ borderLeftColor: getSeverityColor(alert.severity) }}
              >
                <div className="alert-header">
                  <div className="alert-title-section">
                    <span
                      className="severity-badge"
                      style={{ backgroundColor: getSeverityColor(alert.severity) }}
                    >
                      {getSeverityLabel(alert.severity)}
                    </span>
                    <h3>{getAlertTypeLabel(alert.alertType)} - {alert.plantId?.plantName}</h3>
                  </div>
                  <div className="alert-actions">
                    {!alert.isResolved && (
                      <button
                        className="alert-action-btn resolve"
                        onClick={() => handleResolve(alert._id)}
                        title="Đánh dấu là đã giải quyết"
                      >
                        <FiCheck />
                      </button>
                    )}
                    <button
                      className="alert-action-btn delete"
                      onClick={() => handleDelete(alert._id)}
                      title="Xóa"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>

                <p className="alert-message">{alert.message}</p>

                <div className="alert-details">
                  <div className="detail-item">
                    <span className="label">Giá trị hiện tại:</span>
                    <span className="value">{alert.currentValue}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Mục tiêu:</span>
                    <span className="value">{alert.optimalMin} - {alert.optimalMax}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Thời gian:</span>
                    <span className="value">{new Date(alert.createdAt).toLocaleString('vi-VN')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Alerts;
