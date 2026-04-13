import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Globe, Edit, Eye, Trash2, X, Upload, AlertTriangle, Save, Store, Link } from 'lucide-react';
import './ShopPage.css'; 
import AddShopModal from './AddShopModal';
import ViewShopDetailsPage from './ViewShopDetailsPage'; 
import { db } from '../../firebase';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';

function ShopPage() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedShop, setSelectedShop] = useState(null); 
  const [shops, setShops] = useState([]); 
  const [isLoading, setIsLoading] = useState(true); 
  const [selectedPlatform, setSelectedPlatform] = useState('Shopee'); 

  // --- EDIT MODAL STATES ---
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [editForm, setEditForm] = useState({
    shopName: '',
    shopDescription: '',
    shopImage: ''
  });

  // --- DELETE MODAL STATES ---
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [shopToDeleteId, setShopToDeleteId] = useState(null);

  // Platform configurations with local PNG icons
  const platforms = [
    { id: 'Shopee', name: 'SHOPEE', icon: '/shopee.png', color: '#ee4d2d' },
    { id: 'Lazada', name: 'LAZADA', icon: '/Lazada.png', color: '#f57224' },
    { id: 'Yelp', name: 'YELP', icon: '/Yelp.png', color: '#d32323' },
    { id: 'Amazon', name: 'AMAZON', icon: '/Amazon.png', color: '#ff9900' }
  ];

  useEffect(() => {
    if (!selectedShop) {
      let isMounted = true;
      setIsLoading(true);

      const fetchShops = async () => {
        try {
          const res = await fetch("http://localhost:8000/all_shops");
          if (res.ok) {
            const data = await res.json();
            if (isMounted) {
              setShops(data.shops || []);
              setIsLoading(false);
            }
          } else {
            console.error("Failed to fetch shops");
            if (isMounted) setIsLoading(false);
          }
        } catch (error) {
          console.error("Error fetching shops: ", error);
          if (isMounted) setIsLoading(false);
        }
      };

      fetchShops();

      return () => {
        isMounted = false;
      };
    }
  }, [selectedShop]);

  const filteredShops = useMemo(() => {
    return shops.filter(shop => shop.platform === selectedPlatform);
  }, [shops, selectedPlatform]);

  // ══════════════════════════════════════════════════
  // DELETE LOGIC
  // ══════════════════════════════════════════════════
  const handleDeleteClick = (shopId) => {
    setShopToDeleteId(shopId);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteShop = async () => {
    if (shopToDeleteId) {
      try {
        await deleteDoc(doc(db, "shops", shopToDeleteId));
        console.log("Shop deleted successfully");
        setIsDeleteModalOpen(false);
        setShopToDeleteId(null);
      } catch (error) {
        console.error("Error deleting shop: ", error);
        alert("Failed to delete shop.");
      }
    }
  };

  const cancelDelete = () => {
    setIsDeleteModalOpen(false);
    setShopToDeleteId(null);
  };

  // ══════════════════════════════════════════════════
  // EDIT LOGIC
  // ══════════════════════════════════════════════════
  const handleEditClick = (shop) => {
    setEditingShop(shop);
    setEditForm({
      shopName: shop.shopName,
      shopDescription: shop.shopDescription,
      shopImage: shop.shopImage
    });
    setIsEditModalOpen(true);
  };

  const handleEditChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const saveEditedShop = async () => {
    if (!editingShop) return;

    try {
      const shopRef = doc(db, "shops", editingShop.id);
      await updateDoc(shopRef, {
        shopName: editForm.shopName,
        shopDescription: editForm.shopDescription,
        shopImage: editForm.shopImage 
      });
      console.log("Shop updated successfully");
      setIsEditModalOpen(false);
      setEditingShop(null);
    } catch (error) {
      console.error("Error updating shop: ", error);
      alert("Failed to update shop.");
    }
  };

  // ══════════════════════════════════════════════════
  // NAVIGATION HANDLERS
  // ══════════════════════════════════════════════════
  const handleOpenAddModal = () => setIsAddModalOpen(true);
  const handleCloseAddModal = () => setIsAddModalOpen(false);
  const handleViewShop = (shop) => setSelectedShop(shop);
  const handleBackToList = () => setSelectedShop(null);
  const handlePlatformChange = (platformId) => setSelectedPlatform(platformId);

  // ══════════════════════════════════════════════════
  // RENDER CONTENT
  // ══════════════════════════════════════════════════
  const renderShopsContent = () => {
    if (isLoading) return <div className="loading-placeholder-ins"><p>Loading shops...</p></div>;
    if (filteredShops.length === 0) {
      return (
        <div className="placeholder-content-ins">
          <p>No {selectedPlatform} shops have been added yet.</p>
          <p>Click "Add Shops" to get started.</p>
        </div>
      );
    }

    return (
      <div className="shops-grid-ins">
        {filteredShops.map(shop => (
          <div key={shop.id} className="shop-card-ins">
            <img 
              className="shop-card-image-ins"
              src={shop.shopImage || 'https://placehold.co/600x400/e5e7eb/6b7280?text=No+Image'} 
              alt={shop.shopName}
              onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/600x400/e5e7eb/6b7280?text=No+Image'; }}
            />
            <div className="shop-card-content-ins">
              <span className="shop-card-platform-ins" data-platform={shop.platform}>{shop.platform}</span>
              <h3 className="shop-card-name-ins">{shop.shopName}</h3>
              <p className="shop-card-description-ins">
                {shop.shopDescription.length > 100 ? shop.shopDescription.substring(0, 100) + '...' : shop.shopDescription}
              </p>
              <a href={shop.shopURL} target="_blank" rel="noopener noreferrer" className="shop-card-link-ins">
                <Globe size={14} /> Visit Shop
              </a>
            </div>
            
            <div className="shop-card-footer-ins">
              <button className="shop-card-btn-ins view-btn-ins" onClick={() => handleViewShop(shop)} title="View Details">
                <Eye size={16} /> 
              </button>
              <button className="shop-card-btn-ins edit-btn-ins" onClick={() => handleEditClick(shop)} title="Edit Shop">
                <Edit size={16} /> 
              </button>
              <button className="shop-card-btn-ins delete-btn-ins" onClick={() => handleDeleteClick(shop.id)} title="Delete Shop">
                <Trash2 size={16} /> 
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="shops-page-container-ins">
      {selectedShop ? (
        <ViewShopDetailsPage shop={selectedShop} onBack={handleBackToList} />
      ) : (
        <>
          <div className="page-header-ins">
            <div className="header-content-wrapper-ins">
              <h1 className="page-title-ins">Manage Shops</h1>
              <p className="page-subtitle-ins">Add, monitor, and update your shop details across all supported e-commerce platforms.</p>
            </div>
          </div>

          <div className="platform-filters-container-ins">
            <div className="filters-group-ins">
              {platforms.map(platform => (
                <button
                  key={platform.id}
                  className={`platform-filter-btn-ins ${selectedPlatform === platform.id ? 'active-ins' : ''}`}
                  onClick={() => handlePlatformChange(platform.id)}
                  style={{ '--platform-color': platform.color }}
                >
                  <img src={platform.icon} alt={`${platform.name} icon`} className="platform-icon-img-ins" />
                  <span className="platform-name-ins">{platform.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="shops-list-content-ins">
            {renderShopsContent()}
          </div>
        </>
      )}

      <AddShopModal isOpen={isAddModalOpen} onClose={handleCloseAddModal} />

      {/* ══════════════════════════════════════════════════
          CUSTOM EDIT MODAL
          ══════════════════════════════════════════════════ */}
      {isEditModalOpen && (
        <div className="modal-overlay-ins">
          <div className="edit-modal-content-ins">
            <div className="modal-header-ins">
              <div>
                <h2>Edit Shop Details</h2>
                <p>Update shop information for monitoring.</p>
              </div>
              <button className="close-modal-btn-ins" onClick={() => setIsEditModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-ins">
              {/* Image Upload Area (Visual Only for Edit) */}
              <div className="form-group-ins">
                <label>Shop Image</label>
                <div className="image-upload-area-ins">
                  <div className="upload-icon-circle-ins">
                    <Plus size={24} />
                  </div>
                  <span className="upload-text-ins">Change Image</span>
                  <button className="choose-img-btn-ins">Choose Image</button>
                </div>
              </div>

              {/* Platform (Read Only) */}
              <div className="form-group-ins">
                <label><Store size={14} /> Platform (Cannot be changed)</label>
                <input 
                  type="text" 
                  className="form-input-ins" 
                  value={editingShop?.platform || ''} 
                  disabled 
                />
              </div>

              {/* Shop Name */}
              <div className="form-group-ins">
                <label><Store size={14} /> Shop Name *</label>
                <input 
                  type="text" 
                  name="shopName"
                  className="form-input-ins" 
                  value={editForm.shopName}
                  onChange={handleEditChange}
                />
              </div>

              {/* Shop URL (Read Only) */}
              <div className="form-group-ins">
                <label><Link size={14} /> Shop URL (Cannot be changed)</label>
                <input 
                  type="text" 
                  className="form-input-ins" 
                  value={editingShop?.shopURL || ''} 
                  disabled 
                />
              </div>

               {/* Description */}
               <div className="form-group-ins">
                <label>Description</label>
                <textarea 
                  name="shopDescription"
                  className="form-input-ins textarea-ins" 
                  value={editForm.shopDescription}
                  onChange={handleEditChange}
                />
              </div>
            </div>

            <div className="modal-footer-ins">
               <button className="save-btn-ins" onClick={saveEditedShop}>
                  Save Changes
               </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          CUSTOM DELETE CONFIRMATION MODAL
          ══════════════════════════════════════════════════ */}
      {isDeleteModalOpen && (
        <div className="modal-overlay-ins">
          <div className="delete-modal-content-ins">
            <div className="delete-icon-wrapper-ins">
              <AlertTriangle size={32} />
            </div>
            <h3 className="delete-title-ins">Delete this shop?</h3>
            <p className="delete-desc-ins">
              Are you sure you want to permanently delete this shop? This action cannot be undone.
            </p>
            <div className="delete-actions-ins">
              {/* YES Button (Subtle/Small) */}
              <button className="btn-yes-ins" onClick={confirmDeleteShop}>
                Yes, Delete
              </button>
              
              {/* NO Button (Highlighted/Big) - HCI Principles */}
              <button className="btn-no-ins" onClick={cancelDelete}>
                No, Keep it
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default ShopPage;