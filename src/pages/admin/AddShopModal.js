import React, { useState, useEffect } from "react";
import { db } from "../../firebase";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { 
  Store, 
  Globe, 
  FileText, 
  Plus, // Added Plus for the image upload area
  Check,
  X,
  AlertCircle
} from "lucide-react";
import "./AddShopModal.css";

function AddShopModal({ isOpen, onClose }) {
  const [formData, setFormData] = useState({
    platform: "",
    shopName: "",
    shopURL: "",
    shopDescription: "",
  });
  const [shopImage, setShopImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const platforms = ["Yelp", "Lazada", "Amazon", "Shopee", "Other"];

  useEffect(() => {
    if (isOpen) {
      handleReset();
    }
  }, [isOpen]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setShopImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.platform) newErrors.platform = "Platform is required";
    if (!formData.shopName.trim()) newErrors.shopName = "Shop name is required";
    if (!formData.shopURL.trim()) newErrors.shopURL = "Shop URL is required";
    if (!formData.shopDescription.trim()) {
      newErrors.shopDescription = "Shop description is required";
    } else if (formData.shopDescription.trim().length < 10) {
      newErrors.shopDescription = "Description must be at least 10 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      let imageURL = "";
      if (shopImage) {
        const storage = getStorage();
        const imageRef = ref(storage, `shopImages/${Date.now()}_${shopImage.name}`);
        await uploadBytes(imageRef, shopImage);
        imageURL = await getDownloadURL(imageRef);
      }
      await addDoc(collection(db, "shops"), {
        platform: formData.platform,
        shopName: formData.shopName,
        shopURL: formData.shopURL,
        shopDescription: formData.shopDescription,
        shopImage: imageURL || "",
        dateAdded: Timestamp.now(),
        status: "active",
      });
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Error adding shop:", error);
      setErrorMessage(error.message || "Failed to add shop. Please try again.");
      setShowErrorModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      platform: "",
      shopName: "",
      shopURL: "",
      shopDescription: "",
    });
    setShopImage(null);
    setImagePreview(null);
    setErrors({});
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-overlay-addshop-ins">
      <div className="modal-content-addshop-ins">
        
        {/* === HEADER (Matches Edit Modal) === */}
        <div className="modal-header-ins">
          <div>
            <h2 className="header-title-ins">Add New Shop</h2>
            <p className="header-subtitle-ins">
              Add a shop for monitoring and review tracking
            </p>
          </div>
          <button 
            className="close-modal-btn-ins" 
            onClick={onClose}
            type="button"
          >
            <X size={20} />
          </button>
        </div>

        {/* === BODY === */}
        <div className="modal-body-ins">
          <form onSubmit={handleSubmit} id="addShopForm">
            
            {/* Image Upload Area (Matches Edit Modal Dashed Style) */}
            <div className="form-group-ins">
              <label className="form-label-ins">Shop Image</label>
              <div className={`image-upload-area-ins ${imagePreview ? 'has-image' : ''}`}>
                
                {imagePreview ? (
                  <div className="preview-container">
                    <img src={imagePreview} alt="Preview" className="image-preview-ins" />
                    <div className="preview-overlay">
                      <button type="button" className="change-img-btn-ins">Change</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="upload-icon-circle-ins">
                      <Plus size={24} />
                    </div>
                    <span className="upload-text-ins">Upload Image</span>
                    <div className="choose-img-btn-ins">Choose Image</div>
                  </>
                )}
                
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden-file-input-ins"
                />
              </div>
            </div>

            {/* Platform */}
            <div className="form-group-ins">
              <label className="form-label-ins">
                <Globe size={14} /> Platform *
              </label>
              <select
                name="platform"
                value={formData.platform}
                onChange={handleInputChange}
                className={`form-input-ins ${errors.platform ? "input-error-ins" : ""}`}
              >
                <option value="">Select a platform</option>
                {platforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
              {errors.platform && (
                <span className="error-message-ins">
                  <AlertCircle size={12} /> {errors.platform}
                </span>
              )}
            </div>

            {/* Shop Name */}
            <div className="form-group-ins">
              <label className="form-label-ins">
                <Store size={14} /> Shop Name *
              </label>
              <input
                type="text"
                name="shopName"
                value={formData.shopName}
                onChange={handleInputChange}
                placeholder="Enter shop name"
                className={`form-input-ins ${errors.shopName ? "input-error-ins" : ""}`}
              />
              {errors.shopName && (
                <span className="error-message-ins">
                  <AlertCircle size={12} /> {errors.shopName}
                </span>
              )}
            </div>

            {/* Shop URL */}
            <div className="form-group-ins">
              <label className="form-label-ins">
                <Globe size={14} /> Shop URL *
              </label>
              <input
                type="text"
                name="shopURL"
                value={formData.shopURL}
                onChange={handleInputChange}
                placeholder="https://example.com/shop"
                className={`form-input-ins ${errors.shopURL ? "input-error-ins" : ""}`}
              />
              {errors.shopURL && (
                <span className="error-message-ins">
                  <AlertCircle size={12} /> {errors.shopURL}
                </span>
              )}
            </div>

            {/* Shop Description */}
            <div className="form-group-ins">
              <label className="form-label-ins">
                <FileText size={14} /> Shop Description *
              </label>
              <textarea
                name="shopDescription"
                value={formData.shopDescription}
                onChange={handleInputChange}
                placeholder="Enter a brief description of the shop"
                className={`form-input-ins textarea-ins ${errors.shopDescription ? "input-error-ins" : ""}`}
              />
              {errors.shopDescription && (
                <span className="error-message-ins">
                  <AlertCircle size={12} /> {errors.shopDescription}
                </span>
              )}
            </div>

          </form>
        </div>

        {/* === FOOTER === */}
        <div className="modal-footer-ins">
          <button 
            type="button" 
            className="cancel-btn-ins"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="addShopForm"
            className="save-btn-ins"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Adding..." : "Add Shop"}
          </button>
        </div>
      </div>

      {/* === SUCCESS MODAL (Kept Logic, Styled to match) === */}
      {showSuccessModal && (
        <div className="sub-modal-overlay-ins" onClick={handleCloseSuccess}>
          <div className="sub-modal-content-ins" onClick={(e) => e.stopPropagation()}>
            <div className="sub-modal-icon-ins success">
              <Check size={32} />
            </div>
            <h2 className="sub-modal-title-ins">Shop Added Successfully!</h2>
            <p className="sub-modal-message-ins">
              The shop has been added and is now ready for monitoring.
            </p>
            <button className="sub-modal-btn-ins" onClick={handleCloseSuccess}>
              Great!
            </button>
          </div>
        </div>
      )}

      {/* === ERROR MODAL === */}
      {showErrorModal && (
        <div className="sub-modal-overlay-ins" onClick={() => setShowErrorModal(false)}>
          <div className="sub-modal-content-ins" onClick={(e) => e.stopPropagation()}>
            <div className="sub-modal-icon-ins error">
              <X size={32} />
            </div>
            <h2 className="sub-modal-title-ins">Error Adding Shop</h2>
            <p className="sub-modal-message-ins">{errorMessage}</p>
            <button 
              className="sub-modal-btn-ins" 
              onClick={() => setShowErrorModal(false)}
            >
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddShopModal;