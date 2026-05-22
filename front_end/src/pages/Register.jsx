import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store';
import { authAPI } from '../services/api';
import { FiUser, FiMail, FiLock } from 'react-icons/fi';
import './Auth.css';

function Register() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  // Initialize Google Sign-In
  useEffect(() => {
    if (window.google) {
      try {
        // In Vite, use import.meta.env instead of process.env
        const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
        if (GOOGLE_CLIENT_ID) {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleSignInSuccess,
          });
          console.log('[Register] Google Sign-In initialized');
        } else {
          console.log('[Register] Google Client ID not configured - Google Sign-In disabled');
        }
      } catch (err) {
        console.warn('[Register] Google Sign-In initialization skipped:', err.message);
      }
    }
  }, []);

  const handleGoogleSignInSuccess = async (response) => {
    setGoogleLoading(true);
    setError('');
    console.log('[Register] Google Sign-In response received');

    try {
      const idToken = response.credential;
      console.log('[Register] Sending idToken to backend...');
      
      const loginResponse = await authAPI.googleLogin(idToken);
      const { token, user } = loginResponse.data;
      
      console.log('[Register] Google login successful:', user);
      setSuccess('Đăng ký bằng Google thành công!');
      setAuth(token, user);
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
    } catch (err) {
      console.error('[Register] Google login error:', err);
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
        setError('Google Client ID chưa được cấu hình. Vui lòng sử dụng email/mật khẩu để đăng ký.');
        setGoogleLoading(false);
        return;
      }

      console.log('[Register] Initiating Google Sign-In...');
      
      // Create and render the Google Sign-In button
      window.google.accounts.id.renderButton(
        document.getElementById('google-signin-btn'),
        { type: 'standard', size: 'large', text: 'signup_with' }
      );

      // Trigger One Tap or redirect flow
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed()) {
          console.log('[Register] One Tap UI not displayed, falling back to redirect');
          // Open Google Sign-In in a popup or redirect
          window.google.accounts.id.renderButton(
            document.getElementById('google-signin-btn'),
            { type: 'standard', size: 'large', text: 'signup_with' }
          );
        }
      });

      setGoogleLoading(false);
    } catch (err) {
      console.error('[Register] Google Sign-In button error:', err);
      setError('Không thể khởi động Google Sign-In');
      setGoogleLoading(false);
    }
  };

  const validateForm = () => {
    if (!firstName.trim()) {
      setError('Vui lòng nhập họ');
      return false;
    }
    if (!lastName.trim()) {
      setError('Vui lòng nhập tên');
      return false;
    }
    if (!userName.trim()) {
      setError('Vui lòng nhập tên người dùng');
      return false;
    }
    if (!email.trim()) {
      setError('Vui lòng nhập email');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email không hợp lệ');
      return false;
    }
    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return false;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu không khớp');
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

    setLoading(true);
    console.log('[Register] Submitting registration form...');

    try {
      console.log('[Register] Calling register API...');
      const registerResponse = await authAPI.register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        userName: userName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      console.log('[Register] Registration successful:', registerResponse.data);
      setSuccess('Đăng ký thành công! Đang chuyển hướng...');

      // Auto login after registration
      try {
        console.log('[Register] Attempting automatic login...');
        const loginResponse = await authAPI.login(email.trim().toLowerCase(), password);
        const { token, user } = loginResponse.data;
        
        console.log('[Register] Auto-login successful:', user);
        setAuth(token, user);
        
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      } catch (loginErr) {
        console.error('[Register] Auto-login failed:', loginErr);
        console.log('[Register] Redirecting to login page instead...');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      }
    } catch (err) {
      console.error('[Register] Registration error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Đăng ký thất bại';
      setError(errorMsg);
      
      // Provide more helpful error messages
      if (err.message === 'Network Error') {
        setError('Lỗi kết nối! Vui lòng kiểm tra backend có chạy trên http://localhost:5000 không');
      } else if (err.response?.status === 400) {
        setError(err.response.data.message || 'Thông tin không hợp lệ');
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

        <form onSubmit={handleSubmit} className="auth-form">
          <h2>Đăng Ký</h2>

          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <div className="form-row">
            <div className="form-group">
              <label>Họ</label>
              <div className="input-wrapper">
                <FiUser />
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Họ"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Tên</label>
              <div className="input-wrapper">
                <FiUser />
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Tên"
                  required
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Tên người dùng</label>
            <div className="input-wrapper">
              <FiUser />
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Tên người dùng"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Email</label>
            <div className="input-wrapper">
              <FiMail />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                disabled={loading}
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
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Xác nhận mật khẩu</label>
            <div className="input-wrapper">
              <FiLock />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Xác nhận mật khẩu"
                required
                disabled={loading}
              />
            </div>
          </div>

          <button type="submit" className="auth-btn" disabled={loading || googleLoading}>
            {loading ? '⏳ Đang đăng ký...' : '📝 Đăng Ký'}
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
            {googleLoading ? '⏳ Google...' : '🔐 Đăng ký bằng Google'}
          </button>
        </div>

        <div className="auth-footer">
          <p>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
        </div>
      </div>
    </div>
  );
}

export default Register;
