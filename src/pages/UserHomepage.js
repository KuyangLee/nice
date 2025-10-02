import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { 
  MessageSquare, 
  TrendingUp, 
  BarChart3, 
  Upload, 
  Search, 
  User, 
  LogOut,
  Globe,
  Star,
  ThumbsUp,
  ThumbsDown,
  Minus,
  FileText,
  Settings,
  HelpCircle
} from "lucide-react";
import './UserHomepage.css';

function UserHomepage() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [featureMessage, setFeatureMessage] = useState('');
  const [recentAnalyses] = useState([
    {
      id: 1,
      platform: 'Amazon',
      product: 'Wireless Headphones',
      date: '2024-01-15',
      sentiment: 'positive',
      score: 0.85,
      totalReviews: 150
    },
    {
      id: 2,
      platform: 'Shopee',
      product: 'Phone Case',
      date: '2024-01-14',
      sentiment: 'neutral',
      score: 0.12,
      totalReviews: 89
    },
    {
      id: 3,
      platform: 'Lazada',
      product: 'Gaming Mouse',
      date: '2024-01-13',
      sentiment: 'positive',
      score: 0.73,
      totalReviews: 203
    }
  ]);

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

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive': return <ThumbsUp className="sentiment-icon positive" />;
      case 'negative': return <ThumbsDown className="sentiment-icon negative" />;
      default: return <Minus className="sentiment-icon neutral" />;
    }
  };

  const getSentimentClass = (sentiment) => {
    return `sentiment-${sentiment}`;
  };

  return (
    <div className="user-homepage">
      {/* Navigation Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <MessageSquare className="logo-icon" />
            <span className="logo-text">Sentiview</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveSection('dashboard')}
          >
            <BarChart3 className="nav-icon" />
            Dashboard
          </button>
          
          <button 
            className={`nav-item ${activeSection === 'browse' ? 'active' : ''}`}
            onClick={() => navigate('/browse-products')}
          >
            <Globe className="nav-icon" />
            Browse Products
          </button>
          
          <button 
            className={`nav-item ${activeSection === 'analyze' ? 'active' : ''}`}
            onClick={() => setActiveSection('analyze')}
          >
            <Search className="nav-icon" />
            New Analysis
          </button>
          
          <button 
            className={`nav-item ${activeSection === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveSection('upload')}
          >
            <Upload className="nav-icon" />
            Upload Data
          </button>
          
          <button 
            className={`nav-item ${activeSection === 'history' ? 'active' : ''}`}
            onClick={() => setActiveSection('history')}
          >
            <FileText className="nav-icon" />
            Analysis History
          </button>
        </nav>

        <div className="sidebar-footer">
          <button 
            className="nav-item"
            onClick={() => showFeatureNotAvailable('Settings')}
          >
            <Settings className="nav-icon" />
            Settings
          </button>
          <button 
            className="nav-item"
            onClick={() => showFeatureNotAvailable('Help')}
          >
            <HelpCircle className="nav-icon" />
            Help
          </button>
          <button className="nav-item logout-btn" onClick={handleLogout}>
            <LogOut className="nav-icon" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="main-header">
          <div className="header-left">
            <h1 className="page-title">
              {activeSection === 'dashboard' && 'Dashboard'}
              {activeSection === 'analyze' && 'New Analysis'}
              {activeSection === 'upload' && 'Upload Data'}
              {activeSection === 'history' && 'Analysis History'}
            </h1>
            <p className="page-subtitle">Customer Feedback Sentiment Analysis</p>
          </div>
          <div className="header-right">
            <div className="user-profile">
              <User className="profile-icon" />
              <span className="profile-name">User</span>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        {activeSection === 'dashboard' && (
          <div className="dashboard-content">
            {/* Stats Cards */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon positive">
                  <ThumbsUp />
                </div>
                <div className="stat-content">
                  <h3 className="stat-number">342</h3>
                  <p className="stat-label">Positive Reviews</p>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon negative">
                  <ThumbsDown />
                </div>
                <div className="stat-content">
                  <h3 className="stat-number">89</h3>
                  <p className="stat-label">Negative Reviews</p>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon neutral">
                  <Minus />
                </div>
                <div className="stat-content">
                  <h3 className="stat-number">156</h3>
                  <p className="stat-label">Neutral Reviews</p>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon primary">
                  <MessageSquare />
                </div>
                <div className="stat-content">
                  <h3 className="stat-number">587</h3>
                  <p className="stat-label">Total Analyses</p>
                </div>
              </div>
            </div>

            {/* Recent Analyses */}
            <div className="content-section">
              <div className="section-header">
                <h2 className="section-title">Recent Analyses</h2>
                <button className="view-all-btn">View All</button>
              </div>
              
              <div className="analyses-list">
                {recentAnalyses.map((analysis) => (
                  <div key={analysis.id} className="analysis-card">
                    <div className="analysis-header">
                      <div className="platform-badge">
                        <Globe className="platform-icon" />
                        {analysis.platform}
                      </div>
                      <span className="analysis-date">{analysis.date}</span>
                    </div>
                    
                    <h3 className="analysis-title">{analysis.product}</h3>
                    
                    <div className="analysis-stats">
                      <div className="sentiment-result">
                        {getSentimentIcon(analysis.sentiment)}
                        <span className={`sentiment-label ${getSentimentClass(analysis.sentiment)}`}>
                          {analysis.sentiment.charAt(0).toUpperCase() + analysis.sentiment.slice(1)}
                        </span>
                        <span className="sentiment-score">({analysis.score.toFixed(2)})</span>
                      </div>
                      
                      <div className="review-count">
                        <Star className="star-icon" />
                        {analysis.totalReviews} reviews
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="content-section">
              <div className="section-header">
                <h2 className="section-title">Quick Actions</h2>
              </div>
              
              <div className="quick-actions">
                <button 
                  className="action-card"
                  onClick={() => showFeatureNotAvailable('Start New Analysis')}
                >
                  <Search className="action-icon" />
                  <h3>Start New Analysis</h3>
                  <p>Analyze customer feedback from various platforms</p>
                </button>
                
                <button 
                  className="action-card"
                  onClick={() => showFeatureNotAvailable('Upload Dataset')}
                >
                  <Upload className="action-icon" />
                  <h3>Upload Dataset</h3>
                  <p>Upload CSV or Excel files for batch analysis</p>
                </button>
                
                <button 
                  className="action-card"
                  onClick={() => navigate('/browse-products')}
                >
                  <Globe className="action-icon" />
                  <h3>Browse Products</h3>
                  <p>View products from multiple platforms</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* New Analysis Section */}
        {activeSection === 'analyze' && (
          <div className="analyze-content">
            <div className="content-section">
              <div className="platform-selector">
                <h2 className="section-title">Select Platform</h2>
                <div className="platform-grid">
                  {['Amazon', 'Yelp', 'Steam', 'Shopee', 'Lazada'].map((platform) => (
                    <button key={platform} className="platform-card">
                      <Globe className="platform-card-icon" />
                      <span>{platform}</span>
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="input-section">
                <h2 className="section-title">Enter Product/Service Details</h2>
                <div className="form-grid">
                  <input 
                    type="text" 
                    placeholder="Product name or URL"
                    className="form-input"
                  />
                  <button className="analyze-btn">
                    <Search className="btn-icon" />
                    Start Analysis
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upload Section */}
        {activeSection === 'upload' && (
          <div className="upload-content">
            <div className="content-section">
              <div className="upload-area">
                <Upload className="upload-icon" />
                <h2>Upload Your Dataset</h2>
                <p>Drag and drop your CSV or Excel file here, or click to browse</p>
                <input type="file" className="file-input" accept=".csv,.xlsx,.xls" />
                <button className="upload-btn">Choose File</button>
              </div>
              
              <div className="upload-info">
                <h3>Supported Formats</h3>
                <ul>
                  <li>CSV files (.csv)</li>
                  <li>Excel files (.xlsx, .xls)</li>
                  <li>Maximum file size: 50MB</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* History Section */}
        {activeSection === 'history' && (
          <div className="history-content">
            <div className="content-section">
              <div className="history-filters">
                <input 
                  type="search" 
                  placeholder="Search analyses..."
                  className="search-input"
                />
                <select className="filter-select">
                  <option>All Platforms</option>
                  <option>Amazon</option>
                  <option>Yelp</option>
                  <option>Steam</option>
                  <option>Shopee</option>
                  <option>Lazada</option>
                </select>
              </div>
              
              <div className="analyses-table">
                <div className="table-header">
                  <span>Date</span>
                  <span>Platform</span>
                  <span>Product</span>
                  <span>Sentiment</span>
                  <span>Reviews</span>
                  <span>Actions</span>
                </div>
                
                {recentAnalyses.map((analysis) => (
                  <div key={analysis.id} className="table-row">
                    <span>{analysis.date}</span>
                    <span className="platform-tag">{analysis.platform}</span>
                    <span>{analysis.product}</span>
                    <span className={`sentiment-tag ${getSentimentClass(analysis.sentiment)}`}>
                      {getSentimentIcon(analysis.sentiment)}
                      {analysis.sentiment}
                    </span>
                    <span>{analysis.totalReviews}</span>
                    <div className="action-buttons">
                      <button className="btn-small">View</button>
                      <button className="btn-small secondary">Export</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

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
              <Settings />
            </div>
            <h2 className="modal-title">Feature Not Available</h2>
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

export default UserHomepage;