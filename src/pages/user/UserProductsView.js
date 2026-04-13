import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Star,
  Eye,
  ChevronLeft,
  ChevronRight,
  Package,
  MessageSquare,
  TrendingUp,
  ShoppingBag,
} from "lucide-react";
import "./UserProductsView.css";
import "./Dashboard.css";


// ═══════════════════════════════════════════════════════════
// PARTIAL FILL STAR COMPONENT - "Section1PartialStar"
// Fills star based on rating (0-5 scale mapped to single star)
// ═══════════════════════════════════════════════════════════
const Section1PartialStar = ({ rating }) => {
  // Convert 0-5 rating to percentage (e.g., 4.5 = 90%, 3.0 = 60%)
  const fillPercent = Math.min(Math.max((rating / 5) * 100, 0), 100);

  return (
    <span className="section1RatingStar">
      {/* Empty star (background) */}
      <Star className="section1RatingStar__empty" />
      {/* Filled star with clip-path based on rating */}
      <Star
        className="section1RatingStar__filled"
        style={{ clipPath: `inset(0 ${100 - fillPercent}% 0 0)` }}
      />
    </span>
  );
};

function UserProductsView() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterPlatformShops, setFilterPlatformShops] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [carouselIndex, setCarouselIndex] = useState(0);

  // PLATFORM ICON HELPER - Updated class names to platformAycon
  const getPlatformIcon = (platformName) => {
    const platformIcons = {
      'Amazon': '/Amazon.png',
      'Shopee': '/shopee.png',
      'Lazada': '/Lazada.png',
      'Yelp': '/Yelp.png',
      'Steam': '/icons/IconSteam.png',
    };

    return platformIcons[platformName] || null;
  };

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch("http://localhost:8000/all_products");
      const data = await res.json();
      const productsList = (data.products || []).map((p) => ({
        ...p,
        numberOfReviews: p.totalReviews || 0,
        starRating: p.starRating || 0,
      }));
      setProducts(productsList);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchShops = useCallback(async () => {
    try {
      const res = await fetch("http://localhost:8000/all_shops");
      const data = await res.json();
      setShops(data.shops || []);
    } catch (error) {
      console.error("Error fetching shops:", error);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchShops();
  }, [fetchProducts, fetchShops]);

  const productCountMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (p.shopName) {
        map[p.shopName] = (map[p.shopName] || 0) + 1;
      }
    });
    return map;
  }, [products]);

  const reviewCountMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (p.shopName) {
        map[p.shopName] = (map[p.shopName] || 0) + (p.numberOfReviews || 0);
      }
    });
    return map;
  }, [products]);

  const shopRatingMap = useMemo(() => {
    const map = {};
    const countMap = {};
    products.forEach((p) => {
      if (p.shopName) {
        map[p.shopName] = (map[p.shopName] || 0) + (p.starRating || 0);
        countMap[p.shopName] = (countMap[p.shopName] || 0) + 1;
      }
    });
    Object.keys(map).forEach((shopName) => {
      map[shopName] = map[shopName] / countMap[shopName];
    });
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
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

  const filteredRecommendedShops = useMemo(() => {
    let filtered = shops;
    if (filterPlatformShops !== "All") {
      filtered = shops.filter(
        (shop) =>
          shop.platform?.toLowerCase() === filterPlatformShops.toLowerCase()
      );
    }
    return filtered.sort((a, b) => {
      const ratingA = shopRatingMap[a.shopName] || 0;
      const ratingB = shopRatingMap[b.shopName] || 0;
      return ratingB - ratingA;
    });
  }, [shops, filterPlatformShops, shopRatingMap]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredProducts.slice(startIndex, endIndex);
  }, [filteredProducts, currentPage, itemsPerPage]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) {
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

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterPlatform, filterCategory]);

  const cardsPerView = 2;
  const maxCarouselIndex = Math.max(0, filteredRecommendedShops.length - cardsPerView);

  const handlePrevShop = () => {
    setCarouselIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextShop = () => {
    setCarouselIndex((prev) => Math.min(maxCarouselIndex, prev + 1));
  };

  const cardWidth = 520;
  const cardGap = 24;
  const totalCardWidth = cardWidth + cardGap;
  const transformValue = carouselIndex * totalCardWidth;

  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`star-icon ${i < Math.floor(rating) ? "filled" : "empty"}`}
      />
    ));
  };

  if (loadingProducts) {
    return (
      <div className="loading-container-purple">
        <div className="loader">
          <div className="truckWrapper">
            <div className="truckBody">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 198 93" className="trucksvg">
                <path strokeWidth="3" stroke="#282828" fill="#00adcfff"
                  d="M135 22.5H177.264C178.295 22.5 179.22 23.133 179.594 24.0939L192.33 56.8443C192.442 57.1332 192.5 57.4404 192.5 57.7504V89C192.5 90.3807 191.381 91.5 190 91.5H135C133.619 91.5 132.5 90.3807 132.5 89V25C132.5 23.6193 133.619 22.5 135 22.5Z"></path>
                <path strokeWidth="3" stroke="#282828" fill="#7D7C7C"
                  d="M146 33.5H181.741C182.779 33.5 183.709 34.1415 184.078 35.112L190.538 52.112C191.16 53.748 189.951 55.5 188.201 55.5H146C144.619 55.5 143.5 54.3807 143.5 53V36C143.5 34.6193 144.619 33.5 146 33.5Z"></path>
                <path strokeWidth="2" stroke="#282828" fill="#282828"
                  d="M150 65C150 65.39 149.763 65.8656 149.127 66.2893C148.499 66.7083 147.573 67 146.5 67C145.427 67 144.501 66.7083 143.873 66.2893C143.237 65.8656 143 65.39 143 65C143 64.61 143.237 64.1344 143.873 63.7107C144.501 63.2917 145.427 63 146.5 63C147.573 63 148.499 63.2917 149.127 63.7107C149.763 64.1344 150 64.61 150 65Z"></path>
                <rect strokeWidth="2" stroke="#282828" fill="#FFFCAB" rx="1" height="7" width="5" y="63" x="187"></rect>
                <rect strokeWidth="2" stroke="#282828" fill="#282828" rx="1" height="11" width="4" y="81" x="193"></rect>
                <rect strokeWidth="3" stroke="#282828" fill="#DFDFDF" rx="2.5" height="90" width="121" y="1.5" x="6.5"></rect>
                <rect strokeWidth="2" stroke="#282828" fill="#DFDFDF" rx="2" height="4" width="6" y="84" x="1"></rect>
              </svg>
            </div>
            <div className="truckTires">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 30 30" className="tiresvg">
                <circle strokeWidth="3" stroke="#282828" fill="#282828" r="13.5" cy="15" cx="15"></circle>
                <circle fill="#DFDFDF" r="7" cy="15" cx="15"></circle>
              </svg>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 30 30" className="tiresvg">
                <circle strokeWidth="3" stroke="#282828" fill="#282828" r="13.5" cy="15" cx="15"></circle>
                <circle fill="#DFDFDF" r="7" cy="15" cx="15"></circle>
              </svg>
            </div>
            <div className="road"></div>
            <svg xmlSpace="preserve" viewBox="0 0 453.459 453.459" xmlns="http://www.w3.org/2000/svg" className="lampPost">
              <path d="M252.882,0c-37.781,0-68.686,29.953-70.245,67.358h-6.917v8.954c-26.109,2.163-45.463,10.011-45.463,19.366h9.993c-1.65,5.146-2.507,10.54-2.507,16.017c0,28.956,23.558,52.514,52.514,52.514c28.956,0,52.514-23.558,52.514-52.514c0-5.478-0.856-10.872-2.506-16.017h9.992c0-9.354-19.352-17.204-45.463-19.366v-8.954h-6.149C200.189,38.779,223.924,16,252.882,16c29.952,0,54.32,24.368,54.32,54.32c0,28.774-11.078,37.009-25.105,47.437c-17.444,12.968-37.216,27.667-37.216,78.884v113.914h-0.797c-5.068,0-9.174,4.108-9.174,9.177c0,2.844,1.293,5.383,3.321,7.066c-3.432,27.933-26.851,95.744-8.226,115.459v11.202h45.75v-11.202c18.625-19.715-4.794-87.527-8.227-115.459c2.029-1.683,3.322-4.223,3.322-7.066c0-5.068-4.107-9.177-9.176-9.177h-0.795V196.641c0-43.174,14.942-54.283,30.762-66.043c14.793-10.997,31.559-23.461,31.559-60.277C323.202,31.545,291.656,0,252.882,0zM232.77,111.694c0,23.442-19.071,42.514-42.514,42.514c-23.442,0-42.514-19.072-42.514-42.514c0-5.531,1.078-10.957,3.141-16.017h78.747C231.693,100.736,232.77,106.162,232.77,111.694z"></path>
            </svg>
          </div>
        </div>
        <p>Fetching Products...</p>
      </div>
    );
  }

  return (
    <div className="user-products-view-redesigned">

      {/* ═══════════════════════════════════════════════════════════
          HERO HEADER SECTION - "productsViewHero"
          ═══════════════════════════════════════════════════════════ */}
      <div className="productsViewHero">
        <div className="productsViewHero__content">
          <div className="productsViewHero__icon">
            <ShoppingBag size={40} />
          </div>
          <div className="productsViewHero__textWrapper">
            <h1 className="productsViewHero__title">Browse Products & Shops</h1>
            <p className="productsViewHero__subtitle">
              Discover top-rated products and trusted shops across multiple platforms
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 1: RECOMMENDED SHOPS */}
      <section className="section-1-recommended-shops">
        <div className="section-1-container">
          {/* Decorative Squares - unique class names "section1DecoSquare" */}
          <div className="section1DecoSquare section1DecoSquare--alpha"></div>
          <div className="section1DecoSquare section1DecoSquare--beta"></div>
          <div className="section1DecoSquare section1DecoSquare--gamma"></div>
          <div className="section1DecoSquare section1DecoSquare--delta"></div>
          <div className="section1DecoSquare section1DecoSquare--epsilon"></div>

          <div className="section-1-header-glass">
            <div className="section-1-title-wrapper">
              <ShoppingBag className="section-1-icon" />
              <div>
                <h2 className="section-1-title">Recommended Shops by Platforms</h2>
              </div>
            </div>

            <div className="section-1-filter-wrapper">
              <Filter className="filter-icon-glass" />
              <select
                value={filterPlatformShops}
                onChange={(e) => {
                  setFilterPlatformShops(e.target.value);
                  setCarouselIndex(0);
                }}
                className="filter-select-glass"
              >
                <option value="All">All Platforms</option>
                {platforms.filter(p => p !== 'All').map((plat) => (
                  <option key={plat} value={plat}>{plat}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredRecommendedShops.length > 0 ? (
            <div className="section-1-carousel-wrapper">
              <div className="section-1-carousel-container">
                <div
                  className="section-1-carousel-track"
                  style={{
                    transform: `translateX(-${transformValue}px)`,
                  }}
                >
                  {filteredRecommendedShops.map((shop) => {
                    const platformIcon = getPlatformIcon(shop.platform);
                    const shopRating = shopRatingMap[shop.shopName] || 0;

                    return (
                      <div key={shop.shopName} className="section-1-shop-card">
                        <div className="section-1-shop-image-wrapper">
                          {shop.shopImage && (
                            <img src={shop.shopImage} alt={shop.shopName} className="section-1-shop-image" />
                          )}
                        </div>

                        <div className="section-1-shop-content">
                          <h3 className="section-1-shop-name">{shop.shopName}</h3>
                          <p className="section-1-shop-description">{shop.shopDescription}</p>

                          <div className="section-1-shop-stats">
                            <div className="section-1-stat">
                              {platformIcon ? (
                                <img
                                  src={platformIcon}
                                  alt={shop.platform}
                                  className="platformAycon-small"
                                />
                              ) : (
                                <Package className="stat-icon" />
                              )}
                              <span>{shop.platform}</span>
                            </div>
                          </div>

                          <div className="section-1-shop-footer">
                            <div className="section-1-shop-rating">
                              <span className="section-1-rating-text">
                                Overall Ratings
                                <Section1PartialStar rating={shopRating} />
                                {shopRating.toFixed(1)}
                              </span>
                            </div>

                            {shop.shopURL && (
                              <a
                                href={shop.shopURL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="section-1-visit-btn"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Visit Shop
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {filteredRecommendedShops.length > cardsPerView && (
                <>
                  <button
                    className={`section-1-nav-btn section-1-nav-prev ${carouselIndex === 0 ? "disabled" : ""
                      }`}
                    onClick={handlePrevShop}
                    disabled={carouselIndex === 0}
                  >
                    <ChevronLeft size={28} />
                  </button>
                  <button
                    className={`section-1-nav-btn section-1-nav-next ${carouselIndex >= maxCarouselIndex ? "disabled" : ""
                      }`}
                    onClick={handleNextShop}
                    disabled={carouselIndex >= maxCarouselIndex}
                  >
                    <ChevronRight size={28} />
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="section-1-no-shops">
              <p>No shops available for this platform</p>
            </div>
          )}
        </div>
      </section>

      <div className="section-divider"></div>

      {/* SECTION 2: DISCOVER PRODUCTS */}
      <section className="section-2-discover-products">
        <div className="main-content-redesigned">
          <div className="section-2-header-glass">
            <div className="section-2-header-top">
              <div className="section-2-icon-box">
                <TrendingUp size={24} />
              </div>
              <div className="section-2-title-group">
                <h2 className="section-2-title">Discover Products and Their Sentiment Insights</h2>
                <p className="section-2-subtitle-new">Explore products with real customer feedback and ratings</p>
              </div>
            </div>

            <div className="section-2-header-bottom">
              <div className="section-2-search-container">
                <Search className="search-icon-cyan" size={20} />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="section-2-search-input"
                />
              </div>

              <div className="section-2-filters-container">
                <div className="section-2-filter-main-icon">
                  <Filter size={18} />
                </div>
                <div className="section-2-filter-group">
                  <select
                    value={filterPlatform}
                    onChange={(e) => setFilterPlatform(e.target.value)}
                    className="section-2-filter-select-new"
                  >
                    <option value="All">All Platforms</option>
                    {platforms.filter(p => p !== 'All').map((plat) => (
                      <option key={plat} value={plat}>{plat}</option>
                    ))}
                  </select>
                  <div className="filter-divider"></div>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="section-2-filter-select-new"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === "All" ? "All Categories" : cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="section-2-products-grid">
            {paginatedProducts.length === 0 ? (
              <div className="section-2-no-products">
                <p>No products found</p>
              </div>
            ) : (
              paginatedProducts.map((product) => {
                const platformIcon = getPlatformIcon(product.platform);

                return (
                  <div
                    key={product.id}
                    className="section-2-product-card"
                    onClick={() => navigate(`/app/product/${product.id}`)}
                  >
                    <div className="section-2-product-image-wrapper">
                      <img
                        src={
                          (product.images && product.images[0]) ||
                          product.image ||
                          "https://via.placeholder.com/150"
                        }
                        alt={product.name}
                        className="section-2-product-image"
                      />
                      <div className="section-2-platform-badge">
                        {platformIcon ? (
                          <img
                            src={platformIcon}
                            alt={product.platform}
                            className="platformAycon-badge"
                          />
                        ) : (
                          <span>{product.platform}</span>
                        )}
                      </div>
                    </div>

                    <div className="section-2-product-info">
                      <h3 className="section-2-product-name">{product.name}</h3>

                      {/* Shop Name Display */}
                      {product.shopName && (
                        <div className="section-2-shop-name">
                          <ShoppingBag />
                          <span>{product.shopName}</span>
                        </div>
                      )}

                      {product.category && (
                        <span className="section-2-category-badge">
                          {product.category}
                        </span>
                      )}
                      <p className="section-2-product-description">{product.description}</p>

                      <div className="section-2-product-rating">
                        <div className="section-2-stars">
                          {renderStars(product.starRating)}
                        </div>
                        <span className="section-2-rating-text">
                          {product.starRating.toFixed(1)}
                        </span>
                      </div>

                      <div className="section-2-product-footer">
                        <span className="section-2-review-count">
                          {(product.numberOfReviews || 0).toLocaleString()} reviews
                        </span>
                        <button
                          className="section-2-view-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/app/product/${product.id}`);
                          }}
                        >
                          <Eye size={16} /> View
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {totalPages > 0 && (
            <div className="section-2-pagination">
              <button
                className={`section-2-page-btn section-2-page-prev ${currentPage === 1 ? "disabled" : ""
                  }`}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft size={20} />
              </button>

              {getPageNumbers().map((page, index) => {
                if (page === '...') {
                  return (
                    <span key={`dots-${index}`} className="section-2-page-dots">
                      ...
                    </span>
                  );
                }
                return (
                  <button
                    key={page}
                    className={`section-2-page-btn ${currentPage === page ? "active" : ""
                      }`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                className={`section-2-page-btn section-2-page-next ${currentPage === totalPages ? "disabled" : ""
                  }`}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="section-divider"></div>

      {/* ═══════════════════════════════════════════════════════════
          SECTION 3: EXPLORE SHOPS ACROSS PLATFORMS
          ═══════════════════════════════════════════════════════════ */}
      <section className="section-3-explore-shops">
        <div className="section-3-container">
          {/* Decorative Squares */}
          <div className="section3DecoSquare section3DecoSquare--alpha"></div>
          <div className="section3DecoSquare section3DecoSquare--beta"></div>
          <div className="section3DecoSquare section3DecoSquare--gamma"></div>
          <div className="section3DecoSquare section3DecoSquare--delta"></div>

          <div className="section-3-header">
            <div className="section-3-title-group">
              <h2 className="section-3-title">Explore Shops Across Platforms</h2>
              <p className="section-3-subtitle">
                Browse through all available shops on your favorite platforms
              </p>
            </div>

            <div className="section-3-filter-wrapper">
              <Filter className="filter-icon-glass" />
              <select
                value={filterPlatformShops}
                onChange={(e) => {
                  setFilterPlatformShops(e.target.value);
                  setCarouselIndex(0);
                }}
                className="section-3-filter-select"
              >
                <option value="All">All Platforms</option>
                {platforms.filter(p => p !== 'All').map((plat) => (
                  <option key={plat} value={plat}>{plat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="section-3-shop-list">
            {filteredRecommendedShops.length === 0 ? (
              <div className="section-3-no-shops">
                <p>No shops available for this platform</p>
              </div>
            ) : (
              filteredRecommendedShops.map((shop) => {
                const platformIcon = getPlatformIcon(shop.platform);
                const shopRating = shopRatingMap[shop.shopName] || 0;
                const shopProducts = productCountMap[shop.shopName] || 0;
                const shopReviews = reviewCountMap[shop.shopName] || 0;

                return (
                  <a
                    key={shop.shopName}
                    className="section-3-shop-card"
                    href={shop.shopURL || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!shop.shopURL) e.preventDefault();
                    }}
                  >
                    <div className="section-3-shop-image-wrapper">
                      {shop.shopImage ? (
                        <img
                          src={shop.shopImage}
                          alt={shop.shopName}
                          className="section-3-shop-image"
                        />
                      ) : (
                        <div className="section-3-shop-placeholder">
                          <ShoppingBag size={40} />
                        </div>
                      )}
                    </div>

                    <div className="section-3-shop-info">
                      <div className="section-3-shop-info-top">
                        <h3 className="section-3-shop-name">{shop.shopName}</h3>
                        <p className="section-3-shop-description">
                          {shop.shopDescription}
                        </p>
                      </div>

                      <div className="section-3-shop-meta">
                        <div className="section-3-meta-item">
                          {platformIcon ? (
                            <img
                              src={platformIcon}
                              alt={shop.platform}
                              className="section-3-platform-icon"
                            />
                          ) : (
                            <Package size={16} className="section-3-meta-icon" />
                          )}
                          <span>
                            Platform: <strong>{shop.platform}</strong>
                          </span>
                        </div>
                        <div className="section-3-meta-item">
                          <Package size={16} className="section-3-meta-icon" />
                          <span>
                            Products: <strong>{shopProducts}</strong>
                          </span>
                        </div>
                        <div className="section-3-meta-item">
                          <MessageSquare size={16} className="section-3-meta-icon" />
                          <span>
                            Reviews: <strong>{shopReviews}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="section-3-shop-rating-wrapper">
                      <div className="section-3-shop-stars">
                        {renderStars(shopRating)}
                      </div>
                      <span className="section-3-shop-rating-value">
                        {shopRating.toFixed(1)}
                      </span>
                    </div>
                  </a>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default UserProductsView;
