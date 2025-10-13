import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Settings, User } from 'lucide-react';
import './UploadPage.css';
import './UserHomepage.css';

export default function UploadPage() {
  const navigate = useNavigate();
  const [showMessage, setShowMessage] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');

  const handleClick = () => {
    setShowMessage(true);
    setTimeout(() => setShowMessage(false), 3000);
  };

  return (
    <div className="user-homepage-purple">
      {/* Shared Top Navigation */}
      <header className="top-nav-purple">
        <div className="nav-left">
          <div className="logo-section-purple">
            <MessageSquare className="logo-icon-purple" />
            <span className="logo-text-purple">SENTIVIEW</span>
          </div>
        </div>

        <nav className="nav-tabs-purple">
          <button 
            className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => navigate('/user-home')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
            onClick={() => navigate('/browse-products')}
          >
            Browse Product
          </button>
          <button 
            className={`nav-tab ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            Upload Data
          </button>
          <button 
            className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => navigate('/analysis-history')}
          >
            Analysis History
          </button>
        </nav>

        <div className="nav-right">
          <button className="settings-btn-purple">
            <Settings className="settings-icon" />
            Settings
          </button>
          <button className="profile-btn-purple">
            <User className="profile-icon" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content-purple">
        <div className="content-container">
          <div className="page-description">
            <p>Upload your Review Data to perform sentiment analysis on customer reviews.</p>
          </div>

          {/* Upload Box */}
          <div className="upload-box" onClick={handleClick}>
            <div className="upload-content">
              <div className="upload-icon-wrapper">
                <svg className="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
              </div>
              
              <h2 className="upload-title">Upload your own Reviews</h2>
              
              <p className="upload-description">
                Drag and drop your CSV file here, or click to browse
              </p>
              
              <button className="choose-file-button">Choose file</button>
            </div>

            {/* Not Available Message */}
            {showMessage && (
              <div className="message-overlay">
                <div className="message-box">
                  <p className="message-title">Feature not available yet</p>
                  <p className="message-subtitle">Coming soon!</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}