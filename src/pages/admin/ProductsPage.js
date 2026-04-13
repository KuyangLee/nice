import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, 
  Search, 
  Filter, 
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
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import "./ProductsPage.css";

function ProductsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [showCrudModal, setShowCrudModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const storage = getStorage();

  // Fetch products and shops from Firebase
  useEffect(() => {
    fetchProducts();
    fetchShops();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:8000/all_products");
      const data = await res.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error("Error fetching products:", error);
      alert("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const fetchShops = async () => {
    try {
      const res = await fetch("http://localhost:8000/all_shops");
      const data = await res.json();
      setShops(data.shops || []);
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
    alert(`Viewing details for: ${product.name}\n\nPlatform: ${product.platform}\nShop: ${shopName}\nFile: ${product.fileName || 'None'}`);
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
        alert("Product updated successfully!");
      } else {
        // Add new product
        await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        alert("Product added successfully!");
      }
      setShowCrudModal(false);
      // Re-fetch products from the backend so it can parse the new CSV
      await fetchProducts();
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product. Please try again.");
    }
  };

  const filteredProducts = products.filter(product => {
    const query = searchQuery.toLowerCase();
    const productName = product.name || '';
    const productDesc = product.description || '';
    
    const matchesSearch = productName.toLowerCase().includes(query) ||
                          productDesc.toLowerCase().includes(query);
    const matchesPlatform = filterPlatform === 'All' || product.platform === filterPlatform;
    return matchesSearch && matchesPlatform;
  });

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

              {product.fileName && (
                <p className="file-info">
                  📄 {product.fileName} ({product.fileType?.split("/")[1]})
                </p>
              )}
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
          storage={storage}
          onClose={() => setShowCrudModal(false)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}

// CRUD Modal Component
function ProductCrudModal({ product, onClose, onSave, storage }) {
  const [dataFile, setDataFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      let fileURL = product?.fileURL || null;
      let fileName = product?.fileName || null;
      let fileType = product?.fileType || null;

      if (dataFile) {
        setIsUploading(true);
        const storageRef = ref(storage, `product_files/${dataFile.name}`);
        await uploadBytes(storageRef, dataFile);
        fileURL = await getDownloadURL(storageRef);
        fileName = dataFile.name;
        fileType = dataFile.type;
      } else if (!fileURL) {
        alert("Please select a file to upload.");
        return;
      }

      const productDataToSave = {
        fileURL,
        fileName,
        fileType,
      };

      await onSave(productDataToSave);
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("File upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="crud-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{product ? 'Edit Product File' : 'Upload Product CSV'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="crud-form">
          <p className="helper-text" style={{ marginBottom: "20px" }}>
            All product metadata (name, images, shop details, etc.) will be automatically extracted from the uploaded CSV file.
          </p>

          <div className="form-group">
            <label className="form-label">Upload Data File (CSV)</label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setDataFile(e.target.files[0])}
              className="form-input"
            />
            {dataFile && (
              <p className="helper-text">
                Selected file: <strong>{dataFile.name}</strong>
              </p>
            )}
            {!dataFile && product?.fileName && (
              <p className="helper-text">
                Current file: <strong>{product.fileName}</strong>
              </p>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={isUploading}>
              Cancel
            </button>
            <button type="submit" className="btn-save" disabled={isUploading}>
              {isUploading ? 'Uploading...' : (product ? 'Update Product' : 'Add Product')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProductsPage;
