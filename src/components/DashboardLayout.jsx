import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <SocketProvider>
      <div className="dashboard">
        <header className="dashboard-header">
          <div className="header-left">
            <h1 className="logo">Chat App</h1>
            <span className="phase-badge">Phase 4</span>
          </div>
          <div className="header-right">
            <div className="user-info">
              <div className="avatar">{user?.name?.charAt(0).toUpperCase()}</div>
              <div className="user-details">
                <span className="user-name">{user?.name}</span>
                <span className="user-email">{user?.email}</span>
              </div>
            </div>
            <button className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>
        <main className="dashboard-main chat-main">
          <Outlet />
        </main>
      </div>
    </SocketProvider>
  );
};

export default DashboardLayout;
