import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store';
import './App.css';

function App() {
  const token = useAuthStore((state) => state.token); // Call hook at component level
  const [ready, setReady] = useState(false);
  const [components, setComponents] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadComponents() {
      try {
        console.log('[App] Starting component initialization...');
        console.log('[App] Token from store:', token);
        
        // Load components
        const Layout = (await import('./components/Layout/Layout')).default;
        const Dashboard = (await import('./pages/Dashboard')).default;
        const MyTrees = (await import('./pages/MyTrees')).default;
        const TreeDetail = (await import('./pages/TreeDetail')).default;
        const Notifications = (await import('./pages/Notifications')).default;
        const Alerts = (await import('./pages/Alerts')).default;
        const Account = (await import('./pages/Account')).default;
        const Login = (await import('./pages/Login')).default;
        const Register = (await import('./pages/Register')).default;
        
        console.log('[App] All components loaded successfully');
        
        setComponents({
          Layout, Dashboard, MyTrees, TreeDetail, 
          Notifications, Alerts, Account, Login, Register
        });
        setReady(true);
      } catch (err) {
        console.error('[App] Error loading components:', err);
        setError(err.message);
        setReady(true);
      }
    }
    
    loadComponents();
  }, []);

  if (error) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        padding: '20px',
        fontFamily: 'system-ui'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '40px',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          maxWidth: '600px'
        }}>
          <h1 style={{ color: '#e74c3c', marginBottom: '10px' }}>❌ Error Loading App</h1>
          <p style={{ color: '#666', marginBottom: '15px' }}>Check the browser console (F12) for more details:</p>
          <pre style={{
            backgroundColor: '#f0f0f0',
            padding: '15px',
            borderRadius: '4px',
            textAlign: 'left',
            overflow: 'auto',
            fontSize: '12px',
            color: '#e74c3c'
          }}>
            {error}
          </pre>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        fontSize: '18px'
      }}>
        ⏳ Loading App...
      </div>
    );
  }

  const { Layout, Dashboard, MyTrees, TreeDetail, Notifications, Alerts, Account, Login, Register } = components;

  if (!token) {
    return (
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/trees" element={<MyTrees />} />
          <Route path="/trees/:plantId" element={<TreeDetail />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
