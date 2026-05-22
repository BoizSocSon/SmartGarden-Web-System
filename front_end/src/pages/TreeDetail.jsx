import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePlantStore, useActionStore } from '../store';
import { plantAPI, actionAPI } from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { FiTrendingUp, FiCloud, FiSun, FiZap, FiChevronLeft, FiAlertTriangle, FiCheck, FiSend } from 'react-icons/fi';
import './TreeDetail.css';

function TreeDetail() {
  const { plantId } = useParams();
  const navigate = useNavigate();
  const { selectedPlant, setSelectedPlant, updatePlant } = usePlantStore();
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [sensorData, setSensorData] = useState([]);
  const [autoMode, setAutoMode] = useState(true);
  const [expandedGraph, setExpandedGraph] = useState(null);
  const [manualValues, setManualValues] = useState({
    light: 50,
    soilMoisture: 50
  });
  const [plantActions, setPlantActions] = useState([]);
  const [lastCommand, setLastCommand] = useState(null);
  const [isSendingCommand, setIsSendingCommand] = useState(false);
  const fileInputRef = useRef(null);
  const pollingIntervalRef = useRef(null);

  // 🌱 Function to fetch plant data with latest sensor data
  const fetchPlantData = async () => {
    try {
      const [plantRes, actionsRes] = await Promise.all([
        plantAPI.getWithLatestSensorData(plantId),
        actionAPI.getByPlant(plantId)
      ]);

      const plant = plantRes.data.plant;
      setSelectedPlant(plant);
      setAutoMode(plant.autoMode);
      setManualValues({
        light: plant.manualLight || 50,
        soilMoisture: plant.manualSoilMoisture || 50
      });

      // If we have latest sensor data, add to the chart
      if (plant.latestSensorData) {
        const newDataPoint = {
          time: new Date(plant.latestSensorData.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          temperature: plant.latestSensorData.temperature,
          airHumidity: plant.latestSensorData.airHumidity,
          light: plant.latestSensorData.light,
          soilMoisture: plant.latestSensorData.soilMoisture
        };

        setSensorData(prevData => {
          // Avoid duplicates
          if (prevData.length === 0 || 
              prevData[prevData.length - 1].time !== newDataPoint.time ||
              prevData[prevData.length - 1].temperature !== newDataPoint.temperature) {
            return [...prevData, newDataPoint].slice(-20); // Keep last 20 data points
          }
          return prevData;
        });
      }

      setPlantActions(actionsRes.data.actions || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [plantRes, sensorRes, actionsRes] = await Promise.all([
          plantAPI.getById(plantId),
          plantAPI.getSensorData(plantId),
          actionAPI.getByPlant(plantId)
        ]);

        const plant = plantRes.data.plant;
        setSelectedPlant(plant);
        setAutoMode(plant.autoMode);
        setManualValues({
          light: plant.manualLight || 50,
          soilMoisture: plant.manualSoilMoisture || 50
        });

        // Format sensor data for charts
        const formattedData = (sensorRes.data.data || []).map(item => ({
          time: new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          temperature: item.temperature,
          airHumidity: item.airHumidity,
          light: item.light,
          soilMoisture: item.soilMoisture
        })).reverse();

        setSensorData(formattedData);
        setPlantActions(actionsRes.data.actions || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();

    // 🌱 Setup polling to refresh plant data every 3 seconds for real-time updates
    pollingIntervalRef.current = setInterval(() => {
      fetchPlantData();
    }, 3000);

    // Cleanup polling on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [plantId, setSelectedPlant]);

  const handleAutoModeToggle = async () => {
    try {
      await plantAPI.updateAutoMode(plantId, !autoMode);
      setAutoMode(!autoMode);
      setSelectedPlant({ ...selectedPlant, autoMode: !autoMode });
    } catch (error) {
      console.error('Error updating auto mode:', error);
    }
  };

  const handleManualValueChange = (key, value) => {
    setManualValues(prev => ({ ...prev, [key]: value }));
  };

  const handleApplySettings = async () => {
    try {
      setIsSendingCommand(true);
      
      // Cập nhật cài đặt plant
      await plantAPI.update(plantId, {
        manualLight: manualValues.light,
        manualSoilMoisture: manualValues.soilMoisture
      });
      
      // Gửi lệnh điều khiển tới device
      if (selectedPlant.deviceId) {
        try {
          const response = await plantAPI.sendDeviceControl(plantId, {
            light: manualValues.light,
            soilMoisture: manualValues.soilMoisture
          });
          
          // Lưu trạng thái lệnh
          setLastCommand({
            light: manualValues.light,
            soilMoisture: manualValues.soilMoisture,
            sentAt: new Date(),
            status: 'sent',
            message: response.data.message
          });
          
          console.log('✅ Lệnh điều khiển đã gửi tới ESP32 qua MQTT');
        } catch (controlError) {
          console.warn('Cảnh báo: Không thể gửi lệnh tới ESP32, nhưng cài đặt đã lưu', controlError);
          
          setLastCommand({
            light: manualValues.light,
            soilMoisture: manualValues.soilMoisture,
            sentAt: new Date(),
            status: 'failed',
            message: 'Lệnh không thể gửi qua MQTT, nhưng cài đặt đã lưu'
          });
        }
      }
      
      alert('Cài đặt đã được áp dụng thành công! ESP32 sẽ nhận lệnh trong vài giây.');
    } catch (error) {
      console.error('Error applying settings:', error);
      alert('Lỗi: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsSendingCommand(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const response = await plantAPI.uploadImage(plantId, file);
      setSelectedPlant({ ...selectedPlant, imageUrl: response.data.imageUrl });
      alert('Tải ảnh lên thành công!');
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Lỗi khi tải ảnh lên: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const triggerImageUpload = () => {
    fileInputRef.current?.click();
  };

  if (loading || !selectedPlant) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page tree-detail">
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate('/trees')}>
          <FiChevronLeft /> Quay lại
        </button>
        <h1 className="page-title">{selectedPlant.plantName}</h1>
      </div>

      <div className="detail-container">
        {/* Left: Plant Image */}
        <div className="plant-image-section">
          <div className="plant-image-large">
            {selectedPlant.imageUrl ? (
              <img src={selectedPlant.imageUrl} alt={selectedPlant.plantName} />
            ) : (
              <div className="placeholder">🌱</div>
            )}
          </div>
          <button 
            className="btn btn-primary btn-upload-image"
            onClick={triggerImageUpload}
            disabled={uploading}
          >
            {uploading ? 'Đang tải...' : 'Thay đổi ảnh'}
          </button>
          <input 
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />
        </div>

        {/* Right: Information */}
        <div className="plant-details-section">
          {/* Current Parameters */}
          <div className="card parameters-card">
            <h2>Thông số hiện tại</h2>
            {selectedPlant.disconnectedSensors && selectedPlant.disconnectedSensors.length > 0 && (
              <div className="sensor-disconnected-alert">
                <FiAlertTriangle />
                <span>Cảm biến bị ngắt kết nối: {selectedPlant.disconnectedSensors.join(', ')}</span>
              </div>
            )}
            <div className="parameters-large-grid">
              <div className={`parameter-large ${selectedPlant.sensorStatus?.temperature === false ? 'disconnected' : ''}`}>
                <div className="param-icon">
                  <FiTrendingUp />
                </div>
                <div className="param-value">{selectedPlant.currentTemperature}°C</div>
                <div className="param-label">Nhiệt độ</div>
                {selectedPlant.sensorStatus?.temperature === false && (
                  <div className="param-status-warning">⚠️ Ngắt kết nối</div>
                )}
                <div className="param-range">
                  {selectedPlant.optimalTemperatureMin}°C - {selectedPlant.optimalTemperatureMax}°C
                </div>
              </div>

              <div className={`parameter-large ${selectedPlant.sensorStatus?.airHumidity === false ? 'disconnected' : ''}`}>
                <div className="param-icon">
                  <FiCloud />
                </div>
                <div className="param-value">{selectedPlant.currentAirHumidity}%</div>
                <div className="param-label">Độ ẩm không khí</div>
                {selectedPlant.sensorStatus?.airHumidity === false && (
                  <div className="param-status-warning">⚠️ Ngắt kết nối</div>
                )}
                <div className="param-range">
                  {selectedPlant.optimalAirHumidityMin}% - {selectedPlant.optimalAirHumidityMax}%
                </div>
              </div>

              <div className={`parameter-large ${selectedPlant.sensorStatus?.light === false ? 'disconnected' : ''}`}>
                <div className="param-icon">
                  <FiSun />
                </div>
                <div className="param-value">{selectedPlant.currentLight}%</div>
                <div className="param-label">Ánh sáng</div>
                {selectedPlant.sensorStatus?.light === false && (
                  <div className="param-status-warning">⚠️ Ngắt kết nối</div>
                )}
                <div className="param-range">
                  {selectedPlant.optimalLightMin}% - {selectedPlant.optimalLightMax}%
                </div>
              </div>

              <div className={`parameter-large ${selectedPlant.sensorStatus?.soilMoisture === false ? 'disconnected' : ''}`}>
                <div className="param-icon">
                  <FiZap />
                </div>
                <div className="param-value">{selectedPlant.currentSoilMoisture}%</div>
                <div className="param-label">Độ ẩm đất</div>
                {selectedPlant.sensorStatus?.soilMoisture === false && (
                  <div className="param-status-warning">⚠️ Ngắt kết nối</div>
                )}
                <div className="param-range">
                  {selectedPlant.optimalSoilMoistureMin}% - {selectedPlant.optimalSoilMoistureMax}%
                </div>
              </div>
            </div>
          </div>

          {/* Auto/Manual Mode */}
          <div className="card mode-card">
            <h2>Chế độ điều khiển</h2>
            <div className="mode-toggle">
              <button
                className={`mode-btn ${autoMode ? 'active' : ''}`}
                onClick={handleAutoModeToggle}
              >
                Auto
              </button>
              <button
                className={`mode-btn ${!autoMode ? 'active' : ''}`}
                onClick={handleAutoModeToggle}
              >
                Manual
              </button>
            </div>

            {!autoMode && (
              <div className="manual-controls">
                <p className="manual-info">💡 Chỉ có thể điều khiển Ánh sáng (đèn LED) và Độ ẩm đất (máy bơm nước)</p>
                
                {lastCommand && (
                  <div className={`command-status ${lastCommand.status}`}>
                    <div className="status-icon">
                      {lastCommand.status === 'sent' ? <FiCheck /> : <FiSend />}
                    </div>
                    <div className="status-content">
                      <p className="status-message">{lastCommand.message}</p>
                      <p className="status-time">
                        Lệnh gửi lúc: {lastCommand.sentAt.toLocaleTimeString('vi-VN')}
                      </p>
                      <p className="status-values">
                        💡 Ánh sáng: {lastCommand.light}% | 💧 Độ ẩm đất: {lastCommand.soilMoisture}%
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="slider-group">
                  <label>Ánh sáng: {manualValues.light}%</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={manualValues.light}
                    onChange={(e) => handleManualValueChange('light', e.target.value)}
                    className="slider"
                  />
                </div>

                <div className="slider-group">
                  <label>Độ ẩm đất: {manualValues.soilMoisture}%</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={manualValues.soilMoisture}
                    onChange={(e) => handleManualValueChange('soilMoisture', e.target.value)}
                    className="slider"
                  />
                </div>

                <button 
                  className="btn btn-primary" 
                  onClick={handleApplySettings}
                  disabled={isSendingCommand}
                >
                  {isSendingCommand ? 'Đang gửi...' : 'Áp dụng cài đặt'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-section">
        <h2>Biểu đồ dữ liệu</h2>
        <div className={`charts-grid ${expandedGraph ? 'expanded' : ''}`}>
          {expandedGraph && (
            <button className="close-expand" onClick={() => setExpandedGraph(null)}>✕</button>
          )}

          {['temperature', 'airHumidity', 'light', 'soilMoisture'].map((key) => {
            const isExpanded = expandedGraph === key;
            return (
              <div
                key={key}
                className={`chart-container ${isExpanded ? 'expanded' : 'minimized'}`}
                onClick={() => !isExpanded && setExpandedGraph(key)}
              >
                <h3>
                  {key === 'temperature' ? 'Nhiệt độ' : key === 'airHumidity' ? 'Độ ẩm không khí' : key === 'light' ? 'Ánh sáng' : 'Độ ẩm đất'}
                </h3>
                {sensorData.length > 0 && (
                  <ResponsiveContainer width="100%" height={isExpanded ? 400 : 200}>
                    <LineChart data={sensorData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey={key}
                        stroke={key === 'temperature' ? '#e74c3c' : key === 'airHumidity' ? '#3498db' : key === 'light' ? '#f39c12' : '#2ecc71'}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Needed Section */}
      {plantActions.length > 0 && (
        <div className="actions-section">
          <h2>Hành động cần thực hiện</h2>
          <div className="actions-list-detail">
            {plantActions.map((action) => (
              <div key={action._id} className="action-item-detail">
                <div className="action-priority" style={{
                  backgroundColor: action.priority === 'high' ? '#e74c3c' : action.priority === 'medium' ? '#f39c12' : '#3498db'
                }}>
                  {action.priority.toUpperCase()}
                </div>
                <div className="action-description">
                  <p>{action.description}</p>
                  <small>{new Date(action.createdAt).toLocaleString('vi-VN')}</small>
                </div>
                <button className="btn btn-primary btn-small">Hoàn thành</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default TreeDetail;
