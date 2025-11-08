import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase";
import { doc, getDoc } from "firebase/firestore";
import { 
  MessageSquare, 
  User,
  Settings,
  ThumbsUp,
  ThumbsDown,
  Minus,
  BarChart3,
  Star,
  LogOut,
  Hourglass
} from "lucide-react";
import './UserHomepage.css';
import { onAuthStateChanged } from "firebase/auth";


function UserHomepage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
const [currentUser, setCurrentUser] = useState(null);

  const [sentimentData, setSentimentData] = useState({
    Positive: 0,
    Negative: 0,
    Neutral: 0,
    total: 0
  });

  const [recentAnalyses, setRecentAnalyses] = useState([]);

  // ✅ Fetch overall sentiment totals
 useEffect(() => {
  fetch("http://localhost:8000/products_summary_users")
    .then(res => res.json())
    .then(data => {
      setSentimentData({
        Positive: data.summary?.Positive || 0,
        Negative: data.summary?.Negative || 0,
        Neutral: data.summary?.Neutral || 0,
        total: data.summary?.total_reviews || 0
      });

      setRecentAnalyses(data.products || []);
    })
    .catch(err => console.log("Error fetching summary:", err));
}, []);


  const handleLogout = () => setShowLogoutModal(true);

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    setCurrentUser(user);

    if (user) {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setCurrentUser({
          ...user,
          firstName: docSnap.data().firstName,
          lastName: docSnap.data().lastName,
        });
      }
    }
  });

  return () => unsubscribe();
}, []);



  const handleUploadClick = () => {
    setActiveTab('upload');
    navigate('/upload-data');
  };

  return (
    <div className="user-homepage-purple">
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

      <main className="main-content-purple">
        <div className="welcome-section">
          <h1 className="welcome-title">
  Welcome, {currentUser?.firstName}
</h1>

          <div className="welcome-divider"></div>
        </div>

        <div className="overview-section">
          <h2 className="section-title-purple">Review Overview</h2>
          
          <div className="stats-grid-purple">
            <div className="stat-card-purple positive">
              <ThumbsUp className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">{sentimentData.Positive}</div>
                <div className="stat-label-purple">Positive Reviews</div>
              </div>
            </div>

            <div className="stat-card-purple negative">
              <ThumbsDown className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">{sentimentData.Negative}</div>
                <div className="stat-label-purple">Negative Reviews</div>
              </div>
            </div>

            <div className="stat-card-purple neutral">
              <Minus className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">{sentimentData.Neutral}</div>
                <div className="stat-label-purple">Neutral Reviews</div>
              </div>
            </div>

            <div className="stat-card-purple total">
              <BarChart3 className="stat-icon-purple" />
              <div className="stat-content-purple">
                <div className="stat-number-purple">{sentimentData.total}</div>
                <div className="stat-label-purple">Total Analysis</div>
              </div>
            </div>
          </div>
        </div>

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
          <span className="platform-icon-small">
            {analysis.platform?.charAt(0)}
          </span>
          <span>{analysis.platform}</span>
        </div>

        <span className="analysis-date-purple">
          {analysis.createdAt
            ? new Date(analysis.createdAt).toISOString().split("T")[0]
            : "No date"}
        </span>
      </div>

      <div className="analysis-content-purple">
        <h3 className="product-name-purple">{analysis.name || "Unnamed Product"}</h3>

        <div className="analysis-meta-purple">
          <div
            className={`sentiment-pill ${
              analysis.sentiment_label === "positive"
                ? "positive-pill"
                : analysis.sentiment_label === "negative"
                ? "negative-pill"
                : analysis.sentiment_label === "neutral"
                ? "neutral-pill"
                : "pending-pill"
            }`}
          >
            {analysis.sentiment_label === "positive" && <ThumbsUp className="stat-icon-purple1" />}
            {analysis.sentiment_label === "negative" && <ThumbsDown className="stat-icon-purple1" />}
            {analysis.sentiment_label === "neutral" && <Minus className="stat-icon-purple1" />}
            {!analysis.sentiment_label && <Hourglass className="stat-icon-purple" />}

            <span className="pill-text">
              {analysis.sentiment_label
                ? `${analysis.sentiment_label.charAt(0).toUpperCase()}${analysis.sentiment_label.slice(1)}`
                : "Pending"}
              {analysis.sentiment_value !== null &&
                ` (${Number(analysis.sentiment_value).toFixed(2)})`}
            </span>
          </div>

          <div className="reviews-count-purple">
            <Star className="star-icon-small" />
            <span>{analysis.total_reviews} reviews</span>
          </div>
        </div>
      </div>
    </div>
  ))}
</div>

</div>

      </main>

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
