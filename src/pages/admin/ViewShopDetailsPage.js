import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Store, Globe, FileText, Calendar, Info, Package, Plus,
  Edit, Trash2, ExternalLink, CheckCircle, AlertTriangle
} from 'lucide-react';
import './ViewShopDetailsPage.css';
import { db } from '../../firebase'; 
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from 'firebase/firestore'; 
import { getStorage } from "firebase/storage";
import ProductCrudModal from './ProductCrudModal';

function ViewShopDetailsPage({ shop, onBack }) {

  const [products, setProducts] = useState([]);
  const [isProductsLoading, setIsProductsLoading] = useState(true);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null); 
  const storage = getStorage(); 

  // --- DELETE MODAL STATE ---
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  useEffect(() => {
    setIsProductsLoading(true);
    const productsRef = collection(db, "products");
    const q = query(
      productsRef, 
      where("shopId", "==", shop.id),
      orderBy("createdAt", "desc") 
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setProducts(productsData);
      setIsProductsLoading(false);
    }, (error) => {
      console.error("Error fetching products: ", error);
      setIsProductsLoading(false);
    });
    return () => unsubscribe();
  }, [shop.id]); 

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    if (typeof timestamp === 'string') return timestamp;
    return new Date(timestamp.seconds * 1000).toLocaleDateString("en-US", {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };
  
  const handleAddProduct = () => {
    setEditingProduct(null); 
    setIsAddProductModalOpen(true);
  };
  
  const handleEditProduct = (product) => {
    setEditingProduct(product); 
    setIsAddProductModalOpen(true); 
  };
  
  const handleCloseProductModal = () => {
    setIsAddProductModalOpen(false);
    setEditingProduct(null);
  };

  // --- DELETE LOGIC STARTS HERE ---
  const handleDeleteProduct = (product) => {
    // Open the modal instead of window.confirm
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;

    try {
      await deleteDoc(doc(db, "products", productToDelete.id));
      console.log("Product deleted successfully");
      setIsDeleteModalOpen(false);
      setProductToDelete(null);
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Failed to delete product");
    }
  };

  const cancelDelete = () => {
    setIsDeleteModalOpen(false);
    setProductToDelete(null);
  };
  // --------------------------------

  const handleSaveProduct = async (productData) => {
    try {
      if (editingProduct) {
        const productRef = doc(db, "products", editingProduct.id);
        await updateDoc(productRef, {
          ...productData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product. Please try again.");
    } finally {
      setIsAddProductModalOpen(false); 
      setEditingProduct(null);
    }
  };

  const renderProductsContent = () => {
    if (isProductsLoading) {
      return <div className="products-loading-ops">Loading products...</div>;
    }

    if (products.length === 0) {
      return (
        <div className="products-placeholder-ops">
          <p>This shop doesn't have any products yet.</p>
          <button 
            className="add-product-btn-placeholder-ops"
            onClick={handleAddProduct}
          >
            <Plus size={16} /> Add First Product
          </button>
        </div>
      );
    }

    return (
      <div className="product-item-grid-ops">
        {products.map(product => (
          <div key={product.id} className="product-item-card-ops">
            <img 
              src={
                (product.images && product.images[0]) || 
                product.image || 
                'https://placehold.co/300x200/e0e0e0/777?text=No+Image'
              } 
              alt={product.name} 
              className="product-item-card-image-ops"
              onError={(e) => { 
                e.target.onerror = null; 
                e.target.src = 'https://placehold.co/300x200/e0e0e0/777?text=No+Image';
              }}
            />
            <div className="product-item-card-content-ops">
                <div className="product-header-row-ops">
                  <h4 className="product-item-card-name-ops">{product.name}</h4>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {product.productURL && (
                      <a 
                        href={product.productURL} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        title="View Product"
                        className="external-link-icon-ops"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                    <span className="product-item-card-platform-ops">{product.platform}</span>
                  </div>
                </div>
                
                <p className="product-item-card-description-ops">
                  {product.description ? 
                    (product.description.length > 80 ? product.description.substring(0, 80) + '...' : product.description)
                    : "No description available."}
                </p>
            </div>
            
            <div className="product-item-card-actions-ops">
              <button 
                className="product-action-btn-ops edit-ops"
                onClick={() => handleEditProduct(product)}
              >
                <Edit size={16} /> Edit
              </button>
              <button 
                className="product-action-btn-ops delete-ops"
                onClick={() => handleDeleteProduct(product)}
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="view-shop-details-page-ops">
      
      {/* --- HEADER --- */}
      <div className="details-page-header-ops">
        <button className="back-button-ops" onClick={onBack}>
          <ArrowLeft size={18} />
          Back to Shops
        </button>
      </div>

      <div className="details-page-content-ops">
        
        {/* --- HERO SECTION --- */}
        <div className="shop-hero-section-ops">
          <div className="details-image-container-ops">
            <img 
              className="details-shop-image-ops"
              src={shop.shopImage || 'https://placehold.co/800x400/e0e0e0/777?text=No+Image'} 
              alt={shop.shopName}
              onError={(e) => { 
                e.target.onerror = null; 
                e.target.src = 'https://placehold.co/800x400/e0e0e0/777?text=No+Image';
              }}
            />
          </div>
          <div className="details-header-info-ops">
            <h1 className="details-shop-name-ops">{shop.shopName}</h1>
            <span 
              className="details-shop-platform-ops" 
              data-platform={shop.platform}
            >
              {shop.platform}
            </span>
          </div>
        </div>

        {/* --- INFO GRID --- */}
        <div className="details-grid-ops">
          
          <div className="details-card-ops">
            <div className="details-icon-wrapper-ops">
                <Info size={20} />
            </div>
            <div className="details-text-ops">
              <span className="label-text-ops">Status</span>
              <span className="value-text-ops status-active-ops">
                <CheckCircle size={14} /> {shop.status || "Active"}
              </span>
            </div>
          </div>

          <div className="details-card-ops">
            <div className="details-icon-wrapper-ops">
                <Calendar size={20} />
            </div>
            <div className="details-text-ops">
              <span className="label-text-ops">Date Added</span>
              <span className="value-text-ops">{formatDate(shop.dateAdded)}</span>
            </div>
          </div>

          <div className="details-card-ops full-width-ops">
            <div className="details-icon-wrapper-ops">
                <Globe size={20} />
            </div>
            <div className="details-text-ops">
              <span className="label-text-ops">Shop URL</span>
              <a href={shop.shopURL} target="_blank" rel="noopener noreferrer" className="value-link-ops">
                {shop.shopURL}
              </a>
            </div>
          </div>

          <div className="details-card-ops full-width-ops">
            <div className="details-icon-wrapper-ops">
                <FileText size={20} />
            </div>
            <div className="details-text-ops">
              <span className="label-text-ops">Description</span>
              <p className="description-text-ops">{shop.shopDescription}</p>
            </div>
          </div>

        </div>

        {/* --- PRODUCTS SECTION --- */}
        <div className="products-section-ops">
          <div className="products-section-header-ops">
            <div className="products-title-ops">
              <Package size={22} />
              Products
            </div>
            <button 
              className="add-product-btn-ops"
              onClick={handleAddProduct}
            >
              <Plus size={18} />
              Add Product
            </button>
          </div>
          
          <div className="products-section-content-ops">
            {renderProductsContent()}
          </div>
        </div>

      </div>

      {/* --- CRUD Modal --- */}
      {isAddProductModalOpen && (
        <ProductCrudModal
          product={editingProduct} 
          shops={[]} 
          onClose={handleCloseProductModal}
          onSave={handleSaveProduct}
          storage={storage}
          defaultShop={shop} 
        />
      )}

      {/* ══════════════════════════════════════════════════
          CUSTOM DELETE CONFIRMATION MODAL
          ══════════════════════════════════════════════════ */}
      {isDeleteModalOpen && (
        <div className="modal-overlay-ops">
          <div className="delete-modal-content-ops">
            <div className="delete-icon-wrapper-ops">
              <AlertTriangle size={32} />
            </div>
            <h3 className="delete-title-ops">Delete this product?</h3>
            <p className="delete-desc-ops">
              Are you sure you want to permanently delete <strong>{productToDelete?.name}</strong>? This action cannot be undone.
            </p>
            <div className="delete-actions-ops">
              {/* YES Button (Subtle/Small) */}
              <button className="btn-yes-ops" onClick={confirmDeleteProduct}>
                Yes, Delete
              </button>
              
              {/* NO Button (Highlighted/Big) - HCI Principles */}
              <button className="btn-no-ops" onClick={cancelDelete}>
                No, Keep it
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default ViewShopDetailsPage;