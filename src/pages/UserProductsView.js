import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Search, 
  Filter, 
  Star, 
  Eye,
  ArrowLeft,
  MessageSquare,
  ShoppingBag,
  TrendingUp
} from "lucide-react";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";
import './UserProductsView.css';

function UserProductsView() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Fetch products from Firebase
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
      alert("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (product) => {
    setSelectedProduct(product);
    setShowDetailsModal(true);
  };

  const closeDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedProduct(null);
  };

  // Get unique categories from products
  const categories = ['All', ...new Set(products.map(p => p.category).filter(Boolean))];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = filterPlatform === 'All' || product.platform === filterPlatform;
    const matchesCategory = filterCategory === 'All' || product.category === filterCategory;
    return matchesSearch && matchesPlatform && matchesCategory;
  });

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="star filled" />);
    }
    if (hasHalfStar) {
      stars.push(<Star key="half" className="star half" />);
    }
    const remaining = 5 - Math.ceil(rating);
    for (let i = 0; i < remaining; i++) {
      stars.push(<Star key={`empty-${i}`} className="star empty" />);
    }
    return stars;
  };

  // Calculate statistics
  const totalProducts = products.length;
  const avgRating = products.length > 0 
    ? (products.reduce((sum, p) => sum + (p.starRating || 0), 0) / products.length).toFixed(1)
    : 0;
  const totalReviews = products.reduce((sum, p) => sum + (p.numberOfReviews || 0), 0);

  if (loading) {
    return (
      <div className="user-products-view">
        <div className="loading-container">
          <div className="spinner-large"></div>
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-products-view">
      {/* Header */}
      <header className="products-header">
        <div className="header-left">
          <button className="back-button" onClick={() => navigate('/user-home')}>
            <ArrowLeft className="back-icon" />
          </button>
          <div className="brand-info">
            <MessageSquare className="brand-icon" />
            <div>
              <h1 className="page-title">Browse Products</h1>
              <p className="page-subtitle">Discover products from multiple platforms</p>
            </div>
          </div>
        </div>
      </header>

      {/* Statistics Bar */}
      <div className="stats-bar">
        <div className="stat-item">
          <ShoppingBag className="stat-icon" />
          <div className="stat-content">
            <span className="stat-number">{totalProducts}</span>
            <span className="stat-label">Products</span>
          </div>
        </div>
        <div className="stat-item">
          <Star className="stat-icon star-icon" />
          <div className="stat-content">
            <span className="stat-number">{avgRating}</span>
            <span className="stat-label">Avg Rating</span>
          </div>
        </div>
        <div className="stat-item">
          <TrendingUp className="stat-icon" />
          <div className="stat-content">
            <span className="stat-number">{totalReviews.toLocaleString()}</span>
            <span className="stat-label">Total Reviews</span>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="filters-section">
        <div className="search-bar">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-group">
          <Filter className="filter-icon" />
          <select 
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            className="filter-select"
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
            className="filter-select"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      <div className="products-grid">
        {filteredProducts.map((product) => (
          <div key={product.id} className="product-card" onClick={() => handleViewDetails(product)}>
            <div className="product-image-container">
              <img 
                src={product.image || 'https://via.placeholder.com/150'} 
                alt={product.name} 
                className="product-image" 
              />
              <div className="product-platform-badge">{product.platform}</div>
              {product.category && (
                <div className="product-category-badge">{product.category}</div>
              )}
            </div>
            
            <div className="product-info">
              <h3 className="product-name">{product.name}</h3>
              <p className="product-description">{product.description}</p>
              
              <div className="product-rating">
                <div className="stars-container">
                  {renderStars(product.starRating)}
                </div>
                <span className="rating-text">{product.starRating}</span>
              </div>
              
              <div className="product-footer">
                <span className="review-count">
                  {product.numberOfReviews?.toLocaleString() || 0} reviews
                </span>
                <button className="view-details-btn" onClick={(e) => {
                  e.stopPropagation();
                  handleViewDetails(product);
                }}>
                  <Eye className="btn-icon" />
                  View Details
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="no-products">
          <ShoppingBag className="empty-icon" />
          <p>No products found</p>
          <span className="empty-subtitle">Try adjusting your search or filters</span>
        </div>
      )}

      {/* Product Details Modal */}
      {showDetailsModal && selectedProduct && (
        <div className="modal-overlay" onClick={closeDetailsModal}>
          <div className="details-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-btn" onClick={closeDetailsModal}>×</button>
            
            <div className="modal-content">
              <div className="modal-image-section">
                <img 
                  src={selectedProduct.image || 'https://via.placeholder.com/400'} 
                  alt={selectedProduct.name}
                  className="modal-product-image"
                />
              </div>

              <div className="modal-info-section">
                <div className="modal-badges">
                  <span className="modal-platform-badge">{selectedProduct.platform}</span>
                  {selectedProduct.category && (
                    <span className="modal-category-badge">{selectedProduct.category}</span>
                  )}
                </div>

                <h2 className="modal-product-name">{selectedProduct.name}</h2>
                
                <div className="modal-rating">
                  <div className="stars-container large">
                    {renderStars(selectedProduct.starRating)}
                  </div>
                  <span className="rating-number">{selectedProduct.starRating} out of 5</span>
                </div>

                <div className="modal-reviews">
                  <TrendingUp className="reviews-icon" />
                  <span>{selectedProduct.numberOfReviews?.toLocaleString() || 0} customer reviews</span>
                </div>

                <div className="modal-description">
                  <h3>About this product</h3>
                  <p>{selectedProduct.description || 'No description available.'}</p>
                </div>

                <div className="modal-meta">
                  {selectedProduct.createdAt && (
                    <div className="meta-item">
                      <span className="meta-label">Added:</span>
                      <span className="meta-value">
                        {new Date(selectedProduct.createdAt?.seconds * 1000).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {selectedProduct.updatedAt && (
                    <div className="meta-item">
                      <span className="meta-label">Last Updated:</span>
                      <span className="meta-value">
                        {new Date(selectedProduct.updatedAt?.seconds * 1000).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProductsView;