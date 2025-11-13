import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, User } from 'lucide-react';
import './CompareResultsPage.css';

function CompareResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sentimentData, setSentimentData] = useState({});
  const [aspectData, setAspectData] = useState({});
  
  // Review Explorer States
  const [productReviews, setProductReviews] = useState({});
  const [loadingReviews, setLoadingReviews] = useState({});
  const [reviewFilters, setReviewFilters] = useState({});

  useEffect(() => {
    const selectedProducts = location.state?.selectedProducts || [];

    if (selectedProducts.length < 2) {
      navigate('/app/compare');
      return;
    }

    setProducts(selectedProducts);
    fetchSentimentData(selectedProducts);
    fetchAspectData(selectedProducts);
    
    // Initialize review filters for each product
    const initialFilters = {};
    selectedProducts.forEach(product => {
      initialFilters[product.name] = 'all';
    });
    setReviewFilters(initialFilters);
    
    // Fetch reviews for each product
    fetchReviewsForProducts(selectedProducts);
  }, [location.state, navigate]);

  const fetchReviewsForProducts = async (productsList, filterByProduct = {}) => {
    const reviewResults = { ...productReviews }; // Keep existing reviews
    const loadingStates = {};
    
    await Promise.all(
      productsList.map(async (product) => {
        loadingStates[product.name] = true;
        setLoadingReviews(prev => ({ ...prev, [product.name]: true }));
        
        try {
          // Get the filter for this specific product
          const filter = filterByProduct[product.name] || reviewFilters[product.name] || 'all';
          
          // Build query params - use same endpoint as ProductDetails
          const params = new URLSearchParams();
          params.append('name', product.name);
          
          // For 'all' filter, don't pass sentiment parameter to get all reviews
          if (filter !== 'all' && filter !== '1star') {
            params.append('sentiment', filter);
          }
          
          // Use the working aspect_reviews endpoint
          const response = await fetch(
            `http://localhost:8000/aspect_reviews?${params.toString()}`
          );
          const data = await response.json();
          
          if (data.reviews) {
            let filteredReviews = data.reviews;
            
            // For 1-star filter, filter on frontend
            if (filter === '1star') {
              filteredReviews = filteredReviews.filter(r => r.rating === 1);
            }
            
            // Remove duplicates
            const seen = new Set();
            const uniqueReviews = [];
            
            for (const review of filteredReviews) {
              const key = review.text.trim().toLowerCase();
              if (!seen.has(key)) {
                seen.add(key);
                uniqueReviews.push(review);
              }
            }
            
            // Limit to 10 for 'all', 5 for specific filters
            const limit = filter === 'all' ? 10 : 5;
            reviewResults[product.name] = uniqueReviews.slice(0, limit);
          } else {
            reviewResults[product.name] = [];
          }
        } catch (error) {
          console.error(`Error fetching reviews for ${product.name}:`, error);
          reviewResults[product.name] = [];
        } finally {
          loadingStates[product.name] = false;
          setLoadingReviews(prev => ({ ...prev, [product.name]: false }));
        }
      })
    );
    
    setProductReviews(reviewResults);
  };

  const fetchSentimentData = async (productsList) => {
    setLoading(true);
    const sentimentResults = {};

    try {
      await Promise.all(
        productsList.map(async (product) => {
          try {
            const response = await fetch(
              `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(
                product.name
              )}`
            );
            const data = await response.json();

            const total = data.total_reviews || 1;
            const counts = data.counts || { Positive: 0, Neutral: 0, Negative: 0 };

            sentimentResults[product.name] = {
              positive: (counts.Positive / total) * 100 || 0,
              neutral: (counts.Neutral / total) * 100 || 0,
              negative: (counts.Negative / total) * 100 || 0,
              productQuality: data.product_quality_rating || 0,
              sellerService: data.seller_service_rating || 0,
            };
          } catch (error) {
            console.error(`Error fetching sentiment for ${product.name}:`, error);

            sentimentResults[product.name] = {
              positive: 0,
              neutral: 0,
              negative: 0,
              productQuality: 0,
              sellerService: 0,
            };
          }
        })
      );

      setSentimentData(sentimentResults);
    } catch (error) {
      console.error('Error fetching sentiment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAspectData = async (productsList) => {
    const aspectResults = {};

    try {
      await Promise.all(
        productsList.map(async (product) => {
          try {
            const response = await fetch(
              `http://localhost:8000/aspect_sentiment_chart?name=${encodeURIComponent(
                product.name
              )}`
            );
            const data = await response.json();

            const aspectCounts = {};
            if (data.chartData && Array.isArray(data.chartData)) {
              data.chartData.forEach(aspect => {
                const total = (aspect.positive || 0) + (aspect.neutral || 0) + (aspect.negative || 0);
                aspectCounts[aspect.aspect] = total;
              });
            }

            aspectResults[product.name] = aspectCounts;
          } catch (error) {
            console.error(`Error fetching aspects for ${product.name}:`, error);
            aspectResults[product.name] = {};
          }
        })
      );

      setAspectData(aspectResults);
    } catch (error) {
      console.error('Error fetching aspect data:', error);
    }
  };

  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`star-icon ${i < Math.floor(rating) ? 'filled' : 'empty'}`}
      />
    ));
  };

  const getColorClass = (value) => {
    const v = Number(value || 0);
    if (v >= 4.5) return 'excellent';
    if (v >= 4.0) return 'good';
    if (v >= 3.5) return 'average';
    return 'poor';
  };

  const handleFilterChange = (productName, filter) => {
    setReviewFilters(prev => ({
      ...prev,
      [productName]: filter
    }));
    
    // Re-fetch reviews with the new filter for this specific product
    const product = products.find(p => p.name === productName);
    if (product) {
      fetchReviewsForProducts([product], { [productName]: filter });
    }
  };

  const getFilteredReviews = (productName) => {
    // Reviews are already filtered by the backend, just return them
    return productReviews[productName] || [];
  };

  if (loading) {
    return (
      <div className="loading-container-compare">
        <div className="spinner-large"></div>
        <p>Analyzing products...</p>
      </div>
    );
  }

  return (
    <div className="compare-results-container">
      <div className="compare-results-header">
        <button className="back-button" onClick={() => navigate('/app/compare')}>
          <ArrowLeft size={20} />
          Back to Selection
        </button>
        <h1 className="compare-results-title">Product Comparison</h1>
      </div>

      <div className="comparison-grid">
        {products.map((product, index) => {
          const sentiment = sentimentData[product.name] || {};
          const colors = ['blue', 'purple', 'green'];
          const color = colors[index % colors.length];

          return (
            <div key={product.name} className="comparison-card">
              <div className="product-image-container-purple">
                <img
                  src={product.image || 'https://via.placeholder.com/150'}
                  alt={product.name}
                  className="product-image-purple"
                />
              </div>

              <div className="product-details">
                <h3 className="product-name">{product.name}</h3>

                <p className="product-platform">
                  Sold on: <span className={color}>{product.platform}</span>
                </p>

                <div className="rating-row">
                  <div className="stars">{renderStars(product.starRating)}</div>
                  <span className="rating-text">
                    <strong>{Number(product.starRating || 0).toFixed(1)}</strong> (based on{' '}
                    {product.numberOfReviews?.toLocaleString() || 0} reviews)
                  </span>
                </div>

                <div className="quality-ratings">
                  <div className="quality-item">
                    <span className="quality-label">Product Quality Rating:</span>
                    <span
                      className={`quality-value ${getColorClass(sentiment.productQuality)}`}
                    >
                      {Number(sentiment.productQuality || 0).toFixed(1)} / 5.0
                    </span>
                  </div>

                  <div className="quality-item">
                    <span className="quality-label">Seller Service Rating:</span>
                    <span
                      className={`quality-value ${getColorClass(sentiment.sellerService)}`}
                    >
                      {Number(sentiment.sellerService || 0).toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sentiment-analysis-section">
        {products.map((product) => {
          const s = sentimentData[product.name] || {};
          const positive = Number(s.positive || 0);
          const neutral = Number(s.neutral || 0);
          const negative = Number(s.negative || 0);

          return (
            <div key={product.name} className="sentiment-card">
              <h3 className="sentiment-title">Overall Sentiment Analysis</h3>

              <div className="sentiment-bar">
                <div className="sentiment-segment positive" style={{ width: `${positive}%` }} />
                <div className="sentiment-segment neutral" style={{ width: `${neutral}%` }} />
                <div className="sentiment-segment negative" style={{ width: `${negative}%` }} />
              </div>

              <div className="sentiment-legend">
                <div className="legend-item">
                  <span className="legend-dot positive"></span>
                  <span>Positive: <strong>{positive.toFixed(0)}%</strong></span>
                </div>

                <div className="legend-item">
                  <span className="legend-dot neutral"></span>
                  <span>Neutral: <strong>{neutral.toFixed(0)}%</strong></span>
                </div>

                <div className="legend-item">
                  <span className="legend-dot negative"></span>
                  <span>Negative: <strong>{negative.toFixed(0)}%</strong></span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="key-topic-analysis-section">
        <h2 className="section-title">Key Topic Analysis</h2>
        <p className="section-subtitle">Frequency of topics mentioned in reviews.</p>

        <div className="topic-comparison-grid">
          {products.map((product, index) => {
            const aspects = aspectData[product.name] || {};
            const aspectEntries = Object.entries(aspects).sort((a, b) => b[1] - a[1]);
            const maxCount = aspectEntries.length > 0 ? aspectEntries[0][1] : 1;
            const colors = ['#4f46e5', '#9333ea', '#10b981'];
            const color = colors[index % colors.length];

            return (
              <div key={product.name} className="topic-card">
                <h3 className="topic-card-title">{product.name}</h3>

                {aspectEntries.length === 0 ? (
                  <p className="no-topics">No topic data available</p>
                ) : (
                  <div className="topic-bars">
                    {aspectEntries.map(([aspect, count]) => {
                      const percentage = (count / maxCount) * 100;

                      return (
                        <div key={aspect} className="topic-row">
                          <span className="topic-label">{aspect}</span>
                          <div className="topic-bar-container">
                            <div
                              className="topic-bar-fill"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: color,
                              }}
                            />
                          </div>
                          <span className="topic-count">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Review Explorer Section */}
      <div className="review-explorer-section">
        <h2 className="section-title">Review Explorer</h2>
        <p className="section-subtitle">Detailed customer reviews for each product</p>

        <div className="review-explorer-grid">
          {products.map((product, index) => {
            const filteredReviews = getFilteredReviews(product.name);
            const currentFilter = reviewFilters[product.name] || 'all';
            const colors = ['blue', 'purple', 'green'];
            const colorClass = colors[index % colors.length];

            return (
              <div key={product.name} className={`review-explorer-card ${colorClass}-theme`}>
                <h3 className="review-explorer-title">{product.name}</h3>

                {/* Filter Buttons */}
                <div className="review-filter-buttons">
                  <button
                    className={`filter-btn ${currentFilter === 'all' ? 'active' : ''}`}
                    onClick={() => handleFilterChange(product.name, 'all')}
                  >
                    All Reviews
                  </button>
                  <button
                    className={`filter-btn ${currentFilter === 'positive' ? 'active' : ''}`}
                    onClick={() => handleFilterChange(product.name, 'positive')}
                  >
                    Positive
                  </button>
                  <button
                    className={`filter-btn ${currentFilter === 'negative' ? 'active' : ''}`}
                    onClick={() => handleFilterChange(product.name, 'negative')}
                  >
                    Negative
                  </button>
                  <button
                    className={`filter-btn ${currentFilter === '1star' ? 'active' : ''}`}
                    onClick={() => handleFilterChange(product.name, '1star')}
                  >
                    ★ 1 Star
                  </button>
                </div>

                {/* Reviews List */}
                <div className="reviews-list">
                  {loadingReviews[product.name] ? (
                    <div className="reviews-loading">
                      <div className="spinner-small"></div>
                      <p>Loading reviews...</p>
                    </div>
                  ) : filteredReviews.length === 0 ? (
                    <p className="no-reviews">No reviews found with the selected filter.</p>
                  ) : (
                    filteredReviews.map((review, idx) => (
                      <div key={idx} className="review-item">
                        <div className="review-header">
                          <div className="stars-display">
                            {renderStars(review.rating)}
                          </div>
                          <span className="reviewer-name">{review.user || 'Anonymous'}</span>
                        </div>
                        <p className="review-text">"{review.text}"</p>
                        {review.overall_sentiment && (
                          <span className={`sentiment-badge ${review.overall_sentiment.toLowerCase()}`}>
                            {review.overall_sentiment}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CompareResultsPage;