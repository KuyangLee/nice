import React from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      <main className="landing-main">
        <h1 className="landing-title">
          Understand Your Customers. Instantly.
        </h1>
        <p className="landing-subtitle">
          SentiView uses advanced sentiment analysis to turn thousands of
          customer reviews into actionable insights.
        </p>
        <button
          className="cta-button"
          onClick={() => navigate('/app/dashboard')} // Or '/login'
        >
          Go to Dashboard
        </button>
      </main>
    </div>
  );
}

export default LandingPage;