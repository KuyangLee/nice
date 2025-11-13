import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Star,
  Eye,
} from "lucide-react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";
import "./UserProductsView.css";
import "./Dashboard.css";

function UserProductsView() {
  const navigate = useNavigate();

  // ─── State ───────────────────────────────
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterPlatformshops, setFilterPlatformshops] = useState("All");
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
          // ✅ 1. Get review count from sentiment API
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
          // ✅ 2. Get average rating from product_stats API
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


  
  // ─── Fetch All Shops ─────────────────────
  const fetchShops = useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "shops"));
      const shopsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setShops(shopsData);
    } catch (error) {
      console.error("Error fetching shops:", error);
    }
  }, []);

  // ─── Effects ────────────────────────────
  useEffect(() => {
    fetchProducts();
    fetchShops();
  }, [fetchProducts, fetchShops]);


  // total count of products
  const productCountMap = useMemo(() => {
  const map = {};
  products.forEach((p) => {
    if (p.shopId) {
      map[p.shopId] = (map[p.shopId] || 0) + 1;
    }
  });
  return map;
}, [products]);


//total reviews counts
const reviewCountMap = useMemo(() => {
  const map = {};
  products.forEach((p) => {
    if (p.shopId) {
      // add the numberOfReviews from that product
      map[p.shopId] = (map[p.shopId] || 0) + (p.numberOfReviews || 0);
    }
  });
  return map;
}, [products]);

// rating nato
// average rating per shop
const shopRatingMap = useMemo(() => {
  const map = {};
  const countMap = {};
  products.forEach((p) => {
    if (p.shopId) {
      map[p.shopId] = (map[p.shopId] || 0) + (p.starRating || 0);
      countMap[p.shopId] = (countMap[p.shopId] || 0) + 1;
    }
  });
  // divide total by count to get average
  Object.keys(map).forEach((shopId) => {
    map[shopId] = map[shopId] / countMap[shopId];
  });
  return map;
}, [products]);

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

  const filteredShops = useMemo(() => {
  if (filterPlatformshops === "All") return shops;
  return shops.filter(
    (shop) => shop.platform?.toLowerCase() === filterPlatformshops.toLowerCase()
  );
}, [shops, filterPlatformshops]);


  // ─── Render Stars ─────────────────────────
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

  // ─── Main UI ────────────────────────────
  return (
    


    <div className="main-content-purple">

      <div className="Shops-Name">Recommended Shops by platforms</div>

    
   <div className="filter-group-purple">
  <Filter className="filter-icon-purple" />
  <select
    value={filterPlatformshops}
    onChange={(e) => setFilterPlatformshops(e.target.value)}
    className="filter-select-purple"
  >
    <option value="All">All Platforms</option>
    <option value="Amazon">Amazon</option>
    <option value="Yelp">Yelp</option>
    <option value="Steam">Steam</option>
    <option value="Shopee">Shopee</option>
    <option value="Lazada">Lazada</option>
  </select>
</div>


      {/* ─── Shops Horizontal ────────────────── */}
{/* ─── Shops Horizontal ────────────────── */}
{filteredShops.length > 0 && (
  <div className="shops-container-purple">
    {filteredShops.map((shop) => (
      <div key={shop.id} className="shop-card-purple">
        <div className="shop-card-content-purple">
          {shop.shopImage && (
            <div className="shop-image-left-purple">
              <img src={shop.shopImage} alt={shop.shopName} />
            </div>
          )}
          <div className="shop-info-right-purple">
            <h3>{shop.shopName}</h3>
            {shop.shopDescription && <p>{shop.shopDescription}</p>}
            {shop.shopURL && (
              <a href={shop.shopURL} target="_blank" rel="noopener noreferrer">
                Visit Shop
              </a>
            )}
            <div className="stars-container-purple">
  {renderStars(shopRatingMap[shop.id] || 0)}
</div>
<span className="rating-text-purple">{(shopRatingMap[shop.id] || 0).toFixed(1)}</span>

            <span>Platform: {shop.platform}</span>
            <span>Products: {productCountMap[shop.id] || 0}</span>
            <span>Total Reviews: {reviewCountMap[shop.id] || 0}</span>


          </div>
        </div>
      </div>
    ))}
  </div>
)}

<div className="divider-purple"></div>

<div className="Shops-Name">Discover products and their Sentiment insights across online stores</div>


 {/* Filters */}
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


      {/* ─── Products Grid ────────────────── */}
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
              onClick={() => navigate(`/app/product/${product.id}`)}
            >
              <div className="product-image-container-purple">
                <img
                  src={product.image || "https://via.placeholder.com/150"}
                  alt={product.name}
                  className="product-image-purple"
                />
                <div className="product-platform-badge-purple">
                  {product.platform}
                </div>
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
                  <div className="stars-container-purple">
                    {renderStars(product.starRating)}
                  </div>
                  <span className="rating-text-purple">{product.starRating}</span>
                </div>
                <div className="product-footer-purple">
                  <span className="review-count-purple">
                    {(product.numberOfReviews || 0).toLocaleString()} reviews
                  </span>
                  <button
                    className="view-details-btn-purple"
                    onClick={(e) => {
                      e.stopPropagation();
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

      <div className="divider-purple"></div>
      <div className="Shops-Name">Explore Shops across platforms</div>

<div className="filter-group-purple">
  <Filter className="filter-icon-purple" />
  <select
    value={filterPlatform}
    onChange={(e) => setFilterPlatformshops(e.target.value)}
    className="filter-select-purple"
  >
    <option value="Amazon">Amazon</option>
    <option value="Yelp">Yelp</option>
    <option value="Steam">Steam</option>
    <option value="Shopee">Shopee</option>
    <option value="Lazada">Lazada</option>
  </select>
</div>

      {/* ─── Shops Horizontal ────────────────── */}
{/* ─── Shops Horizontal ────────────────── */}
{filteredShops.length > 0 && (
  <div className="shops-platform-grid">
    {filteredShops.map((shop) => (
      <div key={shop.id} className="shop-card-purple">
        <div className="shop-card-content-purple">
          {shop.shopImage && (
            <div className="shop-image-left-purple">
              <img src={shop.shopImage} alt={shop.shopName} />
            </div>
          )}
          <div className="shop-info-right-purple">
            <h3>{shop.shopName}</h3>
            {shop.shopDescription && <p>{shop.shopDescription}</p>}
            {shop.shopURL && (
              <a href={shop.shopURL} target="_blank" rel="noopener noreferrer">
                Visit Shop
              </a>
            )}
            <div className="stars-container-purple">
  {renderStars(shopRatingMap[shop.id] || 0)}
</div>
<span className="rating-text-purple">{(shopRatingMap[shop.id] || 0).toFixed(1)}</span>
            <span>Platform: {shop.platform}</span>
            <span>Products: {productCountMap[shop.id] || 0}</span>
            <span>Total Reviews: {reviewCountMap[shop.id] || 0}</span>
          </div>
        </div>
      </div>
    ))}
  </div>
)}

        

    </div>

    
  );
}

export default UserProductsView;
