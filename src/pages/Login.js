import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { Mail, Lock, Eye, EyeOff, MessageSquare, X } from "lucide-react";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSuccess, setResetSuccess] = useState("");


  const images = ["/pic1.jpg", "/pic2.jpg", "/pic3.jpg"]; 
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) =>
        prevIndex === images.length - 1 ? 0 : prevIndex + 1
      );
    }, 3000); 

    return () => clearInterval(interval);
  }, [images.length]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      await signInWithEmailAndPassword(auth, form.email, form.password);

      if (form.email === "admin@test.com") {
        navigate("/admin-home");
      } else {
        navigate("/user-home");
      }
    } catch (error) {
      setError(getErrorMessage(error.code));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!resetEmail) {
      setError("Please enter your email address");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setResetSuccess("Password reset email sent! Check your inbox.");
      setTimeout(() => {
        setShowResetModal(false);
        setResetSuccess("");
        setResetEmail("");
      }, 3000);
    } catch (error) {
      setError(getErrorMessage(error.code));
    }
  };

  const getErrorMessage = (errorCode) => {
    switch (errorCode) {
      case "auth/user-not-found":
        return "No account found with this email address.";
      case "auth/wrong-password":
        return "Incorrect password. Please try again.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/too-many-requests":
        return "Too many failed attempts. Please try again later.";
      default:
        return "Login failed. Please check your credentials.";
    }
  };

  return (
    <div className="login-page-new">
      {/* Left Side - Form */}
      <div className="login-left">
        <div className="login-container">
          <div className="brand-header">
            <MessageSquare className="brand-logo-icon" />
            <span className="brand-title" style={{ color: "white" }}>
              SENTIVIEW
            </span>
          </div>

          <div className="login-form-container">
            <h1 className="welcome-title">Welcome Back</h1>
            <p className="welcome-subtitle">
              Enter your email and password to access your account
            </p>

            {error && <div className="error-alert">{error}</div>}

            <form onSubmit={handleLogin} className="login-form-new">
              <div className="form-group">
                <label className="form-label">Email</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" />
                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your Email"
                    value={form.email}
                    onChange={handleChange}
                    className="form-input-new"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="input-wrapper">
                  <Lock className="input-icon" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your Password"
                    value={form.password}
                    onChange={handleChange}
                    className="form-input-new"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle-new"
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff className="toggle-icon" />
                    ) : (
                      <Eye className="toggle-icon" />
                    )}
                  </button>
                </div>
              </div>

              <div className="form-options">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="checkbox-input"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="forgot-password-link"
                >
                  Forgot Password?
                </button>
              </div>

              <button type="submit" className="signin-button" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign in"}
              </button>

              <div className="divider">
                <span>or</span>
              </div>

              <button
                type="button"
                className="google-button"
                disabled
                title="Google Sign-in coming soon"
              >
                <svg className="google-icon" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>
            </form>

            <div className="signup-link">
              Don't have an account?{" "}
              <button onClick={() => navigate("/signup")} className="signup-btn">
                Sign up
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Slideshow */}
      <div className="login-right">
        <div className="illustration-container">
          <img
            src={process.env.PUBLIC_URL + images[currentImageIndex]}
            alt="Illustration"
            className="illustration-image"
          />
          <div className="illustration-text">
            Discover What Customers Really Feel
          </div>
          <div className="carousel-dots">
            {images.map((_, index) => (
              <span
                key={index}
                className={`dot ${index === currentImageIndex ? "active" : ""}`}
              ></span>
            ))}
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showResetModal && (
        <div className="modal-overlay-new" onClick={() => setShowResetModal(false)}>
          <div className="reset-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal" onClick={() => setShowResetModal(false)}>
              <X />
            </button>

            <h2 className="modal-title-new">Reset Password</h2>
            <p className="modal-subtitle-new">
              Enter your email address to receive the 6-digit code
            </p>

            {resetSuccess && <div className="success-alert">{resetSuccess}</div>}

            {error && <div className="error-alert">{error}</div>}

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={resetEmail}
                onChange={(e) => {
                  setResetEmail(e.target.value);
                  setError("");
                }}
                className="reset-input"
              />
            </div>

            <div className="modal-actions-new">
              <button
                className="cancel-btn-new"
                onClick={() => {
                  setShowResetModal(false);
                  setResetEmail("");
                  setError("");
                }}
              >
                Cancel
              </button>
              <button className="send-btn-new" onClick={handleForgotPassword}>
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
