import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase";
import { 
  MessageSquare, 
  User,
  Settings,
  ThumbsUp,
  ThumbsDown,
  Minus,
  BarChart3,
  Star,
  LogOut
} from "lucide-react";
import './UserHomepage.css';

function UserHomepage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [recentAnalyses] = useState([
    {
      id: 1,
      platform: 'Amazon',
      product: 'Wireless headphone',
      date: '2025-8-23',
      sentiment: 'Positive',
      score: 2.23,
      reviews: 300
    },
    {
      id: 2,
      platform: 'Shopee',
      product: 'Wireless headphone',
      date: '2025-4-13',
      sentiment: 'Neutral',
      score: 0.94,
      reviews: 267
    }
  ]);

  const handleLogout = () => {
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

  const getSentimentClass = (sentiment) => {
    return sentiment.toLowerCase();
  };

  // Added handler for Upload Data navigation
  const handleUploadClick = () => {
    setActiveTab('upload');
    navigate('/upload-data');
  };

  return (
    <div className="user-homepage-purple">
      {/* Top Navigation */}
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
            onClick={() => setActiveTab('dashboard')}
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
            onClick={handleUploadClick}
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
          <button className="profile-btn-purple" onClick={handleLogout}>
            <User className="profile-icon" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content-purple">
        {/* Welcome Section */}
        <div className="welcome-section">
          <h1 className="welcome-title">Welcome, User</h1>
          <div className="welcome-divider"></div>
        </div>

        {/* Review Overview */}
        <div className="overview-section">
          <h2 className="section-title-purple">Review Overview</h2>
          
          <div className="stats-grid-purple">
            <div className="stat-card-purple positive">
              <ThumbsUp className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">342</div>
                <div className="stat-label-purple">Positive Reviews</div>
              </div>
            </div>

            <div className="stat-card-purple negative">
              <ThumbsDown className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">89</div>
                <div className="stat-label-purple">Negative Reviews</div>
              </div>
            </div>

            <div className="stat-card-purple neutral">
              <Minus className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">156</div>
                <div className="stat-label-purple">Neutral Reviews</div>
              </div>
            </div>

            <div className="stat-card-purple total">
              <BarChart3 className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">587</div>
                <div className="stat-label-purple">Total Analysis</div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Analysis */}
        <div className="recent-section">
          <div className="section-header-purple">
            <h2 className="section-title-purple">Recent Analysis</h2>
            <button className="view-all-link">View all</button>
          </div>

          <div className="analysis-list-purple">
            {recentAnalyses.map((analysis) => (
              <div key={analysis.id} className="analysis-item-purple">
                <div className="analysis-header-purple">
                  <div className="platform-badge-purple">
                    <span className="platform-icon-small">{analysis.platform.charAt(0)}</span>
                    <span>{analysis.platform}</span>
                  </div>
                  <span className="analysis-date-purple">{analysis.date}</span>
                </div>

                <div className="analysis-content-purple">
                  <h3 className="product-name-purple">{analysis.product}</h3>
                  <div className="analysis-meta-purple">
                    <div className={`sentiment-badge-purple ${getSentimentClass(analysis.sentiment)}`}>
                      <ThumbsUp className="sentiment-icon-small" />
                      <span>{analysis.sentiment}</span>
                      <span className="sentiment-score">({analysis.score})</span>
                    </div>
                    <div className="reviews-count-purple">
                      <Star className="star-icon-small" />
                      <span>{analysis.reviews} reviews</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="modal-overlay-purple" onClick={() => setShowLogoutModal(false)}>
          <div className="modal-content-purple" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon-purple">
              <LogOut />
            </div>
            <h2 className="modal-title-purple">Confirm Logout</h2>
            <p className="modal-message-purple">
              Are you sure you want to logout? You will need to sign in again to access your account.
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
    </div>
  );
}

export default UserHomepage;