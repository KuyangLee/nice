import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MessageSquare, 
  Settings, 
  User, 
  Search,
  Filter,
  Eye,
  Download,
  ThumbsUp,
  ThumbsDown,
  Minus,
  Star,
  Calendar
} from 'lucide-react';
import './AnalysisHistory.css';
import './UserHomepage.css';

export default function AnalysisHistory() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('history');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterSentiment, setFilterSentiment] = useState('All');

  // Mock data for analysis history
  const [analyses] = useState([
    {
      id: 1,
      date: '2025-8-23',
      platform: 'Amazon',
      product: 'Wireless headphone',
      sentiment: 'Positive',
      score: 2.23,
      reviews: 300,
      positiveCount: 245,
      negativeCount: 30,
      neutralCount: 25
    },
    {
      id: 2,
      date: '2025-4-13',
      platform: 'Shopee',
      product: 'Wireless headphone',
      sentiment: 'Neutral',
      score: 0.94,
      reviews: 267,
      positiveCount: 100,
      negativeCount: 87,
      neutralCount: 80
    },
    {
      id: 3,
      date: '2025-8-23',
      platform: 'Amazon',
      product: 'Gaming Mouse',
      sentiment: 'Positive',
      score: 2.73,
      reviews: 450,
      positiveCount: 380,
      negativeCount: 40,
      neutralCount: 30
    },
    {
      id: 4,
      date: '2025-8-23',
      platform: 'Shopee',
      product: 'Bluetooth Speaker',
      sentiment: 'Negative',
      score: -1.45,
      reviews: 180,
      positiveCount: 45,
      negativeCount: 110,
      neutralCount: 25
    },
    {
      id: 5,
      date: '2025-7-15',
      platform: 'Lazada',
      product: 'Smart Watch',
      sentiment: 'Positive',
      score: 1.89,
      reviews: 320,
      positiveCount: 250,
      negativeCount: 40,
      neutralCount: 30
    },
    {
      id: 6,
      date: '2025-6-10',
      platform: 'Amazon',
      product: 'USB Cable',
      sentiment: 'Neutral',
      score: 0.45,
      reviews: 150,
      positiveCount: 70,
      negativeCount: 40,
      neutralCount: 40
    }
  ]);

  const filteredAnalyses = analyses.filter(analysis => {
    const matchesSearch = analysis.product.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = filterPlatform === 'All' || analysis.platform === filterPlatform;
    const matchesSentiment = filterSentiment === 'All' || analysis.sentiment === filterSentiment;
    return matchesSearch && matchesPlatform && matchesSentiment;
  });

  const getSentimentIcon = (sentiment) => {
    if (sentiment === 'Positive') return <ThumbsUp className="sentiment-icon-small" />;
    if (sentiment === 'Negative') return <ThumbsDown className="sentiment-icon-small" />;
    return <Minus className="sentiment-icon-small" />;
  };

  const getSentimentClass = (sentiment) => {
    return sentiment.toLowerCase();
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
            onClick={() => navigate('/upload-data')}
          >
            Upload Data
          </button>
          <button 
            className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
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
      <main className="history-main-content">
        <div className="history-container">
          {/* Header Section */}
          <div className="history-header-section">
            <div>
              <h1 className="history-page-title">Analysis History</h1>
              <p className="history-page-subtitle">View and manage all your sentiment analysis reports</p>
            </div>
          </div>

          {/* Filters Section */}
          <div className="history-filters-section">
            <div className="history-search-bar">
              <Search className="search-icon-history" />
              <input
                type="text"
                placeholder="Search by product name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input-history"
              />
            </div>
            <div className="history-filter-group">
              <Filter className="filter-icon-history" />
              <select 
                value={filterPlatform}
                onChange={(e) => setFilterPlatform(e.target.value)}
                className="filter-select-history"
              >
                <option value="All">All Platforms</option>
                <option value="Amazon">Amazon</option>
                <option value="Yelp">Yelp</option>
                <option value="Steam">Steam</option>
                <option value="Shopee">Shopee</option>
                <option value="Lazada">Lazada</option>
              </select>
              <select 
                value={filterSentiment}
                onChange={(e) => setFilterSentiment(e.target.value)}
                className="filter-select-history"
              >
                <option value="All">All Sentiments</option>
                <option value="Positive">Positive</option>
                <option value="Neutral">Neutral</option>
                <option value="Negative">Negative</option>
              </select>
            </div>
          </div>

          {/* Analysis Table */}
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Platform</th>
                  <th>Product</th>
                  <th>Sentiment</th>
                  <th>Reviews</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAnalyses.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="no-results">
                      <div className="no-results-content">
                        <Calendar className="no-results-icon" />
                        <p>No analysis found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredAnalyses.map((analysis) => (
                    <tr key={analysis.id} className="history-table-row">
                      <td className="date-cell">
                        <Calendar className="date-icon" />
                        {analysis.date}
                      </td>
                      <td>
                        <div className="platform-badge-history">
                          <span className="platform-icon-badge">
                            {analysis.platform.charAt(0)}
                          </span>
                          {analysis.platform}
                        </div>
                      </td>
                      <td className="product-cell">
                        <span className="product-name-history">{analysis.product}</span>
                      </td>
                      <td>
                        <div className={`sentiment-badge-history ${getSentimentClass(analysis.sentiment)}`}>
                          {getSentimentIcon(analysis.sentiment)}
                          <span>{analysis.sentiment}</span>
                          <span className="sentiment-score-history">({analysis.score})</span>
                        </div>
                      </td>
                      <td>
                        <div className="reviews-breakdown">
                          <div className="review-stat">
                            <Star className="star-icon-tiny" />
                            <span>{analysis.reviews} total</span>
                          </div>
                          <div className="review-mini-stats">
                            <span className="mini-stat positive">+{analysis.positiveCount}</span>
                            <span className="mini-stat neutral">~{analysis.neutralCount}</span>
                            <span className="mini-stat negative">-{analysis.negativeCount}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="action-btn view-btn">
                            <Eye className="action-icon" />
                            View
                          </button>
                          <button className="action-btn export-btn">
                            <Download className="action-icon" />
                            Export
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Summary Stats */}
          <div className="history-summary">
            <div className="summary-card">
              <div className="summary-label">Total Analyses</div>
              <div className="summary-value">{filteredAnalyses.length}</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Total Reviews</div>
              <div className="summary-value">
                {filteredAnalyses.reduce((sum, a) => sum + a.reviews, 0).toLocaleString()}
              </div>
            </div>
            <div className="summary-card positive">
              <div className="summary-label">Positive</div>
              <div className="summary-value">
                {filteredAnalyses.filter(a => a.sentiment === 'Positive').length}
              </div>
            </div>
            <div className="summary-card neutral">
              <div className="summary-label">Neutral</div>
              <div className="summary-value">
                {filteredAnalyses.filter(a => a.sentiment === 'Neutral').length}
              </div>
            </div>
            <div className="summary-card negative">
              <div className="summary-label">Negative</div>
              <div className="summary-value">
                {filteredAnalyses.filter(a => a.sentiment === 'Negative').length}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}