import React, { useState, useEffect } from "react";
import { db } from "../../firebase";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  MessageSquare,
  Globe,
  Activity,
  Calendar,
  BarChart3,
  AlertCircle
} from "lucide-react";
import './DashboardPage.css';

function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReviews: 0,
    positiveReviews: 0,
    negativeReviews: 0,
    neutralReviews: 0,
    averageSentiment: 0
  });
  const [platformStats, setPlatformStats] = useState([]);
  const [recentReviews, setRecentReviews] = useState([]);
  const [sentimentTrend, setSentimentTrend] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch products (we'll use this as reviews for now)
      const productsRef = collection(db, "products");
      const productsSnapshot = await getDocs(productsRef);
      const products = [];
      
      productsSnapshot.forEach((doc) => {
        products.push({ id: doc.id, ...doc.data() });
      });

      // Calculate stats from products
      const totalReviews = products.reduce((sum, p) => sum + (p.numberOfReviews || 0), 0);
      const avgRating = products.length > 0 
        ? products.reduce((sum, p) => sum + (p.starRating || 0), 0) / products.length 
        : 0;

      // Simulate sentiment distribution
      const positiveReviews = Math.floor(totalReviews * 0.65);
      const negativeReviews = Math.floor(totalReviews * 0.15);
      const neutralReviews = totalReviews - positiveReviews - negativeReviews;

      setStats({
        totalReviews,
        positiveReviews,
        negativeReviews,
        neutralReviews,
        averageSentiment: avgRating.toFixed(1)
      });

      // Platform statistics
      const platformData = {};
      products.forEach(product => {
        if (!platformData[product.platform]) {
          platformData[product.platform] = {
            platform: product.platform,
            totalReviews: 0,
            avgRating: 0,
            products: 0
          };
        }
        platformData[product.platform].totalReviews += (product.numberOfReviews || 0);
        platformData[product.platform].avgRating += (product.starRating || 0);
        platformData[product.platform].products += 1;
      });

      const platformArray = Object.values(platformData).map(p => ({
        ...p,
        avgRating: (p.avgRating / p.products).toFixed(1)
      }));

      setPlatformStats(platformArray);
      setRecentReviews(products.slice(0, 5));

      // Generate sentiment trend (mock data)
      const trend = [
        { month: 'Jan', positive: 320, negative: 89, neutral: 145 },
        { month: 'Feb', positive: 450, negative: 120, neutral: 180 },
        { month: 'Mar', positive: 520, negative: 95, neutral: 200 },
        { month: 'Apr', positive: 680, negative: 110, neutral: 190 },
        { month: 'May', positive: 750, negative: 85, neutral: 210 },
        { month: 'Jun', positive: 890, negative: 78, neutral: 230 }
      ];
      setSentimentTrend(trend);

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

  const percentages = getSentimentPercentage();

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner-large"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of sentiment metrics and platform performance</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-cards">
        <div className="stat-card total">
          <div className="stat-icon-container">
            <MessageSquare className="stat-icon" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Total Reviews</span>
            <span className="stat-value">{stats.totalReviews.toLocaleString()}</span>
          </div>
        </div>

        <div className="stat-card positive">
          <div className="stat-icon-container">
            <TrendingUp className="stat-icon" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Positive Reviews</span>
            <span className="stat-value">{stats.positiveReviews.toLocaleString()}</span>
            <span className="stat-percentage">{percentages.positive}%</span>
          </div>
        </div>

        <div className="stat-card negative">
          <div className="stat-icon-container">
            <TrendingDown className="stat-icon" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Negative Reviews</span>
            <span className="stat-value">{stats.negativeReviews.toLocaleString()}</span>
            <span className="stat-percentage">{percentages.negative}%</span>
          </div>
        </div>

        <div className="stat-card average">
          <div className="stat-icon-container">
            <BarChart3 className="stat-icon" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Average Sentiment</span>
            <span className="stat-value">{stats.averageSentiment}</span>
            <span className="stat-percentage">out of 5.0</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-section">
        {/* Sentiment Distribution */}
        <div className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">Sentiment Distribution</h2>
          </div>
          <div className="sentiment-distribution">
            <div className="donut-chart">
              <svg viewBox="0 0 200 200" className="donut-svg">
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#dcfce7"
                  strokeWidth="40"
                  strokeDasharray={`${percentages.positive * 5.024} ${500 - percentages.positive * 5.024}`}
                  strokeDashoffset="0"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#fee2e2"
                  strokeWidth="40"
                  strokeDasharray={`${percentages.negative * 5.024} ${500 - percentages.negative * 5.024}`}
                  strokeDashoffset={`-${percentages.positive * 5.024}`}
                />
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#fef3c7"
                  strokeWidth="40"
                  strokeDasharray={`${percentages.neutral * 5.024} ${500 - percentages.neutral * 5.024}`}
                  strokeDashoffset={`-${(parseFloat(percentages.positive) + parseFloat(percentages.negative)) * 5.024}`}
                />
              </svg>
              <div className="donut-center">
                <span className="donut-label">All Platforms</span>
              </div>
            </div>
            
            <div className="sentiment-legend">
              <div className="legend-item">
                <div className="legend-color positive"></div>
                <span className="legend-label">Positive</span>
                <span className="legend-value">{percentages.positive}%</span>
              </div>
              <div className="legend-item">
                <div className="legend-color negative"></div>
                <span className="legend-label">Negative</span>
                <span className="legend-value">{percentages.negative}%</span>
              </div>
              <div className="legend-item">
                <div className="legend-color neutral"></div>
                <span className="legend-label">Neutral</span>
                <span className="legend-value">{percentages.neutral}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sentiment Trend */}
        <div className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">Sentiment Over Time</h2>
          </div>
          <div className="trend-chart">
            {sentimentTrend.map((data, index) => (
              <div key={index} className="trend-bar-group">
                <div className="trend-bars">
                  <div 
                    className="trend-bar positive" 
                    style={{ height: `${(data.positive / 1000) * 100}%` }}
                    title={`Positive: ${data.positive}`}
                  ></div>
                  <div 
                    className="trend-bar negative" 
                    style={{ height: `${(data.negative / 1000) * 100}%` }}
                    title={`Negative: ${data.negative}`}
                  ></div>
                  <div 
                    className="trend-bar neutral" 
                    style={{ height: `${(data.neutral / 1000) * 100}%` }}
                    title={`Neutral: ${data.neutral}`}
                  ></div>
                </div>
                <span className="trend-label">{data.month}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Platform Performance */}
      <div className="platform-section">
        <div className="section-header">
          <h2 className="section-title">Platform Performance</h2>
        </div>
        <div className="platform-grid">
          {platformStats.map((platform, index) => (
            <div key={index} className="platform-card">
              <div className="platform-icon">
                <Globe />
              </div>
              <h3 className="platform-name">{platform.platform}</h3>
              <div className="platform-stats">
                <div className="platform-stat">
                  <span className="platform-stat-label">Products</span>
                  <span className="platform-stat-value">{platform.products}</span>
                </div>
                <div className="platform-stat">
                  <span className="platform-stat-label">Reviews</span>
                  <span className="platform-stat-value">{platform.totalReviews.toLocaleString()}</span>
                </div>
                <div className="platform-stat">
                  <span className="platform-stat-label">Avg Rating</span>
                  <span className="platform-stat-value">{platform.avgRating}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="recent-activity">
        <div className="section-header">
          <h2 className="section-title">Recent Products</h2>
        </div>
        <div className="activity-list">
          {recentReviews.map((review) => (
            <div key={review.id} className="activity-item">
              <div className="activity-icon">
                <MessageSquare />
              </div>
              <div className="activity-content">
                <h4 className="activity-title">{review.name}</h4>
                <p className="activity-description">{review.platform} • {review.numberOfReviews} reviews</p>
              </div>
              <div className="activity-rating">
                <span className="rating-badge">{review.starRating}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;