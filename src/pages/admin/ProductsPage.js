import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, 
  Search, 
  Filter, 
  Star, 
  Edit, 
  Trash2, 
  Eye,
  ArrowLeft,
  MessageSquare
} from "lucide-react";
import { db } from "../../firebase";
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs,
  serverTimestamp 
} from "firebase/firestore";
import './ProductsPage.css';

function ProductsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [showCrudModal, setShowCrudModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch products and shops from Firebase
  useEffect(() => {
    fetchProducts();
    fetchShops();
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

  const fetchShops = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "shops"));
      const shopsData = [];
      querySnapshot.forEach((doc) => {
        shopsData.push({ id: doc.id, ...doc.data() });
      });
      setShops(shopsData);
    } catch (error) {
      console.error("Error fetching shops:", error);
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setShowCrudModal(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setShowCrudModal(true);
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteDoc(doc(db, "products", productId));
        setProducts(products.filter(p => p.id !== productId));
        alert("Product deleted successfully!");
      } catch (error) {
        console.error("Error deleting product:", error);
        alert("Failed to delete product");
      }
    }
  };

  const handleViewProduct = (product) => {
    const shopName = product.shopId ? shops.find(s => s.id === product.shopId)?.shopName || 'N/A' : 'N/A';
    alert(`Viewing details for: ${product.name}\n\nPlatform: ${product.platform}\nShop: ${shopName}\nRating: ${product.starRating}\nReviews: ${product.numberOfReviews}`);
  };

  const handleSaveProduct = async (productData) => {
    try {
      if (editingProduct) {
        // Update existing product
        const productRef = doc(db, "products", editingProduct.id);
        await updateDoc(productRef, {
          ...productData,
          updatedAt: serverTimestamp()
        });
        
        // Update local state
        setProducts(products.map(p => 
          p.id === editingProduct.id ? { ...productData, id: p.id } : p
        ));
        alert("Product updated successfully!");
      } else {
        // Add new product
        const docRef = await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        
        // Update local state
        setProducts([...products, { ...productData, id: docRef.id }]);
        alert("Product added successfully!");
      }
      setShowCrudModal(false);
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product. Please try again.");
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = filterPlatform === 'All' || product.platform === filterPlatform;
    return matchesSearch && matchesPlatform;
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

  if (loading) {
    return (
      <div className="products-page">
        <div className="loading-container">
          <div className="spinner-large"></div>
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="products-page">
      {/* Header */}
      <header className="products-header">
        <div className="header-left">
          <button className="back-button" onClick={() => navigate('/admin-home')}>
            <ArrowLeft className="back-icon" />
          </button>
          <div className="brand-info">
            <MessageSquare className="brand-icon" />
            <div>
              <h1 className="page-title">Product Management</h1>
              <p className="page-subtitle">Browse and manage products</p>
            </div>
          </div>
        </div>
        <button className="add-product-btn" onClick={handleAddProduct}>
          <Plus className="btn-icon" />
          Add Product
        </button>
      </header>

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
        </div>
      </div>

      {/* Products Grid */}
      <div className="products-grid">
        {filteredProducts.map((product) => (
          <div key={product.id} className="product-card">
            <div className="product-image-container">
              <img 
                src={product.image || 'https://via.placeholder.com/150'} 
                alt={product.name} 
                className="product-image" 
              />
              <div className="product-platform-badge">{product.platform}</div>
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
              
              <div className="product-reviews">
                <span className="review-count">{product.numberOfReviews?.toLocaleString() || 0} reviews</span>
              </div>
            </div>

            <div className="product-actions">
              <button 
                className="action-btn view"
                onClick={() => handleViewProduct(product)}
                title="View Details"
              >
                <Eye className="action-icon" />
              </button>
              <button 
                className="action-btn edit"
                onClick={() => handleEditProduct(product)}
                title="Edit Product"
              >
                <Edit className="action-icon" />
              </button>
              <button 
                className="action-btn delete"
                onClick={() => handleDeleteProduct(product.id)}
                title="Delete Product"
              >
                <Trash2 className="action-icon" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="no-products">
          <p>No products found</p>
        </div>
      )}

      {/* CRUD Modal */}
      {showCrudModal && (
        <ProductCrudModal
          product={editingProduct}
          shops={shops}
          onClose={() => setShowCrudModal(false)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}

// CRUD Modal Component
function ProductCrudModal({ product, shops, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    platform: product?.platform || 'Amazon',
    starRating: product?.starRating || 0,
    numberOfReviews: product?.numberOfReviews || 0,
    category: product?.category || 'Electronics',
    shopId: product?.shopId || '',
    image: product?.image || ''
  });

  const [imagePreview, setImagePreview] = useState(product?.image || '');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'starRating' || name === 'numberOfReviews' ? parseFloat(value) || 0 : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setFormData(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="crud-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{product ? 'Edit Product' : 'Add New Product'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="crud-form">
          <div className="form-row">
            <div className="image-upload-section">
              <label className="form-label">Product Image</label>
              <div className="image-upload-container">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="image-preview" />
                ) : (
                  <div className="image-placeholder">
                    <Plus className="placeholder-icon" />
                    <span>Upload Image</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="file-input"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="upload-label">
                  Choose Image
                </label>
              </div>
            </div>

            <div className="form-fields">
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="form-input"
                  required
                  placeholder="Enter product name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Platform *</label>
                <select
                  name="platform"
                  value={formData.platform}
                  onChange={handleChange}
                  className="form-select"
                  required
                >
                  <option value="Amazon">Amazon</option>
                  <option value="Yelp">Yelp</option>
                  <option value="Steam">Steam</option>
                  <option value="Shopee">Shopee</option>
                  <option value="Lazada">Lazada</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="e.g., Electronics"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Shop</label>
                <select
                  name="shopId"
                  value={formData.shopId}
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select a shop (optional)</option>
                  {shops.length === 0 ? (
                    <option value="" disabled>No shops available</option>
                  ) : (
                    shops.map((shop) => (
                      <option key={shop.id} value={shop.id}>
                        {shop.shopName} - {shop.platform}
                      </option>
                    ))
                  )}
                </select>
                {shops.length === 0 && (
                  <p className="helper-text">No shops added yet. Add a shop first to select it here.</p>
                )}
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="form-textarea"
              rows="3"
              placeholder="Enter product description"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Star Rating (0-5) *</label>
              <input
                type="number"
                name="starRating"
                value={formData.starRating}
                onChange={handleChange}
                className="form-input"
                min="0"
                max="5"
                step="0.1"
                required
                placeholder="4.5"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Number of Reviews *</label>
              <input
                type="number"
                name="numberOfReviews"
                value={formData.numberOfReviews}
                onChange={handleChange}
                className="form-input"
                min="0"
                required
                placeholder="100"
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-save">
              {product ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProductsPage;