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
import { Star, User, ChevronLeft, TrendingUp, MessageSquare, ChevronRight, ChevronLeft as ChevronLeftIcon, ChevronDown } from "lucide-react";
import "./ProductDetails.css";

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

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, ChartTooltip, ChartLegend);

function ProductDetails() {
  const { productId } = useParams();
  const navigate = useNavigate();

  // Product & Shop States
  const [product, setProduct] = useState(null);
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Image gallery states
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [productImages, setProductImages] = useState([]);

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

  // Praises & Complaints States
  const [praises, setPraises] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loadingPraises, setLoadingPraises] = useState(true);

  // Star Rating Sentiment States
  const [starRatingData, setStarRatingData] = useState([]);
  const [loadingStarRating, setLoadingStarRating] = useState(true);

  // Detailed Reviews States
  const [detailedReviews, setDetailedReviews] = useState([]);
  const [loadingDetailedReviews, setLoadingDetailedReviews] = useState(false);
  const [selectedSentimentFilter, setSelectedSentimentFilter] = useState('all');
  const [selectedAspectFilter, setSelectedAspectFilter] = useState('all');
  const [showStarButtons, setShowStarButtons] = useState(false);
  const [selectedStarRating, setSelectedStarRating] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const reviewsPerPage = 10;
  const [descriptionOpen, setDescriptionOpen] = useState(false);

  // ─── Helpers ─────────────────────────
  const renderStars = (rating = 0) =>
    Array.from({ length: 5 }, (_, i) => (
      <Star 
        key={i} 
        className={`star-iconies ${i < Math.floor(rating) ? "filledies" : ""}`}
        size={20}
      />
    ));

  // Get available aspects from aspectChartData (Key Features)
  const availableAspects = useMemo(() => {
    return aspectChartData.map(aspect => aspect.aspect).sort();
  }, [aspectChartData]);
  
  // Create a set of available aspects (lowercase) for quick lookup
  const availableAspectsSet = useMemo(() => {
    return new Set(availableAspects.map(a => a.toLowerCase()));
  }, [availableAspects]);

  const productCountMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (p.shopId) {
        map[p.shopId] = (map[p.shopId] || 0) + 1;
      }
    });
    return map;
  }, [products]);
  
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
    
    return filtered;
  }, [detailedReviews, selectedStarRating]);

  // Paginated reviews
const paginatedReviews = useMemo(() => {
  const startIndex = (currentPage - 1) * reviewsPerPage;
  const endIndex = startIndex + reviewsPerPage;
  return uniqueReviews.slice(startIndex, endIndex);
}, [uniqueReviews, currentPage, reviewsPerPage]);

const totalPages = Math.ceil(uniqueReviews.length / reviewsPerPage);
  
  const currentKeywords = keywordFilter === "positive" ? positiveKeywords : negativeKeywords;

  // Image navigation handlers
  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? productImages.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === productImages.length - 1 ? 0 : prev + 1));
  };

  // ─── Fetch Reviews with New API ─────────────────────────
  useEffect(() => {
    if (!productId) return;

    const fetchReviews = async () => {
      setCurrentPage(1); // Reset to first page on filter change
      setLoadingDetailedReviews(true);
      try {
        const params = new URLSearchParams();
        params.append('name', productId);
        
        if (selectedAspectFilter !== 'all') {
          params.append('aspect', selectedAspectFilter);
        }
        
        if (selectedSentimentFilter !== 'all') {
          params.append('sentiment', selectedSentimentFilter);
        }

        const response = await fetch(
          `http://localhost:8000/aspect_reviews?${params.toString()}`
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
  }, [productId, selectedAspectFilter, selectedSentimentFilter]);

  // ─── Fetch Keywords ─────────────────────────
  useEffect(() => {
    if (!productId) return;

    const fetchKeywords = async () => {
      setLoadingKeywords(true);
      try {
        const posRes = await fetch(
          `http://localhost:8000/extract_keywords?name=${encodeURIComponent(productId)}&sentiment=positive&top_n=7`
        );
        const posData = await posRes.json();
        setPositiveKeywords(posData.keywords || []);

        const negRes = await fetch(
          `http://localhost:8000/extract_keywords?name=${encodeURIComponent(productId)}&sentiment=negative&top_n=7`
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
  }, [productId]);

  // ─── Fetch Praises & Complaints ─────────────────────────
  useEffect(() => {
    if (!productId) return;

    const fetchPraises = async () => {
      setLoadingPraises(true);
      try {
        const res = await fetch(
          `http://localhost:8000/top_praises_complaints?name=${encodeURIComponent(productId)}`
        );
        const data = await res.json();
        setPraises(data.praises || []);
        setComplaints(data.complaints || []);
      } catch (err) {
        console.error("Failed to fetch praises/complaints:", err);
      } finally {
        setLoadingPraises(false);
      }
    };

    fetchPraises();
  }, [productId]);

  // ─── Fetch Star Rating Sentiment ─────────────────────────
  useEffect(() => {
    if (!productId) return;

    const fetchStarRatingSentiment = async () => {
      setLoadingStarRating(true);
      try {
        const response = await fetch(
          `http://localhost:8000/sentiment_by_star_rating?name=${encodeURIComponent(productId)}`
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
  }, [productId]);

  // ─── Fetch Main Data ─────────────────────────
  useEffect(() => {
    if (!productId) return;

    const fetchData = async () => {
      setLoading(true);
      setLoadingSentiment(true);
      setSentimentError(null);
      setSentimentData([]);
      setShop(null);

      try {
        // 1. Get ALL product metadata from CSV via backend API
        const productRes = await fetch(
          `http://localhost:8000/product_info/${productId}`
        );
        if (!productRes.ok) throw new Error("Product not found");
        const productData = await productRes.json();

        // Initialize product images from CSV (Image 1, Image 2, Image 3)
        const images = productData.images || [productData.image];
        setProductImages(images.filter(img => img));

        // Star rating and total reviews come directly from CSV
        const starRating = productData.starRating || 0;
        const numberOfReviews = productData.totalReviews || 0;

        // Set the product state
        setProduct({ ...productData, starRating, numberOfReviews });

        // 2. Get shop data (comes from CSV via product_info)
        if (productData.shopName) {
          // Get all products to calculate shop average rating
          const allProductsRes = await fetch("http://localhost:8000/all_products");
          const allProductsData = await allProductsRes.json();
          const allProducts = allProductsData.products || [];
          setProducts(allProducts);

          // Filter products by same shop name
          const shopProducts = allProducts.filter(
            (p) => p.shopName === productData.shopName
          );
          const productCount = shopProducts.length;
          const totalRating = shopProducts.reduce(
            (sum, p) => sum + (p.starRating || 0), 0
          );
          const avgRating = productCount ? totalRating / productCount : 0;

          setShop({
            id: productData.shopName.toLowerCase().replace(/ /g, "_"),
            shopName: productData.shopName,
            shopImage: productData.shopImage || "",
            shopURL: productData.shopLink || "",
            platform: productData.platform || "",
            averageRating: avgRating,
            productCount,
          });
        } else {
          // Still fetch all products for related products section
          const allProductsRes = await fetch("http://localhost:8000/all_products");
          const allProductsData = await allProductsRes.json();
          setProducts(allProductsData.products || []);
        }

        // 3. Fetch aspect sentiment chart
        try {
          const aspectRes = await fetch(
            `http://localhost:8000/aspect_sentiment_chart?name=${encodeURIComponent(productId)}`
          );
          const aspectJson = await aspectRes.json();
          setAspectChartData(aspectJson.chartData || []);
        } catch (err) {
          console.error("Failed to fetch aspect sentiment:", err);
        }

        // 4. Fetch sentiment analysis
        try {
          const sentimentRes = await fetch(
            `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(productId)}`
          );
          const sentimentJson = await sentimentRes.json();

          if (!sentimentJson.error) {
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
          } else {
            setSentimentError(sentimentJson.error);
          }
        } catch (err) {
          setSentimentError("Failed to fetch sentiment data");
        }
      } catch (err) {
        console.error(err);
        setSentimentError("⚠️ Failed to fetch data. Try again later.");
      } finally {
        setLoading(false);
        setLoadingSentiment(false);
      }
    };

    fetchData();
  }, [productId]);

  if (loading || !product) {
    return (
      <div className="loading-container-purple">
        <div className="spinner-large"></div>
        <p>Loading product details...</p>
      </div>
    );
  }

  return (
    <div className="page-wrapperies">
      {/* Product Overview Section */}
      <div className="product-overviewies">
        <div className="overview-containeries">
          <div className="overview-accenties"></div>
          <button className="back-btnies" onClick={() => navigate(-1)}>
            <ChevronLeft size={20} /> Back to Products
          </button>

          {/* Product Images */}
          <div className="product-imageries">
            <div className="main-image-containeries">
              {productImages.length > 1 && (
                <>
                  <button 
                    className="image-nav-btnies prev-btnies"
                    onClick={handlePrevImage}
                    disabled={productImages.length <= 1}
                  >
                    <ChevronLeftIcon size={20} />
                  </button>
                  <button 
                    className="image-nav-btnies next-btnies"
                    onClick={handleNextImage}
                    disabled={productImages.length <= 1}
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
              <img
                src={productImages[currentImageIndex] || "https://via.placeholder.com/400"}
                alt={product.name}
              />
              {productImages.length > 1 && (
                <div className="image-counteries">
                  <span>{currentImageIndex + 1}</span> / {productImages.length}
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {productImages.length > 1 && (
              <div className="thumbnail-galleryies">
                <div className="thumbnail-wrapperies">
                  {productImages.map((img, idx) => (
                    <div
                      key={idx}
                      className={`thumbnail-itemies ${idx === currentImageIndex ? "activies" : ""}`}
                      onClick={() => setCurrentImageIndex(idx)}
                    >
                      <img src={img} alt={`${product.name} ${idx + 1}`} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="product-infories">
            <div className="badges-containeries">
              <span className="platform-badgies">
                {product.platform}
              </span>
              {product.category && (
                <span className="category-tagies">{product.category}</span>
              )}
            </div>

            <h1 className="product-titleies">{product.name}</h1>

            <div className="rating-containeries">
              <div className="rating-scorees">
                <span className="score-numberies">{product.starRating.toFixed(1)}</span>
                <div className="stars-wrapperies">
                  {renderStars(product.starRating)}
                </div>
              </div>
              <div className="reviews-counties">
                <MessageSquare size={18} />
                <span>{(product.numberOfReviews || 0).toLocaleString()} reviews</span>
              </div>
            </div>

            <div className={`description-accordionies ${descriptionOpen ? 'openie' : ''}`}>
              <button 
                className="description-toggleies"
                onClick={() => setDescriptionOpen(!descriptionOpen)}
              >
                <span>Full product description</span>
                <ChevronDown size={20} className={`description-chevronies ${descriptionOpen ? 'rotatedies' : ''}`} />
              </button>
              {descriptionOpen && (
                <div className="description-contentries">
                  <p>{product.description || "No description available."}</p>
                </div>
              )}
            </div>

            {shop && (
  <div className="shop-cardies">
    <div className="shop-headeries">
      <div className="shop-logoes">
        {shop.shopImage ? (
          <img src={shop.shopImage} alt={shop.shopName} />
        ) : (
          <span>🏪</span>
        )}
      </div>
      <div className="shop-detailies">
        {/* ✅ Shop name now clickable - opens shop URL */}
        <a 
          href={shop.shopURL} 
          target="_blank" 
          rel="noopener noreferrer"
          style={{
            textDecoration: 'none',
            color: '#00ADB5',
            cursor: 'pointer',
            transition: 'color 0.3s ease'
          }}
          onMouseEnter={(e) => e.target.style.color = '#EEEEEE'}
          onMouseLeave={(e) => e.target.style.color = '#00ADB5'}
        >
          <h4 style={{ margin: 0 }}>{shop.shopName}</h4>
        </a>
        <div className="shop-statsies">
          <span>{shop.productCount} Products</span>
          <span>•</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            {renderStars(shop.averageRating)}
            <span>{shop.averageRating.toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
    {/* ✅ Changed to product URL instead of shop URL */}
    <a 
      href={product.productLink || '#'} 
      target="_blank" 
      rel="noopener noreferrer" 
      className="visit-shop-btnies"
      style={{
        pointerEvents: product.productLink ? 'auto' : 'none',
        opacity: product.productLink ? 1 : 0.5
      }}
    >
      View Product <ChevronRight size={18} />
    </a>
  </div>
)}
          </div>
        </div>
      </div>

      {/* Analytics Section */}
      <div className="analytics-sectionies">
        <div className="analytics-inneries">
          <div className="section-headeries">
            <TrendingUp size={32} />
            <h2>Analytics & Insights</h2>
          </div>

          <div className="analytics-gridies">
            {/* First Row - Donut and Rating */}
            <div className="chart-rowies">
              {/* Donut Chart */}
              <div className="chart-cardies donut-cardies">
                <div className="chart-headeries">
                  <div>
                    <h3>General Sentiment Summary</h3>
                    <p className="chart-subtitleies">"At a glance, what do people think"</p>
                  </div>
                </div>
                <div className="chart-bodies donut-bodies">
                  {loadingSentiment ? (
                    <p>⏳ Analyzing sentiment...</p>
                  ) : sentimentError ? (
                    <p>{sentimentError}</p>
                  ) : sentimentData.length === 0 ? (
                    <p>⚠️ No sentiment data available.</p>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie
                            data={sentimentData}
                            dataKey="value"
                            cx="50%"
                            cy="50%"
                            innerRadius={70}
                            outerRadius={110}
                            startAngle={90}
                            endAngle={450}
                          >
                            {sentimentData.map((entry, index) => (
                              <Cell key={index} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value, name) => [`${value} Reviews`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="legend-containeries">
                        {sentimentData.map((item, idx) => (
                          <div key={idx} className="legend-itemies">
                            <div className="legend-doties" style={{ backgroundColor: item.color }}></div>
                            <div className="legend-texties">
                              <strong>{item.name}</strong>
                              <span className="legend-percenties">{item.percent}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Star Rating Sentiment */}
              <div className="chart-cardies rating-cardies">
                <div className="chart-headeries">
                  <div>
                    <h3>Sentiment by Star Rating</h3>
                    <p className="chart-subtitleies">"See how star ratings match the review text"</p>
                  </div>
                </div>
                <div className="chart-bodies">
                  {loadingStarRating ? (
                    <p>⏳ Loading star rating analysis...</p>
                  ) : starRatingData.length === 0 ? (
                    <p>⚠️ No star rating data available.</p>
                  ) : (
                    (() => {
                      const labels = starRatingData.map(d => d.star);
                      const positiveData = starRatingData.map(d => d.positive);
                      const neutralData = starRatingData.map(d => d.neutral);
                      const negativeData = starRatingData.map(d => d.negative);

                      const chartData = {
                        labels: labels.map(star => `${star}★`),
                        datasets: [
                          {
                            label: 'Positive',
                            data: positiveData,
                            backgroundColor: '#10b981',
                            borderRadius: 6,
                          },
                          {
                            label: 'Neutral',
                            data: neutralData,
                            backgroundColor: '#fbbf24',
                            borderRadius: 6,
                          },
                          {
                            label: 'Negative',
                            data: negativeData,
                            backgroundColor: '#ef4444',
                            borderRadius: 6,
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
                              color: '#EEEEEE',
                              usePointStyle: true,
                              padding: 15,
                            },
                          },
                        },
                        scales: {
                          x: {
                            grid: { display: false },
                            ticks: { color: '#EEEEEE' },
                          },
                          y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(238, 238, 238, 0.1)' },
                            ticks: { color: '#EEEEEE' },
                          },
                        },
                      };

                      return (
                        <div style={{ width: '100%', height: '280px' }}>
                          <Bar data={chartData} options={chartOptions} />
                        </div>
                      );
                    })()
                  )}
                </div>
              </div>
            </div>

            {/* Aspect Sentiment Chart - Full Width */}
            <div className="chart-cardies chart-fullies">
              <div className="chart-headeries">
                <div>
                  <h3>Sentiment by Key Features</h3>
                  <p className="chart-subtitleies">"Tells you *WHY* people like or dislike the product"</p>
                </div>
              </div>
              <div className="chart-bodies" style={{ minHeight: '400px' }}>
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
                        legend: { 
                          position: "bottom",
                          labels: { color: '#EEEEEE' }
                        },
                      },
                      scales: {
                        x: {
                          stacked: true,
                          title: { 
                            display: true, 
                            text: "Number of Mentions",
                            color: '#EEEEEE'
                          },
                          grid: { color: 'rgba(238, 238, 238, 0.1)' },
                          ticks: { color: '#EEEEEE' },
                        },
                        y: { 
                          stacked: true,
                          grid: { display: false },
                          ticks: { color: '#EEEEEE' },
                        },
                      },
                    };

                    return (
                      <div style={{ width: '100%', height: '380px' }}>
                        <Bar data={data} options={options} />
                      </div>
                    );
                  })()
                )}
              </div>
            </div>

            {/* Praises & Complaints Section - Full Width */}
            <div className="chart-cardies chart-fullies">
              <div className="chart-headeries">
                <div>
                  <h3>Top Praises & Complaints</h3>
                  <p className="chart-subtitleies">"What customers love and what they dislike"</p>
                </div>
              </div>
              <div className="chart-bodies" style={{ display: 'flex', gap: '20px', minHeight: '200px', flexDirection: window.innerWidth < 768 ? 'column' : 'row' }}>
                {loadingPraises ? (
                   <div style={{ width: '100%', textAlign: 'center', color: '#EEEEEE', padding: '40px 0' }}>
                     <p>⏳ Analyzing feedback...</p>
                   </div>
                ) : praises.length === 0 && complaints.length === 0 ? (
                   <div style={{ width: '100%', textAlign: 'center', color: '#EEEEEE', padding: '40px 0' }}>
                     <p>⚠️ No clear praises or complaints found for this product.</p>
                   </div>
                ) : (
                   <>
                     {/* What they love */}
                     <div style={{ flex: 1, background: 'rgba(16, 185, 129, 0.05)', borderRadius: '15px', padding: '25px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                       <h4 style={{ color: '#10b981', marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px' }}>
                         <span style={{ fontSize: '24px' }}>👍</span> What they love
                       </h4>
                       {praises.length > 0 ? (
                         <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                           {praises.map((p, i) => (
                             <div key={i} style={{ 
                               background: 'rgba(16, 185, 129, 0.15)', 
                               color: '#10b981', 
                               padding: '10px 18px', 
                               borderRadius: '20px', 
                               fontSize: '14px', 
                               fontWeight: '600',
                               border: '1px solid rgba(16, 185, 129, 0.3)',
                               display: 'flex',
                               alignItems: 'center'
                             }}>
                               {p.label} 
                               <span style={{ opacity: 0.8, marginLeft: '8px', fontSize: '12px', background: 'rgba(16,185,129,0.2)', padding: '2px 8px', borderRadius: '10px' }}>
                                 {p.count}
                               </span>
                             </div>
                           ))}
                         </div>
                       ) : (
                         <p style={{ color: 'rgba(238,238,238,0.5)', fontSize: '14px', fontStyle: 'italic' }}>No common praises detected.</p>
                       )}
                     </div>
                     
                     {/* What they dislike */}
                     <div style={{ flex: 1, background: 'rgba(239, 68, 68, 0.05)', borderRadius: '15px', padding: '25px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                       <h4 style={{ color: '#ef4444', marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px' }}>
                         <span style={{ fontSize: '24px' }}>👎</span> What they dislike
                       </h4>
                       {complaints.length > 0 ? (
                         <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                           {complaints.map((c, i) => (
                             <div key={i} style={{ 
                               background: 'rgba(239, 68, 68, 0.15)', 
                               color: '#ef4444', 
                               padding: '10px 18px', 
                               borderRadius: '20px', 
                               fontSize: '14px', 
                               fontWeight: '600',
                               border: '1px solid rgba(239, 68, 68, 0.3)',
                               display: 'flex',
                               alignItems: 'center'
                             }}>
                               {c.label} 
                               <span style={{ opacity: 0.8, marginLeft: '8px', fontSize: '12px', background: 'rgba(239,68,68,0.2)', padding: '2px 8px', borderRadius: '10px' }}>
                                 {c.count}
                               </span>
                             </div>
                           ))}
                         </div>
                       ) : (
                         <p style={{ color: 'rgba(238,238,238,0.5)', fontSize: '14px', fontStyle: 'italic' }}>No common complaints detected.</p>
                       )}
                     </div>
                   </>
                )}
              </div>
            </div>

            {/* Keywords Section - Full Width */}
            <div className="chart-cardies chart-fullies">
              <div className="chart-headeries">
                <div>
                  <h3>Common Topics & Keywords</h3>
                  <p className="chart-subtitleies">"What words do people use in their reviews?"</p>
                </div>
                <div className="keyword-toggleies" style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => setKeywordFilter('positive')}
                    style={{
                      padding: '8px 20px',
                      borderRadius: '20px',
                      border: 'none',
                      background: keywordFilter === 'positive' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                      color: '#EEEEEE',
                      cursor: 'pointer',
                      fontWeight: '600',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Positive
                  </button>
                  <button
                    onClick={() => setKeywordFilter('negative')}
                    style={{
                      padding: '8px 20px',
                      borderRadius: '20px',
                      border: 'none',
                      background: keywordFilter === 'negative' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                      color: '#EEEEEE',
                      cursor: 'pointer',
                      fontWeight: '600',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Negative
                  </button>
                </div>
              </div>
              <div className="chart-bodies" style={{ minHeight: '200px' }}>
                {loadingKeywords ? (
                  <div style={{ textAlign: 'center', color: '#EEEEEE' }}>
                    <p>⏳ Analyzing keywords...</p>
                  </div>
                ) : currentKeywords.length === 0 ? (
                  <p style={{ color: '#EEEEEE' }}>
                    {keywordFilter === "positive" 
                      ? "⚠️ No positive keywords found" 
                      : "✅ No negative keywords found"}
                  </p>
                ) : (
                  <div style={{ 
                    display: 'flex', 
                    flexWrap: 'wrap', 
                    gap: '15px', 
                    justifyContent: 'center',
                    padding: '20px'
                  }}>
                    {currentKeywords.map((kw, idx) => (
                      <span
                        key={idx}
                        style={{
                          padding: '10px 20px',
                          borderRadius: '20px',
                          background: keywordFilter === 'positive' 
                            ? 'rgba(16, 185, 129, 0.2)' 
                            : 'rgba(239, 68, 68, 0.2)',
                          color: keywordFilter === 'positive' ? '#10b981' : '#ef4444',
                          border: `2px solid ${keywordFilter === 'positive' ? '#10b981' : '#ef4444'}`,
                          fontSize: `${Math.max(14, Math.min(28, kw.count * 2))}px`,
                          fontWeight: '600',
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

            {/* Reviews Section - Full Width */}
            <div className="chart-cardies chart-fullies">
              <div className="chart-headeries">
                <div>
                  <h3>Detailed Reviews</h3>
                  <p className="chart-subtitleies">Reviews from customers with sentiment analysis</p>
                </div>
              </div>
              
              {/* Filter Buttons */}
              <div style={{ marginBottom: '20px', padding: '0 10px' }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px' }}>
                  <button
                    onClick={() => setSelectedSentimentFilter('all')}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '20px',
                      border: 'none',
                      background: selectedSentimentFilter === 'all' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                      color: '#EEEEEE',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    All Reviews
                  </button>
                  <button
                    onClick={() => setSelectedSentimentFilter('positive')}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '20px',
                      border: 'none',
                      background: selectedSentimentFilter === 'positive' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                      color: '#EEEEEE',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Positive
                  </button>
                  <button
                    onClick={() => setSelectedSentimentFilter('neutral')}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '20px',
                      border: 'none',
                      background: selectedSentimentFilter === 'neutral' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                      color: '#EEEEEE',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Neutral
                  </button>
                  <button
                    onClick={() => setSelectedSentimentFilter('negative')}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '20px',
                      border: 'none',
                      background: selectedSentimentFilter === 'negative' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                      color: '#EEEEEE',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Negative
                  </button>
                  
                </div>

                {/* Aspect Filters */}
                 {/* Aspect Filters and Star Rating */}
                {availableAspects.length > 0 && (
                  <div style={{ 
                    display: 'flex', 
                    gap: '10px', 
                    flexWrap: 'wrap',
                    paddingTop: '15px',
                    borderTop: '1px solid rgba(238, 238, 238, 0.2)',
                    alignItems: 'center'
                  }}>
                    <button
                      onClick={() => setSelectedAspectFilter('all')}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '20px',
                        border: 'none',
                        background: selectedAspectFilter === 'all' ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                        color: '#EEEEEE',
                        cursor: 'pointer',
                        fontWeight: '600'
                      }}
                    >
                      All Aspects
                    </button>
                    {availableAspects.map(aspect => (
                      <button
                        key={aspect}
                        onClick={() => setSelectedAspectFilter(aspect)}
                        style={{
                          padding: '10px 20px',
                          borderRadius: '20px',
                          border: 'none',
                          background: selectedAspectFilter === aspect ? '#00ADB5' : 'rgba(34, 40, 49, 0.6)',
                          color: '#EEEEEE',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        {aspect}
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
                )}
              </div>

              {/* Reviews List */}
              <div className="chart-bodies" style={{ minHeight: 'auto' }}>
                {loadingDetailedReviews ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#EEEEEE' }}>
                    <p>⏳ Loading reviews...</p>
                  </div>
                ) : uniqueReviews.length === 0 ? (
                  <p style={{ textAlign: 'center', padding: '40px', color: '#EEEEEE' }}>
                    ⚠️ No reviews found with the selected filters.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {paginatedReviews.map((review) => {
                      let displaySentiment = review.overall_sentiment;
                      
                      if (selectedAspectFilter !== 'all' && review.aspect_sentiments) {
                        displaySentiment = review.aspect_sentiments[selectedAspectFilter.toLowerCase()] || review.overall_sentiment;
                      }
                      
                      return (
                        <div 
                          key={review.id} 
                          style={{
                            background: 'rgba(34, 40, 49, 0.5)',
                            padding: '20px',
                            borderRadius: '15px',
                            border: '1px solid rgba(238, 238, 238, 0.1)'
                          }}
                        >
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'flex-start',
                            marginBottom: '15px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                background: 'rgba(0, 173, 181, 0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#00ADB5'
                              }}>
                                <User size={20} />
                              </div>
                              <div>
                                <div style={{ color: '#EEEEEE', fontWeight: '600' }}>
                                  {review.user || 'Anonymous User'}
                                </div>
                                <div style={{ color: 'rgba(238, 238, 238, 0.5)', fontSize: '12px' }}>
                                  {review.date}
                                </div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{
                                padding: '5px 15px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: '600',
                                backgroundColor: 
                                  displaySentiment.toLowerCase() === 'positive' ? '#d1fae5' :
                                  displaySentiment.toLowerCase() === 'neutral' ? '#fef3c7' :
                                  '#fee2e2',
                                color:
                                  displaySentiment.toLowerCase() === 'positive' ? '#065f46' :
                                  displaySentiment.toLowerCase() === 'neutral' ? '#92400e' :
                                  '#991b1b'
                              }}>
                                {displaySentiment}
                              </span>
                              <div style={{ display: 'flex', gap: '2px' }}>
                                {renderStars(review.rating)}
                              </div>
                            </div>
                          </div>
                          
                          <p style={{ color: 'rgba(238, 238, 238, 0.8)', lineHeight: '1.6', margin: '0' }}>
                            {review.text}
                          </p>
                          
                          {review.aspects && review.aspects.length > 0 && (
                            <div style={{ 
                              marginTop: '15px', 
                              display: 'flex', 
                              gap: '8px', 
                              flexWrap: 'wrap' 
                            }}>
                              {review.aspects
                                .filter(aspect => availableAspectsSet.has(aspect.toLowerCase()))
                                .map((aspect, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      padding: '5px 12px',
                                      borderRadius: '12px',
                                      fontSize: '11px',
                                      fontWeight: '500',
                                      backgroundColor: 'rgba(0, 173, 181, 0.1)',
                                      color: '#00ADB5',
                                      border: '1px solid rgba(0, 173, 181, 0.3)'
                                    }}
                                  >
                                    {aspect}
                                  </span>
                                ))}
                            </div>
                          )}
                          
                        </div>
                      );
                    })}
                  </div>
                )}
                {/* Pagination Controls */}
{totalPages > 1 && (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '15px',
    marginTop: '30px',
    paddingTop: '20px',
    borderTop: '1px solid rgba(238, 238, 238, 0.1)'
  }}>
    <button
      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
      disabled={currentPage === 1}
      style={{
        padding: '10px 20px',
        borderRadius: '8px',
        border: 'none',
        background: currentPage === 1 ? 'rgba(34, 40, 49, 0.3)' : '#00ADB5',
        color: currentPage === 1 ? 'rgba(238, 238, 238, 0.3)' : '#EEEEEE',
        cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
        fontWeight: '600',
        display: 'flex',
        alignItems: 'center',
        gap: '5px'
      }}
    >
      <ChevronLeft size={18} /> Previous
    </button>
    
    <span style={{ color: '#EEEEEE', fontWeight: '600' }}>
      Page {currentPage} of {totalPages}
    </span>
    
    <button
      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
      disabled={currentPage === totalPages}
      style={{
        padding: '10px 20px',
        borderRadius: '8px',
        border: 'none',
        background: currentPage === totalPages ? 'rgba(34, 40, 49, 0.3)' : '#00ADB5',
        color: currentPage === totalPages ? 'rgba(238, 238, 238, 0.3)' : '#EEEEEE',
        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
        fontWeight: '600',
        display: 'flex',
        alignItems: 'center',
        gap: '5px'
      }}
    >
      Next <ChevronRight size={18} />
    </button>
  </div>
)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;  