import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase";
import { collection, getDocs, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { 
  LayoutDashboard,
  MessageSquare, 
  Package,
  Shield,
  Store,
  LogOut,
  User,
  Wrench
} from "lucide-react";
import './AdminHomepage.css';
import ShopPage from './ShopPage';
import DashboardPage from './DashboardPage';
import ToolsPage from './ToolsPage';

function AdminHomepage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [extensionStatuses, setExtensionStatuses] = useState({});

  useEffect(() => {
    // Listen to Firebase API keys in real time for the sidebar mini-widget
    const unsubscribe = onSnapshot(collection(db, "api_keys"), (snapshot) => {
      const statuses = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.platform) {
          // If a newer key exists for the platform or if we haven't seen one yet
          if (!statuses[data.platform] || data.createdAt > statuses[data.platform].createdAt) {
            statuses[data.platform] = {
              isConnected: data.isConnected,
              createdAt: data.createdAt
            };
          }
        }
      });
      
      const finalMap = {
        shopee: statuses.shopee?.isConnected || false,
        lazada: statuses.lazada?.isConnected || false,
        yelp: statuses.yelp?.isConnected || false,
        amazon: statuses.amazon?.isConnected || false
      };

      setExtensionStatuses(finalMap);
    });

    return () => unsubscribe();
  }, []);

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

  // Navigation items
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
    },
    {
      id: 'tools',
      label: 'TOOLS',
      icon: <Wrench className="nav-icon" />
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
      case 'tools':
        return <ToolsPage />;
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

          {/* Extensions Sidebar Widget */}
          <div className="admin-sidebar-extensions">
            <h4 className="extensions-sidebar-title">EXTENSIONS</h4>
            
            {[
              { id: 'shopee', name: 'Shopee', iconLetter: 'S', iconColor: '#EE4D2D' },
              { id: 'lazada', name: 'Lazada', iconLetter: 'L', iconColor: '#F47321' },
              { id: 'amazon', name: 'Amazon', iconLetter: 'A', iconColor: '#FF9900' },
              { id: 'yelp', name: 'Yelp', iconLetter: 'Y', iconColor: '#FF1A1A' }
            ].map(ext => (
              <div key={ext.id} className="sidebar-ext-item">
                <div className="sidebar-ext-icon" style={{ backgroundColor: ext.iconColor }}>
                  {ext.iconLetter}
                </div>
                <div className="sidebar-ext-details">
                  <span className="sidebar-ext-name">{ext.name}</span>
                  <div className={`sidebar-ext-status ${extensionStatuses[ext.id] ? 'connected' : 'disconnected'}`}>
                    <span className="ext-status-dot"></span>
                    <span>{extensionStatuses[ext.id] ? 'Connected' : 'Not connected'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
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