import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { 
  LayoutDashboard,
  MessageSquare, 
  Package,
  Shield,
  Store,
  LogOut,
  User
} from "lucide-react";
import './AdminHomepage.css';
import ShopPage from './ShopPage';
import DashboardPage from './DashboardPage';

function AdminHomepage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const handleProfileClick = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const handleSignOut = () => {
    setShowProfileDropdown(false);
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  // Navigation items - only Dashboard and Manage Shops
  const navigationItems = [
    {
      id: 'dashboard',
      label: 'DASHBOARD',
      icon: <LayoutDashboard className="nav-icon" />
    },
    {
      id: 'shops',  
      label: 'MANAGE SHOPS',  
      icon: <Store className="nav-icon" />
    }
  ];

  const handleNavigation = (itemId) => {
    setCurrentPage(itemId);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'shops':
        return <ShopPage />;
      default:
        return <DashboardPage />;
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfileDropdown && !event.target.closest('.admin-profile-section')) {
        setShowProfileDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showProfileDropdown]);

  return (
    <div className="admin-homepage-new">
      {/* Top Header Bar */}
      <header className="admin-header">
        <div className="admin-header-left">
          <div className="admin-logo-container">
            <MessageSquare className="admin-logo-icon" />
            <div className="admin-brand-text">
              <span className="admin-brand-name">SENTIVIEW</span>
              <span className="admin-brand-subtitle">Admin Panel</span>
            </div>
          </div>
        </div>

        <div className="admin-header-right">
          <div className="admin-profile-section">
            <button 
              className="admin-profile-btn" 
              onClick={handleProfileClick}
              aria-label="Admin menu"
            >
              <User className="admin-profile-icon" />
            </button>

            {/* Profile Dropdown */}
            {showProfileDropdown && (
              <div className="admin-profile-dropdown active">
                <button 
                  className="admin-dropdown-item"
                  onClick={handleSignOut}
                >
                  <LogOut />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container with Sidebar */}
      <div className="admin-main-container">
        {/* Sidebar Navigation */}
        <aside className="admin-sidebar">
          <nav className="admin-nav-menu">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                className={`admin-sidebar-item ${currentPage === item.id ? 'active' : ''}`}
                onClick={() => handleNavigation(item.id)}
              >
                {item.icon}
                <span className="admin-nav-label">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="admin-page-content">
          {renderPage()}
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="modal-overlay" onClick={cancelLogout}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon warning">
              <LogOut />
            </div>
            <h2 className="modal-title">Confirm Logout</h2>
            <p className="modal-message">
              Are you sure you want to logout? You will need to sign in again to access your account.
            </p>
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={cancelLogout}>
                Cancel
              </button>
              <button className="modal-btn confirm" onClick={confirmLogout}>
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminHomepage;