import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Check, X, Search, Filter, Star, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../firebase';
import { collection, getDocs } from 'firebase/firestore';
import './UserProductsView.css';
import './Dashboard.css';
import './ComparePage.css';

function ComparePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");

  // ─── Fetch Products (Same as UserProductsView) ───────────────────────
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
        filterPlatform === "All" || product.platform === filterPlatform;
      const matchesCategory =
        filterCategory === "All" || product.category === filterCategory;
      return matchesSearch && matchesPlatform && matchesCategory;
    });
  }, [products, searchQuery, filterPlatform, filterCategory]);

  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  // ─── Selection Logic ───────────────────
  const toggleProductSelection = (product) => {
    if (selectedProducts.find(p => p.id === product.id)) {
      setSelectedProducts(selectedProducts.filter(p => p.id !== product.id));
    } else {
      if (selectedProducts.length < 3) {
        setSelectedProducts([...selectedProducts, product]);
      }
    }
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

  // ─── Render Stars (Same as UserProductsView) ─────────────────────────
  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`star-icon ${i < Math.floor(rating) ? "filled" : "empty"}`}
      />
    ));
  };

  // ─── Loading State ───────────────────────
  if (loadingProducts) {
    return (
      <div className="loading-container-purple">
        <div className="spinner-large"></div>
        <p>Loading products...</p>
      </div>
    );
  }

  return (
    <div className="main-content-purple">
      {/* ─── Header ─────────────────────────── */}
      <div className="compare-header">
        <div>
          <div className="Shops-Name">Compare Products</div>
          <p className="compare-subtitle">
            Please select 2 or 3 products to compare.
          </p>
        </div>
        <div className="compare-actions">
          <div className="selected-count">
            Selected: {selectedProducts.length}/3
          </div>
          <button
            className="compare-button"
            onClick={handleCompare}
            disabled={selectedProducts.length < 2}
          >
            Compare Products
            <ArrowRight size={20} />
          </button>
        </div>
      </div>

      {/* ─── Filters (Same as UserProductsView) ─────────────────────── */}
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
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── Products Grid (Same as UserProductsView + Selection) ────────────────── */}
      <div className="products-grid-purple">
        {filteredProducts.length === 0 ? (
          <div className="no-products-purple">
            <p>No products found</p>
          </div>
        ) : (
          filteredProducts.map((product) => {
            const selected = isSelected(product.id);
            return (
              <div
                key={product.id}
                className={`product-card-purple ${selected ? 'selected' : ''}`}
                onClick={() => toggleProductSelection(product)}
              >
                {/* Selection Indicator */}
                {selected && (
                  <div className="selection-indicator">
                    <Check size={20} />
                  </div>
                )}

                <div className="product-image-container-purple">
                  <img
                    src={product.image || "https://via.placeholder.com/150"}
                    alt={product.name}
                    className="product-image-purple"
                  />
                </div>
                <div className="product-info-purple">
                  <div className={`platform-badge ${product.platform?.toLowerCase() || 'default'}`}>
                    {product.platform}
                  </div>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-platform-badge-purpleq">
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default ComparePage;