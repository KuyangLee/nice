  import React, { useState, useEffect } from 'react';
  import { useLocation, useNavigate } from 'react-router-dom';
  import { ArrowLeft, Star, ThumbsUp, ThumbsDown, TrendingUp, User, Trophy, Award, Medal, ChevronRight, ChevronLeft } from 'lucide-react';
  import './CompareResultsPage.css';
  import { collection, query, where, getDocs } from 'firebase/firestore';
  import { auth, db } from "../../firebase"; // Adjust path based on your Firebase config location

  function CompareResultsPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sentimentData, setSentimentData] = useState({});
    const [aspectData, setAspectData] = useState({});
    const [rankedProducts, setRankedProducts] = useState([]);
    const [isRankingOpen, setIsRankingOpen] = useState(false);
    
    // Review Explorer States
    const [productReviews, setProductReviews] = useState({});
    const [loadingReviews, setLoadingReviews] = useState({});
    const [reviewFilters, setReviewFilters] = useState({});
    const [reviewPages, setReviewPages] = useState({});
    const [allReviews, setAllReviews] = useState({}); // Store all reviews

    // Praise & Complaints States
    const [praiseComplaintsData, setPraiseComplaintsData] = useState({});
    const [loadingPraiseComplaints, setLoadingPraiseComplaints] = useState(true);
    const [shopDetails, setShopDetails] = useState({});
  const [loadingShops, setLoadingShops] = useState(true);
  const [qualityServiceRatings, setQualityServiceRatings] = useState({});
  const [loadingQualityService, setLoadingQualityService] = useState(true);

  // Add this BEFORE the useEffect
  const fetchShopDetails = async (productsList) => {
    setLoadingShops(true);
    const shopResults = {};
    
    await Promise.all(
      productsList.map(async (product) => {
        try {
          const shopsRef = collection(db, 'shops');
          const q = query(shopsRef, where('platform', '==', product.platform));
          const querySnapshot = await getDocs(q);
          
          if (!querySnapshot.empty) {
            const shopData = querySnapshot.docs[0].data();
            shopResults[product.name] = {
              shopName: shopData.shopName || product.platform,
              shopURL: shopData.shopURL || '#',
              shopDescription: shopData.shopDescription || '',
              shopImage: shopData.shopImage || '',
              platform: shopData.platform || product.platform
            };
          } else {
            shopResults[product.name] = {
              shopName: product.platform,
              shopURL: '#',
              shopDescription: '',
              shopImage: '',
              platform: product.platform
            };
          }
        } catch (error) {
          console.error(`Error fetching shop for ${product.name}:`, error);
          shopResults[product.name] = {
            shopName: product.platform,
            shopURL: '#',
            shopDescription: '',
            shopImage: '',
            platform: product.platform
          };
        }
      })
    );
    
    setShopDetails(shopResults);
    setLoadingShops(false);
  };

  // Add this function after fetchShopDetails
  const fetchQualityServiceRatings = async (productsList) => {
    setLoadingQualityService(true);
    const ratings = {};
    
    await Promise.all(
      productsList.map(async (product) => {
        try {
          const response = await fetch(
            `http://localhost:8000/product_quality_service?name=${encodeURIComponent(product.name)}`
          );
          const data = await response.json();
          
          ratings[product.name] = {
            productQuality: data.product_quality_rating,
            sellerService: data.seller_service_rating,
            hasRatings: data.has_ratings || false
          };
        } catch (error) {
          console.error(`Error fetching quality/service for ${product.name}:`, error);
          ratings[product.name] = {
            productQuality: null,
            sellerService: null,
            hasRatings: false
          };
        }
      })
    );
    
    setQualityServiceRatings(ratings);
    setLoadingQualityService(false);
  };

    useEffect(() => {
      const selectedProducts = location.state?.selectedProducts || [];

      if (selectedProducts.length < 2) {
        navigate('/app/compare');
        return;
      }

      setProducts(selectedProducts);
      fetchSentimentData(selectedProducts);
      fetchAspectData(selectedProducts);
      fetchPraiseComplaints(selectedProducts);
      fetchShopDetails(selectedProducts);
      fetchQualityServiceRatings(selectedProducts);
      
      // Initialize review filters for each product
      const initialFilters = {};
      const initialPages = {};
      selectedProducts.forEach(product => {
        initialFilters[product.name] = 'all';
        initialPages[product.name] = 0;
      });
      setReviewFilters(initialFilters);
      setReviewPages(initialPages);
      
      // Fetch reviews for each product
      fetchReviewsForProducts(selectedProducts);
    }, [location.state, navigate]);

    // Calculate ranking based on multiple factors
    const calculateRanking = () => {
      const scored = products.map(product => {
        const sentiment = sentimentData[product.name] || {};
        const aspects = aspectData[product.name] || {};
        const praiseComplaints = praiseComplaintsData[product.name] || { praise: [], complaints: [] };
        
        // Scoring weights
        const starRatingScore = (Number(product.starRating) || 0) * 15; // Max 75 points
      // ✅ Use actual quality/service ratings if available, fallback to sentiment data
  const qualityService = qualityServiceRatings[product.name] || { productQuality: null, sellerService: null };

  const productQuality = qualityService.productQuality !== null 
    ? qualityService.productQuality 
    : (Number(sentiment.productQuality) || 0);

  const sellerService = qualityService.sellerService !== null 
    ? qualityService.sellerService 
    : (Number(sentiment.sellerService) || 0);

  const productQualityScore = productQuality * 12; // Max 60 points
  const sellerServiceScore = sellerService * 8; // Max 40 points

        const positiveSentimentScore = (Number(sentiment.positive) || 0) * 0.5; // Max 50 points
        const negativeSentimentPenalty = (Number(sentiment.negative) || 0) * -0.3; // Penalty
        
        // Topic diversity bonus
        const topicCount = Object.keys(aspects).length;
        const topicDiversityScore = Math.min(topicCount * 2, 20); // Max 20 points
        
        // Praise vs Complaints ratio
        const praiseCount = praiseComplaints.praise.length;
        const complaintCount = praiseComplaints.complaints.length;
        const praiseComplaintScore = (praiseCount - complaintCount) * 3; // Variable points
        
        // Review volume bonus (logarithmic to avoid overwhelming influence)
        const reviewVolumeScore = Math.min(Math.log10((Number(product.numberOfReviews) || 1) + 1) * 10, 25);
        
        const totalScore = 
          starRatingScore + 
          productQualityScore + 
          sellerServiceScore + 
          positiveSentimentScore + 
          negativeSentimentPenalty +
          topicDiversityScore +
          praiseComplaintScore +
          reviewVolumeScore;

        return {
          product,
          score: totalScore,
          breakdown: {
            starRating: starRatingScore,
            productQuality: productQualityScore,
            sellerService: sellerServiceScore,
            positiveSentiment: positiveSentimentScore,
            negativePenalty: negativeSentimentPenalty,
            topicDiversity: topicDiversityScore,
            praiseComplaint: praiseComplaintScore,
            reviewVolume: reviewVolumeScore
          }
        };
      });

      // Sort by score descending
      scored.sort((a, b) => b.score - a.score);
      
      return scored;
    };

    // Recalculate ranking when data changes
  useEffect(() => {
    if (!loading && 
        !loadingPraiseComplaints && 
        !loadingQualityService && // ✅ ADD THIS
        Object.keys(sentimentData).length > 0) {
      const ranked = calculateRanking();
      setRankedProducts(ranked);
    }
  }, [
    loading, 
    loadingPraiseComplaints, 
    loadingQualityService, // ✅ ADD THIS
    sentimentData, 
    aspectData, 
    praiseComplaintsData, 
    qualityServiceRatings, // ✅ ADD THIS
    products
  ]);

    const fetchPraiseComplaints = async (productsList) => {
      setLoadingPraiseComplaints(true);
      const results = {};
      
      await Promise.all(
        productsList.map(async (product) => {
          try {
            const response = await fetch(
              `http://localhost:8000/praise_complaints?name=${encodeURIComponent(product.name)}`
            );
            const data = await response.json();
            
            results[product.name] = {
              praise: data.praise || [],
              complaints: data.complaints || []
            };
          } catch (error) {
            console.error(`Error fetching praise/complaints for ${product.name}:`, error);
            results[product.name] = {
              praise: [],
              complaints: []
            };
          }
        })
      );
      
      setPraiseComplaintsData(results);
      setLoadingPraiseComplaints(false);
    };

    const fetchReviewsForProducts = async (productsList, filterByProduct = {}) => {
      const allReviewsResults = { ...allReviews };
      const loadingStates = {};
      
      await Promise.all(
        productsList.map(async (product) => {
          loadingStates[product.name] = true;
          setLoadingReviews(prev => ({ ...prev, [product.name]: true }));
          
          try {
            const filter = filterByProduct[product.name] || reviewFilters[product.name] || 'all';
            
            const params = new URLSearchParams();
            params.append('name', product.name);
            
            if (filter !== 'all' && !['1star', '2star', '3star', '4star', '5star'].includes(filter)) {
              params.append('sentiment', filter);
            }
            
            const response = await fetch(
              `http://localhost:8000/aspect_reviews?${params.toString()}`
            );
            const data = await response.json();
            
            if (data.reviews) {
              let filteredReviews = data.reviews;
              
              // Filter by star rating
              if (filter === '5star') {
                filteredReviews = filteredReviews.filter(r => r.rating === 5);
              } else if (filter === '4star') {
                filteredReviews = filteredReviews.filter(r => r.rating === 4);
              } else if (filter === '3star') {
                filteredReviews = filteredReviews.filter(r => r.rating === 3);
              } else if (filter === '2star') {
                filteredReviews = filteredReviews.filter(r => r.rating === 2);
              } else if (filter === '1star') {
                filteredReviews = filteredReviews.filter(r => r.rating === 1);
              }
              
              const seen = new Set();
              const uniqueReviews = [];
              
              for (const review of filteredReviews) {
                const key = review.text.trim().toLowerCase();
                if (!seen.has(key)) {
                  seen.add(key);
                  uniqueReviews.push(review);
                }
              }
              
              // Store all reviews
              allReviewsResults[product.name] = uniqueReviews;
            } else {
              allReviewsResults[product.name] = [];
            }
          } catch (error) {
            console.error(`Error fetching reviews for ${product.name}:`, error);
            allReviewsResults[product.name] = [];
          } finally {
            loadingStates[product.name] = false;
            setLoadingReviews(prev => ({ ...prev, [product.name]: false }));
          }
        })
      );

      
      setAllReviews(allReviewsResults);
      // Reset to page 0 when fetching new reviews
      const newPages = {};
      productsList.forEach(product => {
        newPages[product.name] = 0;
      });
      setReviewPages(prev => ({ ...prev, ...newPages }));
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
          className={`star-icon-ier ${i < Math.floor(rating) ? 'filled-ier' : 'empty-ier'}`}
        />
      ));
    };

    const getColorClass = (value) => {
      const v = Number(value || 0);
      if (v >= 4.5) return 'excellent-ier';
      if (v >= 4.0) return 'good-ier';
      if (v >= 3.5) return 'average-ier';
      return 'poor-ier';
    };

    const getRankIcon = (rank) => {
      if (rank === 0) return <Trophy size={28} className="rank-icon-gold" />;
      if (rank === 1) return <Award size={28} className="rank-icon-silver" />;
      if (rank === 2) return <Medal size={28} className="rank-icon-bronze" />;
      return <span className="rank-number">{rank + 1}</span>;
    };

    const getRankClass = (rank) => {
      if (rank === 0) return 'rank-1';
      if (rank === 1) return 'rank-2';
      if (rank === 2) return 'rank-3';
      return 'rank-other';
    };

    const getExplanation = (rankedItem, rank) => {
      const { product, breakdown } = rankedItem;
      const sentiment = sentimentData[product.name] || {};
      const qualityService = qualityServiceRatings[product.name] || {}; 
      
      const strengths = [];
      const weaknesses = [];

      // Analyze strengths
      if (breakdown.starRating >= 60) strengths.push(`excellent ${Number(product.starRating).toFixed(1)}★ rating`);
      if (breakdown.productQuality >= 48) {
    const qualityValue = qualityService.productQuality || (breakdown.productQuality / 12);
    strengths.push(`superior product quality (${qualityValue.toFixed(1)}/5.0)`);
  }

  if (breakdown.sellerService >= 32) {
    const serviceValue = qualityService.sellerService || (breakdown.sellerService / 8);
    strengths.push(`outstanding seller service (${serviceValue.toFixed(1)}/5.0)`);
  }
      if (breakdown.positiveSentiment >= 40) strengths.push(`high positive sentiment (${sentiment.positive.toFixed(0)}%)`);
      if (breakdown.topicDiversity >= 15) strengths.push('diverse customer feedback topics');
      if (breakdown.praiseComplaint > 5) strengths.push('significantly more praise than complaints');
      if (breakdown.reviewVolume >= 20) strengths.push('strong review volume');

      // Analyze weaknesses
      if (breakdown.starRating < 45) weaknesses.push('lower overall rating');
      if (breakdown.productQuality < 36) weaknesses.push('room for product quality improvement');
      if (breakdown.negativePenalty < -10) weaknesses.push(`notable negative sentiment (${sentiment.negative.toFixed(0)}%)`);
      if (breakdown.praiseComplaint < -3) weaknesses.push('more complaints than praise');
      if (breakdown.topicDiversity < 8) weaknesses.push('limited feedback diversity');

      let explanation = '';
      
      if (rank === 0) {
        explanation = `🏆 Ranked #1 with the highest overall score. Key strengths: ${strengths.slice(0, 3).join(', ')}.`;
      } else if (rank === 1) {
        explanation = `🥈 Ranked #2 with strong performance. Highlights: ${strengths.slice(0, 2).join(', ')}. ${weaknesses.length > 0 ? `Area to improve: ${weaknesses[0]}.` : ''}`;
      } else if (rank === 2) {
        explanation = `🥉 Ranked #3 with solid metrics. ${strengths.length > 0 ? `Strengths: ${strengths.slice(0, 2).join(', ')}.` : ''} ${weaknesses.length > 0 ? `Could improve: ${weaknesses.slice(0, 2).join(', ')}.` : ''}`;
      } else {
        explanation = `Ranked #${rank + 1}. ${strengths.length > 0 ? `Positive aspects: ${strengths[0]}.` : ''} ${weaknesses.length > 0 ? `Areas needing attention: ${weaknesses.slice(0, 2).join(', ')}.` : ''}`;
      }

      return explanation;
    };

    const handleFilterChange = (productName, filter) => {
      setReviewFilters(prev => ({
        ...prev,
        [productName]: filter
      }));
      
      // Reset page to 0 when filter changes
      setReviewPages(prev => ({
        ...prev,
        [productName]: 0
      }));
      
      const product = products.find(p => p.name === productName);
      if (product) {
        fetchReviewsForProducts([product], { [productName]: filter });
      }
    };

    const handlePageChange = (productName, direction) => {
      setReviewPages(prev => {
        const currentPage = prev[productName] || 0;
        const newPage = direction === 'next' ? currentPage + 1 : currentPage - 1;
        return {
          ...prev,
          [productName]: Math.max(0, newPage)
        };
      });
    };

    const getFilteredReviews = (productName) => {
      const allProductReviews = allReviews[productName] || [];
      const currentPage = reviewPages[productName] || 0;
      const reviewsPerPage = 5;
      const startIndex = currentPage * reviewsPerPage;
      const endIndex = startIndex + reviewsPerPage;
      
      return allProductReviews.slice(startIndex, endIndex);
    };

    const getTotalPages = (productName) => {
      const allProductReviews = allReviews[productName] || [];
      const reviewsPerPage = 5;
      return Math.ceil(allProductReviews.length / reviewsPerPage);
    };

    if (loading) {
      return (
        <div className="loading-container-ier">
          <div className="spinner-large-ier"></div>
          <p>Analyzing products...</p>
        </div>
      );
    }

    return (
      <div className="compare-container-ier">
        {/* Header Section */}
        <div className="compare-header-ier">
          <button className="back-button-ier" onClick={() => navigate('/app/compare')}>
            <ArrowLeft size={20} />
            Back to Selection
          </button>
          <h1 className="compare-title-ier">
            Product <span>Comparison</span>
          </h1>
          <p className="compare-subtitle-ier">
            Side-by-side analysis of your selected products
          </p>
        </div>

        {/* RANKING SIDEBAR - SLIDE IN/OUT */}
        {rankedProducts.length > 0 && (
          <>
            {/* Toggle Button */}
            <button 
              className="ranking-toggle-btn"
              onClick={() => setIsRankingOpen(!isRankingOpen)}
              aria-label="Toggle ranking panel"
            >
              {isRankingOpen ? <ChevronLeft size={24} /> : <ChevronRight size={24} />}
              <span className="ranking-toggle-text">
                {isRankingOpen ? 'Hide' : 'View'} Rankings
              </span>
            </button>

            {/* Overlay */}
            {isRankingOpen && (
              <div 
                className="ranking-overlay" 
                onClick={() => setIsRankingOpen(false)}
              />
            )}

            {/* Sidebar Panel */}
            <div className={`ranking-sidebar ${isRankingOpen ? 'open' : ''}`}>
              <div className="ranking-sidebar-header">
                <div className="ranking-sidebar-title">
                  <Trophy size={24} className="ranking-title-icon" />
                  <h2>Product Rankings</h2>
                </div>
                <button 
                  className="ranking-close-btn"
                  onClick={() => setIsRankingOpen(false)}
                  aria-label="Close rankings"
                >
                  <ChevronLeft size={24} />
                </button>
              </div>

              <div className="ranking-sidebar-content">
                {rankedProducts.map((rankedItem, index) => {
                  const { product, score, breakdown } = rankedItem;
                  const sentiment = sentimentData[product.name] || {};

                  return (
                    <div key={product.name} className={`ranking-card-sidebar ${getRankClass(index)}`}>
    <div className="ranking-badge-sidebar">
      {getRankIcon(index)}
    </div>

    <div className="ranking-main-wrapper">
      {/* Left: All existing content */}
      <div className="ranking-content-sidebar">
        <div className="ranking-header-sidebar">
          <img
            src={product.image || 'https://via.placeholder.com/60'}
            alt={product.name}
            className="ranking-image-sidebar"
          />
          <div className="ranking-info-sidebar">
            <h3 className="ranking-product-name-sidebar">{product.name}</h3>
            <div className="ranking-score-sidebar">
              Score: <strong>{score.toFixed(1)}</strong>/300
            </div>
          </div>
        </div>

        <div className="ranking-explanation-sidebar">
          <p>{getExplanation(rankedItem, index)}</p>
        </div>

        <div className="ranking-metrics-sidebar">
          <div className="metric-mini-sidebar">
            <span className="metric-mini-label-sidebar">Rating</span>
            <span className="metric-mini-value-sidebar">{Number(product.starRating).toFixed(1)}★</span>
          </div>
  <div className="metric-mini-sidebar">
    <span className="metric-mini-label-sidebar">Quality</span>
    <span className="metric-mini-value-sidebar">
      {qualityServiceRatings[product.name]?.productQuality !== null 
        ? `${qualityServiceRatings[product.name].productQuality.toFixed(1)}/5`
        : `${Number(sentiment.productQuality || 0).toFixed(1)}/5`}
    </span>
  </div>

  <div className="metric-mini-sidebar">
    <span className="metric-mini-label-sidebar">Service</span>
    <span className="metric-mini-value-sidebar">
      {qualityServiceRatings[product.name]?.sellerService !== null 
        ? `${qualityServiceRatings[product.name].sellerService.toFixed(1)}/5`
        : `${Number(sentiment.sellerService || 0).toFixed(1)}/5`}
    </span>
  </div>        <div className="metric-mini-sidebar">
            <span className="metric-mini-label-sidebar">Positive</span>
            <span className="metric-mini-value-sidebar">{sentiment.positive.toFixed(0)}%</span>
          </div>
          <div className="metric-mini-sidebar">
            <span className="metric-mini-label-sidebar">Reviews</span>
            <span className="metric-mini-value-sidebar">{(product.numberOfReviews || 0).toLocaleString()}</span>
          </div>
        </div>

        <details className="score-breakdown-sidebar">
          <summary>View Score Breakdown</summary>
          <div className="breakdown-grid-sidebar">
            <div className="breakdown-item-sidebar">
              <span>Star Rating:</span>
              <span>{breakdown.starRating.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Product Quality:</span>
              <span>{breakdown.productQuality.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Seller Service:</span>
              <span>{breakdown.sellerService.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Positive Sentiment:</span>
              <span>{breakdown.positiveSentiment.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Negative Penalty:</span>
              <span>{breakdown.negativePenalty.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Topic Diversity:</span>
              <span>{breakdown.topicDiversity.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Praise/Complaints:</span>
              <span>{breakdown.praiseComplaint.toFixed(1)} pts</span>
            </div>
            <div className="breakdown-item-sidebar">
              <span>Review Volume:</span>
              <span>{breakdown.reviewVolume.toFixed(1)} pts</span>
            </div>
          </div>
        </details>
      </div>
  {/* Right: Shop Badge - With Image and Shop Name */}
  <div className="ranking-shop-column">
    {loadingShops ? (
      <div className="shop-loading-container">
        <div className="spinner-ier"></div>
      </div>
    ) : (
      <div className="shop-container-vertical">
        {/* Shop Image */}
        {shopDetails[product.name]?.shopImage && (
          <div className="shop-image-wrapper">
            <img 
              src={shopDetails[product.name].shopImage} 
              alt={shopDetails[product.name].shopName}
              className="shop-image-display"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}
        
        <div className="shop-icon-large">🏪</div>
        <div className="shop-text-available">AVAILABLE</div>
        <div className="shop-text-at">AT</div>
        
        {/* Shop Name Box */}
        <div className="shop-platform-box">
          <span className="shop-platform-text">
            {shopDetails[product.name]?.shopName || product.platform}
          </span>
        </div>
        
        {/* Optional: Shop Description */}
        {shopDetails[product.name]?.shopDescription && (
          <div className="shop-description-text">
            {shopDetails[product.name].shopDescription.length > 60 
              ? `${shopDetails[product.name].shopDescription.substring(0, 60)}...` 
              : shopDetails[product.name].shopDescription}
          </div>
        )}
        
        {/* Optional: Visit Shop Link */}
        {/* ✅ Changed to product URL instead of shop URL */}
            <a 
              href={product.productURL || '#'} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="visit-shop-btnies"
              style={{
                pointerEvents: product.productURL ? 'auto' : 'none',
                opacity: product.productURL ? 1 : 0.5
              }}
            >
              View Product <ChevronRight size={18} />
            </a>
      </div>
    )}
  </div>
    </div>
  </div>
                  
                    
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Section 1: Product Overview */}
        <div className="section-divider-ier">
          <div className="section-label-ier">
            <span className="section-number-ier">1</span>
            <span className="section-text-ier">Product Overview</span>
          </div>
        </div>

        <div className="product-overview-section-ier">
          <div className="product-grid-ier">
            {products.map((product, index) => {
              const sentiment = sentimentData[product.name] || {};

              return (
                <div key={product.name} className="product-card-ier">
                  <div className="product-image-wrapper-ier">
                    <img
                      src={product.image || 'https://via.placeholder.com/150'}
                      alt={product.name}
                      className="product-image-ier"
                    />
                    <div className="product-badge-ier">{product.platform}</div>
                  </div>

                  <div className="product-info-ier">
                    <h3 className="product-name-ier">{product.name}</h3>

                    <div className="product-platform-ier">
                      Sold on: {product.platform}
                    </div>

                    <div className="rating-container-ier">
                      <div className="stars-wrapper-ier">{renderStars(product.starRating)}</div>
                      <div className="rating-details-ier">
                        <div className="rating-score-ier">
                          {Number(product.starRating || 0).toFixed(1)}
                        </div>
                        <div className="rating-count-ier">
                          {product.numberOfReviews?.toLocaleString() || 0} reviews
                        </div>
                      </div>
                    </div>

                    {/* ✅ CONDITIONAL DISPLAY: Only show if ratings exist */}
  {!loadingQualityService && qualityServiceRatings[product.name]?.hasRatings && (
    <div className="quality-metrics-ier">
      <div className="metric-row-ier">
        <span className="metric-label-ier">Product Quality:</span>
        <span className={`metric-value-ier ${getColorClass(qualityServiceRatings[product.name]?.productQuality)}`}>
          {Number(qualityServiceRatings[product.name]?.productQuality || 0).toFixed(1)} / 5.0
        </span>
      </div>

      <div className="metric-row-ier">
        <span className="metric-label-ier">Seller Service:</span>
        <span className={`metric-value-ier ${getColorClass(qualityServiceRatings[product.name]?.sellerService)}`}>
          {Number(qualityServiceRatings[product.name]?.sellerService || 0).toFixed(1)} / 5.0
        </span>
      </div>
    </div>
  )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Sentiment & Topic Analysis */}
        <div className="section-divider-ier">
          <div className="section-label-ier">
            <span className="section-number-ier">2</span>
            <span className="section-text-ier">Sentiment & Topic Analysis</span>
          </div>
        </div>

        <div className="analytics-section-ier">
          <div className="analytics-grid-ier">
            {/* Sentiment Analysis */}
            <div className="sentiment-subsection-ier">
              {products.map((product) => {
                const s = sentimentData[product.name] || {};
                const positive = Number(s.positive || 0);
                const neutral = Number(s.neutral || 0);
                const negative = Number(s.negative || 0);

                return (
                  <div key={product.name} className="sentiment-card-ier">
                    <div className="sentiment-header-ier">
                      <h3 className="sentiment-title-ier">{product.name}</h3>
                      <div className="sentiment-icon-ier">
                        <TrendingUp size={20} />
                      </div>
                    </div>

                    <div className="sentiment-bar-container-ier">
                      <div className="sentiment-segment-ier positive-ier" style={{ width: `${positive}%` }} />
                      <div className="sentiment-segment-ier neutral-ier" style={{ width: `${neutral}%` }} />
                      <div className="sentiment-segment-ier negative-ier" style={{ width: `${negative}%` }} />
                    </div>

                    <div className="sentiment-legend-ier">
                      <div className="legend-item-ier">
                        <span className="legend-dot-ier positive-ier"></span>
                        <span className="legend-text-ier">
                          Positive: <span className="legend-value-ier">{positive.toFixed(0)}%</span>
                        </span>
                      </div>

                      <div className="legend-item-ier">
                        <span className="legend-dot-ier neutral-ier"></span>
                        <span className="legend-text-ier">
                          Neutral: <span className="legend-value-ier">{neutral.toFixed(0)}%</span>
                        </span>
                      </div>

                      <div className="legend-item-ier">
                        <span className="legend-dot-ier negative-ier"></span>
                        <span className="legend-text-ier">
                          Negative: <span className="legend-value-ier">{negative.toFixed(0)}%</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Key Topic Analysis */}
            <div className="topic-subsection-ier">
              <div className="topic-grid-ier">
                {products.map((product) => {
                  const aspects = aspectData[product.name] || {};
                  const aspectEntries = Object.entries(aspects).sort((a, b) => b[1] - a[1]);
                  const maxCount = aspectEntries.length > 0 ? aspectEntries[0][1] : 1;

                  return (
                    <div key={product.name} className="topic-card-ier">
                      <div className="topic-card-header-ier">
                        <h3 className="topic-card-title-ier">{product.name}</h3>
                        <span className="topic-count-badge-ier">
                          {aspectEntries.length} topics
                        </span>
                      </div>

                      {aspectEntries.length === 0 ? (
                        <p className="no-topics-ier">No topic data available</p>
                      ) : (
                        <div className="topic-bars-wrapper-ier">
                          {aspectEntries.map(([aspect, count]) => {
                            const percentage = (count / maxCount) * 100;

                            return (
                              <div key={aspect} className="topic-row-ier">
                                <span className="topic-label-ier">{aspect}</span>
                                <div className="topic-bar-track-ier">
                                  <div
                                    className="topic-bar-fill-ier"
                                    style={{ width: `${percentage}%` }}
                                  >
                                    <span className="topic-bar-value-ier">{count}</span>
                                  </div>
                                </div>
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
          </div>
        </div>

        {/* Section 3: Praise & Complaints */}
        <div className="section-divider-ier">
          <div className="section-label-ier">
            <span className="section-number-ier">3</span>
            <span className="section-text-ier">Praise & Complaints</span>
          </div>
        </div>

        <div className="praise-complaints-section-ier">
          <div className="praise-complaints-grid-ier">
            {products.map((product) => {
              const data = praiseComplaintsData[product.name] || { praise: [], complaints: [] };

              return (
                <div key={product.name} className="praise-complaints-card-ier">
                  <div className="praise-complaints-header-ier">
                    <h3 className="praise-complaints-title-ier">{product.name}</h3>
                  </div>

                  {loadingPraiseComplaints ? (
                    <div className="praise-complaints-loading-ier">
                      <div className="spinner-ier"></div>
                      <p>Analyzing reviews...</p>
                    </div>
                  ) : (
                    <>
                      {/* Most Praised */}
                      <div className="praise-section-ier">
                        <div className="section-header-ier">
                          <ThumbsUp size={20} className="icon-praise-ier" />
                          <h4>Most Praised</h4>
                        </div>
                        
                        {data.praise.length === 0 ? (
                          <p className="no-data-ier">No significant praise patterns found</p>
                        ) : (
                          <ul className="praise-list-ier">
                            {data.praise.map((item, idx) => (
                              <li key={idx} className="praise-item-ier">
                                <span className="praise-text-ier">{item.text}</span>
                                {item.count > 1 && (
                                  <span className="mention-count-ier">({item.count} mentions)</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Common Complaints */}
                      <div className="complaints-section-ier">
                        <div className="section-header-ier">
                          <ThumbsDown size={20} className="icon-complaint-ier" />
                          <h4>Common Complaints</h4>
                        </div>
                        
                        {data.complaints.length === 0 ? (
                          <p className="no-data-ier">No significant complaint patterns found</p>
                        ) : (
                          <ul className="complaints-list-ier">
                            {data.complaints.map((item, idx) => (
                              <li key={idx} className="complaint-item-ier">
                                <span className="complaint-text-ier">{item.text}</span>
                                {item.count > 1 && (
                                  <span className="mention-count-ier">({item.count} mentions)</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 4: Review Explorer */}
        <div className="section-divider-ier">
          <div className="section-label-ier">
            <span className="section-number-ier">4</span>
            <span className="section-text-ier">Review Explorer</span>
          </div>
        </div>

        <div className="review-explorer-section-ier">
          <div className="review-explorer-grid-ier">
            {products.map((product) => {
              const filteredReviews = getFilteredReviews(product.name);
              const currentFilter = reviewFilters[product.name] || 'all';
              const currentPage = reviewPages[product.name] || 0;
              const totalPages = getTotalPages(product.name);
              const allProductReviews = allReviews[product.name] || [];

              return (
                <div key={product.name} className="review-card-ier">
                  <div className="review-card-header-ier">
                    <h3 className="review-card-title-ier">{product.name}</h3>
                  </div>

                  <div className="review-card-body-ier">
                    {/* Filter Buttons */}
                    <div className="filter-buttons-ier">
                      <button
                        className={`filter-btn-ier ${currentFilter === 'all' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, 'all')}
                      >
                        All Reviews
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === 'positive' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, 'positive')}
                      >
                        Positive
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === 'neutral' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, 'neutral')}
                      >
                        Neutral
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === 'negative' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, 'negative')}
                      >
                        Negative
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === '5star' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, '5star')}
                      >
                        ★ 5 Star
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === '4star' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, '4star')}
                      >
                        ★ 4 Star
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === '3star' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, '3star')}
                      >
                        ★ 3 Star
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === '2star' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, '2star')}
                      >
                        ★ 2 Star
                      </button>
                      <button
                        className={`filter-btn-ier ${currentFilter === '1star' ? 'active-ier' : ''}`}
                        onClick={() => handleFilterChange(product.name, '1star')}
                      >
                        ★ 1 Star
                      </button>
                    </div>

                    {/* Reviews List */}
                    <div className="reviews-list-ier">
                      {loadingReviews[product.name] ? (
                        <div className="reviews-loading-ier">
                          <div className="spinner-ier"></div>
                          <p>Loading reviews...</p>
                        </div>
                      ) : filteredReviews.length === 0 ? (
                        <p className="no-reviews-ier">No reviews found with the selected filter.</p>
                      ) : (
                        filteredReviews.map((review, idx) => (
                          <div key={idx} className="review-item-ier">
                            <div className="review-item-header-ier">
                              <div className="review-stars-ier">
                                {renderStars(review.rating)}
                              </div>
                              <span className="reviewer-name-ier">
                                <div className="reviewer-avatar-ier">
                                  <User size={14} />
                                </div>
                                {review.user || 'Anonymous'}
                              </span>
                            </div>
                            <p className="review-text-ier">{review.text}</p>
                            {review.overall_sentiment && (
                              <span className={`sentiment-tag-ier ${review.overall_sentiment.toLowerCase()}-ier`}>
                                {review.overall_sentiment}
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* Pagination Controls */}
                    {!loadingReviews[product.name] && allProductReviews.length > 0 && (
                      <div className="pagination-controls-ier">
                        <button
                          className="pagination-btn-ier"
                          onClick={() => handlePageChange(product.name, 'prev')}
                          disabled={currentPage === 0}
                        >
                          <ChevronLeft size={20} />
                          Previous
                        </button>
                        
                        <span className="pagination-info-ier">
                          Page {currentPage + 1} of {totalPages}
                        </span>
                        
                        <button
                          className="pagination-btn-ier"
                          onClick={() => handlePageChange(product.name, 'next')}
                          disabled={currentPage >= totalPages - 1}
                        >
                          Next
                          <ChevronRight size={20} />
                        </button>
                      </div>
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
