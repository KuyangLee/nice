import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase"; // ✅ db added
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore"; // ✅ added Firestore
import { Eye, EyeOff } from "lucide-react";
import './Signup.css';

function Signup() {
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [form, setForm] = useState({ 
    firstName: "",
    lastName: "",
    email: "", 
    password: "", 
    confirm: "" 
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  const slides = [
    {
      title: "Join Us and Start Discovering What Customers Really Feel",
      description: "Analyze customer sentiment across multiple platforms with AI-powered insights"
    },
    {
      title: "Multi-Platform Sentiment Analysis",
      description: "Get comprehensive insights from Amazon, Yelp, Steam, Shopee, and Lazada"
    },
    {
      title: "Make Data-Driven Decisions",
      description: "Track trends, monitor feedback, and improve your business strategy"
    }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [slides.length]);

  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });

    if (error) setError('');

    if (name === 'password') {
      setPasswordValidation({
        length: value.length >= 8,
        uppercase: /[A-Z]/.test(value),
        lowercase: /[a-z]/.test(value),
        number: /\d/.test(value)
      });
    }
  };

  const isPasswordValid = Object.values(passwordValidation).every(Boolean);
  const doPasswordsMatch = form.password === form.confirm && form.confirm !== '';

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (!agreeToTerms) {
      setError('Please agree to the Terms and Policy');
      setIsLoading(false);
      return;
    }

    if (!isPasswordValid) {
      setError('Password does not meet security requirements.');
      setIsLoading(false);
      return;
    }

    if (form.password !== form.confirm) {
      setError("Passwords do not match!");
      setIsLoading(false);
      return;
    }

    try {
      // ✅ Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      // ✅ Save name & email in Firestore
      await setDoc(doc(db, "users", userCredential.user.uid), {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        createdAt: new Date()
      });

      navigate("/login", { 
        state: { message: "Account created successfully! Please sign in." }
      });

    } catch (error) {
      setError(getErrorMessage(error.code));
    } finally {
      setIsLoading(false);
    }
  };

  const getErrorMessage = (errorCode) => {
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use a stronger password.';
      default:
        return 'Failed to create account. Please try again.';
    }
  };

  return (
    <div className="signup-page-purple">
      {/* Left Side - Slideshow */}
      <div className="signup-left-purple">
        <div className="slideshow-container">
          <div className="slide-content-signup">
            <h2 className="slide-title-signup">{slides[currentSlide].title}</h2>
            <p className="slide-description-signup">{slides[currentSlide].description}</p>
          </div>
          
          <div className="slide-indicators-signup">
            {slides.map((_, index) => (
              <button
                key={index}
                className={`indicator-signup ${index === currentSlide ? 'active' : ''}`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="signup-right-purple">
        <div className="signup-form-container-purple">
          <div className="form-header-signup">
            <h1 className="form-title-signup">Create an account</h1>
            <p className="form-subtitle-signup">Create your Sentiview account by filling in the fields below</p>
          </div>

          {error && (
            <div className="error-alert-signup">
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} className="signup-form-purple">
            <div className="name-row">
              <div className="form-group-signup">
                <input
                  type="text"
                  name="firstName"
                  placeholder="First name"
                  value={form.firstName}
                  onChange={handleChange}
                  className="form-input-signup"
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="form-group-signup">
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last name"
                  value={form.lastName}
                  onChange={handleChange}
                  className="form-input-signup"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="form-group-signup">
              <input
                type="email"
                name="email"
                placeholder="Enter you Email"
                value={form.email}
                onChange={handleChange}
                className="form-input-signup"
                required
                disabled={isLoading}
              />
            </div>

            <div className="form-group-signup">
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  className="form-input-signup"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="password-toggle-signup"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="toggle-icon-signup" /> : <Eye className="toggle-icon-signup" />}
                </button>
              </div>
            </div>

            <div className="form-group-signup">
              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirm"
                  placeholder="Confirm password"
                  value={form.confirm}
                  onChange={handleChange}
                  className="form-input-signup"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="password-toggle-signup"
                  disabled={isLoading}
                >
                  {showConfirmPassword ? <EyeOff className="toggle-icon-signup" /> : <Eye className="toggle-icon-signup" />}
                </button>
              </div>
            </div>

            <div className="terms-checkbox">
              <label className="checkbox-label-signup">
                <input
                  type="checkbox"
                  checked={agreeToTerms}
                  onChange={(e) => setAgreeToTerms(e.target.checked)}
                  className="checkbox-input-signup"
                />
                <span>Agree to Terms and Policy</span>
              </label>
            </div>

            <button
              type="submit"
              className="signup-button-purple"
              disabled={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Sign up'}
            </button>

            <div className="divider-signup">
              <span>or register with</span>
            </div>

            <button
              type="button"
              className="google-button-signup"
              disabled
              title="Google Sign-up coming soon"
            >
              <svg className="google-icon-signup" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>
          </form>

          <div className="login-link-signup">
            Already have an account? <button onClick={() => navigate("/login")} className="login-btn-signup">Login</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;