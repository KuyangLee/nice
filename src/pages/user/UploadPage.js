// UploadPage.js - Complete with Integrated Analysis History and Immediate Analysis

import React, { useState, useEffect } from "react";
import Papa from "papaparse";
import "./UploadPage.css";

// Firebase
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { db } from "../../firebase";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

// Icons for Analysis History
import {
  Search,
  Filter,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Minus,
  Star,
  Calendar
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
    if (!productName.trim()) {
      alert("⚠ Enter product name.");
      return;
    }

    if (!selectedPlatform) {
      alert("⚠ Please select a platform.");
      return;
    }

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

  const handleViewAnalysis = (id) => navigate(`/analysis/${id}`);

  const getSentimentIcon = (sentiment) => {
    if (sentiment === 'Positive') return <ThumbsUp className="sentiment-icon-small" />;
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

  return (
    <div className="upload-page-container">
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
       
       <div className = "Purple-line" ></div>


      {/* Analysis History Section - Only show if there are analyses */}
      {currentUser && analyses.length > 0 && (
        <div className="upload-content-wrapper">
          <div className="recent-uploads-box1">
          {/* RECENTLY UPLOADED DATA TITLE */}
          <h2 className="recent-uploads-title-outside">Recently Uploaded Data</h2>
          </div>
          
          {/* CONTAINER BOX */}
          <div className="recent-uploads-box">
            {/* Header with Go to Dashboard and Platform Filter */}
            <div className="recent-uploads-inner-header">
              <a href="#" className="go-to-dashboard-link" onClick={(e) => {
                e.preventDefault();
                navigate('/app/dashboard');
              }}>
                Go to Dashboard
              </a>

              <label className="platform-filter-label">
                <span>Platforms:</span>
                <select
                  value={filterPlatform}
                  onChange={(e) => setFilterPlatform(e.target.value)}
                  className="platform-filter-select"
                >
                  <option value="All">Amazon</option>
                  <option value="Amazon">Amazon</option>
                  <option value="Shopee">Shopee</option>
                  <option value="Lazada">Lazada</option>
                </select>
              </label>
            </div>

            {/* TABLE LAYOUT */}
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading data...</p>
              </div>
            ) : filteredAnalyses.length === 0 ? (
              <div className="no-results-card">
                <Calendar className="no-results-icon-large" />
                <p className="no-results-text">No analysis found</p>
              </div>
            ) : (
              <div className="analysis-table-container">
                {filteredAnalyses.map((analysis) => (
                  <div 
                    key={analysis.id} 
                    className="analysis-row"
                    onClick={() => handleViewAnalysis(analysis.id)}
                  >
                    <div className="analysis-row-date">
                      {analysis.date
                        ? new Date(analysis.date).toISOString().split("T")[0]
                        : "No date"}
                    </div>
                    
                    <div className="analysis-row-platform1">
                      <span className={`platform-badge2 ${analysis.platform.toLowerCase()}`}><span className="platform-icon1">
                          {analysis.platform?.charAt(0) || "?"}
                        </span>
                        <span>{analysis.platform || "Unknown"}</span>
                      </span>
                    </div>

                    <div className="analysis-row-product">
                      {analysis.product}
                    </div>

                    <div className="analysis-row-sentiment">
                      <span className={`sentiment-indicator ${getSentimentClass(analysis.sentiment)}`}>
                        {getSentimentIcon(analysis.sentiment)}
                        {analysis.sentiment}
                      </span>
                      <span className="sentiment-score-inline">
                        ({analysis.score})
                      </span>
                    </div>

                    <div className="analysis-row-reviews">
                      <Star className="star-icon-inline" />
                      {analysis.reviews} reviews
                    </div>
                  </div>
                ))}
              </div>
            )}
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

          
            <div className="upload-modal-input-group">
              <label className="upload-modal-label">Platform</label>
              <select
                className="upload-modal-input"
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
                disabled={isUploading}
              >
                <option value="">Select Platform</option>
                {platforms.map((p, idx) => (
                  <option key={idx} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="upload-modal-input-group">
              <label className="upload-modal-label">Product Name</label>
              <input
                type="text"
                className="upload-modal-input"
                placeholder="Enter Product Name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                disabled={isUploading}
              />
            </div>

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
                disabled={!productName.trim() || !selectedPlatform || isUploading}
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
    </div>
  );
}