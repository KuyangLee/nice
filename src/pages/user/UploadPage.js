import React, { useState } from 'react';
import './UploadPage.css';


// ✅ Firebase
import { getAuth } from "firebase/auth";
import { db } from "../../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

export default function UploadPage() {
  const [selectedFile, setSelectedFile] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [productName, setProductName] = useState("");

  const storage = getStorage();
  const auth = getAuth();

  const handleClick = () => document.getElementById("fileInput").click();

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setShowModal(true);
    }
  };

  const handleUpload = async () => {
    if (!productName) {
      alert("Please enter a product name.");
      return;
    }

    if (!selectedFile) {
      alert("No file selected.");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        alert("You must be logged in to upload.");
        return;
      }

      const storageRef = ref(storage, `product_files/${user.uid}_${selectedFile.name}`);
      await uploadBytes(storageRef, selectedFile);
      const fileURL = await getDownloadURL(storageRef);

      await addDoc(collection(db, "UsersProduct"), {
        productName: productName,
        email: user.email,
        firstName: user.displayName ?? "Unknown",
        fileName: selectedFile.name,
        fileURL: fileURL,
        createdAt: serverTimestamp()
      });

      setShowModal(false);
      setProductName("");
      setSelectedFile(null);

      alert("File uploaded and saved!");
    } catch (error) {
      console.error("Upload error:", error);
      alert("Upload failed.");
    }
  };

  return (
  <>
    <div className="content-container">
      <p className="page-description">Upload your Review Data to perform sentiment analysis.</p>

      <div className="upload-box" onClick={handleClick}>
        <div className="upload-content">
          <svg className="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>

          <h2 className="upload-title">Upload your own Reviews</h2>
          <p>Drag and drop CSV or click to browse</p>
          <button className="choose-file-button">Choose file</button>
        </div>

        <input id="fileInput" type="file" accept=".csv" style={{ display: "none" }} onChange={handleFileSelect} />
      </div>
    </div>

    {/* ✅ BEAUTIFUL MODAL */}
    {showModal && (
      <div className="modal-overlay">
        <div className="modal-card">
          <h2 className="modal-title">Save Upload</h2>
          <p className="modal-file">File: <strong>{selectedFile?.name}</strong></p>

          <input
            type="text"
            className="modal-input"
            placeholder="Enter Product Name"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
          />

          <div className="modal-btn-row">
            <button className="modal-save" onClick={handleUpload}>✅ Save</button>
            <button className="modal-cancel" onClick={() => setShowModal(false)}>✖ Cancel</button>
          </div>
        </div>
      </div>
    )}

    {/* ✅ MODAL STYLES */}
    <style>{`
      .modal-overlay {
        position: fixed;
        top:0; left:0; width:100%; height:100%;
        background: rgba(0,0,0,0.55);
        display:flex;
        justify-content:center;
        align-items:center;
        z-index:2000;
      }
      .modal-card {
        background:white;
        padding:25px 30px;
        border-radius:14px;
        width:380px;
        animation:popIn .25s ease;
        box-shadow:0 10px 25px rgba(0,0,0,0.25);
        text-align:center;
      }
      .modal-title {
        margin-bottom:10px;
        font-size:22px;
        font-weight:bold;
        color:#6a1b9a;
      }
      .modal-file {
        margin-bottom:10px;
        font-size:14px;
        color:#555;
      }
      .modal-input {
        width:100%;
        padding:12px;
        border:1px solid #c1b5d1;
        border-radius:8px;
        font-size:14px;
        outline:none;
        transition:0.2s;
      }
      .modal-input:focus {
        border-color:#6a1b9a;
        box-shadow:0 0 4px rgba(106,27,154,0.4);
      }
      .modal-btn-row {
        margin-top:15px;
        display:flex;
        justify-content:space-between;
        gap:10px;
      }
      .modal-save {
        flex:1;
        background:#6a1b9a;
        color:white;
        border:none;
        padding:10px 0;
        border-radius:8px;
        cursor:pointer;
        font-weight:bold;
        transition:0.2s;
      }
      .modal-save:hover {
        background:#7c2bb7;
      }
      .modal-cancel {
        flex:1;
        background:#e0e0e0;
        border:none;
        padding:10px 0;
        border-radius:8px;
        cursor:pointer;
        font-weight:bold;
        transition:0.2s;
      }
      .modal-cancel:hover {
        background:#cac8c8;
      }
      @keyframes popIn {
        from { transform: scale(0.85); opacity:0; }
        to { transform: scale(1); opacity:1; }
      }
    `}</style>
  </>
);

}
