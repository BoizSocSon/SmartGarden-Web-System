import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store';
import { authAPI } from '../services/api';
import { FiMail, FiLock } from 'react-icons/fi';
import './Auth.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState(null);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  // Check backend connectivity on mount
  useEffect(() => {
    checkBackendStatus();
    initializeGoogleSignIn();
  }, []);

  const checkBackendStatus = async () => {
    try {
      console.log('[Login] Checking backend connectivity...');
      const response = await fetch('http://localhost:5000/', { 
        method: 'HEAD',
        mode: 'no-cors'
      });
      console.log('[Login] Backend is online');
      setBackendStatus('online');
    } catch (err) {
      console.error('[Login] Backend check failed:', err.message);
      setBackendStatus('offline');
    }
  };

  const initializeGoogleSignIn = () => {
    if (window.google) {
      try {
        // In Vite, use import.meta.env instead of process.env
        const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
        if (GOOGLE_CLIENT_ID) {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleSignInSuccess,
          });
          console.log('[Login] Google Sign-In initialized');
        } else {
          console.log('[Login] Google Client ID not configured - Google Sign-In disabled');
        }
      } catch (err) {
        console.warn('[Login] Google Sign-In initialization skipped:', err.message);
      }
    }
  };

  const handleGoogleSignInSuccess = async (response) => {
    setGoogleLoading(true);
    setError('');
    console.log('[Login] Google Sign-In response received');

    try {
      const idToken = response.credential;
      console.log('[Login] Sending idToken to backend...');
      
      const loginResponse = await authAPI.googleLogin(idToken);
      const { token, user } = loginResponse.data;
      
      console.log('[Login] Google login successful:', user);
      setSuccess('Đăng nhập bằng Google thành công!');
      setAuth(token, user);
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
    } catch (err) {
      console.error('[Login] Google login error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Google Sign-In thất bại';
      setError(errorMsg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleSignInClick = async () => {
    try {
      setGoogleLoading(true);
      setError('');
      
      if (!window.google) {
        setError('Google Sign-In không khả dụng. Vui lòng tải lại trang.');
        setGoogleLoading(false);
        return;
      }

      const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
      if (!GOOGLE_CLIENT_ID) {
        setError('Google Client ID chưa được cấu hình. Vui lòng sử dụng email/mật khẩu để đăng nhập.');
        setGoogleLoading(false);
        return;
      }

      console.log('[Login] Initiating Google Sign-In...');
      
      // Render Google Sign-In button
      window.google.accounts.id.renderButton(
        document.getElementById('google-signin-btn'),
        { type: 'standard', size: 'large', text: 'signin_with' }
      );

      // Trigger One Tap or redirect flow
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed()) {
          console.log('[Login] One Tap UI not displayed');
        }
      });

      setGoogleLoading(false);
    } catch (err) {
      console.error('[Login] Google Sign-In button error:', err);
      setError('Không thể khởi động Google Sign-In');
      setGoogleLoading(false);
    }
  };

  const validateForm = () => {
    if (!email.trim()) {
      setError('Vui lòng nhập email');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email không hợp lệ');
      return false;
    }
    if (!password) {
      setError('Vui lòng nhập mật khẩu');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) {
      return;
    }

    if (backendStatus === 'offline') {
      setError('❌ Backend không hoạt động. Vui lòng kiểm tra server chạy trên http://localhost:5000');
      return;
    }

    setLoading(true);
    console.log('[Login] Submitting login form...');

    try {
      console.log('[Login] Calling login API...');
      const response = await authAPI.login(email.trim().toLowerCase(), password);
      const { token, user } = response.data;
      
      console.log('[Login] Login successful:', user);
      setSuccess('Đăng nhập thành công!');
      setAuth(token, user);
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
    } catch (err) {
      console.error('[Login] Login error:', err);
      
      if (err.message === 'Network Error') {
        setError('🌐 Lỗi kết nối! Vui lòng kiểm tra backend có chạy trên http://localhost:5000 không');
        setBackendStatus('offline');
      } else if (err.response?.status === 400) {
        setError('❌ ' + (err.response.data.message || 'Email hoặc mật khẩu không đúng'));
      } else if (err.response?.status === 500) {
        setError('❌ Lỗi server. Vui lòng thử lại sau');
      } else {
        setError('❌ Đăng nhập thất bại: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <div className="auth-header">
          <h1>🌱 SmartGarden</h1>
          <p>Hệ thống quản lý nông nghiệp thông minh</p>
        </div>

        {/* Backend Status Indicator */}
        {backendStatus && (
          <div className={`backend-status ${backendStatus}`}>
            {backendStatus === 'online' ? '✅ Backend hoạt động' : '❌ Backend offline'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <h2>Đăng Nhập</h2>

          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <div className="form-group">
            <label>Email</label>
            <div className="input-wrapper">
              <FiMail />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Nhập email của bạn"
                required
                disabled={loading || googleLoading}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Mật khẩu</label>
            <div className="input-wrapper">
              <FiLock />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                required
                disabled={loading || googleLoading}
              />
            </div>
          </div>

          <button type="submit" className="auth-btn" disabled={loading || googleLoading}>
            {loading ? '⏳ Đang đăng nhập...' : '🔑 Đăng Nhập'}
          </button>
        </form>

        {/* Google Sign-In Section */}
        <div className="auth-divider">hoặc</div>
        <div className="google-signin-container">
          <div id="google-signin-btn" className="google-button-wrapper"></div>
          <button
            type="button"
            onClick={handleGoogleSignInClick}
            className="auth-btn google-btn"
            disabled={googleLoading || loading}
          >
            {googleLoading ? '⏳ Google...' : '🔐 Đăng nhập bằng Google'}
          </button>
        </div>

        <div className="auth-footer">
          <p>Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>
        </div>
      </div>
    </div>
  );
}

export default Login;
