import React, { useEffect, useState, useRef } from 'react';
import LiquidEther from './LiquidEther';
import './LandingPage.css';

function LandingPage() {
  const [scrollY, setScrollY] = useState(0);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const carouselRef = useRef(null);
  const analyticsCarouselRef = useRef(null);
  const autoPlayIntervalRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-play effect
  useEffect(() => {
    if (isAutoPlaying) {
      autoPlayIntervalRef.current = setInterval(() => {
        setActiveCardIndex((prev) => 
          prev === analyticsCards.length - 1 ? 0 : prev + 1
        );
      }, 3500);
    }

    return () => {
      if (autoPlayIntervalRef.current) {
        clearInterval(autoPlayIntervalRef.current);
      }
    };
  }, [isAutoPlaying]);

  const handleCarouselMouseEnter = () => {
    setIsAutoPlaying(false);
  };

  const handleCarouselMouseLeave = () => {
    setIsAutoPlaying(true);
  };

  const platforms = [
    { logo: '/Shopee.png' },
    { logo: '/Lazada.png' },
    { logo: '/Amazon.png' },
    { logo: '/Yelp.png' },
    { logo: '/Shopee.png' },
    { logo: '/Lazada.png' },
    { logo: '/Amazon.png' },
    { logo: '/Yelp.png' },
  ];

  const analyticsCards = [
    {
      id: 1,
      title: 'Sentiment Analysis',
      type: 'chart',
      badge: 'Live',
      content: 'sentiment'
    },
    {
      id: 2,
      title: 'Review Statistics',
      type: 'stats',
      content: 'statistics'
    },
    {
      id: 3,
      title: 'Top Keywords',
      type: 'keywords',
      content: 'keywords'
    },
    {
      id: 4,
      title: 'Customer Trends',
      type: 'trends',
      badge: 'New',
      content: 'trends'
    },
    {
      id: 5,
      title: 'Rating Distribution',
      type: 'distribution',
      content: 'distribution'
    }
  ];

  const handlePrevCard = () => {
    setIsAutoPlaying(false);
    setActiveCardIndex((prev) => 
      prev === 0 ? analyticsCards.length - 1 : prev - 1
    );
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  const handleNextCard = () => {
    setIsAutoPlaying(false);
    setActiveCardIndex((prev) => 
      prev === analyticsCards.length - 1 ? 0 : prev + 1
    );
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  const renderAnalyticsContent = (card) => {
    switch(card.content) {
      case 'sentiment':
        return (
          <div className="chart-container">
            <div className="sentiment-bars">
              <div className="bar-item">
                <div className="bar-wrapper">
                  <div className="bar positive">
                    <div className="bar-fill"></div>
                    <div className="bar-glow"></div>
                  </div>
                  <span className="bar-percentage">75%</span>
                </div>
                <span className="bar-label">Positive</span>
              </div>
              <div className="bar-item">
                <div className="bar-wrapper">
                  <div className="bar neutral">
                    <div className="bar-fill"></div>
                    <div className="bar-glow"></div>
                  </div>
                  <span className="bar-percentage">45%</span>
                </div>
                <span className="bar-label">Neutral</span>
              </div>
              <div className="bar-item">
                <div className="bar-wrapper">
                  <div className="bar negative">
                    <div className="bar-fill"></div>
                    <div className="bar-glow"></div>
                  </div>
                  <span className="bar-percentage">20%</span>
                </div>
                <span className="bar-label">Negative</span>
              </div>
            </div>
          </div>
        );
      case 'statistics':
        return (
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-icon">⭐</div>
              <span className="stat-value">4.5</span>
              <span className="stat-label">AVG RATING</span>
            </div>
            <div className="stat-item">
              <div className="stat-icon">📊</div>
              <span className="stat-value">12.5K</span>
              <span className="stat-label">TOTAL REVIEWS</span>
            </div>
          </div>
        );
      case 'keywords':
        return (
          <div className="keywords-cloud">
            <div className="keyword-item positive-keyword">
              <span className="keyword-text">Quality Product</span>
              <span className="keyword-count">1,234</span>
            </div>
            <div className="keyword-item positive-keyword">
              <span className="keyword-text">Beautiful</span>
              <span className="keyword-count">987</span>
            </div>
            <div className="keyword-item negative-keyword">
              <span className="keyword-text">Expensive</span>
              <span className="keyword-count">456</span>
            </div>
            <div className="keyword-item positive-keyword">
              <span className="keyword-text">Fast Delivery</span>
              <span className="keyword-count">789</span>
            </div>
          </div>
        );
      case 'trends':
        return (
          <div className="trends-container">
            <div className="trend-graph">
              <svg viewBox="0 0 300 150" className="trend-svg">
                <path
                  d="M 0 100 Q 50 80, 100 90 T 200 70 Q 250 60, 300 40"
                  fill="none"
                  stroke="url(#purpleGradient)"
                  strokeWidth="3"
                />
                <defs>
                  <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div className="trend-stats">
              <div className="trend-item">
                <span className="trend-label">This Week</span>
                <span className="trend-value up">↑ 12%</span>
              </div>
              <div className="trend-item">
                <span className="trend-label">This Month</span>
                <span className="trend-value up">↑ 24%</span>
              </div>
            </div>
          </div>
        );
      case 'distribution':
        return (
          <div className="distribution-container">
            <div className="rating-bars">
              {[5, 4, 3, 2, 1].map(rating => (
                <div key={rating} className="rating-bar">
                  <span className="rating-stars">{'★'.repeat(rating)}</span>
                  <div className="rating-progress">
                    <div 
                      className="rating-fill" 
                      style={{width: `${(6-rating) * 18}%`}}
                    ></div>
                  </div>
                  <span className="rating-count">{(6-rating) * 234}</span>
                </div>
              ))}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const getCardPosition = (index) => {
    const diff = index - activeCardIndex;
    const totalCards = analyticsCards.length;
    
    let normalizedDiff = diff;
    if (diff > totalCards / 2) {
      normalizedDiff = diff - totalCards;
    } else if (diff < -totalCards / 2) {
      normalizedDiff = diff + totalCards;
    }
    
    return normalizedDiff;
  };

  return (
    <div className="landing-container">
      {/* Hero Section with Liquid Ether Animation */}
      <section className="hero-section">
        <div className="liquid-ether-wrapper">
          <LiquidEther
            colors={['#00ADB5', '#00ADB5', '#00ADB5']}
            mouseForce={20}
            cursorSize={70}
            isViscous={true}
            viscous={20}
            iterationsViscous={50}
            iterationsPoisson={70}
            dt={0.016}
            BFECC={true}
            resolution={.3}
            isBounce={false}
            autoDemo={true}
            autoSpeed={0.8}
            autoIntensity={2.0}
            takeoverDuration={8}
            autoResumeDelay={10}
            autoRampDuration={10}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              zIndex: 1,
            }}
          />
        </div>

        <div className="hero-overlay"></div>

        <div className="hero-content">
          <h1 className="hero-title">
            <span className="title-line">Instant Insights.</span>
            <span className="title-line accent">For you.</span>
          </h1>
          <p className="hero-subtitle">
            SentiView makes sense of customer reviews in an easy and organized way. It transforms all that feedback into simple insights you can use.
          </p>
        </div>

        <div className="scroll-indicator">
          <div className="mouse-icon">
            <div className="mouse-wheel"></div>
          </div>
        </div>
      </section>

      {/* Supported Platforms Section with 3D Floating Cards */}
      <section className="platforms-section">
        <div className="platforms-container">
          <div className="platforms-content-wrapper">
            <div className="platforms-3d-showcase">
              <div className="floating-card" style={{ animationDelay: '0s' }}>
                <div className="platform-logo-wrapper">
                  <img src="/Shopee.png" alt="Shopee" className="platform-logo" />
                </div>
              </div>
              <div className="floating-card" style={{ animationDelay: '0.5s' }}>
                <div className="platform-logo-wrapper">
                  <img src="/Lazada.png" alt="Lazada" className="platform-logo" />
                </div>
              </div>
              <div className="floating-card" style={{ animationDelay: '1s' }}>
                <div className="platform-logo-wrapper">
                  <img src="/Amazon.png" alt="Amazon" className="platform-logo" />
                </div>
              </div>
              <div className="floating-card" style={{ animationDelay: '1.5s' }}>
                <div className="platform-logo-wrapper">
                  <img src="/Yelp.png" alt="Yelp" className="platform-logo" />
                </div>
              </div>
            </div>

            <div className="platforms-text">
              <h2 className="section-title-2">Supported E-commerce Platforms</h2>
              <p className="section-subtitle-2">
                Analyze customer feedback from multiple marketplaces in one place.
                Get comprehensive insights across different Platforms.
              </p>
              <div className="platforms-features">
                <div className="feature-item">
                  <span className="feature-icon">✓</span>
                  <span>Cross-platform data collection and consolidation.</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">✓</span>
                  <span>Multi-platform integration</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">✓</span>
                  <span>All insights in one place</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Preview Section with 3D Carousel */}
      <section className="analytics-section">
        <div className="analytics-bg">
          <div className="abstract-pattern"></div>
        </div>
        
        <div className="section-content">
          <h2 className="section-title-3">Interactive Analytics Graphs</h2>
          <p className="section-subtitle-3">
            Convert reviews into meaningful results. Our system analyzes reviews using sentiment analysis to help you make smarter, data-driven decisions.
          </p>
          
          <div 
            className="analytics-carousel-3d" 
            ref={analyticsCarouselRef}
            onMouseEnter={handleCarouselMouseEnter}
            onMouseLeave={handleCarouselMouseLeave}
          >
            <div className="carousel-3d-container">
              {analyticsCards.map((card, index) => {
                const position = getCardPosition(index);
                const isActive = position === 0;
                const isAdjacent = Math.abs(position) === 1;
                const isVisible = Math.abs(position) <= 2;
                
                return (
                  <div
                    key={card.id}
                    className={`analytics-card-3d ${isActive ? 'active' : ''} ${isAdjacent ? 'adjacent' : ''}`}
                    style={{
                      transform: `
                        translateX(${position * 420}px)
                        translateZ(${-Math.abs(position) * 200}px)
                        rotateY(${position * -15}deg)
                        scale(${isActive ? 1 : 0.85})
                      `,
                      opacity: isVisible ? (isActive ? 1 : 0.4) : 0,
                      zIndex: 100 - Math.abs(position),
                      pointerEvents: isActive ? 'auto' : 'none'
                    }}
                  >
                    <div className="card-header">
                      <span className="card-title">{card.title}</span>
                      {card.badge && <span className="card-badge">{card.badge}</span>}
                    </div>
                    <div className="card-content">
                      {renderAnalyticsContent(card)}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Navigation Controls */}
            <div className="carousel-navigation">
              <button 
                className="nav-button nav-prev" 
                onClick={handlePrevCard}
                aria-label="Previous card"
              >
                ‹
              </button>
              <button 
                className="nav-button nav-next" 
                onClick={handleNextCard}
                aria-label="Next card"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Section */}
      <footer className="footer-section">
        <div className="footer-content">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="footer-logo">
                <span className="logo-icon">◉</span>
                <span>SENTIVIEW</span>
              </div>
              <p className="footer-motto">Transform Reviews into Revenue</p>
            </div>
            
            <div className="footer-links">
              <div className="link-column">
                <h4>Product</h4>
                <a href="#features">Features</a>
                <a href="#pricing">Pricing</a>
                <a href="#api">API</a>
              </div>
              
              <div className="link-column">
                <h4>Company</h4>
                <a href="#about">About</a>
                <a href="#careers">Careers</a>
                <a href="#contact">Contact</a>
              </div>
              
              <div className="link-column">
                <h4>Resources</h4>
                <a href="#docs">Documentation</a>
                <a href="#blog">Blog</a>
                <a href="#support">Support</a>
              </div>
              
              <div className="link-column">
                <h4>Legal</h4>
                <a href="#terms">Terms of Service</a>
                <a href="#privacy">Privacy Policy</a>
                <a href="#cookies">Cookies</a>
              </div>
            </div>
          </div>
          
          <div className="footer-bottom">
            <div className="footer-divider"></div>
            <div className="footer-info">
              <p className="copyright">© 2025 SentiView. All rights reserved.</p>
              <div className="developers">
                <span>Built with 💜 by the SentiView Team</span>
              </div>
              <div className="social-links">
                <a href="#" className="social-icon">📧</a>
                <a href="#" className="social-icon">🐦</a>
                <a href="#" className="social-icon">💼</a>
                <a href="#" className="social-icon">📱</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;