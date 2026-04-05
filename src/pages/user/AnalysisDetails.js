import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Star, User, ChevronLeft, Calendar, TrendingUp } from "lucide-react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
} from "chart.js";
import { auth, db } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import "./AnalysisDetails.css";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, ChartTooltip, ChartLegend);

const API_URL = "http://localhost:8000"; // Define your API URL

function AnalysisDetails() {
  const { analysisId } = useParams();
  const navigate = useNavigate();

  // Auth State
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Product States
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sentiment States
  const [loadingSentiment, setLoadingSentiment] = useState(true);
  const [sentimentData, setSentimentData] = useState([]);
  const [sentimentError, setSentimentError] = useState(null);
  const [aspectChartData, setAspectChartData] = useState([]);

  // Keywords States
  const [positiveKeywords, setPositiveKeywords] = useState([]);
  const [negativeKeywords, setNegativeKeywords] = useState([]);
  const [loadingKeywords, setLoadingKeywords] = useState(true);
  const [keywordFilter, setKeywordFilter] = useState("positive");

  // Star Rating Sentiment States
  const [starRatingData, setStarRatingData] = useState([]);
  const [loadingStarRating, setLoadingStarRating] = useState(true);

  // Detailed Reviews States
  const [detailedReviews, setDetailedReviews] = useState([]);
  const [loadingDetailedReviews, setLoadingDetailedReviews] = useState(false);
  const [selectedSentimentFilter, setSelectedSentimentFilter] = useState('all');
  const [selectedAspectFilter, setSelectedAspectFilter] = useState('all');
   const [selectedStarRating, setSelectedStarRating] = useState('all');

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Helper to render stars
  const renderStars = (rating = 0) =>
    Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={`star-icon ${i < Math.floor(rating) ? "filled" : "empty"}`} />
    ));

  // Get available aspects from aspectChartData
  const availableAspects = useMemo(() => {
    return aspectChartData.map(aspect => aspect.aspect).sort();
  }, [aspectChartData]);
  
  const availableAspectsSet = useMemo(() => {
    return new Set(availableAspects.map(a => a.toLowerCase()));
  }, [availableAspects]);

  // Remove duplicates and limit to 10 reviews
  // Remove duplicates based on review text and filter by star rating
    const uniqueReviews = useMemo(() => {
      const seen = new Set();
      const unique = [];
      
      for (const review of detailedReviews) {
        const key = review.text.trim().toLowerCase();
        
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(review);
        }
      }
      
      let filtered = unique;
      if (selectedStarRating !== 'all') {
        const targetRating = parseInt(selectedStarRating);
        filtered = unique.filter(review => Math.floor(review.rating) === targetRating);
      }
      
      return filtered.slice(0, 10);
    }, [detailedReviews, selectedStarRating]);
    
    const currentKeywords = keywordFilter === "positive" ? positiveKeywords : negativeKeywords;
  
  // Fetch Reviews - Using user-specific endpoint
  useEffect(() => {
    if (!product?.name || !currentUser || !analysisId) return;

    const fetchReviews = async () => {
      setLoadingDetailedReviews(true);
      try {
        const params = new URLSearchParams();
        params.append('uid', currentUser.uid);
        params.append('product_id', analysisId);
        
        if (selectedAspectFilter !== 'all') {
          params.append('aspect', selectedAspectFilter);
        }
        
        if (selectedSentimentFilter !== 'all') {
          params.append('sentiment', selectedSentimentFilter);
        }

        const response = await fetch(
          `${API_URL}/aspect_reviews_user?${params.toString()}`
        );
        const data = await response.json();
        
        if (data.reviews) {
          setDetailedReviews(data.reviews);
        } else {
          setDetailedReviews([]);
        }
      } catch (err) {
        console.error("Failed to fetch reviews:", err);
        setDetailedReviews([]);
      } finally {
        setLoadingDetailedReviews(false);
      }
    };

    fetchReviews();
  }, [product?.name, currentUser, analysisId, selectedAspectFilter, selectedSentimentFilter]);

  // Fetch Keywords - Using user-specific endpoint
  useEffect(() => {
    if (!product?.name || !currentUser || !analysisId) return;

    const fetchKeywords = async () => {
      setLoadingKeywords(true);
      try {
        const posRes = await fetch(
          `${API_URL}/extract_keywords_user?uid=${currentUser.uid}&product_id=${analysisId}&sentiment=positive&top_n=7`
        );
        const posData = await posRes.json();
        setPositiveKeywords(posData.keywords || []);

        const negRes = await fetch(
          `${API_URL}/extract_keywords_user?uid=${currentUser.uid}&product_id=${analysisId}&sentiment=negative&top_n=7`
        );
        const negData = await negRes.json();
        setNegativeKeywords(negData.keywords || []);
      } catch (err) {
        console.error("Failed to fetch keywords:", err);
        setPositiveKeywords([]);
        setNegativeKeywords([]);
      } finally {
        setLoadingKeywords(false);
      }
    };

    fetchKeywords();
  }, [product?.name, currentUser, analysisId]);

  // Fetch Star Rating Sentiment - Using user-specific endpoint
  useEffect(() => {
    if (!product?.name || !currentUser || !analysisId) return;

    const fetchStarRatingSentiment = async () => {
      setLoadingStarRating(true);
      try {
        const response = await fetch(
          `${API_URL}/sentiment_by_star_rating_user?uid=${currentUser.uid}&product_id=${analysisId}`
        );
        const data = await response.json();
        setStarRatingData(data.star_ratings || []);
      } catch (err) {
        console.error("Failed to fetch star rating sentiment:", err);
        setStarRatingData([]);
      } finally {
        setLoadingStarRating(false);
      }
    };

    fetchStarRatingSentiment();
  }, [product?.name, currentUser, analysisId]);

  // Fetch Main Data - Using user-specific endpoints
  useEffect(() => {
    if (!analysisId || !currentUser) return;

    const fetchData = async () => {
      setLoading(true);
      setLoadingSentiment(true);
      setSentimentError(null);
      setSentimentData([]);

      try {
        // ✅ Get user's products from UsersProduct collection
        const response = await fetch(`${API_URL}/products_summary_users/${currentUser.uid}`);
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Find the specific product by ID
        const foundProduct = data.products.find(p => p.id === analysisId);
        
        if (!foundProduct) {
          throw new Error("Analysis not found");
        }

        const productData = {
          id: foundProduct.id,
          name: foundProduct.name,
          platform: foundProduct.platform || 'Unknown',
          category: foundProduct.category || 'General',
          fileName: foundProduct.fileName,
          fileURL: foundProduct.fileURL,
          createdAt: foundProduct.createdAt,
          starRating: 0,
          numberOfReviews: 0
        };

        // ✅ Fetch user-specific sentiment analysis (stored in Firestore)
        try {
          const sentimentRes = await fetch(
            `${API_URL}/predict_sentiment_user?uid=${currentUser.uid}&product_id=${analysisId}`
          );
          const sentimentJson = await sentimentRes.json();

          if (!sentimentJson.error) {
            const total = sentimentJson.total_reviews || 1;
            productData.numberOfReviews = total;
            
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
          } else {
            setSentimentError(sentimentJson.error);
          }
        } catch (err) {
          console.error("Sentiment fetch error:", err);
          setSentimentError("Failed to fetch sentiment data");
        }

        // ✅ Fetch star rating from product stats (user-specific)
        try {
          const res2 = await fetch(
            `${API_URL}/product_stats_user?uid=${currentUser.uid}&product_id=${analysisId}`
          );
          const json2 = await res2.json();
          productData.starRating = json2.average_rating || 0;
          productData.numberOfReviews = json2.total_reviews || productData.numberOfReviews;
        } catch (err) {
          console.error("Failed to fetch star rating:", err);
        }

        // ✅ Fetch user-specific aspect sentiment chart (stores in Firestore)
        try {
          const aspectRes = await fetch(
            `${API_URL}/aspect_sentiment_chart_user?uid=${currentUser.uid}&product_id=${analysisId}`
          );
          const aspectJson = await aspectRes.json();
          setAspectChartData(aspectJson.chartData || []);
        } catch (err) {
          console.error("Failed to fetch aspect sentiment:", err);
        }

        setProduct(productData);

      } catch (err) {
        console.error("Main fetch error:", err);
        setSentimentError("⚠️ Failed to fetch data. Try again later.");
      } finally {
        setLoading(false);
        setLoadingSentiment(false);
      }
    };

    fetchData();
  }, [analysisId, currentUser]);

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="loading-container-purple1">
        <div className="spinner-large1"></div>
        <p>Checking authentication...</p>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!currentUser) {
    navigate('/login');
    return null;
  }

  if (loading || !product) {
    return (
      <div className="loading-container-purple1">
        <div className="spinner-large1"></div>
        <p>Loading analysis details...</p>
      </div>
    );
  }

  return (
    <div className="product-details-page-purple">
      <div className="product-details-container-purple">
        <button className="back-button-purple" onClick={() => navigate('/app/dashboard')}>
          <ChevronLeft /> Back to Dashboard
        </button>

        <div className="modal-content-products">
          {/* Analysis Header */}
          <div className="product-details-section">
            
            <div className="product-info-shop-wrapper-purple">
              <div className="modal-info-section-purple">
                <h2>{product.name}</h2>
                <div className="modal-badges-purple">
                  {product.category && <span className="modal-category-badge-purple">{product.category}</span>}
                  <span className="modal-platform-badge-purple">{product.platform}</span>
                </div>
                 <div className="product-rating-purple">
                  <span className="rating-text-purple">{product.starRating.toFixed(1)}</span>
                  <div className="stars-container-purple">{renderStars(product.starRating)}</div>
                  <span className="review-count-purple">
                    {(product.numberOfReviews || 0).toLocaleString()} reviews
                  </span>
                </div>
                
                {/* Analysis Metadata */}
                <div style={{ 
                  marginTop: '1.5rem', 
                  padding: '1rem', 
                  backgroundColor: '#f3f4f6', 
                  borderRadius: '8px' 
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Calendar size={16} />
                    <span style={{ fontSize: '0.9rem', color: '#666' }}>
                      Analysis Date: {product.createdAt ? new Date(product.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <TrendingUp size={16} />
                    <span style={{ fontSize: '0.9rem', color: '#666' }}>
                      Status: Analysis Complete
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="charts-wrapper">
            <div className="sentiment-chart-container">
              <h4>General Sentiment Summary</h4>
              <p className="italic">"At a glance, what do people think"</p>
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
                    >
                      {sentimentData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value} Reviews`, name]} />
                    <Legend layout="horizontal" align="center" verticalAlign="bottom" formatter={(value) => value} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="aspect-chart-container">
              <h4>Sentiment by Key Features (Aspects)</h4>
              <p className="italic">"Tells you *WHY* people like or dislike the product."</p>

              {aspectChartData.length === 0 ? (
                <p>⚠️ No aspect sentiment data available.</p>
              ) : (
                (() => {
                  const labels = aspectChartData.map((a) => a.aspect);
                  const positives = aspectChartData.map((a) => a.positive);
                  const neutrals = aspectChartData.map((a) => a.neutral);
                  const negatives = aspectChartData.map((a) => a.negative);

                  const data = {
                    labels,
                    datasets: [
                      { label: "Positive", data: positives, backgroundColor: "#00b050", barThickness: 40 },
                      { label: "Neutral", data: neutrals, backgroundColor: "#ffd966", barThickness: 40 },
                      { label: "Negative", data: negatives, backgroundColor: "#c00000", barThickness: 40 },
                    ],
                  };

                  const options = {
                    indexAxis: "y",
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { position: "bottom" },
                    },
                    scales: {
                      x: {
                        stacked: true,
                        title: { display: true, text: "Number of Mentions" },
                      },
                      y: { stacked: true },
                    },
                  };

                  return (
                    <div className="chart-inner">
                      <Bar data={data} options={options} />
                    </div>
                  );
                })()
              )}
            </div>
          </div>

          {/* Keywords Section */}
          <div className="keywords-section-purple">
            <div className="keywords-header">
              <div>
                <h4>Common Topics & Keywords</h4>
                <p className="keywords-subtitle">"What words do people use in their reviews?"</p>
              </div>
              <select 
                className="keywords-filter"
                value={keywordFilter}
                onChange={(e) => setKeywordFilter(e.target.value)}
              >
                <option value="positive">Positive Keywords</option>
                <option value="negative">Negative Keywords</option>
              </select>
            </div>

            <div className="keywords-display-box">
              {loadingKeywords ? (
                <div className="keywords-loading">
                  <div className="spinner-small"></div>
                  <p>Analyzing keywords...</p>
                </div>
              ) : currentKeywords.length === 0 ? (
                <p className="no-keywords">
                  {keywordFilter === "positive" 
                    ? "⚠️ No positive keywords found" 
                    : "✅ No negative keywords found"}
                </p>
              ) : (
                <div className={`keywords-cloud ${keywordFilter}`}>
                  {currentKeywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="keyword-badge"
                      style={{
                        fontSize: `${Math.max(16, Math.min(48, kw.count * 3))}px`,
                        opacity: 0.7 + (kw.count / (currentKeywords[0]?.count || 1)) * 0.3,
                      }}
                    >
                      {kw.text}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sentiment by Star Rating */}
          <div className="star-rating-sentiment-container">
            <h4>Sentiment by Star Rating</h4>
            <p className="italic">"See how star ratings match the review text. Helps spot sarcasm."</p>
            
            {loadingStarRating ? (
              <div className="chart-loading">
                <div className="spinner-small"></div>
                <p>Loading star rating analysis...</p>
              </div>
            ) : starRatingData.length === 0 ? (
              <p>⚠️ No star rating data available.</p>
            ) : (
              (() => {
                const labels = starRatingData.map(d => d.star);
                const positiveData = starRatingData.map(d => d.positive);
                const neutralData = starRatingData.map(d => d.neutral);
                const negativeData = starRatingData.map(d => d.negative);

                const chartData = {
                  labels: labels.map(star => `${star} Star${star > 1 ? 's' : ''}`),
                  datasets: [
                    {
                      label: 'Positive',
                      data: positiveData,
                      backgroundColor: '#10b981',
                      borderColor: '#10b981',
                      borderWidth: 1,
                    },
                    {
                      label: 'Neutral',
                      data: neutralData,
                      backgroundColor: '#fbbf24',
                      borderColor: '#fbbf24',
                      borderWidth: 1,
                    },
                    {
                      label: 'Negative',
                      data: negativeData,
                      backgroundColor: '#ef4444',
                      borderColor: '#ef4444',
                      borderWidth: 1,
                    },
                  ],
                };

                const chartOptions = {
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        usePointStyle: true,
                        padding: 15,
                      },
                    },
                    tooltip: {
                      callbacks: {
                        label: function(context) {
                          const label = context.dataset.label || '';
                          const value = context.parsed.y || 0;
                          const total = positiveData[context.dataIndex] + 
                                       neutralData[context.dataIndex] + 
                                       negativeData[context.dataIndex];
                          const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                          return `${label}: ${value} (${percentage}%)`;
                        }
                      }
                    }
                  },
                  scales: {
                    x: {
                      stacked: false,
                      grid: {
                        display: false,
                      },
                      ticks: {
                        font: {
                          size: 11,
                        },
                      },
                    },
                    y: {
                      stacked: false,
                      beginAtZero: true,
                      title: {
                        display: true,
                        text: 'Number of Reviews',
                        font: {
                          size: 12,
                          weight: 'bold',
                        },
                      },
                      grid: {
                        color: '#e5e7eb',
                      },
                    },
                  },
                };

                return (
                  <div style={{ height: '400px', padding: '1rem' }}>
                    <Bar data={chartData} options={chartOptions} />
                  </div>
                );
              })()
            )}
          </div>

          {/* Detailed Reviews Section */}
          <div className="reviews-section-purple">
            <h3>Detailed Reviews</h3>
            <p className="italic" style={{ marginBottom: '1.5rem', color: '#666' }}>
              Reviews from customers with sentiment analysis and aspect tagging
            </p>
            
            {/* Filter Controls */}
            <div className="review-filters-buttons" style={{ marginBottom: '1.5rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ 
                  display: 'flex', 
                  gap: '0.5rem', 
                  flexWrap: 'wrap'
                }}>
                  <button
                    onClick={() => setSelectedSentimentFilter('all')}
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: '25px',
                      border: 'none',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      backgroundColor: selectedSentimentFilter === 'all' ? '#7c3aed' : '#f3f4f6',
                      color: selectedSentimentFilter === 'all' ? '#ffffff' : '#6b7280',
                      transition: 'all 0.2s'
                    }}
                  >
                    All Reviews
                  </button>
                  <button
                    onClick={() => setSelectedSentimentFilter('positive')}
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: '25px',
                      border: 'none',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      backgroundColor: selectedSentimentFilter === 'positive' ? '#7c3aed' : '#f3f4f6',
                      color: selectedSentimentFilter === 'positive' ? '#ffffff' : '#6b7280',
                      transition: 'all 0.2s'
                    }}
                  >
                    Positive
                  </button>
                  <button
                    onClick={() => setSelectedSentimentFilter('neutral')}
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: '25px',
                      border: 'none',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      backgroundColor: selectedSentimentFilter === 'neutral' ? '#7c3aed' : '#f3f4f6',
                      color: selectedSentimentFilter === 'neutral' ? '#ffffff' : '#6b7280',
                      transition: 'all 0.2s'
                    }}
                  >
                    Neutral
                  </button>
                  <button
                    onClick={() => setSelectedSentimentFilter('negative')}
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: '25px',
                      border: 'none',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      backgroundColor: selectedSentimentFilter === 'negative' ? '#7c3aed' : '#f3f4f6',
                      color: selectedSentimentFilter === 'negative' ? '#ffffff' : '#6b7280',
                      transition: 'all 0.2s'
                    }}
                  >
                    Negative
                  </button>
                </div>
              </div>

              {availableAspects.length > 0 && (
                <div>
                  <div style={{ 
                    display: 'flex', 
                    gap: '0.5rem', 
                    flexWrap: 'wrap',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid #e5e7eb'
                  }}>
                    <button
                      onClick={() => setSelectedAspectFilter('all')}
                      style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '25px',
                        border: 'none',
                        fontSize: '0.9rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        backgroundColor: selectedAspectFilter === 'all' ? '#7c3aed' : '#f3f4f6',
                        color: selectedAspectFilter === 'all' ? '#ffffff' : '#6b7280',
                        transition: 'all 0.2s'
                      }}
                    >
                      All Aspects
                    </button>
                    {availableAspects.map(aspect => (
                      <button
                        key={aspect}
                        onClick={() => setSelectedAspectFilter(aspect)}
                        style={{
                          padding: '0.75rem 1.5rem',
                          borderRadius: '25px',
                          border: 'none',
                          fontSize: '0.9rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          backgroundColor: selectedAspectFilter === aspect ? '#7c3aed' : '#f3f4f6',
                          color: selectedAspectFilter === aspect ? '#ffffff' : '#6b7280',
                          transition: 'all 0.2s'
                        }}
                      >
                        About: {aspect}
                      </button>
                    ))}
                    
                    {/* Star Rating Dropdown */}
                    <select
                      value={selectedStarRating}
                      onChange={(e) => setSelectedStarRating(e.target.value)}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '20px',
                        border: 'none',
                        background: selectedStarRating !== 'all' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                        color: '#EEEEEE',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '14px',
                        outline: 'none'
                      }}
                    >
                      <option value="all" style={{ background: '#222831', color: '#EEEEEE' }}>All Stars</option>
                      <option value="5" style={{ background: '#222831', color: '#EEEEEE' }}>5★</option>
                      <option value="4" style={{ background: '#222831', color: '#EEEEEE' }}>4★</option>
                      <option value="3" style={{ background: '#222831', color: '#EEEEEE' }}>3★</option>
                      <option value="2" style={{ background: '#222831', color: '#EEEEEE' }}>2★</option>
                      <option value="1" style={{ background: '#222831', color: '#EEEEEE' }}>1★</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Reviews List */}
            {loadingDetailedReviews ? (
              <div className="chart-loading">
                <div className="spinner-small"></div>
                <p>Loading reviews...</p>
              </div>
            ) : uniqueReviews.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                ⚠️ No reviews found with the selected filters.
              </p>
            ) : (
              <div className="reviews-list-purple">
                {uniqueReviews.map((review) => {
                  let displaySentiment = review.overall_sentiment;
                  
                  if (selectedAspectFilter !== 'all' && review.aspect_sentiments) {
                    displaySentiment = review.aspect_sentiments[selectedAspectFilter.toLowerCase()] || review.overall_sentiment;
                  }
                  
                  return (
                    <div key={review.id} className="review-item-purple">
                      <div className="review-header-purple">
                        <div className="reviewer-info-purple">
                          <div className="reviewer-avatar-purple">
                            <User />
                          </div>
                          <div>
                            <div className="reviewer-name-purple">
                              {review.user || 'Anonymous User'}
                            </div>
                            <div className="review-date-purple">{review.date}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span 
                            className={`sentiment-badge ${displaySentiment.toLowerCase()}`}
                            style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backgroundColor: 
                                displaySentiment.toLowerCase() === 'positive' ? '#d1fae5' :
                                displaySentiment.toLowerCase() === 'neutral' ? '#fef3c7' :
                                '#fee2e2',
                              color:
                                displaySentiment.toLowerCase() === 'positive' ? '#065f46' :
                                displaySentiment.toLowerCase() === 'neutral' ? '#92400e' :
                                '#991b1b'
                            }}
                          >
                            {displaySentiment}
                          </span>
                          <div className="stars-container-purple">
                            {renderStars(review.rating)}
                          </div>
                        </div>
                      </div>
                      
                      <div className="review-body-purple">
                        <p className="review-text-purple">{review.text}</p>
                        
                        {review.aspects && review.aspects.length > 0 && (
                          <div style={{ 
                            marginTop: '1rem', 
                            display: 'flex', 
                            gap: '0.5rem', 
                            flexWrap: 'wrap' 
                          }}>
                            {review.aspects
                              .filter(aspect => availableAspectsSet.has(aspect.toLowerCase()))
                              .map((aspect, idx) => {
                                const aspectSentiment = review.aspect_sentiments?.[aspect.toLowerCase()] || 'neutral';
                                return (
                                  <span
                                    key={idx}
                                    style={{
                                      padding: '0.25rem 0.75rem',
                                      borderRadius: '12px',
                                      fontSize: '0.7rem',
                                      fontWeight: '500',
                                      backgroundColor: '#f3f4f6',
                                      color: '#374151',
                                      border: '1px solid #d1d5db'
                                    }}
                                  >
                                    {aspect}
                                  </span>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnalysisDetails;