import React, { useState, useEffect } from "react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  MessageSquare,
  Globe,
  Activity,
  Calendar,
  BarChart3,
  AlertCircle,
  Star,
  Package,
  Award,
  Target
} from "lucide-react";
import './DashboardPage.css';

function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReviews: 0,
    positiveReviews: 0,
    negativeReviews: 0,
    neutralReviews: 0,
    averageSentiment: 0
  });
  const [platformStats, setPlatformStats] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);
  const [topProducts, setTopProducts] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch overall sentiment from API
      let overallSentiment = {
        total_reviews: 0,
        counts: { Positive: 0, Neutral: 0, Negative: 0 }
      };

      try {
        const sentimentResponse = await fetch("http://localhost:8000/overall_sentiment");
        if (sentimentResponse.ok) {
          overallSentiment = await sentimentResponse.json();
        }
      } catch (error) {
        console.error("Error fetching overall sentiment:", error);
      }

      // Fetch products from Firebase
      const productsRef = collection(db, "products");
      const productsSnapshot = await getDocs(productsRef);
      const products = [];
      
      // Fetch detailed data for each product
      for (const doc of productsSnapshot.docs) {
        const product = { id: doc.id, ...doc.data() };
        
        try {
          // Fetch review count
          const sentimentRes = await fetch(
            `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(product.name)}`
          );
          const sentimentData = await sentimentRes.json();
          
          // Fetch star rating
          const statsRes = await fetch(
            `http://localhost:8000/product_stats?name=${encodeURIComponent(product.name)}`
          );
          const statsData = await statsRes.json();

          products.push({
            ...product,
            numberOfReviews: sentimentData.total_reviews || 0,
            starRating: statsData.average_rating || 0,
            sentimentCounts: sentimentData.counts || { Positive: 0, Neutral: 0, Negative: 0 }
          });
        } catch (error) {
          console.error(`Error fetching data for ${product.name}:`, error);
          products.push({
            ...product,
            numberOfReviews: 0,
            starRating: 0,
            sentimentCounts: { Positive: 0, Neutral: 0, Negative: 0 }
          });
        }
      }

      // Calculate overall stats
      const totalReviews = overallSentiment.total_reviews;
      const positiveReviews = overallSentiment.counts.Positive;
      const negativeReviews = overallSentiment.counts.Negative;
      const neutralReviews = overallSentiment.counts.Neutral;
      
      const avgRating = products.length > 0 
        ? products.reduce((sum, p) => sum + (p.starRating || 0), 0) / products.length 
        : 0;

      setStats({
        totalReviews,
        positiveReviews,
        negativeReviews,
        neutralReviews,
        averageSentiment: avgRating.toFixed(1)
      });

      // Calculate platform statistics
      const platformData = {};
      products.forEach(product => {
        const platform = product.platform || 'Unknown';
        if (!platformData[platform]) {
          platformData[platform] = {
            platform: platform,
            totalReviews: 0,
            avgRating: 0,
            products: 0,
            ratingSum: 0,
            positiveReviews: 0,
            negativeReviews: 0,
            neutralReviews: 0
          };
        }
        platformData[platform].totalReviews += (product.numberOfReviews || 0);
        platformData[platform].ratingSum += (product.starRating || 0);
        platformData[platform].products += 1;
        
        // Add sentiment counts
        if (product.sentimentCounts) {
          platformData[platform].positiveReviews += product.sentimentCounts.Positive || 0;
          platformData[platform].negativeReviews += product.sentimentCounts.Negative || 0;
          platformData[platform].neutralReviews += product.sentimentCounts.Neutral || 0;
        }
      });

      const platformArray = Object.values(platformData).map(p => ({
        ...p,
        avgRating: p.products > 0 ? (p.ratingSum / p.products).toFixed(1) : '0.0'
      }));

      setPlatformStats(platformArray);

      // Sort products by rating for top products
      const sortedByRating = [...products].sort((a, b) => b.starRating - a.starRating);
      setTopProducts(sortedByRating.slice(0, 5));

      // Recent products (last 5)
      setRecentProducts(products.slice(0, 5));

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSentimentPercentage = () => {
    if (stats.totalReviews === 0) return { positive: 0, negative: 0, neutral: 0 };
    return {
      positive: ((stats.positiveReviews / stats.totalReviews) * 100).toFixed(1),
      negative: ((stats.negativeReviews / stats.totalReviews) * 100).toFixed(1),
      neutral: ((stats.neutralReviews / stats.totalReviews) * 100).toFixed(1)
    };
  };

  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`star-icon-ars ${i < Math.floor(rating) ? "filled-ars" : ""}`}
        size={14}
      />
    ));
  };

  const percentages = getSentimentPercentage();

  if (loading) {
    return (
      <div className="loading-container-ars">
        <div className="spinner-ars"></div>
        <p className="loading-text-ars">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container-ars">
      {/* Header Section */}
      <div className="header-section-ars">
        <div className="header-content-ars">
          <h1 className="title-ars">Dashboard Overview</h1>
          <p className="subtitle-ars">Real-time sentiment analysis and platform performance metrics</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid-ars">
        <div className="stat-card-ars total-ars">
          <div className="stat-icon-wrapper-ars">
            <MessageSquare className="stat-icon-ars" />
          </div>
          <div className="stat-content-ars">
            <span className="stat-label-ars">Total Reviews</span>
            <span className="stat-value-ars">{stats.totalReviews.toLocaleString()}</span>
          </div>
          <div className="stat-gradient-ars total-gradient-ars"></div>
        </div>

        <div className="stat-card-ars positive-ars">
          <div className="stat-icon-wrapper-ars">
            <TrendingUp className="stat-icon-ars" />
          </div>
          <div className="stat-content-ars">
            <span className="stat-label-ars">Positive</span>
            <span className="stat-value-ars">{stats.positiveReviews.toLocaleString()}</span>
            <span className="stat-percentage-ars">{percentages.positive}%</span>
          </div>
          <div className="stat-gradient-ars positive-gradient-ars"></div>
        </div>

        <div className="stat-card-ars negative-ars">
          <div className="stat-icon-wrapper-ars">
            <TrendingDown className="stat-icon-ars" />
          </div>
          <div className="stat-content-ars">
            <span className="stat-label-ars">Negative</span>
            <span className="stat-value-ars">{stats.negativeReviews.toLocaleString()}</span>
            <span className="stat-percentage-ars">{percentages.negative}%</span>
          </div>
          <div className="stat-gradient-ars negative-gradient-ars"></div>
        </div>

        <div className="stat-card-ars average-ars">
          <div className="stat-icon-wrapper-ars">
            <Award className="stat-icon-ars" />
          </div>
          <div className="stat-content-ars">
            <span className="stat-label-ars">Avg Rating</span>
            <span className="stat-value-ars">{stats.averageSentiment}</span>
            <span className="stat-percentage-ars">out of 5.0</span>
          </div>
          <div className="stat-gradient-ars average-gradient-ars"></div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="content-grid-ars">
        {/* Sentiment Distribution */}
        <div className="card-ars sentiment-card-ars">
          <div className="card-header-ars">
            <h2 className="card-title-ars">Sentiment Distribution</h2>
          </div>
          <div className="sentiment-content-ars">
            <div className="donut-wrapper-ars">
              <svg viewBox="0 0 200 200" className="donut-svg-ars">
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="40"
                  strokeDasharray={`${percentages.positive * 5.024} ${500 - percentages.positive * 5.024}`}
                  strokeDashoffset="0"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="40"
                  strokeDasharray={`${percentages.negative * 5.024} ${500 - percentages.negative * 5.024}`}
                  strokeDashoffset={`-${percentages.positive * 5.024}`}
                />
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="40"
                  strokeDasharray={`${percentages.neutral * 5.024} ${500 - percentages.neutral * 5.024}`}
                  strokeDashoffset={`-${(parseFloat(percentages.positive) + parseFloat(percentages.negative)) * 5.024}`}
                />
              </svg>
              <div className="donut-center-ars">
                <Target size={24} className="donut-icon-ars" />
              </div>
            </div>
            
            <div className="legend-container-ars">
              <div className="legend-item-ars">
                <div className="legend-dot-ars positive-dot-ars"></div>
                <span className="legend-label-ars">Positive</span>
                <span className="legend-value-ars">{percentages.positive}%</span>
              </div>
              <div className="legend-item-ars">
                <div className="legend-dot-ars negative-dot-ars"></div>
                <span className="legend-label-ars">Negative</span>
                <span className="legend-value-ars">{percentages.negative}%</span>
              </div>
              <div className="legend-item-ars">
                <div className="legend-dot-ars neutral-dot-ars"></div>
                <span className="legend-label-ars">Neutral</span>
                <span className="legend-value-ars">{percentages.neutral}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Rated Products */}
        <div className="card-ars products-card-ars">
          <div className="card-header-ars">
            <h2 className="card-title-ars">Top Rated Products</h2>
          </div>
          <div className="products-list-ars">
            {topProducts.map((product, index) => (
              <div 
                key={product.id} 
                className="product-item-ars"
                onClick={() => navigate(`/app/product/${product.id}`)}
              >
                <div className="product-rank-ars">{index + 1}</div>
                <div className="product-info-ars">
                  <h4 className="product-name-ars">{product.name}</h4>
                  <div className="product-meta-ars">
                    <span className="product-platform-ars">{product.platform}</span>
                    <span className="product-reviews-ars">{product.numberOfReviews} reviews</span>
                  </div>
                </div>
                <div className="product-rating-ars">
                  <div className="rating-stars-ars">
                    {renderStars(product.starRating)}
                  </div>
                  <span className="rating-value-ars">{product.starRating.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Platform Performance */}
      <div className="platform-section-ars">
        <div className="section-header-ars">
          <h2 className="section-title-ars">Platform Performance</h2>
        </div>
        <div className="platform-grid-ars">
          {platformStats.map((platform, index) => {
            const platformTotal = platform.positiveReviews + platform.negativeReviews + platform.neutralReviews;
            const platformPositivePct = platformTotal > 0 
              ? ((platform.positiveReviews / platformTotal) * 100).toFixed(1) 
              : 0;
            const platformNegativePct = platformTotal > 0 
              ? ((platform.negativeReviews / platformTotal) * 100).toFixed(1) 
              : 0;

            return (
              <div key={index} className="platform-card-ars">
                <div className="platform-icon-ars">
                  <Globe />
                </div>
                <h3 className="platform-name-ars">{platform.platform}</h3>
                <div className="platform-stats-ars">
                  <div className="platform-stat-ars">
                    <span className="platform-stat-label-ars">Products</span>
                    <span className="platform-stat-value-ars">{platform.products}</span>
                  </div>
                  <div className="platform-stat-ars">
                    <span className="platform-stat-label-ars">Reviews</span>
                    <span className="platform-stat-value-ars">{platform.totalReviews.toLocaleString()}</span>
                  </div>
                  <div className="platform-stat-ars">
                    <span className="platform-stat-label-ars">Avg Rating</span>
                    <span className="platform-stat-value-ars">{platform.avgRating}</span>
                  </div>
                </div>
                <div className="sentiment-bar-ars">
                  <div 
                    className="sentiment-positive-ars" 
                    style={{ width: `${platformPositivePct}%` }}
                  ></div>
                  <div 
                    className="sentiment-negative-ars" 
                    style={{ width: `${platformNegativePct}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;