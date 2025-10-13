import React, { useState, useEffect } from "react";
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
  Settings
} from "lucide-react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";
import './UserProductsView.css';
import './UserHomepage.css';

function UserProductsView() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [activeReviewTab, setActiveReviewTab] = useState('all');
  const [activeTab, setActiveTab] = useState('browse');

  // Mock reviews for each sentiment
  const mockReviews = {
    positive: [
      {
        id: 1,
        reviewer: "Maria Santos",
        date: "2025-01-10",
        rating: 5,
        text: "Excellent product! Exceeded my expectations. The quality is outstanding and delivery was fast.",
        verified: true
      },
      {
        id: 2,
        reviewer: "John Reyes",
        date: "2025-01-08",
        rating: 5,
        text: "Amazing! Worth every penny. Highly recommended to everyone looking for quality.",
        verified: true
      },
      {
        id: 3,
        reviewer: "Anna Cruz",
        date: "2025-01-05",
        rating: 4,
        text: "Great product overall. Very satisfied with my purchase. Will definitely buy again!",
        verified: false
      }
    ],
    negative: [
      {
        id: 4,
        reviewer: "Mark Lopez",
        date: "2025-01-12",
        rating: 2,
        text: "Disappointed with the quality. Not as described in the listing. Expected better for the price.",
        verified: true
      },
      {
        id: 5,
        reviewer: "Sarah Garcia",
        date: "2025-01-09",
        rating: 1,
        text: "Poor quality and slow shipping. Would not recommend. Very unsatisfied with this purchase.",
        verified: true
      },
      {
        id: 6,
        reviewer: "Peter Tan",
        date: "2025-01-06",
        rating: 2,
        text: "Not worth the money. The product feels cheap and doesn't work as advertised.",
        verified: false
      }
    ],
    neutral: [
      {
        id: 7,
        reviewer: "Lisa Wong",
        date: "2025-01-11",
        rating: 3,
        text: "It's okay. Does the job but nothing special. Average quality for the price point.",
        verified: true
      },
      {
        id: 8,
        reviewer: "David Kim",
        date: "2025-01-07",
        rating: 3,
        text: "Decent product. Has some good features but also some drawbacks. Acceptable overall.",
        verified: false
      },
      {
        id: 9,
        reviewer: "Jenny Lim",
        date: "2025-01-04",
        rating: 3,
        text: "Average product. Nothing to complain about but nothing to praise either. It's just okay.",
        verified: true
      }
    ]
  };

  useEffect(() => {
    fetchProducts();
  }, []);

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

  const categories = ['All', ...new Set(products.map(p => p.category).filter(Boolean))];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = filterPlatform === 'All' || product.platform === filterPlatform;
    const matchesCategory = filterCategory === 'All' || product.category === filterCategory;
    return matchesSearch && matchesPlatform && matchesCategory;
  });

  const handleViewDetails = (product) => {
    setSelectedProduct(product);
    setShowDetailsModal(true);
    setActiveReviewTab('all');
  };

  const closeDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedProduct(null);
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    
    for (let i = 0; i < 5; i++) {
      stars.push(
        <Star
          key={i}
          className={`star-icon ${i < fullStars ? 'filled' : 'empty'}`}
        />
      );
    }
    return stars;
  };

  const getReviewsByTab = () => {
    if (activeReviewTab === 'all') {
      return [...mockReviews.positive, ...mockReviews.negative, ...mockReviews.neutral];
    }
    return mockReviews[activeReviewTab] || [];
  };

  const getReviewCounts = () => {
    return {
      all: mockReviews.positive.length + mockReviews.negative.length + mockReviews.neutral.length,
      positive: mockReviews.positive.length,
      negative: mockReviews.negative.length,
      neutral: mockReviews.neutral.length
    };
  };

  const reviewCounts = getReviewCounts();

  if (loading) {
    return (
      <div className="user-homepage-purple">
        {/* Shared Top Navigation */}
        <header className="top-nav-purple">
          <div className="nav-left">
            <div className="logo-section-purple">
              <MessageSquare className="logo-icon-purple" />
              <span className="logo-text-purple">SENTIVIEW</span>
            </div>
          </div>

          <nav className="nav-tabs-purple">
            <button 
              className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => navigate('/user-home')}
            >
              Dashboard
            </button>
            <button 
              className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
              onClick={() => setActiveTab('browse')}
            >
              Browse Product
            </button>
            <button  
              className={`nav-tab ${activeTab === 'upload' ? 'active' : ''}`}
              onClick={() => navigate('/upload-data')}
            >
              Upload Data
            </button>
            <button 
              className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => navigate('/analysis-history')}
            >
              Analysis History
            </button>
          </nav>

          <div className="nav-right">
            <button className="settings-btn-purple">
              <Settings className="settings-icon" />
              Settings
            </button>
            <button className="profile-btn-purple">
              <User className="profile-icon" />
            </button>
          </div>
        </header>

        <div className="user-products-view-purple">
          <div className="loading-container-purple">
            <div className="spinner-large"></div>
            <p>Loading products...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="user-homepage-purple">
      {/* Shared Top Navigation */}
      <header className="top-nav-purple">
        <div className="nav-left">
          <div className="logo-section-purple">
            <MessageSquare className="logo-icon-purple" />
            <span className="logo-text-purple">SENTIVIEW</span>
          </div>
        </div>

        <nav className="nav-tabs-purple">
          <button 
            className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => navigate('/user-home')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
            onClick={() => setActiveTab('browse')}
          >
            Browse Product
          </button>
          <button 
            className={`nav-tab ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => navigate('/upload-data')}
          >
            Upload Data
          </button>
          <button 
            className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => navigate('/analysis-history')}
          >
            Analysis History
          </button>
        </nav>

        <div className="nav-right">
          <button className="settings-btn-purple">
            <Settings className="settings-icon" />
            Settings
          </button>
          <button className="profile-btn-purple">
            <User className="profile-icon" />
          </button>
        </div>
      </header>

      {/* Products Content */}
      <div className="user-products-view-purple">
        {/* Filters Section */}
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
              <option value="Amazon">Amazon</option>
              <option value="Yelp">Yelp</option>
              <option value="Steam">Steam</option>
              <option value="Shopee">Shopee</option>
              <option value="Lazada">Lazada</option>
            </select>
            <select 
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="filter-select-purple"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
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
              <div key={product.id} className="product-card-purple" onClick={() => handleViewDetails(product)}>
                <div className="product-image-container-purple">
                  <img 
                    src={product.image || 'https://via.placeholder.com/150'} 
                    alt={product.name} 
                    className="product-image-purple" 
                  />
                  <div className="product-platform-badge-purple">{product.platform}</div>
                </div>
                
                <div className="product-info-purple">
                  <h3 className="product-name-purple">{product.name}</h3>
                  <p className="product-description-purple">{product.description}</p>
                  
                  <div className="product-rating-purple">
                    <div className="stars-container-purple">
                      {renderStars(product.starRating)}
                    </div>
                    <span className="rating-text-purple">{product.starRating}</span>
                  </div>
                  
                  <div className="product-footer-purple">
                    <span className="review-count-purple">
                      {product.numberOfReviews?.toLocaleString() || 0} reviews
                    </span>
                    <button className="view-details-btn-purple" onClick={(e) => {
                      e.stopPropagation();
                      handleViewDetails(product);
                    }}>
                      <Eye className="btn-icon-purple" />
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Product Details Modal */}
        {showDetailsModal && selectedProduct && (
          <div className="modal-overlay-products" onClick={closeDetailsModal}>
            <div className="details-modal-purple" onClick={(e) => e.stopPropagation()}>
              <button className="close-modal-btn-purple" onClick={closeDetailsModal}>
                <X />
              </button>
              
              <div className="modal-content-products">
                {/* Product Info Section */}
                <div className="product-details-section">
                  <div className="modal-image-section-purple">
                    <img 
                      src={selectedProduct.image || 'https://via.placeholder.com/400'} 
                      alt={selectedProduct.name}
                      className="modal-product-image-purple"
                    />
                  </div>
                  <div className="modal-info-section-purple">
                    <div className="modal-badges-purple">
                      <span className="modal-platform-badge-purple">{selectedProduct.platform}</span>
                      {selectedProduct.category && (
                        <span className="modal-category-badge-purple">{selectedProduct.category}</span>
                      )}
                    </div>
                    <h2 className="modal-product-name-purple">{selectedProduct.name}</h2>
                    
                    <div className="modal-rating-purple">
                      <div className="stars-container-purple large">
                        {renderStars(selectedProduct.starRating)}
                      </div>
                      <span className="rating-number-purple">{selectedProduct.starRating} out of 5</span>
                    </div>
                    <div className="modal-reviews-purple">
                      <span>{selectedProduct.numberOfReviews?.toLocaleString() || 0} customer reviews</span>
                    </div>
                    <div className="modal-description-purple">
                      <h3>About this product</h3>
                      <p>{selectedProduct.description || 'No description available.'}</p>
                    </div>
                  </div>
                </div>

                {/* Reviews Section */}
                <div className="reviews-section-purple">
                  <h3 className="reviews-title-purple">Customer Reviews</h3>
                  
                  {/* Review Tabs */}
                  <div className="review-tabs-purple">
                    <button
                      className={`review-tab-purple ${activeReviewTab === 'all' ? 'active' : ''}`}
                      onClick={() => setActiveReviewTab('all')}
                    >
                      All ({reviewCounts.all})
                    </button>
                    <button
                      className={`review-tab-purple positive ${activeReviewTab === 'positive' ? 'active' : ''}`}
                      onClick={() => setActiveReviewTab('positive')}
                    >
                      <ThumbsUp className="tab-icon-purple" />
                      Positive ({reviewCounts.positive})
                    </button>
                    <button
                      className={`review-tab-purple neutral ${activeReviewTab === 'neutral' ? 'active' : ''}`}
                      onClick={() => setActiveReviewTab('neutral')}
                    >
                      <Minus className="tab-icon-purple" />
                      Neutral ({reviewCounts.neutral})
                    </button>
                    <button
                      className={`review-tab-purple negative ${activeReviewTab === 'negative' ? 'active' : ''}`}
                      onClick={() => setActiveReviewTab('negative')}
                    >
                      <ThumbsDown className="tab-icon-purple" />
                      Negative ({reviewCounts.negative})
                    </button>
                  </div>

                  {/* Reviews List */}
                  <div className="reviews-list-purple">
                    {getReviewsByTab().map((review) => (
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
                                  <span className="verified-badge-purple">Verified Purchase</span>
                                )}
                              </div>
                              <div className="review-date-purple">{review.date}</div>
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
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default UserProductsView;