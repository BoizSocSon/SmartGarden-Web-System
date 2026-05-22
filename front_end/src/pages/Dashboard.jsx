import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlantStore, useActionStore } from '../store';
import { plantAPI, actionAPI } from '../services/api';
import { FiTrendingUp, FiCloud, FiSun, FiZap, FiAlertTriangle } from 'react-icons/fi';
import './Dashboard.css';

function Dashboard() {
  const { plants, setPlants } = usePlantStore();
  const { actions, setActions } = useActionStore();
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [plantsRes, actionsRes] = await Promise.all([
          plantAPI.getAll(),
          actionAPI.getAll()
        ]);
        setPlants(plantsRes.data.plants);
        setActions(actionsRes.data.actions.filter(a => !a.isCompleted).slice(0, 3));
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [setPlants, setActions]);

  const getAlertBadge = (status) => {
    const badges = {
      good: { label: 'An toàn', color: '#27ae60' },
      warning: { label: 'Cảnh báo', color: '#f39c12' },
      critical: { label: 'Nghiêm trọng', color: '#e74c3c' }
    };
    return badges[status] || badges.good;
  };

  const getSensorLabel = (sensorName) => {
    const labels = {
      temperature: 'Nhiệt độ',
      airHumidity: 'Độ ẩm',
      light: 'Ánh sáng',
      soilMoisture: 'Độ ẩm đất'
    };
    return labels[sensorName] || sensorName;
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
    <div className="page dashboard">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      {/* Action Needed Section */}
      {actions.length > 0 && (
        <div className="action-needed-section">
          <h2>Hành động cần thực hiện</h2>
          <div className="actions-list">
            {actions.map((action) => (
              <div key={action._id} className="action-item">
                <div className="action-badge" style={{ backgroundColor: action.priority === 'high' ? '#e74c3c' : action.priority === 'medium' ? '#f39c12' : '#3498db' }}>
                  {action.priority === 'high' ? '⚠️' : action.priority === 'medium' ? '⚡' : 'ℹ️'}
                </div>
                <div className="action-content">
                  <h3>{action.description}</h3>
                  <p className="plant-name">{action.plantId?.plantName}</p>
                </div>
                <button className="action-btn">Thực hiện</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plants Section */}
      <div className="plants-section">
        <h2>Các cây của bạn</h2>
        {plants.length === 0 ? (
          <div className="empty-state">
            <p>Bạn chưa thêm cây nào. Hãy thêm cây của bạn!</p>
            <button className="btn btn-primary" onClick={() => navigate('/trees')}>
              Thêm cây
            </button>
          </div>
        ) : (
          <div className="plants-grid">
            {plants.map((plant) => {
              const badge = getAlertBadge(plant.alertStatus);
              const hasDisconnectedSensors = plant.disconnectedSensors && plant.disconnectedSensors.length > 0;
              
              return (
                <div
                  key={plant._id}
                  className={`plant-card ${hasDisconnectedSensors ? 'has-disconnected-sensors' : ''}`}
                  onClick={() => navigate(`/trees/${plant._id}`)}
                >
                  <div className="plant-image">
                    {plant.imageUrl ? (
                      <img src={plant.imageUrl} alt={plant.plantName} />
                    ) : (
                      <div className="placeholder">🌱</div>
                    )}
                  </div>

                  <div className="plant-info">
                    <div className="plant-header">
                      <h3>{plant.plantName}</h3>
                      <span className="status-badge" style={{ backgroundColor: badge.color }}>
                        {badge.label}
                      </span>
                    </div>

                    {/* Disconnected Sensors Alert */}
                    {hasDisconnectedSensors && (
                      <div className="disconnected-alert">
                        <FiAlertTriangle size={16} />
                        <span>Cảm biến ngắt kết nối: {plant.disconnectedSensors.map(s => getSensorLabel(s)).join(', ')}</span>
                      </div>
                    )}

                    <div className="parameters-grid">
                      <div className="parameter">
                        <FiTrendingUp size={18} />
                        <span className="value">{plant.currentTemperature}°C</span>
                        <span className="label">Nhiệt độ</span>
                        {plant.sensorStatus && !plant.sensorStatus.temperature && (
                          <span className="sensor-disconnected">⚠️ Ngắt kết nối</span>
                        )}
                      </div>
                      <div className="parameter">
                        <FiCloud size={18} />
                        <span className="value">{plant.currentAirHumidity}%</span>
                        <span className="label">Độ ẩm</span>
                        {plant.sensorStatus && !plant.sensorStatus.airHumidity && (
                          <span className="sensor-disconnected">⚠️ Ngắt kết nối</span>
                        )}
                      </div>
                      <div className="parameter">
                        <FiSun size={18} />
                        <span className="value">{plant.currentLight}%</span>
                        <span className="label">Ánh sáng</span>
                        {plant.sensorStatus && !plant.sensorStatus.light && (
                          <span className="sensor-disconnected">⚠️ Ngắt kết nối</span>
                        )}
                      </div>
                      <div className="parameter">
                        <FiZap size={18} />
                        <span className="value">{plant.currentSoilMoisture}%</span>
                        <span className="label">Độ ẩm đất</span>
                        {plant.sensorStatus && !plant.sensorStatus.soilMoisture && (
                          <span className="sensor-disconnected">⚠️ Ngắt kết nối</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
