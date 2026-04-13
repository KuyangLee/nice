import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  MessageSquare,
  User,
  LogOut,
  LayoutDashboard,
  Package,
  GitCompare,
  Upload,
  Menu
} from 'lucide-react';
import './navbar.css';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const handleSignOut = () => {
    setShowProfileDropdown(false);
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

  // Navigation items - removed Home, renamed Dashboard to My Activity
  const menuItems = [
    { path: '/app/browse-products', label: 'BROWSE PRODUCT', icon: Package },
    { path: '/app/compare', label: 'COMPARE', icon: GitCompare },
    { path: '/app/dashboard', label: 'MY ACTIVITY', icon: LayoutDashboard },
    { path: '/app/upload-data', label: 'UPLOAD DATA', icon: Upload },
  ];

  const handleMenuItemClick = (path) => {
    navigate(path);
    setIsMenuOpen(false);
  };

  const handleLogoClick = () => {
    navigate('/app/home');
    setIsMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMenuOpen && !event.target.closest('.menu-drawer') && !event.target.closest('.menu-toggle-btn')) {
        setIsMenuOpen(false);
      }
      if (showProfileDropdown && !event.target.closest('.nav-right-section')) {
        setShowProfileDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen, showProfileDropdown]);

  return (
    <>
      {/* Main Navigation Bar */}
      <nav className="modern-navbar">
        {/* Left Section - Logo (clickable, goes to home) */}
        <div className="nav-left-section">
          {/* Mobile Menu Toggle Button - Only visible on mobile */}
          <button 
            className="menu-toggle-btn" 
            onClick={toggleMenu}
            aria-label="Toggle menu"
          >
            <Menu className="menu-icon" />
          </button>

          {/* Logo - Clickable, navigates to landing page */}
          <div className="logo-container" onClick={handleLogoClick}>
            <MessageSquare className="logo-icon-modern" />
            <span className="logo-text-modern">SENTIVIEW</span>
          </div>
        </div>

        {/* Center Section - Navigation Items (Desktop Only) */}
        <div className="nav-center-section">
          {menuItems.map((item) => {
            return (
              <button
                key={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Section - Profile Button */}
        <div className="nav-right-section">
          <button 
            className="profile-btn-modern" 
            onClick={handleLogout}
            aria-label="Profile menu"
          >
            <User className="profile-icon-modern" />
          </button>

          {/* Profile Dropdown */}
          {showProfileDropdown && (
            <div className="profile-dropdown active">
              {currentUser && (
                <div className="profile-dropdown-header">
                  <p className="user-email-nav">{currentUser.email}</p>
                </div>
              )}
              <button 
                className="profile-dropdown-item"
                onClick={handleSignOut}
              >
                <LogOut />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Menu Drawer Overlay (Mobile Only) */}
      <div 
        className={`menu-drawer-overlay ${isMenuOpen ? 'active' : ''}`}
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Menu Drawer (Mobile Only) */}
      <div className={`menu-drawer ${isMenuOpen ? 'active' : ''}`}>
        <div className="menu-items">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                className={`menu-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => handleMenuItemClick(item.path)}
              >
                <Icon className="menu-item-icon" />
                <span className="menu-item-label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div 
          className="logout-modal-overlay" 
          onClick={() => setShowLogoutModal(false)}
        >
          <div 
            className="logout-modal-content" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="logout-modal-icon">
              <LogOut />
            </div>
            <h2 className="logout-modal-title">Confirm Logout</h2>
            <p className="logout-modal-message">
              Are you sure you want to logout from your account?
            </p>
            <div className="logout-modal-actions">
              <button 
                className="logout-modal-btn cancel" 
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
              <button 
                className="logout-modal-btn confirm" 
                onClick={confirmLogout}
              >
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