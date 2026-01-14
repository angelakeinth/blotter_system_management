import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { FiHome, FiFileText, FiPlus, FiBell, FiBarChart2, FiUsers, FiUser, FiLogOut } from 'react-icons/fi';
import './Layout.css';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;
{location.pathname === '/records' && 'Records'}

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo-container">
            <img 
              src="/logo.png" 
              alt="Sangguniang Barangay Tejeros Logo" 
              className="sidebar-logo-image" 
              onError={(e) => {
                e.target.style.display = 'none';
                const placeholder = e.target.nextElementSibling;
                if (placeholder) placeholder.style.display = 'flex';
              }} 
            />
            <div className="sidebar-logo-placeholder" style={{ display: 'none' }}>BB</div>
            <h2>Barangay Blotter</h2>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>
            <FiHome /> Dashboard
          </Link>
          <Link to="/cases" className={isActive('/cases') && !isActive('/cases/new') && !location.pathname.match(/\/cases\/\d+$/) ? 'active' : ''}>
            <FiFileText /> All Cases
          </Link>
          <Link to="/cases/new" className={isActive('/cases/new') ? 'active' : ''}>
            <FiPlus /> New Case
          </Link>
          <Link to="/analytics" className={isActive('/analytics') ? 'active' : ''}>
            <FiBarChart2 /> Analytics
          </Link>
          <Link to="/users" className={isActive('/users') ? 'active' : ''}>
            <FiUsers /> User Management
          </Link>
          <Link to="/records" className={isActive('/records') ? 'active' : ''}>
  <FiFileText /> Records
</Link>

        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <span>{user?.firstName} {user?.lastName}</span>
            <span className="user-role">{user?.role}</span>
          </div>
        </div>
      </aside>
      <div className="layout-main">
        <header className="top-header">
          <div className="header-left">
          <h1 className="page-title">
  {location.pathname === '/dashboard' && 'Dashboard'}
  {location.pathname === '/cases' && 'All Cases'}
  {location.pathname === '/cases/new' && 'New Case'}
  {location.pathname.match(/\/cases\/\d+$/) && 'Case Details'}
  {location.pathname === '/analytics' && 'Analytics'}
  {location.pathname === '/users' && 'User Management'}
  {location.pathname === '/profile' && 'Profile'}
  {location.pathname === '/notifications' && 'Notifications'}
  {location.pathname === '/records' && 'Records'}
</h1>

          </div>
          <div className="header-right">
            <Link to="/notifications" className={`header-icon ${isActive('/notifications') ? 'active' : ''}`} title="Notifications">
              <FiBell />
              {unreadCount > 0 && <span className="header-badge">{unreadCount}</span>}
            </Link>
            <Link to="/profile" className={`header-icon ${isActive('/profile') ? 'active' : ''}`} title="Profile">
              <FiUser />
            </Link>
            <button onClick={handleLogout} className="header-logout" title="Logout">
              <FiLogOut /> Logout
            </button>
          </div>
        </header>
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;

