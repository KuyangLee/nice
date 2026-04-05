import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
// --- FIREBASE IMPORTS ---
import { auth, db } from "../firebase"; 
import { 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
// --- ICONS ---
import { 
  Mail, Lock, Eye, EyeOff, X, 
  BarChart2, Smile, ShoppingBag, MessageSquare, Globe
} from "lucide-react";

// --- IMPORT EXTERNAL CSS ---
import "./Login.css";

// --- ANIMATION DATA ---
const INTRO_CARDS = [
  {
    id: 1,
    title: "Instant Analysis",
    description: "Detect positive and negative sentiment from thousands of reviews in seconds.",
    icon: <Smile size={32} color="#00ADB5" />, 
    color: "rgba(0, 173, 181, 0.1)"
  },
  {
    id: 2,
    title: "Visual Reports",
    description: "Transform raw data into clear, actionable graphs for your business.",
    icon: <BarChart2 size={32} color="#00ADB5" />, 
    color: "rgba(0, 173, 181, 0.1)"
  },
  {
    id: 3,
    title: "Compare Products",
    description: "Benchmark your items against competitors on Shopee and Lazada.",
    icon: <ShoppingBag size={32} color="#00ADB5" />, 
    color: "rgba(0, 173, 181, 0.1)"
  },
  {
    id: 4,
    title: "Multi-Platforms",
    description: "Analyze data from 4 major platforms: Shopee, Lazada, Amazon, and Yelp.",
    icon: <Globe size={32} color="#00ADB5" />, 
    color: "rgba(0, 173, 181, 0.1)"
  }
];

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // --- STATE ---
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  
  // --- MODAL STATE ---
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSuccess, setResetSuccess] = useState("");

  // --- ANIMATION STATE ---
  const [activeCardIndex, setActiveCardIndex] = useState(0);

  // Auto-slide effect
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveCardIndex((current) => (current + 1) % INTRO_CARDS.length);
    }, 4000); 
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
    }
  }, [location]);

  // --- HANDLERS ---
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const userCredential = await signInWithEmailAndPassword(auth, form.email, form.password);
      
      if (form.email !== "admin@test.com" && !userCredential.user.emailVerified) {
        setError("Please verify your email before logging in.");
        await auth.signOut();
        setIsLoading(false);
        return;
      }

      if (form.email === "admin@test.com") {
        navigate("/admin-home");
      } else {
        navigate("/app/home");
      }
    } catch (error) {
      setError(getErrorMessage(error.code));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setIsLoading(true);
    setError("");

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const nameParts = user.displayName ? user.displayName.split(" ") : [""];
      const userRef = doc(db, "users", user.uid);
      const snapshot = await getDoc(userRef);

      if (!snapshot.exists()) {
        await setDoc(userRef, {
          email: user.email || "",
          firstName: nameParts[0] || "",
          lastName: nameParts.slice(1).join(" ") || "",
          emailVerified: true,
          createdAt: new Date(),
        });
      }

      if (user.email === "admin@test.com") {
        navigate("/admin-home");
      } else {
        navigate("/app/home");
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
      setResetSuccess("Password reset email sent!");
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
      case "auth/user-not-found": return "No account found with this email.";
      case "auth/wrong-password": return "Incorrect password.";
      case "auth/invalid-email": return "Invalid email address.";
      case "auth/too-many-requests": return "Too many attempts. Try later.";
      case "auth/invalid-credential": return "Invalid email or password.";
      default: return "Login failed. Check credentials.";
    }
  };

  return (
    <div className="login-split-page-erls">
      
      {/* --- LEFT SIDE: DARK ANIMATED CANVAS --- */}
      <div className="left-showcase-panel-erls">
        <div className="brand-box-erls">
          <MessageSquare size={32} />
          <span className="brand-text-erls">SENTIVIEW</span>
        </div>

        <h1 className="hero-title-erls">
          Instant Insights <br />
          <span className="highlight-blue-erls">For you</span>
        </h1>
        
        {/* Animated Cards Container */}
        <div className="cards-stage-erls">
          {INTRO_CARDS.map((card, index) => (
            <div 
              key={card.id}
              className={`info-card-erls ${index === activeCardIndex ? 'active' : 'inactive'}`}
            >
              <div className="icon-box-erls" style={{ background: card.color }}>
                {card.icon}
              </div>
              <div className="card-content-erls">
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Dots */}
        <div className="dots-row-erls">
          {INTRO_CARDS.map((_, index) => (
            <span 
              key={index} 
              className={`dot-erls ${index === activeCardIndex ? 'active' : ''}`}
              onClick={() => setActiveCardIndex(index)} 
            />
          ))}
        </div>

        {/* Decorative BG */}
        <div className="bg-blob-erls blob-1-erls"></div>
        <div className="bg-blob-erls blob-2-erls"></div>
      </div>

      {/* --- RIGHT SIDE: LIGHT FORM --- */}
      <div className="right-form-panel-erls">
        <div className="login-wrapper-erls">
          
          <div className="header-text-erls">
            <h1>Welcome Back 👋</h1>
            <p>Enter your email and password to access your dashboard</p>
          </div>

          {/* ALERTS (Main Form Only) */}
          {successMessage && !showResetModal && <div className="alert-box-erls alert-success-erls">{successMessage}</div>}
          {error && !showResetModal && <div className="alert-box-erls alert-error-erls">{error}</div>}

          <form onSubmit={handleLogin}>
            <div className="field-group-erls">
              <label className="field-label-erls">Email</label>
              <div className="input-container-erls">
                <Mail className="field-icon-erls" />
                <input
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={handleChange}
                  className="main-input-erls"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="field-group-erls">
              <label className="field-label-erls">Password</label>
              <div className="input-container-erls">
                <Lock className="field-icon-erls" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  className="main-input-erls"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="toggle-pass-erls"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="options-row-erls">
              <label className="check-label-erls">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => { setShowResetModal(true); setError(""); }}
                className="forgot-link-erls"
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="submit-btn-erls" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign in to System"}
            </button>

            <div className="divider-erls">
              <span>or continue with</span>
            </div>

            <button
              type="button"
              className="google-btn-erls"
              onClick={handleGoogleLogin}
              disabled={isLoading}
            >
              <svg width="20" height="20" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google Account
            </button>
          </form>

          <div className="bottom-link-erls">
            Don't have an account?{" "}
            <button onClick={() => navigate("/signup")} className="link-btn-erls">
              Sign up
            </button>
          </div>
        </div>
      </div>

      {/* --- RESET PASSWORD MODAL (Fixed Overlay) --- */}
      {showResetModal && (
        <div className="modal-bg-erls" onClick={() => setShowResetModal(false)}>
          <div className="modal-box-erls" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-erls" onClick={() => setShowResetModal(false)}>
              <X size={24} />
            </button>
            <h2 className="modal-title-custom-erls">Reset Password</h2>
            <p className="modal-text-custom-erls">
              Enter your email address and we'll send you a reset link
            </p>
            {resetSuccess && <div className="alert-box-erls alert-success-erls">{resetSuccess}</div>}
            {error && <div className="alert-box-erls alert-error-erls">{error}</div>}
            
            <div className="field-group-erls">
              <label className="field-label-erls" style={{color: '#EEE'}}>Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={resetEmail}
                onChange={(e) => { setResetEmail(e.target.value); setError(""); }}
                className="modal-input-erls"
              />
            </div>

            <div className="modal-actions-erls">
              <button className="btn-cancel-erls" onClick={() => setShowResetModal(false)}>
                Cancel
              </button>
              <button className="btn-confirm-erls" onClick={handleForgotPassword}>
                Send Reset Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;