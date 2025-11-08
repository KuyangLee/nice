import React, { useState, useEffect, useMemo, useCallback } from "react";
// We no longer need all the chart and modal imports
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Star,
  Eye,
  // X, ThumbsUp, ThumbsDown, Minus, User are no longer needed here
} from "lucide-react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";
import "./UserProductsView.css";
import "./Dashboard.css"; // Keep this if it has shared styles

function UserProductsView() {
  const navigate = useNavigate(); // Use this to navigate to the new page

  // State: products, filters
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");

  // -----------------------------------------------------------------
  // ALL MODAL/SENTIMENT STATE REMOVED:
  // - selectedProduct
  // - showDetailsModal
  // - activeReviewTab
  // - sentimentData, trendData, loadingSentiment, sentimentError
  // -----------------------------------------------------------------

  /** ─── 🔹 Fetch products from Firestore ───────────────────────────── */
  const fetchProducts = useCallback(async () => {
   setLoadingProducts(true);
   try {
     const querySnapshot = await getDocs(collection(db, "products"));
     const productsList = querySnapshot.docs.map((doc) => ({
       id: doc.id,
       ...doc.data(),
     }));
 
     // ✅ Fetch sentiment per product to get total_reviews
     const updated = await Promise.all(
       productsList.map(async (product) => {
         try {
           const res = await fetch(
             `http://localhost:8000/predict_sentiment?name=${encodeURIComponent(product.name)}`
           );
           const json = await res.json();
           return { ...product, numberOfReviews: json.total_reviews || 0 };
         } catch {
           return { ...product, numberOfReviews: 0 };
         }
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

  /** ─── 🔹 Filtered products based on search/filter ────────────────── */
  const filteredProducts = useMemo(() => {
    console.log("Product Render:", products.name, products.numberOfReviews);
    // ... (This function is unchanged)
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

  // -----------------------------------------------------------------
  // ALL MODAL/SENTIMENT FUNCTIONS REMOVED:
  // - handleViewDetails
  // - closeModal
  // - reviewCounts
  // - getReviewsByTab
  // -----------------------------------------------------------------


  /** ─── 🔹 Helpers ────────────────────────────────────────────────── */
  // We only need renderStars here now
  const renderStars = (rating = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={`star-icon ${i < Math.floor(rating) ? "filled" : "empty"}`} />
    ));
  };

  /** ─── 🔹 Loading State ───────────────────────────────────────────── */
  if (loadingProducts) {
    // ... (This is unchanged)
    return (
      <div className="loading-container-purple">
        <div className="spinner-large"></div>
        <p>Loading products...</p>
      </div>
    );
  }

  /** ─── 🔹 Main UI ─────────────────────────────────────────────────── */
  return (
    <div className="main-content-purple">
      {/* Filters (Unchanged) */}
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

      {/* Products Grid */}
      <div className="products-grid-purple">
        {filteredProducts.length === 0 ? (
          <div className="no-products-purple">
            <p>No products found</p>
          </div>
        ) : (
          filteredProducts.map((product) => (
            <div
              key={product.id}
              className="product-card-purple"
              // *** FIX 2: CORRECTED NAVIGATION PATH ***
              onClick={() => navigate(`/app/product/${product.id}`)}
            >
              
              {/* --- FIX 1: ADDED PRODUCT INFO BACK --- */}
              <div className="product-image-container-purple">
                <img
                  src={product.image || "https://via.placeholder.com/150"}
                  alt={product.name}
                  className="product-image-purple"
                />
                <div className="product-platform-badge-purple">{product.platform}</div>
              </div>
              <div className="product-info-purple">
                <h3>{product.name}</h3>
                {product.category && (
  <span className="modal-category-badge-purple">
    {product.category}
  </span>
)}
                <p>{product.description}</p>
                <div className="product-rating-purple">
                  <div className="stars-container-purple">{renderStars(product.starRating)}</div>
                  <span className="rating-text-purple">{product.starRating}</span>
                </div>
              {/* -------------------------------------- */}

                <div className="product-footer-purple">
                 <span className="review-count-purple">
                    {(product.numberOfReviews || 0).toLocaleString()} reviews

                  </span>
                  <button
                    className="view-details-btn-purple"
                    onClick={(e) => {
                      e.stopPropagation(); // Stop click from bubbling to the card
                      // *** FIX 2: CORRECTED NAVIGATION PATH ***
                      navigate(`/app/product/${product.id}`);
                    }}
                  >
                    <Eye className="btn-icon-purple" /> View Details
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal JSX is correctly removed */}
    </div>
  );
}

export default UserProductsView;