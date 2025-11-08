import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  Minus,
  User,
  ChevronLeft, // For the back button
} from "lucide-react";
import { db } from "../../firebase"; // Adjust path as needed
import { doc, getDoc } from "firebase/firestore";

// Import the new CSS file we will create in Step 4
import "./ProductDetails.css";
// We can also import the Dashboard.css if it has shared styles
import "./Dashboard.css";

function ProductDetails() {
  const { productId } = useParams(); // Get the 'productId' from the URL
  const navigate = useNavigate(); // Hook to navigate back

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeReviewTab, setActiveReviewTab] = useState("all");

  // Sentiment Data
  const [sentimentData, setSentimentData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loadingSentiment, setLoadingSentiment] = useState(true);
  const [sentimentError, setSentimentError] = useState(null);

  /** ─── 🔹 Fetch Product & Sentiment Data ────────────────────────── */
  useEffect(() => {
    if (!productId) return;

    const fetchData = async () => {
      setLoading(true);
      setLoadingSentiment(true);
      setSentimentError(null);
      setSentimentData([]);
      setTrendData([]);

      try {
        // 1. Fetch the product data from Firestore
        const productRef = doc(db, "products", productId);
        const productSnap = await getDoc(productRef);

        if (!productSnap.exists()) {
          throw new Error("Product not found");
        }

        const productData = { id: productSnap.id, ...productSnap.data() };
        setProduct(productData);

        // 2. Fetch sentiment data (using the product name)
        const productName = productData.name;

        // Fetch sentiment summary
        const sentimentRes = await fetch(
          `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(
            productName
          )}`
        );
        const sentimentJson = await sentimentRes.json();

        if (sentimentJson.error) {
          setSentimentError(sentimentJson.error);
          return;
        }

        const total = sentimentJson.total_reviews || 1;
        const formatted = [
          // ... (same formatting code as your old handleViewDetails)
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

        // Fetch trend
        const trendRes = await fetch(
          `http://localhost:8000/sentiment_trend?name=${encodeURIComponent(
            productName
          )}`
        );
        const trendJson = await trendRes.json();
        setTrendData(trendJson);
      } catch (err) {
        console.error(err);
        setSentimentError("⚠️ Failed to fetch data. Try again later.");
      } finally {
        setLoading(false);
        setLoadingSentiment(false);
      }
    };

    fetchData();
  }, [productId]); // Re-run this effect if the productId changes

  /** ─── 🔹 Helpers (Copied from UserProductsView) ───────────────── */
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
  

  /** ─── 🔹 Loading State ───────────────────────────────────────── */
  if (loading || !product) {
    return (
      <div className="loading-container-purple">
        <div className="spinner-large"></div>
        <p>Loading product details...</p>
      </div>
    );
  }

  /** ─── 🔹 Main UI (This is the JSX from your modal) ────────────── */
  return (
    // This is the new page wrapper, replacing the modal overlay
    <div className="product-details-page-purple">
      {/* This is the new page content, replacing .details-modal-purple */}
      <div className="product-details-container-purple">
        {/* NEW Back Button */}
        <button className="back-button-purple" onClick={() => navigate(-1)}>
          <ChevronLeft /> Back to Products
        </button>

        {/* All the content below is COPIED & PASTED from your modal */}
        <div className="modal-content-products">
          {/* Product Info */}
          <div className="product-details-section">
            <div className="modal-image-section-purple">
              <img
                src={product.image || "https://via.placeholder.com/400"}
                alt={product.name}
                className="modal-product-image-purple"
              />
            </div>
            <div className="modal-info-section-purple">
              <div className="modal-badges-purple">
                <span className="modal-platform-badge-purple">
                  {product.platform}
                </span>
                {product.category && (
                  <span className="modal-category-badge-purple">
                    {product.category}
                  </span>
                )}
              </div>
              <h2>{product.name}</h2>
              <div className="modal-rating-purple">
                <div className="stars-container-purple large">
                  {renderStars(product.starRating)}
                </div>
                <span>{product.starRating} out of 5</span>
              </div>
              <p>{product.description || "No description available."}</p>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="reviews-section-purple">
            {/* ... (rest of your review tabs and list JSX) ... */}
            <h3>Customer Reviews</h3>
            <div className="review-tabs-purple">
              {["all", "positive", "neutral", "negative"].map((tab) => (
                <button
                  key={tab}
                  className={`review-tab-purple ${tab} ${
                    activeReviewTab === tab ? "active" : ""
                  }`}
                  onClick={() => setActiveReviewTab(tab)}
                >
                  {tab === "positive" && <ThumbsUp />}
                  {tab === "neutral" && <Minus />}
                  {tab === "negative" && <ThumbsDown />}
                  {tab.charAt(0).toUpperCase() + tab.slice(1)} (
                  {reviewCounts[tab]})
                </button>
              ))}
            </div>

            <div className="reviews-list-purple">
              {getReviewsByTab(activeReviewTab).map((review) => (
                <div key={review.id} className="review-item-purple">
                  
                  {/* --- FIX 1: ADDED REVIEW ITEM JSX BACK --- */}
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
                        <div className="review-date-purple">
                          {review.date}
                        </div>
                      </div>
                    </div>
                    <div className="review-rating-purple">
                      {renderStars(review.rating)}
                    </div>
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
                
                {/* --- FIX 3: ADDED LINECHART JSX BACK --- */}
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    dataKey="positive"
                    stroke="#2E7D32"
                    name="Positive"
                    strokeWidth={2}
                  />
                  <Line
                    dataKey="neutral"
                    stroke="#FDD835"
                    name="Neutral"
                    strokeWidth={2}
                  />
                  <Line
                    dataKey="negative"
                    stroke="#E53935"
                    name="Negative"
                    strokeWidth={2}
                  />
                </LineChart>

              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;