import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import {
  MessageSquare,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import './navbar.css';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <header className="top-nav-purple">
        <div className="nav-left">
          <div className="logo-section-purple">
            <MessageSquare className="logo-icon-purple" />
            <span className="logo-text-purple">SENTIVIEW</span>
          </div>
        </div>

        <nav className="nav-tabs-purple">
          {/* 1. NEW HOME BUTTON */}
          <button 
            className={`nav-tab ${isActive('/app/home') ? 'active' : ''}`}
            onClick={() => navigate('/app/home')}
          >
            Home
          </button>

          {/* 2. CORRECTED DASHBOARD BUTTON */}
          <button 
            className={`nav-tab ${isActive('/app/dashboard') ? 'active' : ''}`}
            onClick={() => navigate('/app/dashboard')}
          >
            Dashboard
          </button>

          <button 
            className={`nav-tab ${isActive('/app/browse-products') ? 'active' : ''}`}
            onClick={() => navigate('/app/browse-products')}
          >
            Browse Product
          </button>

          <button 
            className={`nav-tab ${isActive('/app/compare') ? 'active' : ''}`}
            onClick={() => navigate('/app/compare')}
          >
            Compare
          </button>

          <button 
            className={`nav-tab ${isActive('/app/upload-data') ? 'active' : ''}`}
            onClick={() => navigate('/app/upload-data')}
          >
            Upload Data
          </button>
          <button 
            className={`nav-tab ${isActive('/app/analysis-history') ? 'active' : ''}`}
            onClick={() => navigate('/app/analysis-history')}
          >
            Analysis History
          </button>
        </nav>

        <div className="nav-right">
          <button className="settings-btn-purple">
            <Settings className="settings-icon" />
            Settings
          </button>
          <button className="profile-btn-purple" onClick={handleLogout}>
            <User className="profile-icon" />
          </button>
        </div>
      </header>

      {/* Logout Modal remains the same... */}
      {showLogoutModal && (
        <div className="modal-overlay-purple" onClick={() => setShowLogoutModal(false)}>
          <div className="modal-content-purple" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon-purple">
              <LogOut />
            </div>
            <h2 className="modal-title-purple">Confirm Logout</h2>
            <p className="modal-message-purple">
              Are you sure you want to logout?
            </p>
            <div className="modal-actions-purple">
              <button className="modal-btn-purple cancel" onClick={() => setShowLogoutModal(false)}>
                Cancel
              </button>
              <button className="modal-btn-purple confirm" onClick={confirmLogout}>
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;