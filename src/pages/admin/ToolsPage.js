import React, { useState, useEffect } from 'react';
import { Eye, Copy, Download, RefreshCw, EyeOff } from 'lucide-react';
import { db } from '../../firebase';
import { collection, onSnapshot, doc, setDoc, serverTimestamp, addDoc, query, orderBy } from 'firebase/firestore';
import './ToolsPage.css';

// Import local scrapers
// We use the public path so Webpack doesn't aggressively cache the binary file.
const BASE_PLATFORMS = [
  {
    id: 'shopee',
    name: 'Shopee',
    subtitle: 'E-commerce Platform',
    iconLetter: 'S',
    iconColor: '#EE4D2D',
    downloadPath: '/Shopee_Scraper.zip',
    filename: 'Shopee_Scraper.zip',
    description: 'Connect your Shopee shops to monitor product reviews, ratings, and customer sentiment all in one place.'
  },
  {
    id: 'lazada',
    name: 'Lazada',
    subtitle: 'E-commerce Platform',
    iconLetter: 'L',
    iconColor: '#F47321',
    downloadPath: '/Lazada_Scraper.zip',
    filename: 'Lazada_Scraper.zip',
    description: 'Connect your Lazada shops and track product feedback, seller ratings, and review trends over time.'
  },
  {
    id: 'amazon',
    name: 'Amazon',
    subtitle: 'E-commerce Platform',
    iconLetter: 'a',
    iconColor: '#0F1111', // Black/dark base for Amazon based on image
    downloadPath: '/Amazon_Scraper.zip',
    filename: 'Amazon_Scraper.zip',
    description: 'Link your Amazon seller account and analyze product reviews with AI-powered sentiment scoring.'
  },
  {
    id: 'yelp',
    name: 'Yelp',
    subtitle: 'Local Business Reviews',
    iconLetter: 'Y',
    iconColor: '#FF1A1A',
    downloadPath: '/Yelp_Scraper.zip',
    filename: 'Yelp_Scraper.zip',
    description: 'Aggregate Yelp reviews for your local business listings and monitor reputation scores in real time.'
  }
];

function ToolsPage() {
  const [activeTab, setActiveTab] = useState('extensions');
  const [visibleKeys, setVisibleKeys] = useState({});
  const [platformData, setPlatformData] = useState([]);
  const [downloadHistory, setDownloadHistory] = useState([]);

  useEffect(() => {
    // Listen to download history in real time
    const historyQuery = query(collection(db, "download_history"), orderBy("downloadedAt", "desc"));
    const unsubscribeHistory = onSnapshot(historyQuery, (snapshot) => {
      const historyItems = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setDownloadHistory(historyItems);
    });

    return () => unsubscribeHistory();
  }, []);

  useEffect(() => {
    // Listen to Firebase API keys in real time
    const unsubscribe = onSnapshot(collection(db, "api_keys"), (snapshot) => {
      const keysMap = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        // Since the user might have multiple keys for one platform in a real app, 
        // here we'll map the latest key directly by platform ID.
        // Assuming we store documents with ID matching the generated key string, e.g., 'sv_yelp_123'
        if (data.platform) {
           // Basic sorting to keep the latest if there are multiples
           if (!keysMap[data.platform] || data.createdAt > keysMap[data.platform].createdAt) {
               keysMap[data.platform] = { ...data, apiKey: doc.id };
           }
        }
      });

      // Merge base platforms with Firestore data
      const merged = BASE_PLATFORMS.map(p => {
        const dbEntry = keysMap[p.id];
        
        return {
          ...p,
          connected: !!dbEntry, // True if a key exists
          apiKey: dbEntry ? dbEntry.apiKey : '',
          extensionConnected: dbEntry ? !!dbEntry.isConnected : false,
          generatedDate: dbEntry && dbEntry.createdAt ? new Date(dbEntry.createdAt.toDate()).toLocaleDateString() : 'N/A',
          lastUsed: dbEntry && dbEntry.isConnected ? 'Recently' : 'Never used'
        };
      });

      setPlatformData(merged);
    });

    return () => unsubscribe();
  }, []);

  const regenerateKey = async (platformId) => {
    // Generate a unique token: sv_[platform]_[random]
    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(8)))
      .map(b => b.toString(16).padStart(2, '0')).join('');
    const newKey = `sv_${platformId}_${randomHex}`;
    
    try {
      await setDoc(doc(db, "api_keys", newKey), {
        platform: platformId,
        isConnected: false,
        createdAt: serverTimestamp()
      });
      // Optionally hide it back
      setVisibleKeys(prev => ({ ...prev, [platformId]: false }));
    } catch (err) {
      console.error("Failed to generate key:", err);
      alert("Failed to generate key. See console.");
    }
  };

  const recordDownload = async (platform) => {
    try {
      await addDoc(collection(db, "download_history"), {
        platformId: platform.id,
        platformName: platform.name,
        iconLetter: platform.iconLetter,
        iconColor: platform.iconColor,
        filename: platform.filename,
        downloadedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to record download history", err);
    }
  };

  const toggleKeyVisibility = (id) => {
    setVisibleKeys(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const copyToClipboard = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  return (
    <div className="tools-page-container">
      <div className="tools-header-section">
        <h1 className="tools-title">Tools</h1>
        <p className="tools-subtitle">
          Download extensions and manage API keys to connect your e-commerce shops.
        </p>
      </div>

      <div className="tools-tabs">
        <button 
          className={`tools-tab ${activeTab === 'extensions' ? 'active' : ''}`}
          onClick={() => setActiveTab('extensions')}
        >
          Extensions
        </button>
        <button 
          className={`tools-tab ${activeTab === 'apikeys' ? 'active' : ''}`}
          onClick={() => setActiveTab('apikeys')}
        >
          API Keys
        </button>
        <button 
          className={`tools-tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          Download History
        </button>
      </div>

      <div className="tools-content-section">
        {activeTab === 'extensions' ? (
          <>
            <div className="tools-info-header">
              <h2>Available Extensions</h2>
            </div>
            
            <div className="extensions-grid">
              {platformData.map(platform => (
                <div key={platform.id} className="grid-card">
                  <div className="grid-card-header">
                    <div className="grid-icon" style={{ backgroundColor: platform.iconColor, color: platform.id === 'amazon' ? '#FF9900' : '#fff' }}>
                      {platform.iconLetter}
                    </div>
                    <div className="grid-title-group">
                      <h3>{platform.name}</h3>
                      <span>{platform.subtitle}</span>
                    </div>
                  </div>
                  
                  <p className="grid-card-desc">
                    {platform.description}
                  </p>
                  
                  <div className="grid-card-footer">
                    <div className={`grid-status ${platform.extensionConnected ? 'connected' : 'disconnected'}`}>
                      <span className="status-dot"></span>
                      {platform.extensionConnected ? 'Connected' : 'Not connected'}
                    </div>
                    {platform.downloadPath ? (
                      <a 
                        href={platform.downloadPath} 
                        download={platform.filename}
                        onClick={() => recordDownload(platform)}
                        className="btn-primary grid-download-btn"
                        style={{ textDecoration: 'none' }}
                      >
                        <Download size={14} />
                        Download .zip
                      </a>
                    ) : (
                      <button className="btn-primary grid-download-btn disabled-btn" disabled>
                        <Download size={14} />
                        Download .zip
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : activeTab === 'apikeys' ? (
          <>
            <div className="tools-info-header">
              <h2>API Keys</h2>
              <p>Generate an API key per platform, then paste the key inside the extension popup.</p>
            </div>

            <div className="platform-cards-list">
              {platformData.map(platform => (
                <div key={platform.id} className="platform-card">
                  
                  {/* Card Header */}
                  <div className="platform-card-header">
                    <div className="platform-icon-name">
                      <div className="platform-icon" style={{ backgroundColor: platform.iconColor, color: platform.id === 'amazon' ? '#FF9900' : '#fff' }}>
                        {platform.iconLetter}
                      </div>
                      <div className="platform-name-group">
                        <h3>{platform.name}</h3>
                        <span>{platform.subtitle}</span>
                      </div>
                    </div>
                    
                    <div className={`platform-status-badge ${platform.extensionConnected ? 'connected' : 'disconnected'}`}>
                      <span className="status-dot"></span>
                      {platform.extensionConnected ? 'Connected' : 'Not connected'}
                    </div>
                  </div>

                  {/* API Key Input Row */}
                  <div className={`platform-key-row ${!platform.connected ? 'disabled' : ''}`}>
                    <div className="platform-key-input-wrapper">
                      <input 
                        type={visibleKeys[platform.id] ? "text" : "password"} 
                        value={platform.connected ? platform.apiKey : '• • • • • • • • • • • • • • • • •'}
                        readOnly
                        className="platform-key-input"
                      />
                    </div>
                    <div className="platform-key-actions">
                      <button 
                        className="icon-btn" 
                        onClick={() => platform.connected && toggleKeyVisibility(platform.id)}
                        disabled={!platform.connected}
                      >
                        {visibleKeys[platform.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                      <button 
                        className="icon-btn" 
                        onClick={() => copyToClipboard(platform.apiKey)}
                        disabled={!platform.connected}
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Card Footer Actions (API Key generation logic) */}
                  {platform.connected ? (
                    <div className="platform-card-footer">
                      <div className="footer-meta">
                        <span>Generated {platform.generatedDate} · Last used {platform.lastUsed}</span>
                      </div>
                      <div className="footer-actions">
                        <button className="btn-secondary" onClick={() => regenerateKey(platform.id)}>
                          Regenerate API Key
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="platform-card-footer">
                      <div className="footer-meta">
                        <span>No API key exists for this platform.</span>
                      </div>
                      <div className="footer-actions">
                         <button className="btn-primary" style={{ background: '#3B82F6', border: 'none' }} onClick={() => regenerateKey(platform.id)}>
                           Generate Key
                         </button>
                      </div>
                    </div>
                  )}

                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="history-tab-content">
            <div className="tools-info-header">
              <h2>Download History</h2>
              <p>Keep track of when you downloaded each scraper extension version.</p>
            </div>
            
            {downloadHistory.length > 0 ? (
              <div className="history-list">
                {downloadHistory.map(item => (
                  <div key={item.id} className="history-item">
                    <div className="history-item-icon" style={{ backgroundColor: item.iconColor, color: item.platformId === 'amazon' ? '#FF9900' : '#fff' }}>
                      {item.iconLetter}
                    </div>
                    <div className="history-item-details">
                      <h4>{item.platformName} Scraper</h4>
                      <span>File: {item.filename}</span>
                    </div>
                    <div className="history-item-timestamp">
                      <span className="history-date">
                        {item.downloadedAt ? new Date(item.downloadedAt.toDate()).toLocaleDateString() : 'Just now'}
                      </span>
                      <span className="history-time">
                        {item.downloadedAt ? new Date(item.downloadedAt.toDate()).toLocaleTimeString() : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="tools-history-empty">
                <p>No downloads yet.</p>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}

export default ToolsPage;
