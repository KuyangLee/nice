import React, { useState, useEffect } from 'react';
import {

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


export default function AnalysisHistory() {

  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterSentiment, setFilterSentiment] = useState('All');
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ Positive: 0, Neutral: 0, Negative: 0 });


  const API_URL = "http://localhost:8000";

  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch(`${API_URL}/products_summary_users`);
        const data = await res.json();

        const formatted = data.products.map((item) => ({
          id: item.id,
          date: item.createdAt || 'N/A',
          platform: item.platform || 'Unknown',
          product: item.name,
          sentiment: item.sentiment_label
            ? capitalize(item.sentiment_label)
            : "Pending",
          score: item.sentiment_value || 0,
          reviews: item.total_reviews || 0,
        }));

        setAnalyses(formatted);

        // ✅ put summary in separate state
        setSummary({
          Positive: data.summary.Positive,
          Neutral: data.summary.Neutral,
          Negative: data.summary.Negative
        });


        setAnalyses(formatted);
      } catch (error) {
        console.log("Error fetching data:", error);
      }
      setLoading(false);
    }

    fetchProducts();
  }, []);


  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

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

  const getSentimentClass = (sentiment) => sentiment.toLowerCase();

  return (


    <main className="history-main-content">
      <div className="history-container">

        <div className="history-header-section">
          <div>
            <h1 className="history-page-title">Analysis History</h1>
            <p className="history-page-subtitle">View and manage all your sentiment analysis reports</p>
          </div>
        </div>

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

        <div className="history-table-container">
          {loading ? (
            <p style={{ textAlign: "center" }}>Loading data...</p>
          ) : (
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
                        {analysis.date
                          ? new Date(analysis.date).toISOString().split("T")[0]
                          : "No date"}

                      </td>

                      <td>
                        <div className="platform-badge-history" style={{ 
                          padding: '0.5rem', 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          background: 'transparent'
                        }}>
                          <img 
                            src={{
                              'Lazada': '/Lazada.png',
                              'Shopee': '/shopee.png',
                              'Amazon': '/Amazon.png',
                              'Yelp': '/Yelp.png'
                            }[analysis.platform] || ''}
                            alt={analysis.platform}
                            style={{ 
                                width: '60px', 
                                height: 'auto', 
                                maxHeight: '40px',
                                objectFit: 'contain' 
                            }}
                            onError={(e) => { 
                                // Fallback to original text design if image fails to load
                                e.target.style.display = 'none'; 
                                e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div style={{ display: 'none', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                              <span className="platform-icon-badge">
                                {analysis.platform.charAt(0)}
                              </span>
                              <span style={{ fontSize: '10px', fontWeight: 'bold' }}>{analysis.platform.toUpperCase()}</span>
                          </div>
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
          )}
        </div>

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
            <div className="summary-value">{summary.Positive.toLocaleString()}</div>
          </div>
          <div className="summary-card neutral">
            <div className="summary-label">Neutral</div>
            <div className="summary-value">{summary.Neutral.toLocaleString()}</div>
          </div>
          <div className="summary-card negative">
            <div className="summary-label">Negative</div>
            <div className="summary-value">{summary.Negative.toLocaleString()}</div>
          </div>

        </div>

      </div>
    </main>

  );
}
