import React, { useState, useEffect } from "react";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid
} from "recharts";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Star,
  Eye,
  MessageSquare,
  X,
  ThumbsUp,
  ThumbsDown,
  Minus,
  User,
  Settings,
} from "lucide-react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";
import "./UserProductsView.css";
import "./UserHomepage.css";

function UserProductsView() {
  const navigate = useNavigate();

  // State for product list
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters and search
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");

  // Modal & selected product
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [activeReviewTab, setActiveReviewTab] = useState("all");

  // Sentiment data from backend
  const [sentimentData, setSentimentData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loadingSentiment, setLoadingSentiment] = useState(false);
  const [sentimentError, setSentimentError] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  // Fetch products from Firestore
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "products"));
      const productsData = [];
      querySnapshot.forEach((doc) => {
        productsData.push({ id: doc.id, ...doc.data() });
      });
      setProducts(productsData);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const categories = ["All", ...new Set(products.map((p) => p.category).filter(Boolean))];

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = filterPlatform === "All" || product.platform === filterPlatform;
    const matchesCategory = filterCategory === "All" || product.category === filterCategory;
    return matchesSearch && matchesPlatform && matchesCategory;
  });

  // Open modal and fetch sentiment data
  const handleViewDetails = async (product) => {
    setSelectedProduct(product);
    setShowDetailsModal(true);
    setActiveReviewTab("all");
    setSentimentData([]);
    setTrendData([]);
    setSentimentError(null);
    setLoadingSentiment(true);

    try {
      // Fetch sentiment summary
      const res = await fetch(
        `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(product.name)}`
      );
      const data = await res.json();

      if (data.error) {
        setSentimentError(data.error);
        return;
      }

      const total = data.total_reviews || 1;

      const formattedData = [
        { name: "Positive", value: data.counts.Positive, percent: ((data.counts.Positive / total) * 100).toFixed(1), color: "#2E7D32" },
        { name: "Neutral", value: data.counts.Neutral, percent: ((data.counts.Neutral / total) * 100).toFixed(1), color: "#FDD835" },
        { name: "Negative", value: data.counts.Negative, percent: ((data.counts.Negative / total) * 100).toFixed(1), color: "#E53935" },
      ];

      setSentimentData(formattedData);

      // Fetch sentiment trend
      const trendRes = await fetch(
        `http://localhost:8000/sentiment_trend?name=${encodeURIComponent(product.name)}`
      );
      const trendJson = await trendRes.json();
      setTrendData(trendJson);
    } catch (err) {
      console.error("Fetch Error:", err);
      setSentimentError("⚠️ Failed to fetch sentiment data. Please try again later.");
    } finally {
      setLoadingSentiment(false);
    }
  };

  const closeDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedProduct(null);
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    for (let i = 0; i < 5; i++) {
      stars.push(<Star key={i} className={`star-icon ${i < fullStars ? "filled" : "empty"}`} />);
    }
    return stars;
  };

  // Compute review counts based on sentiment data
  const reviewCounts = {
    positive: sentimentData.find(d => d.name === "Positive")?.value || 0,
    neutral: sentimentData.find(d => d.name === "Neutral")?.value || 0,
    negative: sentimentData.find(d => d.name === "Negative")?.value || 0,
  };
  reviewCounts.all = reviewCounts.positive + reviewCounts.neutral + reviewCounts.negative;

  const getReviewsByTab = (tab) => {
    const reviews = [];
    const sampleTexts = {
      positive: ["Excellent product!", "Superb quality!", "Highly recommended!", "Worth every penny!", "Good quality!"],
      neutral: ["It’s okay.", "Average experience.", "Nothing special.", "Could be better.", "Neutral feedback."],
      negative: ["Bad experience.", "Poor quality.", "Not worth it.", "Very disappointed.", "Terrible product!"]
    };

    const addFakeReviews = (type, count) => {
      for (let i = 1; i <= Math.min(count, 10); i++) {
        reviews.push({
          id: `${type}-${i}`,
          reviewer: `User ${i}`,
          date: "2025-01-01",
          rating: type === "positive" ? 5 : type === "neutral" ? 3 : 1,
          text: sampleTexts[type][i % sampleTexts[type].length],
          verified: true,
          type,
        });
      }
    };

    if (tab === "all") {
      addFakeReviews("positive", reviewCounts.positive);
      addFakeReviews("neutral", reviewCounts.neutral);
      addFakeReviews("negative", reviewCounts.negative);
    } else {
      addFakeReviews(tab, reviewCounts[tab] || 0);
    }
    return reviews;
  };

  if (loading) {
    return (
      <div className="user-homepage-purple">
        <header className="top-nav-purple">
          <div className="nav-left">
            <div className="logo-section-purple">
              <MessageSquare className="logo-icon-purple" />
              <span className="logo-text-purple">SENTIVIEW</span>
            </div>
          </div>
        </header>
        <div className="loading-container-purple">
          <div className="spinner-large"></div>
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-homepage-purple">
      {/* Header */}
      <header className="top-nav-purple">
        <div className="nav-left">
          <div className="logo-section-purple">
            <MessageSquare className="logo-icon-purple" />
            <span className="logo-text-purple">SENTIVIEW</span>
          </div>
        </div>
        <nav className="nav-tabs-purple">
          <button className={`nav-tab`} onClick={() => navigate("/user-home")}>Dashboard</button>
          <button className={`nav-tab active`}>Browse Product</button>
          <button className={`nav-tab`} onClick={() => navigate("/upload-data")}>Upload Data</button>
          <button className={`nav-tab`} onClick={() => navigate("/analysis-history")}>Analysis History</button>
        </nav>
        <div className="nav-right">
          <button className="settings-btn-purple"><Settings className="settings-icon" />Settings</button>
          <button className="profile-btn-purple"><User className="profile-icon" /></button>
        </div>
      </header>

      {/* Filters */}
      <div className="filters-section-purple">
        <div className="search-bar-purple">
          <Search className="search-icon-purple" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input-purple"
          />
        </div>
        <div className="filter-group-purple">
          <Filter className="filter-icon-purple" />
          <select value={filterPlatform} onChange={(e) => setFilterPlatform(e.target.value)} className="filter-select-purple">
            <option value="All">All Platforms</option>
            <option value="Amazon">Amazon</option>
            <option value="Yelp">Yelp</option>
            <option value="Steam">Steam</option>
            <option value="Shopee">Shopee</option>
            <option value="Lazada">Lazada</option>
          </select>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="filter-select-purple">
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat === "All" ? "All Categories" : cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Product Grid */}
      <div className="products-grid-purple">
        {filteredProducts.length === 0 ? (
          <div className="no-products-purple"><p>No products found</p></div>
        ) : (
          filteredProducts.map((product) => (
            <div key={product.id} className="product-card-purple" onClick={() => handleViewDetails(product)}>
              <div className="product-image-container-purple">
                <img src={product.image || "https://via.placeholder.com/150"} alt={product.name} className="product-image-purple" />
                <div className="product-platform-badge-purple">{product.platform}</div>
              </div>
              <div className="product-info-purple">
                <h3 className="product-name-purple">{product.name}</h3>
                <p className="product-description-purple">{product.description}</p>
                <div className="product-rating-purple">
                  <div className="stars-container-purple">{renderStars(product.starRating)}</div>
                  <span className="rating-text-purple">{product.starRating}</span>
                </div>
                <div className="product-footer-purple">
                  <span className="review-count-purple">{product.numberOfReviews?.toLocaleString() || 0} reviews</span>
                  <button className="view-details-btn-purple" onClick={(e) => { e.stopPropagation(); handleViewDetails(product); }}>
                    <Eye className="btn-icon-purple" />View Details 
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Product Modal */}
      {showDetailsModal && selectedProduct && (
        <div className="modal-overlay-products" onClick={closeDetailsModal}>
          <div className="details-modal-purple" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-btn-purple" onClick={closeDetailsModal}><X /></button>
            <div className="modal-content-products">

              {/* Product Info */}
              <div className="product-details-section">
                <div className="modal-image-section-purple">
                  <img src={selectedProduct.image || "https://via.placeholder.com/400"} alt={selectedProduct.name} className="modal-product-image-purple" />
                </div>
                <div className="modal-info-section-purple">
                  <div className="modal-badges-purple">
                    <span className="modal-platform-badge-purple">{selectedProduct.platform}</span>
                    {selectedProduct.category && <span className="modal-category-badge-purple">{selectedProduct.category}</span>}
                  </div>
                  <h2 className="modal-product-name-purple">{selectedProduct.name}</h2>
                  <div className="modal-rating-purple">
                    <div className="stars-container-purple large">{renderStars(selectedProduct.starRating)}</div>
                    <span className="rating-number-purple">{selectedProduct.starRating} out of 5</span>
                  </div>
                  <div className="modal-description-purple">
                    <h3>About this product</h3>
                    <p>{selectedProduct.description || "No description available."}</p>
                  </div>
                </div>
              </div>

              {/* Reviews Section */}
              <div className="reviews-section-purple">
                <h3 className="reviews-title-purple">Customer Reviews</h3>
                <div className="review-tabs-purple">
                  {["all", "positive", "neutral", "negative"].map(tab => (
                    <button
                      key={tab}
                      className={`review-tab-purple ${tab} ${activeReviewTab === tab ? "active" : ""}`}
                      onClick={() => setActiveReviewTab(tab)}
                    >
                      {tab === "positive" && <ThumbsUp className="tab-icon-purple" />}
                      {tab === "neutral" && <Minus className="tab-icon-purple" />}
                      {tab === "negative" && <ThumbsDown className="tab-icon-purple" />}
                      {tab.charAt(0).toUpperCase() + tab.slice(1)} ({reviewCounts[tab]})
                    </button>
                  ))}
                </div>

                <div className="reviews-list-purple">
                  {getReviewsByTab(activeReviewTab).slice(0, 10).map((review) => (
                    <div key={review.id} className="review-item-purple">
                      <div className="review-header-purple">
                        <div className="reviewer-info-purple">
                          <div className="reviewer-avatar-purple"><User /></div>
                          <div>
                            <div className="reviewer-name-purple">
                              {review.reviewer}
                              {review.verified && <span className="verified-badge-purple">Verified Purchase</span>}
                            </div>
                            <div className="review-date-purple">{review.date}</div>
                          </div>
                        </div>
                        <div className="review-rating-purple">{renderStars(review.rating)}</div>
                      </div>
                      <p className="review-text-purple">{review.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sentiment Summary Pie Chart */}
              <div className="sentiment-chart-container">
                <h4 className="sentiment-chart-title">General Sentiment Summary</h4>
                {loadingSentiment ? (
                  <p>⏳ Analyzing product sentiment...</p>
                ) : sentimentError ? (
                  <p>{sentimentError}</p>
                ) : sentimentData.length === 0 ? (
                  <p>⚠️ No sentiment data available.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={sentimentData}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={80}
                        outerRadius={120}
                        startAngle={90}
                        endAngle={450}
                        label={({ name, value }) => `${name} - ${value} Reviews`}
                      >
                        {sentimentData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [`${value} Reviews`, name]} />
                      <Legend
                        layout="vertical"
                        align="right"
                        verticalAlign="middle"
                        formatter={(value) => {
                          const item = sentimentData.find((d) => d.name === value);
                          return `${value} - ${item.percent}%`;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Sentiment Trend Line Chart */}
              <div className="sentiment-trend-container">
                <h4 className="sentiment-chart-title">Customer Sentiment Trend Overtime</h4>
                {trendData.length === 0 ? (
                  <p>⚠️ No trend data available.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="positive" stroke="#2E7D32" name="Positive" strokeWidth={2} dot={{ r: 5 }} />
                      <Line type="monotone" dataKey="neutral" stroke="#FDD835" name="Neutral" strokeWidth={2} dot={{ r: 5 }} />
                      <Line type="monotone" dataKey="negative" stroke="#E53935" name="Negative" strokeWidth={2} dot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProductsView;
