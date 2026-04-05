import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  ThumbsUp,
  ThumbsDown,
  Minus,
  BarChart3,
  Star,
  LogOut,
  Hourglass,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  Package,
  FileText,
  LayoutDashboard,
  Eye, // Added Eye icon for View button
} from "lucide-react";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // === STATE FOR SENTIMENT DATA ===
  const [sentimentData, setSentimentData] = useState({
    Positive: 0,
    Negative: 0,
    Neutral: 0,
    total: 0,
  });

  // === STATE FOR ANALYSES ===
  const [allAnalyses, setAllAnalyses] = useState([]);
  const [filteredAnalyses, setFilteredAnalyses] = useState([]);
  const [selectedPlatform, setSelectedPlatform] = useState("All Platforms");

  // === PAGINATION STATE ===
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // === FETCH USER AUTHENTICATION ===
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setCurrentUser({
            ...user,
            firstName: docSnap.data().firstName,
            lastName: docSnap.data().lastName,
          });
        } else {
          setCurrentUser(user);
        }
      } else {
        setCurrentUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // === FETCH SENTIMENT DATA & ANALYSES (UPDATED WITH USERID) ===
  useEffect(() => {
    if (!currentUser) return;
    
    setLoading(true);
    
    fetch(`http://localhost:8000/products_summary_users/${currentUser.uid}`)
      .then((res) => res.json())
      .then((data) => {
        console.log("✅ User Products from Backend:", data);
        
        setSentimentData({
          Positive: data.summary?.Positive || 0,
          Negative: data.summary?.Negative || 0,
          Neutral: data.summary?.Neutral || 0,
          total: data.summary?.total_reviews || 0,
        });

        const products = data.products || [];
        setAllAnalyses(products);
        setFilteredAnalyses(products);
      })
      .catch((err) => console.error("Error fetching summary:", err))
      .finally(() => setLoading(false));
  }, [currentUser]);

  // === FILTER BY PLATFORM ===
  useEffect(() => {
    if (selectedPlatform === "All Platforms") {
      setFilteredAnalyses(allAnalyses);
    } else {
      const filtered = allAnalyses.filter(
        (item) => (item.platform || "").toLowerCase() === selectedPlatform.toLowerCase()
      );
      setFilteredAnalyses(filtered);
    }
    setCurrentPage(1);
  }, [selectedPlatform, allAnalyses]);

  // === PAGINATION LOGIC ===
  const totalPages = Math.ceil(filteredAnalyses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentAnalyses = filteredAnalyses.slice(startIndex, endIndex);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // === VIEW ANALYSIS HANDLER ===
const handleViewAnalysis = (id) => {
  navigate(`/app/analysis/${id}`);
};


  // === LOGOUT HANDLER ===
  const confirmLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // === RENDER PAGE NUMBERS ===
  const renderPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          className={`pagination-button ${currentPage === i ? "active" : ""}`}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </button>
      );
    }

    return pages;
  };

  // === LOADING SCREEN ===
  if (loading || currentUser === null) {
    return (
      <div className="cmp-loading-wrapper">
        <svg height="128px" width="128px" viewBox="0 0 128 128" className="cmp-loader">
          <defs>
            <linearGradient y2="1" x2="1" y1="0" x1="0" id="cmp-loader-grad">
              <stop stopColor="#000" offset="0%"></stop>
              <stop stopColor="#fff" offset="100%"></stop>
            </linearGradient>
            <mask id="cmp-loader-mask">
              <rect fill="url(#cmp-loader-grad)" height="128" width="128" y="0" x="0"></rect>
            </mask>
          </defs>
          <g fill="#393E46">
            <g className="cmp-loader__g">
              <g transform="translate(20,20) rotate(0,44,44)">
                <g className="cmp-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                </g>
                <g transform="rotate(180,44,44)" className="cmp-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                </g>
              </g>
            </g>
          </g>
          <g mask="url(#cmp-loader-mask)" fill="#00ADB5">
            <g className="cmp-loader__g">
              <g transform="translate(20,20) rotate(0,44,44)">
                <g className="cmp-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                </g>
                <g transform="rotate(180,44,44)" className="cmp-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="cmp-loader__rect"></rect>
                </g>
              </g>
            </g>
          </g>
        </svg>
        <p className="cmp-loading-text">Preparing your Activity...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* === HERO HEADER SECTION === */}
      <div className="dashboard-hero-section">
        <div className="dashboard-hero-content">
          <div className="dashboard-hero-icon">
            <LayoutDashboard size={40} />
          </div>
          <div className="dashboard-hero-text">
            <h1 className="dashboard-hero-title">My Activity</h1>
            <p className="dashboard-hero-subtitle">
              Here's your recent analysis.
            </p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        {/* === WELCOME SECTION === */}
        <section className="welcome-section">
          <h1 className="welcome-title">
            Welcome back, {currentUser?.firstName || "User"}! 👋
          </h1>
          <div className="welcome-divider"></div>
        </section>

        {/* === REVIEW OVERVIEW SECTION === */}
        <section className="overview-section">
          <div className="section-header">
            <h2 className="section-title">
              <BarChart3 className="section-title-icon" />
              Review Overview
            </h2>
            <p className="section-description">
              Track your product sentiment across all platforms. Monitor positive, negative, 
              and neutral reviews to gain insights into customer satisfaction.
            </p>
          </div>

          <div className="stats-grid">
            {/* Positive Reviews Card */}
            <div className="stat-card positive">
              <div className="stat-icon3-wrapper">
                <ThumbsUp className="stat-icon3" />
              </div>
              <div className="stat-content">
                <div className="stat-number">{sentimentData.Positive}</div>
                <div className="stat-label">Positive Reviews</div>
              </div>
            </div>

            {/* Negative Reviews Card */}
            <div className="stat-card negative">
              <div className="stat-icon3-wrapper">
                <ThumbsDown className="stat-icon3" />
              </div>
              <div className="stat-content">
                <div className="stat-number">{sentimentData.Negative}</div>
                <div className="stat-label">Negative Reviews</div>
              </div>
            </div>

            {/* Neutral Reviews Card */}
            <div className="stat-card neutral">
              <div className="stat-icon3-wrapper">
                <Minus className="stat-icon3" />
              </div>
              <div className="stat-content">
                <div className="stat-number">{sentimentData.Neutral}</div>
                <div className="stat-label">Neutral Reviews</div>
              </div>
            </div>

            {/* Total Analysis Card */}
            <div className="stat-card total">
              <div className="stat-icon3-wrapper">
                <FileText className="stat-icon3" />
              </div>
              <div className="stat-content">
                <div className="stat-number">{sentimentData.total}</div>
                <div className="stat-label">Total Analysis</div>
              </div>
            </div>
          </div>
        </section>

        {/* === RECENT ANALYSIS SECTION === */}
        <section className="recent-analysis-section">
          <div className="section-header-with-filter">
            <div className="section-header">
              <h2 className="section-title">
                <Package className="section-title-icon" />
                Recent Analysis
              </h2>
              <p className="section-description">
                View and filter your recent product analysis by platform
              </p>
            </div>

            {/* Platform Filter */}
            <div className="filter-container">
              <label className="filter-label">
                <Filter className="filter-icon" />
                Filter by Platform:
              </label>
              <select
                className="filter-select"
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
              >
                <option value="All Platforms">All Platforms</option>
                <option value="Shopee">Shopee</option>
                <option value="Amazon">Amazon</option>
                <option value="Lazada">Lazada</option>
                <option value="Yelp">Yelp</option>
              </select>
            </div>
          </div>

          {/* Analysis List */}
          {currentAnalyses.length > 0 ? (
            <>
              <div className="analysis-list">
                {currentAnalyses.map((analysis, index) => (
                  <div key={analysis.id || index} className="analysis-item">
                    {/* Analysis Header */}
                    <div className="analysis-header">
                      <div className="platform-badge">
                        <span className="platform-icon">
                          {analysis.platform?.charAt(0) || "?"}
                        </span>
                        <span>{analysis.platform || "Unknown"}</span>
                      </div>

                      <div className="analysis-date"> 
                        <Calendar className="date-icon" />
                        <span>
                          {analysis.createdAt
                            ? new Date(analysis.createdAt).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })
                            : "No date"}
                        </span>
                      </div>
                    </div>

                    {/* Analysis Content */}
                    <div className="analysis-content">
                      <h3 className="product-name">
                        {analysis.name || "Unnamed Product"}
                      </h3>

                      <div className="analysis-meta">
                        {/* Sentiment Badge */}
                        <div
                          className={`sentiment-badge ${
                            analysis.sentiment_label || "pending"
                          }`}
                        >
                          {analysis.sentiment_label === "positive" && (
                            <ThumbsUp className="sentiment-icon" />
                          )}
                          {analysis.sentiment_label === "negative" && (
                            <ThumbsDown className="sentiment-icon" />
                          )}
                          {analysis.sentiment_label === "neutral" && (
                            <Minus className="sentiment-icon" />
                          )}
                          {!analysis.sentiment_label && (
                            <Hourglass className="sentiment-icon" />
                          )}

                          <span>
                            {analysis.sentiment_label
                              ? `${
                                  analysis.sentiment_label.charAt(0).toUpperCase() +
                                  analysis.sentiment_label.slice(1)
                                }`
                              : "Pending"}
                            {analysis.sentiment_value !== null &&
                              analysis.sentiment_value !== undefined &&
                              ` (${Number(analysis.sentiment_value).toFixed(2)})`}
                          </span>
                        </div>

                        {/* Reviews Count */}
                        <div className="reviews-count">
                          <Star className="star-icon" />
                          <span>{analysis.total_reviews || 0} reviews analyzed</span>
                        </div>

                        {/* View Button */}
                        <button
                          className="dashboard-view-btn"
                          onClick={() => handleViewAnalysis(analysis.id)}
                          title="View detailed analysis"
                        >
                          <Eye className="view-btn-icon" />
                          View
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination-container">
                  {/* Previous Button */}
                  <button
                    className="pagination-arrow"
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="pagination-arrow-icon" />
                  </button>

                  {/* Page Numbers */}
                  {renderPageNumbers()}

                  {/* Next Button */}
                  <button
                    className="pagination-arrow"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="pagination-arrow-icon" />
                  </button>

                  {/* Page Info */}
                  <div className="pagination-info">
                    Page {currentPage} of {totalPages}
                  </div>
                </div>
              )}
            </>
          ) : (
            // Empty State
            <div className="empty-state">
              <Package className="empty-state-icon" />
              <h3 className="empty-state-title">No analysis found</h3>
              <p className="empty-state-description">
                {selectedPlatform === "All Platforms"
                  ? "Start by uploading your first product data"
                  : `No analyses found for ${selectedPlatform}`}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* === LOGOUT MODAL === */}
      {showLogoutModal && (
        <div
          className="modal-overlay-purple"
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            className="modal-content-purple"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-icon-purple">
              <LogOut />
            </div>
            <h2 className="modal-title-purple">Confirm Logout</h2>
            <p className="modal-message-purple">
              Are you sure you want to logout? You will need to sign in again to
              access your account.
            </p>
            <div className="modal-actions-purple">
              <button
                className="modal-btn-purple cancel"
                onClick={() => setShowLogoutModal(false)}
              >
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

export default Dashboard;