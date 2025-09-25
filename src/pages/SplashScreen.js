import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart3, MessageSquare, TrendingUp, Globe } from "lucide-react";
import './SplashScreen.css';

function SplashScreen() {
  const navigate = useNavigate();
  const [currentFeature, setCurrentFeature] = useState(0);

  const features = [
    {
      icon: <MessageSquare className="feature-icon" />,
      title: "Analyze Customer Feedback",
      description: "Process reviews from multiple platforms"
    },
    {
      icon: <BarChart3 className="feature-icon" />,
      title: "Sentiment Analysis",
      description: "AI-powered positive, negative, neutral classification"
    },
    {
      icon: <Globe className="feature-icon" />,
      title: "Multi-Platform Support",
      description: "Amazon, Yelp, Steam, Shopee, Lazada"
    },
    {
      icon: <TrendingUp className="feature-icon" />,
      title: "Business Insights",
      description: "Monitor brand reputation and engagement"
    }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % features.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="splash-container">
      <div className="splash-content">
        {/* Main Logo/Title */}
        <div className="logo-section">
          <div className="logo-circle">
            <MessageSquare className="logo-icon" />
          </div>
          <h1 className="main-title">Sentiview</h1>
          <h2 className="subtitle">Customer Feedback Analyzer</h2>
          <p className="description">
            Web-based system for analyzing customer feedback using advanced sentiment analysis techniques. 
            Gain insights from reviews across global and local e-commerce platforms.
          </p>
        </div>

        {/* Animated Features Section */}
        <div className="features-section">
          <div className="feature-card">
            <div className="feature-icon-container">
              {features[currentFeature].icon}
            </div>
            <h3 className="feature-title">
              {features[currentFeature].title}
            </h3>
            <p className="feature-description">
              {features[currentFeature].description}
            </p>
          </div>
          
          {/* Feature dots indicator */}
          <div className="dots-container">
            {features.map((_, index) => (
              <div
                key={index}
                className={`dot ${index === currentFeature ? 'dot-active' : ''}`}
              />
            ))}
          </div>
        </div>

        {/* Supported Platforms */}
        <div className="platforms-section">
          <p className="platforms-label">Supported Platforms</p>
          <div className="platforms-list">
            <span className="platform-tag">Amazon</span>
            <span className="platform-tag">Yelp</span>
            <span className="platform-tag">Steam</span>
            <span className="platform-tag">Shopee</span>
            <span className="platform-tag">Lazada</span>
          </div>
        </div>

        {/* CTA Button */}
        <button
          onClick={() => navigate("/login")}
          className="cta-button"
        >
          Get Started
        </button>

        {/* Footer info */}
        <p className="footer-text">
          Powered by AI & Natural Language Processing
        </p>
      </div>
    </div>
  );
}

export default SplashScreen;