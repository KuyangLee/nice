// UploadPage.js - Complete with Integrated Analysis History and Immediate Analysis

import React, { useState, useEffect } from "react";
import Papa from "papaparse";
import "./UploadPage.css";
import "./Dashboard.css";

// Firebase
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { db } from "../../firebase";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

// Icons for Analysis History
import {
  Search,
  Filter,
  ThumbsUp,
  ThumbsDown,
  Minus,
  Star,
  Calendar,
  Trash2,
  Mountain
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

export default function UploadPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [cleanedData, setCleanedData] = useState([]);
  const [cleanedBlobURL, setCleanedBlobURL] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [productName, setProductName] = useState("");
  const [cleaningStats, setCleaningStats] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Platform dropdown states
  const [platforms, setPlatforms] = useState([]);
  const [selectedPlatform, setSelectedPlatform] = useState("");

  // Analysis History states
  const [currentUser, setCurrentUser] = useState(null);
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterSentiment, setFilterSentiment] = useState('All');
  const [summary, setSummary] = useState({
    Positive: 0,
    Neutral: 0,
    Negative: 0
  });

  // Delete Confirmation modal states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [idToDelete, setIdToDelete] = useState(null);

  // Custom Dropdown state
  const [isPlatformDropdownOpen, setIsPlatformDropdownOpen] = useState(false);
  const platformDropdownRef = React.useRef(null);

  const storage = getStorage();
  const auth = getAuth();
  const navigate = useNavigate();

  const API_URL = "http://localhost:8000";

  // Possible review column names
  const possibleColumns = [
    "Comment Text", "Comment", "Comments",
    "Reviews", "Feedback", "Message", "Review_Text"
  ];

  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function cleanReview(text) {
    if (!text) return "";
    text = String(text);
    text = text.replace(/\\n/g, "\n");
    text = text.replace(/[ðŸ]+[^\s]*/g, "");
    text = text.replace(/[^\w\s.,!?'"-]/g, "");
    text = text.replace(/\s+/g, " ");
    return text.trim();
  }

  const handleClick = () => document.getElementById("fileInput").click();

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setAnalyses([]);
        return;
      }

      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setCurrentUser({
          ...user,
          firstName: docSnap.data().firstName,
          lastName: docSnap.data().lastName
        });
      } else {
        setCurrentUser(user);
      }
    });

    return () => unsubscribe();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (platformDropdownRef.current && !platformDropdownRef.current.contains(event.target)) {
        setIsPlatformDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Load platforms
  useEffect(() => {
    async function loadPlatforms() {
      try {
        const snap = await getDocs(collection(db, "shops"));
        const list = [];

        snap.forEach((doc) => {
          const data = doc.data();
          if (data.platform) list.push(data.platform);
        });

        setPlatforms([...new Set(list)]);
      } catch (err) {
        console.error("Platform fetch error:", err);
      }
    }

    loadPlatforms();
  }, []);

  // Fetch analysis history when currentUser is available
  useEffect(() => {
    if (!currentUser) return;

    fetchAnalysisHistory();
  }, [currentUser]);

  const fetchAnalysisHistory = async () => {
    if (!currentUser) return;

    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/products_summary_users/${currentUser.uid}`);
      const data = await res.json();

      const formatted = data.products.map((item) => ({
        id: item.id,
        date: item.createdAt || "N/A",
        platform: item.platform || "Unknown",
        product: item.name,
        sentiment: item.sentiment_label
          ? capitalize(item.sentiment_label)
          : "Pending",
        score: item.sentiment_value || 0,
        reviews: item.total_reviews || 0
      }));

      setAnalyses(formatted);

      setSummary({
        Positive: data.summary.Positive,
        Neutral: data.summary.Neutral,
        Negative: data.summary.Negative
      });

    } catch (error) {
      console.log("Error fetching data:", error);
    }

    setLoading(false);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      complete: function (results) {
        let rows = results.data;
        const originalCount = rows.length;

        // STEP 1: Detect review column
        let reviewCol = null;
        for (const col of Object.keys(rows[0] || {})) {
          const normalized = col.trim().toLowerCase();
          if (possibleColumns.some(pc => normalized === pc.toLowerCase())) {
            reviewCol = col;
            break;
          }
        }

        if (!reviewCol) {
          alert("❌ No review column found!");
          return;
        }

        // STEP 2: Clean review text only
        rows = rows.map(row => ({
          ...row,
          reviews: cleanReview(row[reviewCol])
        }));

        // STEP 3: Remove empty reviews only
        rows = rows.filter(row => row.reviews && row.reviews.length > 0);

        if (rows.length === 0) {
          alert("⚠ All reviews removed!");
          return;
        }

        setCleaningStats({
          original: originalCount,
          final: rows.length
        });

        setCleanedData(rows);
        setSelectedFile(file);
        setShowModal(true);

        const csv = Papa.unparse(rows);
        const blob = new Blob([csv], { type: "text/csv" });
        setCleanedBlobURL(URL.createObjectURL(blob));
      }
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && file.type === "text/csv") {
      const fakeEvent = { target: { files: [file] } };
      handleFileSelect(fakeEvent);
    }
  };

  const handleUpload = async () => {
    if (!cleanedData.length) {
      alert("⚠ No cleaned data found.");
      return;
    }

    setIsUploading(true);

    try {
      const user = auth.currentUser;
      if (!user) {
        alert("⚠ Must be logged in.");
        setIsUploading(false);
        return;
      }

      const csv = Papa.unparse(cleanedData);
      const csvBlob = new Blob([csv], { type: "text/csv" });

      const timestamp = Date.now();
      const storageRef = ref(storage, `product_files/${user.uid}_${timestamp}_${selectedFile.name}`);

      await uploadBytes(storageRef, csvBlob);
      const fileURL = await getDownloadURL(storageRef);

      // ✅ Call backend to upload AND analyze immediately
      const response = await fetch(`${API_URL}/upload_user_product_sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          product_name: productName.trim(),
          file_url: fileURL,
          platform: selectedPlatform,
          email: user.email,
          first_name: user.displayName ?? "Unknown",
          file_name: selectedFile.name,
          row_count: cleanedData.length
        })
      });

      const result = await response.json();

      if (result.error) {
        throw new Error(result.error);
      }

      alert("✅ Upload and analysis complete!");

      setShowModal(false);
      setProductName("");
      setSelectedPlatform("");
      setSelectedFile(null);
      setCleanedData([]);
      setCleanedBlobURL(null);
      setCleaningStats(null);
      setIsUploading(false);

      // Refresh analysis history after upload
      fetchAnalysisHistory();

    } catch (err) {
      console.error(err);
      alert("Upload failed: " + err.message);
      setIsUploading(false);
    }
  };


  const handleDeleteAnalysis = (e, id) => {
    e.stopPropagation();
    setIdToDelete(id);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteAnalysis = async () => {
    if (!idToDelete) return;

    try {
      const resp = await fetch(`${API_URL}/delete_user_product/${idToDelete}`, {
        method: "DELETE"
      });
      const result = await resp.json();
      if (result.success) {
        // alert("✅ Analysis deleted!"); // Optional: user might want it silent if modal disappears
        setShowDeleteConfirm(false);
        setIdToDelete(null);
        fetchAnalysisHistory(); 
      } else {
        alert("❌ Failed to delete: " + result.message);
      }
    } catch (err) {
      console.error("Delete error:", err);
      alert("❌ Error deleting analysis");
    }
  };

  const getSentimentIcon = (sentiment) => {
    if (sentiment === 'Positive') return <Mountain className="sentiment-icon-small" />;
    if (sentiment === 'Negative') return <ThumbsDown className="sentiment-icon-small" />;
    return <Minus className="sentiment-icon-small" />;
  };

  const getSentimentClass = (sentiment) => sentiment.toLowerCase();

  // Apply filters
  const filteredAnalyses = analyses.filter((analysis) => {
    const matchesSearch =
      analysis.product.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPlatform =
      filterPlatform === 'All' || analysis.platform === filterPlatform;

    const matchesSentiment =
      filterSentiment === 'All' || analysis.sentiment === filterSentiment;

    return matchesSearch && matchesPlatform && matchesSentiment;
  });

  // === LOADING SCREEN ===
  if (loading || currentUser === null) {
    return (
      <div className="cmp-loading-wrapper">
        <svg height="128px" width="128px" viewBox="0 0 128 128" className="cmp-loader">
          <defs>
            <linearGradient y2="1" x2="1" y1="0" x1="0" id="cmp-loader-grad-full">
              <stop stopColor="#000" offset="0%"></stop>
              <stop stopColor="#fff" offset="100%"></stop>
            </linearGradient>
            <mask id="cmp-loader-mask-full">
              <rect fill="url(#cmp-loader-grad-full)" height="128" width="128" y="0" x="0"></rect>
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
          <g mask="url(#cmp-loader-mask-full)" fill="#00ADB5">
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
        <p className="cmp-loading-text">Preparing your Upload history...</p>
      </div>
    );
  }

  return (
    <div className="upload-page-container">
      <div className="upload-top-section">
        {/* Hero Header */}
        <div className="upload-hero-section">
        <div className="upload-hero-content">
          <div className="upload-hero-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div className="upload-hero-text">
            <h1 className="upload-hero-title">Upload Review Data</h1>
            <p className="upload-hero-subtitle">
              Upload your CSV file to automatically clean and analyze customer reviews
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="upload-content-wrapper">
        <div className="upload-main-section">

          {/* Upload Dropzone */}
          <div
            className={`upload-dropzone ${isDragging ? 'dragging' : ''}`}
            onClick={handleClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="upload-dropzone-content">
              <div className="upload-icon-circle">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
              </div>
              <h2 className="upload-dropzone-title">Drop your CSV file here</h2>
              <p className="upload-dropzone-description">
                or click to browse from your computer
              </p>
              <button className="upload-browse-btn" onClick={(e) => e.stopPropagation()}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                Browse Files
              </button>
              <p className="upload-file-hint">Supports CSV files only</p>
            </div>

            <input
              id="fileInput"
              type="file"
              accept=".csv"
              style={{ display: "none" }}
              onChange={handleFileSelect}
            />
          </div>

          {/* Instructions Card */}
          <div className="upload-instructions-card">
            <h3 className="instructions-title">How It Works</h3>
            <div className="instructions-list">
              <div className="instruction-item">
                <div className="instruction-number">1</div>
                <div className="instruction-text">
                  <strong>Upload CSV File</strong>
                  <p>Drag & drop or click to upload your review data file</p>
                </div>
              </div>
              <div className="instruction-item">
                <div className="instruction-number">2</div>
                <div className="instruction-text">
                  <strong>Automatic Cleaning</strong>
                  <p>System removes empty reviews and cleans text automatically</p>
                </div>
              </div>
              <div className="instruction-item">
                <div className="instruction-number">3</div>
                <div className="instruction-text">
                  <strong>Select Platform & Name</strong>
                  <p>Choose the platform and give your product a name</p>
                </div>
              </div>
              <div className="instruction-item">
                <div className="instruction-number">4</div>
                <div className="instruction-text">
                  <strong>Instant Analysis</strong>
                  <p>AI analyzes all reviews and provides sentiment insights immediately</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

      {/* Analysis History Section - Only show if there are analyses */}
      {currentUser && analyses.length > 0 && (
        <div className="upload-bottom-section">
          <div className="upload-history-section-wrapper">
          <div className="recent-uploads-container-glass">
            <div className="recent-uploads-header-new">
              <h2 className="recent-uploads-title-new">Recently Uploaded Data</h2>
            </div>

            {/* Header with Go to Dashboard and Platform Filter */}
            <div className="recent-uploads-inner-header">
              <a href="#" className="go-to-dashboard-link" onClick={(e) => {
                e.preventDefault();
                navigate('/app/dashboard');
              }}>
                Go to Dashboard
              </a>

              <label className="platform-filter-label">
                <span>Platform:</span>
                <div className="custom-dropdown-container" ref={platformDropdownRef}>
                  <div 
                    className={`custom-dropdown-trigger ${isPlatformDropdownOpen ? 'open' : ''}`}
                    onClick={() => setIsPlatformDropdownOpen(!isPlatformDropdownOpen)}
                  >
                    <span>{filterPlatform === 'All' ? 'All platforms' : filterPlatform}</span>
                    <svg 
                      width="12" height="12" viewBox="0 0 24 24" fill="none" 
                      stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                      className={`dropdown-arrow-icon ${isPlatformDropdownOpen ? 'up' : ''}`}
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>

                  {isPlatformDropdownOpen && (
                    <div className="custom-dropdown-menu">
                      {['All', ...platforms].map((plat) => (
                        <div 
                          key={plat}
                          className={`custom-dropdown-item ${filterPlatform === plat ? 'active' : ''}`}
                          onClick={() => {
                            setFilterPlatform(plat);
                            setIsPlatformDropdownOpen(false);
                          }}
                        >
                          {plat === 'All' ? 'All platforms' : plat}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </label>
            </div>

            {/* TABLE LAYOUT */}
            {filteredAnalyses.length === 0 ? (
              <div className="no-results-card">
                <Calendar className="no-results-icon-large" />
                <p className="no-results-text">No analysis found</p>
              </div>
            ) : (
              <div className="analysis-table-container">
                {filteredAnalyses.map((analysis, index) => (
                  <div
                    key={analysis.id}
                    className="analysis-row"
                  >
                    <div className="analysis-row-date">
                      {analysis.date ? new Date(analysis.date).toISOString().split('T')[0] : "2024-04-11"}
                    </div>

                    <div className="analysis-row-logo-cell">
                      <img
                        src={{
                          'Lazada': '/Lazada.png',
                          'Shopee': '/shopee.png',
                          'Amazon': '/Amazon.png',
                          'Yelp': '/Yelp.png'
                        }[analysis.platform] || ''}
                        alt={analysis.platform}
                        className="platform-logo-img-mini"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </div>

                    <div className="analysis-row-product-info">
                      <div className="analysis-row-product-name">{analysis.product}</div>
                      <div className="analysis-row-platform-name">{analysis.platform}</div>
                    </div>

                    <div className="analysis-row-sentiment-cell">
                      <span className={`sentiment-badge-premium ${getSentimentClass(analysis.sentiment)}`}>
                        {getSentimentIcon(analysis.sentiment)}
                        {analysis.sentiment}
                      </span>
                    </div>

                    <div className="analysis-row-index" title={`Sentiment Score: ${analysis.score}`}>
                      {typeof analysis.score === 'number' ? analysis.score.toFixed(1) : analysis.score}
                    </div>

                    <div className="analysis-row-reviews-cell">
                      <Star className="star-icon-premium" />
                      <span className="reviews-count-text">{analysis.reviews} reviews</span>
                    </div>

                    <div className="analysis-row-actions">
                      <button 
                        className="action-btn-premium delete" 
                        title="Delete"
                        onClick={(e) => handleDeleteAnalysis(e, analysis.id)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="upload-modal-overlay">
          <div className="upload-modal-card">
            <button
              className="upload-modal-close"
              onClick={() => setShowModal(false)}
              disabled={isUploading}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            <div className="upload-modal-header">
              <div className="upload-modal-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2 className="upload-modal-title">Review Upload</h2>
            </div>

            <div className="upload-modal-file-info">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span>{selectedFile?.name}</span>
            </div>

            {cleaningStats && (
              <div className="upload-modal-file-info" style={{ marginBottom: '1.5rem' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <span>{cleaningStats.original} → {cleaningStats.final} reviews</span>
              </div>
            )}

            <div className="upload-modal-actions">
              <button
                className="upload-modal-btn cancel"
                onClick={() => setShowModal(false)}
                disabled={isUploading}
              >
                Cancel
              </button>
              <button
                className="upload-modal-btn confirm"
                onClick={handleUpload}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <svg className="spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" opacity="0.25" />
                      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
                    </svg>
                    Analyzing...
                  </>
                ) : (
                  'Save & Analyze'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="delete-modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="delete-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="delete-modal-icon">
              <Trash2 size={32} />
            </div>
            <h2 className="delete-modal-title">Confirm Delete</h2>
            <p className="delete-modal-message">
              Are you sure you want to delete this analysis? 
              This action cannot be undone.
            </p>
            <div className="delete-modal-actions">
              <button 
                className="delete-modal-btn cancel" 
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button 
                className="delete-modal-btn confirm" 
                onClick={confirmDeleteAnalysis}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Full Page Analysis Loader Overlay */}
      {isUploading && (
        <div className="cmp-loading-wrapper" style={{ 
          position: 'fixed', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          zIndex: 9999,
          background: 'rgba(238, 238, 238, 0.9)',
          backdropFilter: 'blur(5px)'
        }}>
          <svg height="128px" width="128px" viewBox="0 0 128 128" className="cmp-loader">
            <defs>
              <linearGradient y2="1" x2="1" y1="0" x1="0" id="cmp-loader-grad-upload">
                <stop stopColor="#000" offset="0%"></stop>
                <stop stopColor="#fff" offset="100%"></stop>
              </linearGradient>
              <mask id="cmp-loader-mask-upload">
                <rect fill="url(#cmp-loader-grad-upload)" height="128" width="128" y="0" x="0"></rect>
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
            <g mask="url(#cmp-loader-mask-upload)" fill="#00ADB5">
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
          <p className="cmp-loading-text">Analyzing your reviews... Please wait.</p>
        </div>
      )}
    </div>
  );
}