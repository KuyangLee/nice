import React, { useState, useEffect } from "react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";
import {
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Minus,
  Star,
  Calendar,
  Globe,
  RefreshCw
} from "lucide-react";
import './ReviewsPage.css';

function ReviewsPage() {
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [filteredReviews, setFilteredReviews] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSentiment, setFilterSentiment] = useState('all');
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [overallSentiment, setOverallSentiment] = useState({
    total_reviews: 0,
    counts: { Positive: 0, Neutral: 0, Negative: 0 }
  });

  useEffect(() => {
    fetchReviews();
    fetchOverallSentiment();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, filterSentiment, filterPlatform, sortBy, reviews]);

  const fetchOverallSentiment = async () => {
  try {
    const response = await fetch("http://localhost:8000/overall_sentiment"); // full URL
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log("Overall Sentiment:", data); // para macheck sa console
    setOverallSentiment(data);
  } catch (error) {
    console.error("Error fetching overall sentiment:", error);
  }
};


  const fetchReviews = async () => {
    try {
      setLoading(true);
      const productsRef = collection(db, "products");
      const productsSnapshot = await getDocs(productsRef);

      const reviewsData = [];
      productsSnapshot.forEach((doc) => {
        const product = doc.data();
        const numReviews = Math.min(product.numberOfReviews || 5, 10);

        for (let i = 0; i < numReviews; i++) {
          const sentiment = product.starRating >= 4 ? 'positive'
            : product.starRating <= 2 ? 'negative'
            : 'neutral';

          reviewsData.push({
            id: `${doc.id}-${i}`,
            productId: doc.id,
            productName: product.name,
            platform: product.platform,
            sentiment: sentiment,
            confidence: (Math.random() * (0.99 - 0.70) + 0.70).toFixed(2),
            rating: product.starRating + (Math.random() * 0.5 - 0.25),
            reviewText: generateMockReview(sentiment, product.name),
            date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
            reviewer: generateRandomName()
          });
        }
      });

      reviewsData.sort((a, b) => new Date(b.date) - new Date(a.date));
      setReviews(reviewsData);

    } catch (error) {
      console.error("Error fetching reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateMockReview = (sentiment, productName) => {
    const positiveReviews = [
      `Excellent ${productName}! Highly recommend it.`,
      `Very satisfied with the quality. Worth every penny!`,
      `Amazing product! Exceeded my expectations.`,
      `Great value for money. Will buy again!`,
      `Perfect! Exactly what I was looking for.`
    ];

    const negativeReviews = [
      `Disappointed with the ${productName}. Not as described.`,
      `Poor quality. Would not recommend.`,
      `Waste of money. Very disappointed.`,
      `Not worth it. Quality is terrible.`,
      `Regret buying this. Don't waste your time.`
    ];

    const neutralReviews = [
      `It's okay. Nothing special about ${productName}.`,
      `Average product. Does the job.`,
      `Decent, but could be better.`,
      `Not bad, but not great either.`,
      `Acceptable quality for the price.`
    ];

    const reviews = sentiment === 'positive' ? positiveReviews
      : sentiment === 'negative' ? negativeReviews
      : neutralReviews;

    return reviews[Math.floor(Math.random() * reviews.length)];
  };

  const generateRandomName = () => {
    const names = ['John D.', 'Sarah M.', 'Mike W.', 'Emily R.', 'David L.', 'Lisa K.', 'Tom H.', 'Anna P.', 'Chris B.', 'Jessica F.'];
    return names[Math.floor(Math.random() * names.length)];
  };

  const applyFilters = () => {
    let filtered = [...reviews];

    if (searchQuery) {
      filtered = filtered.filter(review =>
        review.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        review.reviewText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        review.reviewer.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterSentiment !== 'all') {
      filtered = filtered.filter(review => review.sentiment === filterSentiment);
    }

    if (filterPlatform !== 'all') {
      filtered = filtered.filter(review => review.platform === filterPlatform);
    }

    switch (sortBy) {
      case 'date':
        filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
        break;
      case 'confidence':
        filtered.sort((a, b) => b.confidence - a.confidence);
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }

    setFilteredReviews(filtered);
  };

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return <TrendingUp className="sentiment-icon positive" />;
      case 'negative':
        return <TrendingDown className="sentiment-icon negative" />;
      default:
        return <Minus className="sentiment-icon neutral" />;
    }
  };

  const getSentimentClass = (sentiment) => {
    return `sentiment-${sentiment}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);

    for (let i = 0; i < 5; i++) {
      stars.push(
        <Star
          key={i}
          className={`star ${i < fullStars ? 'filled' : 'empty'}`}
        />
      );
    }
    return stars;
  };

  const handleRefresh = async () => {
    await fetchReviews();
    await fetchOverallSentiment();
  };

  if (loading) {
    return (
      <div className="reviews-loading">
        <div className="spinner-large"></div>
        <p>Loading reviews...</p>
      </div>
    );
  }

  return (
    <div className="reviews-page">
      <div className="page-header">
        <h1 className="page-title">Reviews Management</h1>
        <p className="page-description">View and moderate scraped reviews with sentiment analysis</p>
      </div>

      {/* Filters and Search */}
      <div className="filters-container">
        <div className="search-container">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Search reviews, products, or reviewers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls">
          <select
            value={filterSentiment}
            onChange={(e) => setFilterSentiment(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Sentiments</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>

          <select
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Platforms</option>
            <option value="Amazon">Amazon</option>
            <option value="Yelp">Yelp</option>
            <option value="Steam">Steam</option>
            <option value="Shopee">Shopee</option>
            <option value="Lazada">Lazada</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="date">Sort by Date</option>
            <option value="confidence">Sort by Confidence</option>
            <option value="rating">Sort by Rating</option>
          </select>

          <button className="refresh-btn" onClick={handleRefresh} title="Refresh">
            <RefreshCw className="refresh-icon" />
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="reviews-stats">
        <div className="stat-item">
          <span className="stat-label">Total Reviews</span>
          <span className="stat-value">{overallSentiment.total_reviews}</span>
        </div>
        <div className="stat-item positive">
          <span className="stat-label">Positive</span>
          <span className="stat-value">{overallSentiment.counts.Positive}</span>
        </div>
        <div className="stat-item negative">
          <span className="stat-label">Negative</span>
          <span className="stat-value">{overallSentiment.counts.Negative}</span>
        </div>
        <div className="stat-item neutral">
          <span className="stat-label">Neutral</span>
          <span className="stat-value">{overallSentiment.counts.Neutral}</span>
        </div>
      </div>

      {/* Reviews List */}
      <div className="reviews-list">
        {filteredReviews.length === 0 ? (
          <div className="no-reviews">
            <p>No reviews found</p>
            <span>Try adjusting your filters</span>
          </div>
        ) : (
          filteredReviews.map((review) => (
            <div key={review.id} className={`review-card ${getSentimentClass(review.sentiment)}`}>
              <div className="review-header">
                <div className="review-meta">
                  <span className="reviewer-name">{review.reviewer}</span>
                  <div className="review-rating">
                    {renderStars(review.rating)}
                    <span className="rating-value">{review.rating.toFixed(1)}</span>
                  </div>
                </div>
                <div className="review-tags">
                  <span className="platform-tag">
                    <Globe className="tag-icon" />
                    {review.platform}
                  </span>
                  <span className={`sentiment-badge ${getSentimentClass(review.sentiment)}`}>
                    {getSentimentIcon(review.sentiment)}
                    {review.sentiment}
                  </span>
                </div>
              </div>

              <div className="review-body">
                <h3 className="product-name">{review.productName}</h3>
                <p className="review-text">{review.reviewText}</p>
              </div>

              <div className="review-footer">
                <div className="confidence-score">
                  <span className="confidence-label">Confidence:</span>
                  <div className="confidence-bar">
                    <div 
                      className="confidence-fill" 
                      style={{ width: `${review.confidence * 100}%` }}
                    ></div>
                  </div>
                  <span className="confidence-value">{(review.confidence * 100).toFixed(0)}%</span>
                </div>
                <div className="review-date">
                  <Calendar className="date-icon" />
                  {formatDate(review.date)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ReviewsPage;
