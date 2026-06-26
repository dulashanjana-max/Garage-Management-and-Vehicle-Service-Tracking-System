import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Navbar.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const getStockStatus = (quantity, reorderLevel) => {
  const qty = Number(quantity ?? 0);
  const threshold = Number(reorderLevel ?? 0) > 0 ? Number(reorderLevel) : 5;

  if (qty <= 0) return 'Out of Stock';
  if (qty <= threshold) return 'Low Stock';
  return 'In Stock';
};

const Navbar = () => {
  const { user, logout, isManager, canManageInventory } = useAuth();
  const navigate = useNavigate();
  const [lowStockItems, setLowStockItems] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unassignedAppointments, setUnassignedAppointments] = useState(0);

  const isInventoryOnlyUser = user?.role === 'INVENTORY_MANAGER';
  const homeLink = '/home';
  const hasInventoryAccess = canManageInventory();

  useEffect(() => {
    // Only show low stock notifications for manager / inventory manager
    if (!user || !hasInventoryAccess) {
      setLowStockItems([]);
      return;
    }

    const fetchLowStock = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/inventory`, {
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': user.role || 'UNAUTHENTICATED',
            'X-User-Id': String(user.userId || 0)
          }
        });

        if (!response.ok) {
          console.error('Failed to fetch inventory for notification:', response.status);
          setLowStockItems([]);
          return;
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
          setLowStockItems([]);
          return;
        }

        const lowStock = data.filter(item => {
          const quantity = Number(item.quantity ?? 0);
          const reorderLevel = Number(item.reorderLevel ?? 0);
          const status = getStockStatus(quantity, reorderLevel);
          return status === 'Low Stock' || status === 'Out of Stock';
        });

        setLowStockItems(lowStock);
      } catch (err) {
        console.error('Error fetching low-stock notification:', err);
        setLowStockItems([]);
      }
    };

    fetchLowStock();

    // Keep bell badge updated when stock changes in other screens/sessions.
    const intervalId = setInterval(fetchLowStock, 30000);

    return () => clearInterval(intervalId);
  }, [user, hasInventoryAccess]);

  // Fetch unassigned appointments
  useEffect(() => {
    // Only show for manager role
    if (!user || !isManager()) {
      setUnassignedAppointments(0);
      return;
    }

    const fetchUnassignedAppointments = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/service-jobs/unassigned`, {
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': user.role || 'UNAUTHENTICATED',
            'X-User-Id': String(user.userId || 0)
          }
        });

        if (!response.ok) {
          console.error('Failed to fetch unassigned appointments:', response.status);
          setUnassignedAppointments(0);
          return;
        }

        const data = await response.json();
        const count = Array.isArray(data) ? data.length : 0;
        setUnassignedAppointments(count);
      } catch (err) {
        console.error('Error fetching unassigned appointments:', err);
        setUnassignedAppointments(0);
      }
    };

    fetchUnassignedAppointments();

    // Refresh every 30 seconds
    const intervalId = setInterval(fetchUnassignedAppointments, 30000);

    return () => clearInterval(intervalId);
  }, [user, isManager]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="top-bar">
        <Link to={homeLink} className="top-bar-logo">
          <img 
            src="/theekshan-motord-logo.png" 
            alt="Theekshana Motors" 
            className="top-bar-logo-image"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextElementSibling.style.display = 'flex';
            }}
          />
          <div className="top-bar-logo-fallback">TM</div>
        </Link>
        
        <div className="top-bar-icons">
          {hasInventoryAccess && (
            <button
              className="top-bar-notification-bell"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              aria-label={`Low stock notifications (${lowStockItems.length})`}
            >
              🔔
              {lowStockItems.length > 0 && <span className="notification-count">{lowStockItems.length}</span>}
            </button>
          )}
          {isManager() && (
            <button
              className="top-bar-notification-bell"
              onClick={() => navigate('/service-dashboard')}
              aria-label={`Unassigned appointments (${unassignedAppointments})`}
              title="Unassigned Appointments"
            >
              📋
              {unassignedAppointments > 0 && <span className="notification-count">{unassignedAppointments}</span>}
            </button>
          )}
          {user && (
            <button className="top-bar-user-icon" aria-label="User profile">
              👤
            </button>
          )}
        </div>

        {notificationsOpen && (
          <div className="notification-popup-header">
            <div className="notification-popup-title">Low Stock Alert</div>
            <ul>
              {lowStockItems.slice(0, 5).map(item => (
                <li key={item.itemId}>
                  <strong>{item.name || item.sku}</strong>: {getStockStatus(Number(item.quantity ?? 0), Number(item.reorderLevel ?? 0))} ({item.quantity})
                </li>
              ))}
            </ul>
            {lowStockItems.length > 5 && <div className="notification-more">And {lowStockItems.length - 5} more...</div>}
            <Link className="notification-go-link" to="/inventory" onClick={() => setNotificationsOpen(false)}>
              Go to Inventory
            </Link>
          </div>
        )}
      </header>

      <nav className="navbar">
        <div className="navbar-container">
          {/* Menu Section */}
          <div className="menu-section">
            {user && (
              <>
                {!isInventoryOnlyUser && <Link to="/vehicles" className="menu-item">🚗 Vehicles</Link>}
                {!isInventoryOnlyUser && (
                  <Link to="/bookings" className="menu-item">
                    📅 Bookings
                    {isManager() && unassignedAppointments > 0 && (
                      <span className="menu-badge">{unassignedAppointments}</span>
                    )}
                  </Link>
                )}
                {!isInventoryOnlyUser && <Link to="/reviews" className="menu-item">⭐ Reviews</Link>}
                {!isInventoryOnlyUser && <Link to="/collision-repairs" className="menu-item">🔧 Repairs</Link>}
                {canManageInventory() && <Link to="/inventory" className="menu-item">📦 Inventory</Link>}
                {canManageInventory() && <Link to="/suppliers" className="menu-item">🏭 Suppliers</Link>}
                {canManageInventory() && <Link to="/inventory-manager" className="menu-item">📊 Part Requests</Link>}
                {isManager() && (
                  <>
                    <Link to="/customers" className="menu-item">👥 Customers</Link>
                    <Link to="/billing" className="menu-item">💳 Billing</Link>
                    <Link to="/manager/summary" className="menu-item">📈 Profit Summary</Link>
                    <Link to="/vehicle-assignment" className="menu-item">🎯 Assignment</Link>
                    <Link to="/manager/dashboard" className="menu-item">📊 Manager</Link>
                  </>
                )}
                {!isInventoryOnlyUser && <Link to="/service-dashboard" className="menu-item">🔍 Service</Link>}
              </>
            )}
          </div>

          {/* User Section at Bottom */}
          <div className="user-section">
            {user && (
              <div className="user-info">
                <div className="user-name">{user.firstName || user.fullName || 'User'}</div>
                <div className="user-role">{user.role || 'Role'}</div>
              </div>
            )}
            <button onClick={handleLogout} className="logout-btn" aria-label="Logout">
              Logout
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;
