import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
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


function UserProductsView() {
  const navigate = useNavigate();

  // State: products, filters, sentiment
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");

  // Modal and selected product
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [activeReviewTab, setActiveReviewTab] = useState("all");

  // Sentiment Data
  const [sentimentData, setSentimentData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loadingSentiment, setLoadingSentiment] = useState(false);
  const [sentimentError, setSentimentError] = useState(null);

  /** ─── 🔹 Fetch products from Firestore ───────────────────────────── */
  const fetchProducts = useCallback(async () => {
  setLoadingProducts(true);
  try {
    const querySnapshot = await getDocs(collection(db, "products"));
    const productsList = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // ✅ Fetch sentiment per product to get total_reviews
    const updated = await Promise.all(
      productsList.map(async (product) => {
        try {
          const res = await fetch(
            `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(product.id)}`
          );
          const json = await res.json();
          return { ...product, numberOfReviews: json.total_reviews || 0 };
        } catch {
          return { ...product, numberOfReviews: 0 };
        }
      })
    );

    setProducts(updated);
  } catch (error) {
    console.error("Error fetching products:", error);
  } finally {
    setLoadingProducts(false);
  }
}, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);


  
  /** ─── 🔹 Filtered products based on search/filter ────────────────── */
  const filteredProducts = useMemo(() => {
    console.log("Product Render:", products.name, products.numberOfReviews);
    return products.filter((product) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        product.name?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);
      const matchesPlatform =
        filterPlatform === "All" || product.platform === filterPlatform;
      const matchesCategory =
        filterCategory === "All" || (product.category && product.category.split(',').map(c => c.trim()).includes(filterCategory));
      return matchesSearch && matchesPlatform && matchesCategory;
    });
  }, [products, searchQuery, filterPlatform, filterCategory]);

  const categories = useMemo(
    () => ["All", ...new Set(products.flatMap((p) => (p.category ? p.category.split(',').map(c => c.trim()) : [])).filter(Boolean))],
    [products]
  );

  const platforms = useMemo(
    () => ["All", ...new Set(products.map((p) => p.platform).filter(Boolean))],
    [products]
  );

  /** ─── 🔹 Fetch Sentiment Data ────────────────────────────────────── */
  const handleViewDetails = async (product) => {
    setSelectedProduct(product);
    setShowDetailsModal(true);
    setActiveReviewTab("all");
    setSentimentError(null);
    setLoadingSentiment(true);
    setSentimentData([]);
    setTrendData([]);
    


    try {
      // Fetch sentiment summary
      const sentimentRes = await fetch(
        `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(product.id)}`
      );
      const sentimentJson = await sentimentRes.json();

      if (sentimentJson.error) {
        setSentimentError(sentimentJson.error);
        return;
      }

      const total = sentimentJson.total_reviews || 1;
      const formatted = [
        {
          name: "Positive",
          value: sentimentJson.counts.Positive,
          percent: ((sentimentJson.counts.Positive / total) * 100).toFixed(1),
          color: "#2E7D32",
        },
        {
          name: "Neutral",
          value: sentimentJson.counts.Neutral,
          percent: ((sentimentJson.counts.Neutral / total) * 100).toFixed(1),
          color: "#FDD835",
        },
        {
          name: "Negative",
          value: sentimentJson.counts.Negative,
          percent: ((sentimentJson.counts.Negative / total) * 100).toFixed(1),
          color: "#E53935",
        },
      ];
      setSentimentData(formatted);
// Update the product's review count in the products state
setProducts((prev) =>
  prev.map((p) =>
    p.id === product.id
      ? { ...p, numberOfReviews: sentimentJson.total_reviews }
      : p
  )
);

      // Fetch trend
      const trendRes = await fetch(
        `http://localhost:8000/sentiment_trend?name=${encodeURIComponent(product.id)}`
      );
      const trendJson = await trendRes.json();
      setTrendData(trendJson);
    } catch (err) {
      console.error(err);
      setSentimentError("⚠️ Failed to fetch sentiment data. Try again later.");
    } finally {
      setLoadingSentiment(false);
    }
  };

  const closeModal = () => {
    setShowDetailsModal(false);
    setSelectedProduct(null);
  };

  /** ─── 🔹 Helpers ────────────────────────────────────────────────── */
  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={`star-icon ${i < Math.floor(rating) ? "filled" : "empty"}`} />
    ));
  };

  const reviewCounts = useMemo(() => {
    const get = (name) => sentimentData.find((d) => d.name === name)?.value || 0;
    return {
      positive: get("Positive"),
      neutral: get("Neutral"),
      negative: get("Negative"),
      all: get("Positive") + get("Neutral") + get("Negative"),
    };
  }, [sentimentData]);

  const getReviewsByTab = useCallback(
    (tab) => {
      const sampleTexts = {
        positive: ["Excellent product!", "Superb quality!", "Highly recommended!", "Worth every penny!", "Good quality!"],
        neutral: ["It’s okay.", "Average experience.", "Nothing special.", "Could be better.", "Neutral feedback."],
        negative: ["Bad experience.", "Poor quality.", "Not worth it.", "Very disappointed.", "Terrible product!"],
      };
      const reviews = [];
      const add = (type, count) => {
        for (let i = 0; i < Math.min(count, 10); i++) {
          reviews.push({
            id: `${type}-${i}`,
            reviewer: `User ${i + 1}`,
            date: "2025-01-01",
            rating: type === "positive" ? 5 : type === "neutral" ? 3 : 1,
            text: sampleTexts[type][i % sampleTexts[type].length],
            verified: true,
            type,
          });
        }
      };
      if (tab === "all") {
        add("positive", reviewCounts.positive);
        add("neutral", reviewCounts.neutral);
        add("negative", reviewCounts.negative);
      } else add(tab, reviewCounts[tab] || 0);
      return reviews;
    },
    [reviewCounts]
  );

  /** ─── 🔹 Loading State ───────────────────────────────────────────── */
  if (loadingProducts) {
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

  /** ─── 🔹 Main UI ─────────────────────────────────────────────────── */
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
          <button onClick={() => navigate("/user-home")} className="nav-tab">
            Dashboard
          </button>
          <button className="nav-tab active">Browse Product</button>
          <button onClick={() => navigate("/upload-data")} className="nav-tab">
            Upload Data
          </button>
          <button onClick={() => navigate("/analysis-history")} className="nav-tab">
            Analysis History
          </button>
        </nav>
        <div className="nav-right">
          <button className="settings-btn-purple">
            <Settings className="settings-icon" /> Settings
          </button>
          <button className="profile-btn-purple">
            <User className="profile-icon" />
          </button>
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
          <select
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            className="filter-select-purple"
          >
            <option value="All">All Platforms</option>
            {platforms.filter(p => p !== 'All').map((plat) => (
              <option key={plat} value={plat}>{plat}</option>
            ))}
          </select>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select-purple"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      <div className="products-grid-purple">
        {filteredProducts.length === 0 ? (
          <div className="no-products-purple">
            <p>No products found</p>
          </div>
        ) : (
          filteredProducts.map((product) => (
            

            <div
              key={product.id}
              className="product-card-purple"
              onClick={() => handleViewDetails(product)}
            >
              <div className="product-image-container-purple">
                <img
                  src={product.image || "https://via.placeholder.com/150"}
                  alt={product.name}
                  className="product-image-purple"
                />
                <div className="product-platform-badge-purple">{product.platform}</div>
                
              </div>
              <div className="product-info-purple">
                <h3>{product.name}</h3>
                {product.category && (
  <span className="modal-category-badge-purple">
    {product.category}
  </span>
)}

                <p>{product.description}</p>
                <div className="product-rating-purple">
                  <div className="stars-container-purple">{renderStars(product.Rating)}</div>
                  <span className="rating-text-purple">{product.Rating}</span>
                </div>
                <div className="product-footer-purple">
                  <span className="review-count-purple">
                    {(product.numberOfReviews || 0).toLocaleString()} reviews

                  </span>
                  <button
                    className="view-details-btn-purple"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewDetails(product);
                    }}
                  >
                    <Eye className="btn-icon-purple" /> View Details
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedProduct && (
        <div className="modal-overlay-products" onClick={closeModal}>
          <div className="details-modal-purple" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-btn-purple" onClick={closeModal}>
              <X />
            </button>

            <div className="modal-content-products">
              {/* Product Info */}
              <div className="product-details-section">
                <div className="modal-image-section-purple">
                  <img
                    src={selectedProduct.image || "https://via.placeholder.com/400"}
                    alt={selectedProduct.name}
                    className="modal-product-image-purple"
                  />
                </div>
                <div className="modal-info-section-purple">
                  <div className="modal-badges-purple">
                    <span className="modal-platform-badge-purple">{selectedProduct.platform}</span>
                    {selectedProduct.category && (
                      <span className="modal-category-badge-purple">
                        {selectedProduct.category}
                      </span>
                    )}
                  </div>
                  <h2>{selectedProduct.name}</h2>
                  <div className="modal-rating-purple">
                    <div className="stars-container-purple large">
                      {renderStars(selectedProduct.starRating)}
                    </div>
                    <span>{selectedProduct.starRating} out of 5</span>
                  </div>
                  <p>{selectedProduct.description || "No description available."}</p>
                </div>
              </div>

              {/* Reviews Section */}
              <div className="reviews-section-purple">
                <h3>Customer Reviews</h3>
                <div className="review-tabs-purple">
                  {["all", "positive", "neutral", "negative"].map((tab) => (
                    <button
                      key={tab}
                      className={`review-tab-purple ${tab} ${activeReviewTab === tab ? "active" : ""}`}
                      onClick={() => setActiveReviewTab(tab)}
                    >
                      {tab === "positive" && <ThumbsUp />}
                      {tab === "neutral" && <Minus />}
                      {tab === "negative" && <ThumbsDown />}
                      {tab.charAt(0).toUpperCase() + tab.slice(1)} ({reviewCounts[tab]})
                    </button>
                  ))}
                </div>

                <div className="reviews-list-purple">
                  {getReviewsByTab(activeReviewTab).map((review) => (
                    <div key={review.id} className="review-item-purple">
                      <div className="review-header-purple">
                        <div className="reviewer-info-purple">
                          <div className="reviewer-avatar-purple">
                            <User />
                          </div>
                          <div>
                            <div className="reviewer-name-purple">
                              {review.reviewer}
                              {review.verified && (
                                <span className="verified-badge-purple">
                                  Verified Purchase
                                </span>
                              )}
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

              {/* Sentiment Charts */}
              <div className="sentiment-chart-container">
                <h4>General Sentiment Summary</h4>
                {loadingSentiment ? (
                  <p>⏳ Analyzing sentiment...</p>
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
                        label={({ name, value }) => `${name} - ${value}`}
                      >
                        {sentimentData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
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

              <div className="sentiment-trend-container">
                <h4>Customer Sentiment Trend Over Time</h4>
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
                      <Line dataKey="positive" stroke="#2E7D32" name="Positive" strokeWidth={2} />
                      <Line dataKey="neutral" stroke="#FDD835" name="Neutral" strokeWidth={2} />
                      <Line dataKey="negative" stroke="#E53935" name="Negative" strokeWidth={2} />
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
