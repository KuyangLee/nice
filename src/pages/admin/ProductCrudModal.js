import React, { useState } from 'react';
import { Plus, AlertCircle } from 'lucide-react';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getAuth } from "firebase/auth";
import Papa from "papaparse";
import './ProductCrudModal.css';

function ProductCrudModal({ product, shops, onClose, onSave, storage, defaultShop }) {
  
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    platform: product?.platform || defaultShop?.platform || 'Amazon',
    category: product?.category || 'Electronics',
    productURL: product?.productURL || '', 
    shopId: product?.shopId || defaultShop?.id || '',
    image: product?.image || '',
    imageFile: null,
    dataFile: null
  });

  const [imagePreview, setImagePreview] = useState(product?.image || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState('');
  const [cleaningStats, setCleaningStats] = useState(null);

  const auth = getAuth();
  const API_URL = "http://localhost:8000";

  // Review column detection
  const possibleColumns = [
    "Comment Text", "Comment", "Comments",
    "Reviews", "Feedback", "Message", "Review_Text", "review", "Review"
  ];

  // Clean review text
  function cleanReview(text) {
    if (!text) return "";
    text = String(text);
    text = text.replace(/\\n/g, "\n");
    text = text.replace(/[ðŸ]+[^\s]*/g, "");
    text = text.replace(/[^\w\s.,!?'"-]/g, "");
    text = text.replace(/\s+/g, " ");
    return text.trim();
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, imageFile: file }));
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // CSV cleaning on selection
  const handleDataFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.name.endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        complete: function (results) {
          let rows = results.data;
          const originalCount = rows.length;

          // Find review column
          let reviewCol = null;
          for (const col of Object.keys(rows[0] || {})) {
            const normalized = col.trim().toLowerCase();
            if (possibleColumns.some(pc => normalized === pc.toLowerCase())) {
              reviewCol = col;
              break;
            }
          }

          if (!reviewCol) {
            alert("⚠️ No review column found. File will be uploaded as-is.");
            setFormData(prev => ({ ...prev, dataFile: file }));
            setCleaningStats(null);
            return;
          }

          // Clean reviews
          rows = rows.map(row => ({
            ...row,
            reviews: cleanReview(row[reviewCol])
          }));

          // Remove empty
          rows = rows.filter(row => row.reviews && row.reviews.length > 0);

          if (rows.length === 0) {
            alert("⚠️ All reviews were empty!");
            setFormData(prev => ({ ...prev, dataFile: null }));
            setCleaningStats(null);
            return;
          }

          // Create cleaned CSV
          const cleanedCSV = Papa.unparse(rows);
          const cleanedBlob = new Blob([cleanedCSV], { type: 'text/csv' });
          const cleanedFile = new File([cleanedBlob], file.name, { type: 'text/csv' });

          setFormData(prev => ({ ...prev, dataFile: cleanedFile }));
          setCleaningStats({
            original: originalCount,
            final: rows.length,
            removed: originalCount - rows.length
          });
        }
      });
    } else {
      setFormData(prev => ({ ...prev, dataFile: file }));
      setCleaningStats(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setAnalysisStatus('Uploading files...');

    try {
      const user = auth.currentUser;
      if (!user) {
        alert("⚠️ You must be logged in.");
        setIsSubmitting(false);
        return;
      }

      let fileURL = null;
      let fileName = null;
      let fileType = null;
      let imageURL = formData.image;

      // Upload data file
      if (formData.dataFile) {
        const file = formData.dataFile;
        const timestamp = Date.now();
        const storageRef = ref(storage, `product_files/${user.uid}_${timestamp}_${file.name}`);
        
        console.log("📤 Uploading:", file.name);
        setAnalysisStatus('Uploading data file...');
        await uploadBytes(storageRef, file);
        fileURL = await getDownloadURL(storageRef);
        fileName = file.name;
        fileType = file.type;
        console.log("✅ File uploaded:", fileURL);
      }

      // Upload image
      if (formData.imageFile) {
        const imageFile = formData.imageFile;
        const timestamp = Date.now();
        const storageRef = ref(storage, `product_images/${timestamp}_${imageFile.name}`);
        
        console.log("📤 Uploading image");
        setAnalysisStatus('Uploading image...');
        await uploadBytes(storageRef, imageFile);
        imageURL = await getDownloadURL(storageRef);
        console.log("✅ Image uploaded");
      }

      // Prepare product data
      const productDataToSave = {
        name: formData.name || '',
        description: formData.description || '',
        platform: formData.platform || 'Amazon',
        category: formData.category || 'Electronics',
        productURL: formData.productURL || '',
        shopId: formData.shopId || '',
        image: imageURL || '',
        fileURL: fileURL || null,
        fileName: fileName || null,
        fileType: fileType || null,
        analysis_status: fileURL ? 'pending' : null,
      };

      console.log("💾 Saving product...");
      setAnalysisStatus('Saving product...');
      
      // Save product - onSave should return product ID
      const savedProduct = await onSave(productDataToSave);
      const productId = savedProduct?.id || savedProduct;
      
      console.log("✅ Product saved:", productId);

      // ✅ TRIGGER ANALYSIS if CSV uploaded
      if (fileURL && fileName && fileName.endsWith('.csv') && productId) {
        setAnalysisStatus('🔬 Running AI sentiment analysis...');
        
        try {
          console.log("🔄 Triggering analysis...");
          
          const analysisResponse = await fetch(`${API_URL}/trigger_analysis`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              product_id: productId,
              uid: user.uid,
              file_url: fileURL,
              product_name: formData.name.trim(),
              platform: formData.platform,
              email: user.email,
              first_name: user.displayName || "Unknown",
              row_count: cleaningStats?.final || 0
            })
          });

          const analysisResult = await analysisResponse.json();

          if (!analysisResponse.ok || analysisResult.error || !analysisResult.success) {
            console.error("❌ Analysis failed:", analysisResult);
            setAnalysisStatus('⚠️ Analysis failed');
            alert(`⚠️ Product saved but analysis failed:\n${analysisResult.detail || analysisResult.error}`);
          } else {
            console.log("✅ Analysis complete:", analysisResult);
            setAnalysisStatus('✅ Analysis complete!');
            
            const breakdown = analysisResult.analysis?.breakdown;
            alert(
              `✅ Product Saved & Analyzed!\n\n` +
              `Sentiment: ${analysisResult.analysis?.overall_sentiment}\n` +
              `Score: ${analysisResult.analysis?.sentiment_score}\n` +
              `Total: ${analysisResult.analysis?.total_reviews} reviews\n\n` +
              `Breakdown:\n` +
              `✓ Positive: ${breakdown?.positive || 0}\n` +
              `✓ Neutral: ${breakdown?.neutral || 0}\n` +
              `✓ Negative: ${breakdown?.negative || 0}`
            );
          }
        } catch (analysisError) {
          console.error("❌ Analysis API error:", analysisError);
          setAnalysisStatus('⚠️ Analysis failed');
          alert("⚠️ Product saved but analysis failed. You can retry from product details.");
        }
      } else {
        alert("✅ Product saved successfully!");
      }

      // Close modal
      setTimeout(() => {
        onClose();
      }, 1500);
      
    } catch (error) {
      console.error("❌ Error:", error);
      setAnalysisStatus('');
      
      if (error.code === 'storage/unauthorized') {
        alert("Storage permission denied. Check Firebase rules.");
      } else if (error.code === 'permission-denied') {
        alert("Database permission denied. Check Firestore rules.");
      } else if (error.message?.includes('1048487 bytes')) {
        alert("Image too large. Use a smaller image.");
      } else {
        alert(`Error: ${error.message || 'Failed to save product'}`);
      }
    } finally {
      setIsSubmitting(false);
      if (!analysisStatus.includes('complete') && !analysisStatus.includes('failed')) {
        setAnalysisStatus('');
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="crud-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{product ? 'Edit Product' : 'Add New Product'}</h2>
          <button className="close-btn" onClick={onClose} disabled={isSubmitting}>×</button>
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
                  disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
                  disabled={!!defaultShop || isSubmitting}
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
                  disabled={isSubmitting}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Product Link (URL)</label>
                <input
                  type="text"
                  name="productURL"
                  value={formData.productURL}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Paste product link"
                  disabled={isSubmitting}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Shop</label>
                <select
                  name="shopId"
                  value={formData.shopId}
                  onChange={handleChange}
                  className="form-select"
                  disabled={!!defaultShop || isSubmitting}
                >
                  <option value="">Select shop (optional)</option>
                  {defaultShop ? (
                    <option key={defaultShop.id} value={defaultShop.id}>
                      {defaultShop.shopName} - {defaultShop.platform}
                    </option>
                  ) : (
                    shops.map((shop) => (
                      <option key={shop.id} value={shop.id}>
                        {shop.shopName} - {shop.platform}
                      </option>
                    ))
                  )}
                </select>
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
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Upload Data File (CSV or JSON)
              {formData.dataFile?.name?.endsWith('.csv') && (
                <span style={{ marginLeft: '8px', color: '#10b981', fontSize: '0.875rem', fontWeight: '600' }}>
                  ✓ Will be analyzed
                </span>
              )}
            </label>
            <input
              type="file"
              accept=".csv, application/json"
              onChange={handleDataFileChange}
              className="form-input"
              disabled={isSubmitting}
            />
            {formData.dataFile && (
              <div style={{ marginTop: '8px' }}>
                <p className="helper-text">
                  File: <strong>{formData.dataFile.name}</strong>
                </p>
                {cleaningStats && (
                  <div style={{ 
                    marginTop: '8px', 
                    padding: '12px', 
                    backgroundColor: '#f0f9ff', 
                    borderRadius: '6px',
                    border: '1px solid #bae6fd'
                  }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '0.875rem', color: '#0369a1', fontWeight: '600' }}>
                      🧹 Data Cleaned
                    </p>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: '#0c4a6e' }}>
                      {cleaningStats.original} → {cleaningStats.final} reviews ({cleaningStats.removed} removed)
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {analysisStatus && (
            <div style={{
              padding: '12px 16px',
              backgroundColor: analysisStatus.includes('⚠️') ? '#fef3c7' : '#eff6ff',
              borderRadius: '8px',
              border: `1px solid ${analysisStatus.includes('⚠️') ? '#fbbf24' : '#bfdbfe'}`,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '12px'
            }}>
              {!analysisStatus.includes('✅') && !analysisStatus.includes('⚠️') && (
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #3b82f6',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }} />
              )}
              <span style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: '500' }}>
                {analysisStatus}
              </span>
            </div>
          )}
        </form>

        <div className="modal-actions">
          <button 
            type="button" 
            className="btn-cancel" 
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn-save" 
            onClick={handleSubmit}
            disabled={isSubmitting || !formData.name.trim()}
          >
            {isSubmitting ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid white',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  display: 'inline-block',
                  marginRight: '8px'
                }} />
                {analysisStatus || 'Saving...'}
              </>
            ) : (
              product ? 'Update Product' : 'Add Product'
            )}
          </button>
        </div>

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}

export default ProductCrudModal;