import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlantStore, useActionStore } from '../store';
import { plantAPI, actionAPI } from '../services/api';
import { FiPlus, FiTrash2, FiEdit2 } from 'react-icons/fi';
import './MyTrees.css';

function MyTrees() {
  const { plants, setPlants, removePlant } = usePlantStore();
  const { actions, setActions } = useActionStore();
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    plantName: '',
    plantType: '',
    description: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPlants = async () => {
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

    fetchPlants();
  }, [setPlants, setActions]);

  const handleAddPlant = async (e) => {
    e.preventDefault();
    try {
      const response = await plantAPI.create({
        ...formData,
        deviceId: '650f8a3d4c1234567890abcd' // This should come from device selection
      });
      setPlants([...plants, response.data.plant]);
      setFormData({ plantName: '', plantType: '', description: '' });
      setShowAddModal(false);
      alert('Thêm cây thành công!');
    } catch (error) {
      alert('Lỗi khi thêm cây: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDeletePlant = async (plantId) => {
    if (window.confirm('Bạn chắc chắn muốn xóa cây này?')) {
      try {
        await plantAPI.delete(plantId);
        removePlant(plantId);
        alert('Xóa cây thành công!');
      } catch (error) {
        alert('Lỗi khi xóa cây: ' + (error.response?.data?.message || error.message));
      }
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
    <div className="page my-trees">
      <div className="page-header">
        <h1 className="page-title">Các Cây Của Bạn</h1>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <FiPlus /> Thêm Cây Mới
        </button>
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

      {plants.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-state-icon">🌱</div>
          <p className="empty-state-text">Bạn chưa thêm cây nào. Hãy thêm cây đầu tiên của bạn!</p>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <FiPlus /> Thêm cây đầu tiên
          </button>
        </div>
      ) : (
        <div className="trees-list">
          {plants.map((plant) => (
            <div key={plant._id} className="tree-list-item">
              <div className="tree-preview">
                {plant.imageUrl ? (
                  <img src={plant.imageUrl} alt={plant.plantName} />
                ) : (
                  <div className="placeholder">🌱</div>
                )}
              </div>
              <div className="tree-info">
                <h3>{plant.plantName}</h3>
                <p className="tree-type">Loại: {plant.plantType}</p>
                <p className="tree-description">{plant.description || 'Không có mô tả'}</p>
                <div className="tree-status">
                  <span className={`status ${plant.alertStatus}`}>
                    {plant.alertStatus === 'good' ? '✓ An toàn' : plant.alertStatus === 'warning' ? '⚠ Cảnh báo' : '✕ Nghiêm trọng'}
                  </span>
                  <span className="last-update">
                    Cập nhật: {plant.lastDataUpdate ? new Date(plant.lastDataUpdate).toLocaleString('vi-VN') : 'Chưa có'}
                  </span>
                </div>
              </div>
              <div className="tree-actions">
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => navigate(`/trees/${plant._id}`)}
                >
                  <FiEdit2 /> Xem Chi Tiết
                </button>
                <button
                  className="btn btn-danger btn-small"
                  onClick={() => handleDeletePlant(plant._id)}
                >
                  <FiTrash2 /> Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Plant Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Thêm Cây Mới</h2>
            <form onSubmit={handleAddPlant}>
              <div className="form-group">
                <label>Tên cây</label>
                <input
                  type="text"
                  value={formData.plantName}
                  onChange={(e) => setFormData({ ...formData, plantName: e.target.value })}
                  placeholder="Nhập tên cây"
                  required
                />
              </div>

              <div className="form-group">
                <label>Loại cây</label>
                <input
                  type="text"
                  value={formData.plantType}
                  onChange={(e) => setFormData({ ...formData, plantType: e.target.value })}
                  placeholder="Nhập loại cây (ví dụ: Cà chua)"
                  required
                />
              </div>

              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Nhập mô tả (không bắt buộc)"
                  rows="4"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowAddModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Thêm Cây
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyTrees;
