import { useAuthStore } from '../store';
import { FiUser, FiMail, FiLogOut } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import './Account.css';

function Account() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="page account">
      <div className="page-header">
        <h1 className="page-title">Tài Khoản</h1>
      </div>

      <div className="account-container">
        {/* Profile Card */}
        <div className="card profile-card">
          <div className="profile-avatar">
            {user?.firstName && user?.lastName ? (
              <div className="avatar-text">
                {user.firstName.charAt(0)}
                {user.lastName.charAt(0)}
              </div>
            ) : (
              <FiUser />
            )}
          </div>

          <div className="profile-info">
            <h2>{user?.firstName} {user?.lastName}</h2>
            <p className="username">@{user?.userName}</p>
          </div>
        </div>

        {/* Account Details */}
        <div className="card details-card">
          <h3>Thông Tin Tài Khoản</h3>

          <div className="info-group">
            <label>Họ</label>
            <input type="text" value={user?.firstName || ''} disabled />
          </div>

          <div className="info-group">
            <label>Tên</label>
            <input type="text" value={user?.lastName || ''} disabled />
          </div>

          <div className="info-group">
            <label>Tên người dùng</label>
            <input type="text" value={user?.userName || ''} disabled />
          </div>

          <div className="info-group">
            <label>Email</label>
            <div className="email-input-group">
              <FiMail />
              <input type="email" value={user?.email || ''} disabled />
            </div>
          </div>

          <p className="info-note">Để chỉnh sửa thông tin, vui lòng liên hệ với quản trị viên</p>
        </div>

        {/* Settings */}
        <div className="card settings-card">
          <h3>Cài Đặt</h3>

          <div className="setting-item">
            <div>
              <h4>Thông báo</h4>
              <p>Nhận thông báo về các sự kiện quan trọng</p>
            </div>
            <label className="toggle">
              <input type="checkbox" defaultChecked />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-item">
            <div>
              <h4>Email hàng ngày</h4>
              <p>Nhận bản tóm tắt email hàng ngày</p>
            </div>
            <label className="toggle">
              <input type="checkbox" />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-item">
            <div>
              <h4>Chế độ tối</h4>
              <p>Bật chế độ tối cho giao diện</p>
            </div>
            <label className="toggle">
              <input type="checkbox" />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="card danger-zone">
          <h3>Vùng Nguy Hiểm</h3>

          <button className="btn btn-danger" onClick={handleLogout}>
            <FiLogOut /> Đăng Xuất
          </button>
        </div>
      </div>
    </div>
  );
}

export default Account;
