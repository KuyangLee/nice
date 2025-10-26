import React, { useState } from "react";
import { db } from "../../firebase";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { 
  Store, 
  Globe, 
  FileText, 
  Calendar,
  Check,
  X,
  AlertCircle
} from "lucide-react";
import './AddShop.css';

function AddShopPage() {
  const [formData, setFormData] = useState({
    platform: '',
    shopName: '',
    shopURL: '',
    shopDescription: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const platforms = ['Yelp', 'Lazada', 'Amazon', 'Shopee', 'Other'];

  const validateForm = () => {
    const newErrors = {};

    if (!formData.platform) {
      newErrors.platform = 'Platform is required';
    }

    if (!formData.shopName.trim()) {
      newErrors.shopName = 'Shop name is required';
    }

    if (!formData.shopURL.trim()) {
      newErrors.shopURL = 'Shop URL is required';
    }

    if (!formData.shopDescription.trim()) {
      newErrors.shopDescription = 'Shop description is required';
    } else if (formData.shopDescription.trim().length < 10) {
      newErrors.shopDescription = 'Description must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await addDoc(collection(db, "shops"), {
        platform: formData.platform,
        shopName: formData.shopName,
        shopURL: formData.shopURL,
        shopDescription: formData.shopDescription,
        dateAdded: Timestamp.now(),
        status: 'active'
      });

      setShowSuccessModal(true);
      
      // Reset form
      setFormData({
        platform: '',
        shopName: '',
        shopURL: '',
        shopDescription: ''
      });
    } catch (error) {
      console.error("Error adding shop:", error);
      setErrorMessage(error.message || 'Failed to add shop. Please try again.');
      setShowErrorModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      platform: '',
      shopName: '',
      shopURL: '',
      shopDescription: ''
    });
    setErrors({});
  };

  return (
    <div className="add-shop-page">
      <div className="page-header">
        <div className="header-content">
          <Store className="page-icon" />
          <div>
            <h1 className="page-title">Add New Shop</h1>
            <p className="page-subtitle">Add a new shop to the platform for monitoring and review scraping</p>
          </div>
        </div>
      </div>

      <div className="add-shop-container">
        <form onSubmit={handleSubmit} className="shop-form">
          {/* Platform Selection */}
          <div className="form-group">
            <label className="form-label">
              <Globe className="label-icon" />
              Platform *
            </label>
            <select
              name="platform"
              value={formData.platform}
              onChange={handleInputChange}
              className={`form-input ${errors.platform ? 'error' : ''}`}
            >
              <option value="">Select a platform</option>
              {platforms.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
            {errors.platform && (
              <span className="error-message">
                <AlertCircle className="error-icon" />
                {errors.platform}
              </span>
            )}
          </div>

          {/* Shop Name */}
          <div className="form-group">
            <label className="form-label">
              <Store className="label-icon" />
              Shop Name *
            </label>
            <input
              type="text"
              name="shopName"
              value={formData.shopName}
              onChange={handleInputChange}
              placeholder="Enter shop name"
              className={`form-input ${errors.shopName ? 'error' : ''}`}
            />
            {errors.shopName && (
              <span className="error-message">
                <AlertCircle className="error-icon" />
                {errors.shopName}
              </span>
            )}
          </div>

          {/* Shop URL */}
          <div className="form-group">
            <label className="form-label">
              <Globe className="label-icon" />
              Shop URL *
            </label>
            <input
              type="text"
              name="shopURL"
              value={formData.shopURL}
              onChange={handleInputChange}
              placeholder="https://example.com/shop"
              className={`form-input ${errors.shopURL ? 'error' : ''}`}
            />
            {errors.shopURL && (
              <span className="error-message">
                <AlertCircle className="error-icon" />
                {errors.shopURL}
              </span>
            )}
          </div>

          {/* Shop Description */}
          <div className="form-group">
            <label className="form-label">
              <FileText className="label-icon" />
              Shop Description *
            </label>
            <textarea
              name="shopDescription"
              value={formData.shopDescription}
              onChange={handleInputChange}
              placeholder="Enter a brief description of the shop"
              rows="4"
              className={`form-input form-textarea ${errors.shopDescription ? 'error' : ''}`}
            />
            {errors.shopDescription && (
              <span className="error-message">
                <AlertCircle className="error-icon" />
                {errors.shopDescription}
              </span>
            )}
            <span className="char-count">
              {formData.shopDescription.length} characters
            </span>
          </div>

          {/* Date Added Info */}
          <div className="info-box">
            <Calendar className="info-icon" />
            <div className="info-content">
              <strong>Date Added:</strong> Will be automatically set to the current date and time when you submit this form.
            </div>
          </div>

          {/* Form Actions */}
          <div className="form-actions">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary"
              disabled={isSubmitting}
            >
              <X className="btn-icon" />
              Reset
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              <Check className="btn-icon" />
              {isSubmitting ? 'Adding Shop...' : 'Add Shop'}
            </button>
          </div>
        </form>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="modal-overlay" onClick={() => setShowSuccessModal(false)}>
          <div className="modal-content success" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon success">
              <Check />
            </div>
            <h2 className="modal-title">Shop Added Successfully!</h2>
            <p className="modal-message">
              The shop has been added to the platform and is now ready for monitoring.
            </p>
            <div className="modal-actions">
              <button 
                className="modal-btn confirm full" 
                onClick={() => setShowSuccessModal(false)}
              >
                Great!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Modal */}
      {showErrorModal && (
        <div className="modal-overlay" onClick={() => setShowErrorModal(false)}>
          <div className="modal-content error" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon error">
              <X />
            </div>
            <h2 className="modal-title">Error Adding Shop</h2>
            <p className="modal-message">
              {errorMessage}
            </p>
            <div className="modal-actions">
              <button 
                className="modal-btn confirm full" 
                onClick={() => setShowErrorModal(false)}
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddShopPage;