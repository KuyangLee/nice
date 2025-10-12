import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, BarChart3, TrendingUp, Globe, Sparkles } from "lucide-react";
import './SplashScreen.css';

function SplashScreen() {
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Discover What Customers Really Feel",
      description: "Analyze customer feedback with AI-powered sentiment analysis",
      icon: <MessageSquare className="slide-icon" />
    },
    {
      title: "Multi-Platform Analysis",
      description: "Get insights from Amazon, Yelp, Steam, Shopee, and Lazada",
      icon: <Globe className="slide-icon" />
    },
    {
      title: "Real-Time Insights",
      description: "Track sentiment trends and make data-driven decisions",
      icon: <TrendingUp className="slide-icon" />
    }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [slides.length]);

  return (
    <div className="splash-screen-new">
      {/* Background Elements */}
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>
      <div className="bg-orb orb-3"></div>

      {/* Content */}
      <div className="splash-content">
        {/* Logo Section */}
        <div className="logo-section">
          <div className="logo-circle">
            <MessageSquare className="logo-icon-main" />
          </div>
          <h1 className="app-name">SENTIVIEW</h1>
          <p className="app-tagline">Customer Feedback Analyzer</p>
        </div>

        {/* Slides Section */}
        <div className="slides-container">
          <div className="slide-content">
            <div className="slide-icon-container">
              {slides[currentSlide].icon}
            </div>
            <h2 className="slide-title">{slides[currentSlide].title}</h2>
            <p className="slide-description">{slides[currentSlide].description}</p>
          </div>

          {/* Slide Indicators */}
          <div className="slide-indicators">
            {slides.map((_, index) => (
              <button
                key={index}
                className={`indicator ${index === currentSlide ? 'active' : ''}`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Features Grid */}
        <div className="features-grid">
          <div className="feature-item">
            <div className="feature-icon">
              <BarChart3 />
            </div>
            <span>AI-Powered</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon">
              <Globe />
            </div>
            <span>Multi-Platform</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon">
              <Sparkles />
            </div>
            <span>Real-Time</span>
          </div>
        </div>

        {/* CTA Button */}
        <button
          onClick={() => navigate("/login")}
          className="get-started-button"
        >
          Get Started
          <svg className="arrow-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </button>

        {/* Supported Platforms */}
        <div className="platforms-section">
          <p className="platforms-label">Supported Platforms</p>
          <div className="platforms-badges">
            <span className="platform-badge">Amazon</span>
            <span className="platform-badge">Yelp</span>
            <span className="platform-badge">Steam</span>
            <span className="platform-badge">Shopee</span>
            <span className="platform-badge">Lazada</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SplashScreen;