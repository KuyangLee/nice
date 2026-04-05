import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Check, Search, Star, ArrowRight, ShoppingBag, X, Plus, Minus, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../firebase';
import { collection, getDocs } from 'firebase/firestore';
import './ComparePage.css';

function ComparePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalMinimized, setIsModalMinimized] = useState(false);
  
  // Checkbox-based filters
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  
  // Platform icon mapping
  const platformIcons = {
    'Shopee': '/Icons/IconShopee.png',
    'Lazada': '/Icons/IconLazada.png',
    'Amazon': '/Icons/IconAmazon.png',
    'Yelp': '/Icons/IconYelp.png',
    'Steam': '/Icons/IconSteam.png'
  };
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 10; // 5 columns × 2 rows

  // ─── Fetch Products ───────────────────────
  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const querySnapshot = await getDocs(collection(db, "products"));
      const productsList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Fetch stats for each product
      const updated = await Promise.all(
        productsList.map(async (product) => {
          let numberOfReviews = 0;
          let starRating = 0;

          try {
            const res1 = await fetch(
              `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(
                product.name
              )}`
            );
            const json1 = await res1.json();
            numberOfReviews = json1.total_reviews || 0;
          } catch {
            numberOfReviews = 0;
          }

          try {
            const res2 = await fetch(
              `http://localhost:8000/product_stats?name=${encodeURIComponent(
                product.name
              )}`
            );
            const json2 = await res2.json();
            starRating = json2.average_rating || 0;
          } catch {
            starRating = 0;
          }

          return {
            ...product,
            numberOfReviews,
            starRating,
          };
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

  // ─── Filtered Products ───────────────────
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        product.name?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);
      
      const matchesPlatform =
        selectedPlatforms.length === 0 || selectedPlatforms.includes(product.platform);
      
      const matchesCategory =
        selectedCategories.length === 0 || selectedCategories.includes(product.category);
      
      return matchesSearch && matchesPlatform && matchesCategory;
    });
  }, [products, searchQuery, selectedPlatforms, selectedCategories]);

  const platforms = useMemo(
    () => [...new Set(products.map((p) => p.platform).filter(Boolean))],
    [products]
  );

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  // ─── Pagination Logic ───────────────────
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedPlatforms, selectedCategories]);

  // ─── Checkbox Handlers ───────────────────
  const togglePlatform = (platform) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const toggleCategory = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber);
    // Smooth scroll to top of products section
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages = [];
    const maxPagesToShow = 5;
    
    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('...');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  // ─── Selection Logic ───────────────────
  const toggleProductSelection = (product) => {
    if (selectedProducts.find(p => p.id === product.id)) {
      setSelectedProducts(selectedProducts.filter(p => p.id !== product.id));
    } else {
      if (selectedProducts.length < 3) {
        setSelectedProducts([...selectedProducts, product]);
        setIsModalMinimized(false); // Show modal when product is added
      }
    }
  };

  const removeProduct = (productId) => {
    setSelectedProducts(selectedProducts.filter(p => p.id !== productId));
  };

  const isSelected = (productId) => {
    return selectedProducts.some(p => p.id === productId);
  };

  // ─── Navigate to Comparison Results ───────────────────
  const handleCompare = () => {
    if (selectedProducts.length >= 2) {
      navigate('/app/compare-results', { state: { selectedProducts } });
    }
  };

  // ─── Render Stars ─────────────────────────
  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`comparepg-star-icon ${i < Math.floor(rating) ? "comparepg-star-filled" : "comparepg-star-empty"}`}
      />
    ));
  };

  // ─── Loading State ───────────────────────
  if (loadingProducts) {
    return (
      <div className="comparepg-loading-wrapper">
        <svg height="128px" width="128px" viewBox="0 0 128 128" className="comparepg-loader">
          <defs>
            <linearGradient y2="1" x2="1" y1="0" x1="0" id="comparepg-loader-grad">
              <stop stopColor="#000" offset="0%"></stop>
              <stop stopColor="#fff" offset="100%"></stop>
            </linearGradient>
            <mask id="comparepg-loader-mask">
              <rect fill="url(#comparepg-loader-grad)" height="128" width="128" y="0" x="0"></rect>
            </mask>
          </defs>
          <g fill="#393E46">
            <g className="comparepg-loader__g">
              <g transform="translate(20,20) rotate(0,44,44)">
                <g className="comparepg-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                </g>
                <g transform="rotate(180,44,44)" className="comparepg-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                </g>
              </g>
            </g>
          </g>
          <g mask="url(#comparepg-loader-mask)" fill="#00ADB5">
            <g className="comparepg-loader__g">
              <g transform="translate(20,20) rotate(0,44,44)">
                <g className="comparepg-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                </g>
                <g transform="rotate(180,44,44)" className="comparepg-loader__rect-g">
                  <rect height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                  <rect transform="translate(0,48)" height="40" width="40" ry="8" rx="8" className="comparepg-loader__rect"></rect>
                </g>
              </g>
            </g>
          </g>
        </svg>
        <p className="comparepg-loading-text">Loading products...</p>
      </div>
    );
  }

  return (
    <div className="comparepg-main-container">
      {/* ─── Hero Section ─────────────────────────── */}
      <div className="comparepg-hero-section">
        <div className="comparepg-hero-content">
          <div className="comparepg-hero-icon">
            <ShoppingBag size={40} />
          </div>
          <div className="comparepg-hero-text">
            <h1 className="comparepg-hero-title">Compare Products</h1>
            <p className="comparepg-hero-subtitle">
              Select 2-3 products to compare their sentiment analysis and reviews across different platforms
            </p>
          </div>
        </div>
      </div>

      {/* ─── Content Wrapper: Sidebar + Products ─────────────────────── */}
      <div className="comparepg-content-wrapper">
        {/* ═══════════════════════════════════════════════
            SECTION 1: SEARCH & FILTERS
            ═══════════════════════════════════════════════ */}
        <div className="comparepg-filters-sidebar">
          {/* Search Bar - No container, just border */}
          <div className="comparepg-search-wrapper">
            <Search className="comparepg-search-icon" size={20} />
            <input
              type="text"
              placeholder="Search product..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="comparepg-search-input"
            />
          </div>
          
          {/* Sort By Title - No container */}
          <h2 className="comparepg-sort-title">SORT BY</h2>
          
          {/* Filter Controls with Containers */}
          <div className="comparepg-filter-controls">
            {/* Platforms Filter Container */}
            <div className="comparepg-filter-group">
              <div className="comparepg-filter-header">
                <Filter size={18} className="comparepg-filter-icon" />
                <h3 className="comparepg-filter-group-title">Platforms</h3>
              </div>
              <div className="comparepg-checkbox-list">
                {platforms.map((platform) => (
                  <label key={platform} className="comparepg-checkbox-item">
                    <input
                      type="checkbox"
                      className="comparepg-checkbox-input"
                      checked={selectedPlatforms.includes(platform)}
                      onChange={() => togglePlatform(platform)}
                    />
                    <span className="comparepg-checkbox-label">{platform}</span>
                    <span className="comparepg-checkbox-checkmark"></span>
                  </label>
                ))}
              </div>
            </div>
            
            {/* Categories Filter Container */}
            <div className="comparepg-filter-group">
              <div className="comparepg-filter-header">
                <Filter size={18} className="comparepg-filter-icon" />
                <h3 className="comparepg-filter-group-title">Categories</h3>
              </div>
              <div className="comparepg-checkbox-list">
                {categories.map((category) => (
                  <label key={category} className="comparepg-checkbox-item">
                    <input
                      type="checkbox"
                      className="comparepg-checkbox-input"
                      checked={selectedCategories.includes(category)}
                      onChange={() => toggleCategory(category)}
                    />
                    <span className="comparepg-checkbox-label">{category}</span>
                    <span className="comparepg-checkbox-checkmark"></span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════
            SECTION 2: PRODUCT DISPLAY
            ═══════════════════════════════════════════════ */}
        <div className="comparepg-products-content">
          <div className="comparepg-products-container">
            {filteredProducts.length === 0 ? (
              <div className="comparepg-no-products">
                <ShoppingBag size={64} className="comparepg-empty-icon" />
                <h3>No Products Found</h3>
                <p>Try adjusting your search or filters</p>
              </div>
            ) : (
              <>
                <div className="comparepg-products-grid">
                  {currentProducts.map((product) => {
                    const selected = isSelected(product.id);
                    return (
                      <div
                        key={product.id}
                        className={`comparepg-product-card ${selected ? 'comparepg-product-selected' : ''}`}
                        onClick={() => toggleProductSelection(product)}
                      >
                        {/* Selection Badge */}
                        {selected && (
                          <div className="comparepg-selection-badge">
                            <Check size={18} strokeWidth={3} />
                          </div>
                        )}

                        {/* Product Image */}
                        <div className="comparepg-product-image-wrapper">
                          <img
                            src={product.image || "https://via.placeholder.com/300x300?text=No+Image"}
                            alt={product.name}
                            className="comparepg-product-image"
                          />
                          
                          {/* Platform Icon Badge */}
                          {product.platform && platformIcons[product.platform] && (
                            <div className="comparepg-platform-icon-badge">
                              <img 
                                src={platformIcons[product.platform]} 
                                alt={product.platform}
                                className="comparepg-platform-icon-img"
                              />
                            </div>
                          )}
                        </div>

                        {/* Product Info */}
                        <div className="comparepg-product-details">
                          <h3 className="comparepg-product-name">{product.name}</h3>
                          <p className="comparepg-product-description">{product.description}</p>
                          
                          {/* Product Stats */}
                          <div className="comparepg-product-stats">
                            <div className="comparepg-rating-section">
                              <div className="comparepg-stars">
                                {renderStars(product.starRating)}
                              </div>
                              <span className="comparepg-rating-value">
                                {product.starRating ? product.starRating.toFixed(1) : 'N/A'}
                              </span>
                            </div>
                            <div className="comparepg-reviews-count">
                              {product.numberOfReviews || 0} reviews
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ─── Pagination ────────────────── */}
                {totalPages > 1 && (
                  <div className="comparepg-pagination-wrapper">
                    <button
                      onClick={() => paginate(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="comparepg-pagination-btn"
                      title="Previous page"
                    >
                      ‹
                    </button>

                    {getPageNumbers().map((page, index) => (
                      page === '...' ? (
                        <span key={`ellipsis-${index}`} className="comparepg-pagination-ellipsis">
                          ...
                        </span>
                      ) : (
                        <button
                          key={page}
                          onClick={() => paginate(page)}
                          className={`comparepg-pagination-btn ${currentPage === page ? 'comparepg-page-active' : ''}`}
                        >
                          {page}
                        </button>
                      )
                    ))}

                    <button
                      onClick={() => paginate(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="comparepg-pagination-btn"
                      title="Next page"
                    >
                      ›
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ─── Floating Comparison Modal ────────────────── */}
      {selectedProducts.length > 0 && (
        <>
          {isModalMinimized ? (
            /* Minimized Circular Button */
            <button 
              className="comparepg-minimized-btn"
              onClick={() => setIsModalMinimized(false)}
            >
              <ShoppingBag size={24} />
              <span className="comparepg-minimized-badge">{selectedProducts.length}</span>
            </button>
          ) : (
            /* Expanded Floating Modal */
            <div className="comparepg-floating-modal">
              <div className="comparepg-floating-header">
                <div className="comparepg-floating-title-section">
                  <ShoppingBag size={20} />
                  <h3 className="comparepg-floating-title">Comparison List</h3>
                </div>
                <button 
                  className="comparepg-minimize-btn"
                  onClick={() => setIsModalMinimized(true)}
                  title="Minimize"
                >
                  <Minus size={18} />
                </button>
              </div>

              <div className="comparepg-floating-content">
                <div className="comparepg-floating-list">
                  {selectedProducts.map((product, index) => (
                    <div key={product.id} className="comparepg-floating-item">
                      <div className="comparepg-floating-item-number">{index + 1}</div>
                      <img 
                        src={product.image || "https://via.placeholder.com/50x50?text=No+Image"} 
                        alt={product.name}
                        className="comparepg-floating-item-image"
                      />
                      <div className="comparepg-floating-item-info">
                        <h4 className="comparepg-floating-item-name">{product.name}</h4>
                        <div className="comparepg-floating-item-platform">
                          {product.platform && platformIcons[product.platform] && (
                            <img 
                              src={platformIcons[product.platform]} 
                              alt={product.platform}
                              className="comparepg-floating-platform-icon"
                            />
                          )}
                          <span>{product.platform}</span>
                        </div>
                      </div>
                      <button 
                        className="comparepg-floating-item-remove"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeProduct(product.id);
                        }}
                        title="Remove"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="comparepg-floating-footer">
                  <div className="comparepg-floating-count">
                    <span className="comparepg-floating-count-num">{selectedProducts.length}</span>
                    <span className="comparepg-floating-count-text">/ 3 Selected</span>
                  </div>

                  <button
                    className={`comparepg-floating-compare-btn ${selectedProducts.length >= 2 ? 'active' : 'disabled'}`}
                    onClick={handleCompare}
                    disabled={selectedProducts.length < 2}
                  >
                    <span>Compare</span>
                    <ArrowRight size={18} />
                  </button>

                  {selectedProducts.length < 3 && (
                    <button 
                      className="comparepg-floating-add-btn"
                      onClick={() => setIsModalMinimized(true)}
                    >
                      <Plus size={18} />
                      <span>Add More</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ComparePage;