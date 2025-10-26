import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { 
  LayoutDashboard,
  MessageSquare, 
  Package,
  Globe,
  Plus,
  Settings as SettingsIcon,
  Wrench,
  FileText,
  HelpCircle,
  LogOut,
  Shield,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  Activity,
  BarChart3,
  PieChart
} from "lucide-react";
import './AdminHomepage.css';
import AddShop from './AddShop'; // eto bago
import DashboardPage from './DashboardPage';
import ReviewsPage from './ReviewsPage';

function AdminHomepage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [featureMessage, setFeatureMessage] = useState('');

  const handleLogout = async () => {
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

  const showFeatureNotAvailable = (featureName) => {
    setFeatureMessage(featureName);
    setShowFeatureModal(true);
  };

  const closeFeatureModal = () => {
    setShowFeatureModal(false);
    setFeatureMessage('');
  };

  const navigationItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="nav-icon" />,
      description: 'Overview of sentiment metrics and platform performance',
      available: true
    },
    {
      id: 'reviews',
      label: 'Reviews',
      icon: <MessageSquare className="nav-icon" />,
      description: 'View and moderate reviews with sentiment labels',
      available: true
    },
    {
      id: 'products',
      label: 'Products',
      icon: <Package className="nav-icon" />,
      description: 'Compare products across platforms',
      available: false
    },


//eto yung bago
    {
  id: 'add-shop',  
  label: 'Add Shop',  
  icon: <Plus className="nav-icon" />,
  description: 'Add new shop manually', 
  available: true  
},

    {
      id: 'platforms',
      label: 'Platforms',
      icon: <Globe className="nav-icon" />,
      description: 'Manage platforms and scraping status',
      available: false
    },
    {
      id: 'add-platform',
      label: 'Add Platform',
      icon: <Plus className="nav-icon" />,
      description: 'Add new platform for scraping',
      available: false
    },
    {
      id: 'scraping',
      label: 'Scraping Tools',
      icon: <Wrench className="nav-icon" />,
      description: 'Trigger scraping jobs and view logs',
      available: false
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: <FileText className="nav-icon" />,
      description: 'Generate sentiment reports',
      available: false
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <SettingsIcon className="nav-icon" />,
      description: 'Configure system preferences',
      available: false
    },
    {
      id: 'help',
      label: 'Help',
      icon: <HelpCircle className="nav-icon" />,
      description: 'Access documentation and support',
      available: false
    }
  ];

  const handleNavigation = (itemId, available) => {
    if (available) {
      setCurrentPage(itemId);
    } else {
      showFeatureNotAvailable(navigationItems.find(item => item.id === itemId)?.label);
    }
  };

  const renderPage = () => {
  switch (currentPage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'reviews':
      return <ReviewsPage />;
    case 'add-shop':  // eto pa bago
      return <AddShop />;
    default:
      return <DashboardPage />;
  }
};

  return (
    <div className="admin-homepage-new">
      {/* Top Navigation Bar */}
      <header className="top-navbar">
        <div className="navbar-left">
          <div className="brand-container">
            <Shield className="brand-icon" />
            <div className="brand-text">
              <span className="brand-name">Sentiview</span>
              <span className="brand-subtitle">Admin Dashboard</span>
            </div>
          </div>
        </div>
        
        <div className="navbar-right">
          <button className="nav-link" onClick={() => navigate('/products')}>
            <Package className="nav-link-icon" />
            Browse Products
          </button>
          <button className="logout-button" onClick={handleLogout}>
            <LogOut className="logout-icon" />
            Logout
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="admin-main-container">
        {/* Side Navigation */}
        <aside className="side-navigation">
          <nav className="nav-menu">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                className={`nav-menu-item ${currentPage === item.id ? 'active' : ''} ${!item.available ? 'disabled' : ''}`}
                onClick={() => handleNavigation(item.id, item.available)}
                title={item.description}
              >
                {item.icon}
                <span className="nav-label">{item.label}</span>
                {!item.available && <span className="coming-soon-badge">Soon</span>}
              </button>
            ))}
          </nav>
        </aside>

        {/* Page Content */}
        <main className="page-content">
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

      {/* Feature Not Available Modal */}
      {showFeatureModal && (
        <div className="modal-overlay" onClick={closeFeatureModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon info">
              <SettingsIcon />
            </div>
            <h2 className="modal-title">Feature Coming Soon</h2>
            <p className="modal-message">
              <strong>{featureMessage}</strong> feature is currently under development and will be available in a future update.
            </p>
            <p className="modal-submessage">
              We're working hard to bring you this functionality soon. Thank you for your patience!
            </p>
            <div className="modal-actions">
              <button className="modal-btn confirm full" onClick={closeFeatureModal}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminHomepage;