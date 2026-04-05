import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import {
  Eye, EyeOff, X, Loader2, Clock, Mail, CheckCircle,
  BarChart2, Smile, ShoppingBag, MessageSquare, Globe, User
} from "lucide-react";
import './Signup.css';

// --- ANIMATION DATA (Same as Login) ---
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
    title: "Platform Scopes",
    description: "Analyze data from 4 major platforms: Shopee, Lazada, Amazon, and eBay.",
    icon: <Globe size={32} color="#00ADB5" />,
    color: "rgba(0, 173, 181, 0.1)"
  }
];

// ============ VERIFICATION MODAL ============
const VerificationModal = ({ status, timeRemaining, onClose, email }) => {
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="verification-modal-overlay-ions" onClick={onClose}>
      <div className="verification-modal-ions" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="modal-close-ions">
          <X size={24} />
        </button>

        <div className="modal-content-ions">
          {status === 'sending' && (
            <>
              <div className="modal-icon-ions sending">
                <Loader2 size={48} className="spinner-ions" />
              </div>
              <h2>Sending Verification Email...</h2>
              <p>Please wait a moment</p>
            </>
          )}

          {status === 'waiting' && (
            <>
              <div className="modal-icon-ions waiting">
                <Mail size={48} />
              </div>
              <h2>Verification Email Sent!</h2>
              <p>We've sent a verification link to:</p>
              <div className="email-display-ions">{email}</div>
              <div className="timer-display-ions">
                <Clock size={16} />
                <span>Time remaining: {formatTime(timeRemaining)}</span>
              </div>
              <p className="modal-hint-ions">Please check your email (including spam folder) and click the verification link.</p>
            </>
          )}

          {status === 'verified' && (
            <>
              <div className="modal-icon-ions verified">
                <CheckCircle size={48} />
              </div>
              <h2>Email Verified!</h2>
              <p>Your account has been successfully verified.</p>
              <p className="modal-hint-ions">Redirecting to login...</p>
            </>
          )}

          {status === 'timeout' && (
            <>
              <div className="modal-icon-ions timeout">
                <Clock size={48} />
              </div>
              <h2>Verification Time Expired</h2>
              <p>You can still verify your email using the link sent to:</p>
              <div className="email-display-ions">{email}</div>
              <p className="modal-hint-ions">Check your email and click the verification link, then try logging in.</p>
              <button onClick={onClose} className="modal-action-btn-ions">
                Go to Login
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ============ MAIN COMPONENT ============
function Signup() {
  const navigate = useNavigate();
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

  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false
  });

  const [nameValidation, setNameValidation] = useState({
    firstName: true,
    lastName: true
  });

  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('sending');
  const [timeRemaining, setTimeRemaining] = useState(120);

  // --- ANIMATION STATE ---
  const [activeCardIndex, setActiveCardIndex] = useState(0);

  // Auto-slide effect
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveCardIndex((current) => (current + 1) % INTRO_CARDS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // ⏱️ VERIFICATION TIMER
  useEffect(() => {
    let interval;

    if (showVerificationModal && verificationStatus === 'waiting' && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setVerificationStatus('timeout');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [showVerificationModal, verificationStatus, timeRemaining]);

  // 🔍 CHECK EMAIL VERIFICATION STATUS
  useEffect(() => {
    let checkInterval;

    if (showVerificationModal && verificationStatus === 'waiting') {
      checkInterval = setInterval(async () => {
        try {
          await auth.currentUser?.reload();
          if (auth.currentUser?.emailVerified) {
            setVerificationStatus('verified');

            await setDoc(doc(db, "users", auth.currentUser.uid), {
              emailVerified: true
            }, { merge: true });

            setTimeout(() => {
              navigate("/login", {
                state: {
                  message: "Email verified successfully! You can now log in.",
                  email: form.email
                }
              });
            }, 2000);
          }
        } catch (error) {
          console.error('Error checking verification:', error);
        }
      }, 3000);
    }

    return () => clearInterval(checkInterval);
  }, [showVerificationModal, verificationStatus]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'firstName' || name === 'lastName') {
      const namePattern = /^[a-zA-Z\s]*$/;

      if (!namePattern.test(value)) {
        setNameValidation({
          ...nameValidation,
          [name]: false
        });
        setError(`${name === 'firstName' ? 'First' : 'Last'} name can only contain letters and spaces`);
        return;
      } else {
        setNameValidation({
          ...nameValidation,
          [name]: true
        });
      }
    }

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

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const namePattern = /^[a-zA-Z\s]+$/;

    if (!namePattern.test(form.firstName) || form.firstName.trim() === '') {
      setError('Please enter a valid first name (letters and spaces only)');
      setIsLoading(false);
      return;
    }

    if (!namePattern.test(form.lastName) || form.lastName.trim() === '') {
      setError('Please enter a valid last name (letters and spaces only)');
      setIsLoading(false);
      return;
    }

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
      setShowVerificationModal(true);
      setVerificationStatus('sending');

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      try {
        await sendEmailVerification(userCredential.user);
        setVerificationStatus('waiting');
        setTimeRemaining(120);
      } catch (emailError) {
        console.error('Error sending verification email:', emailError);
        setVerificationStatus('timeout');
        setError(`Account created but failed to send verification email: ${emailError.message}`);
      }

      await setDoc(doc(db, "users", userCredential.user.uid), {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        emailVerified: false,
        createdAt: new Date()
      });

    } catch (error) {
      console.error('Signup error:', error);
      setError(getErrorMessage(error.code));
      setShowVerificationModal(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    const provider = new GoogleAuthProvider();
    setIsLoading(true);
    setError('');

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

  const getErrorMessage = (errorCode) => {
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use a stronger password.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-up was cancelled.';
      case 'auth/cancelled-popup-request':
        return 'Google sign-up was cancelled.';
      case 'auth/operation-not-allowed':
        return 'Email/password sign-up is not enabled. Please contact support.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';
      default:
        return 'Failed to create account. Please try again.';
    }
  };

  const handleModalClose = () => {
    setShowVerificationModal(false);
    if (verificationStatus === 'timeout' || verificationStatus === 'verified') {
      navigate("/login", {
        state: {
          message: "Please verify your email before logging in.",
          email: form.email
        }
      });
    }
  };

  return (
    <div className="signup-split-page-ions">
      {showVerificationModal && (
        <VerificationModal
          status={verificationStatus}
          timeRemaining={timeRemaining}
          onClose={handleModalClose}
          email={form.email}
        />
      )}

      {/* --- LEFT SIDE: LIGHT FORM --- */}
      <div className="signup-left-form-ions">
        <div className="signup-wrapper-ions">

          <div className="header-text-ions">
            <h1>Create Account 🚀</h1>
            <p>Join thousands of businesses understanding their customers better</p>
          </div>

          {/* ALERTS */}
          {error && <div className="alert-box-ions alert-error-ions">{error}</div>}

          <form onSubmit={handleSignup}>
            <div className="name-row-ions">
              <div className="field-group-ions">
                <label className="field-label-ions">First Name</label>
                <div className="input-container-ions">
                  <User className="field-icon-ions" />
                  <input
                    type="text"
                    name="firstName"
                    placeholder="John"
                    value={form.firstName}
                    onChange={handleChange}
                    className="main-input-ions"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="field-group-ions">
                <label className="field-label-ions">Last Name</label>
                <div className="input-container-ions">
                  <User className="field-icon-ions" />
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Doe"
                    value={form.lastName}
                    onChange={handleChange}
                    className="main-input-ions"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>

            <div className="field-group-ions">
              <label className="field-label-ions">Email</label>
              <div className="input-container-ions">
                <Mail className="field-icon-ions" />
                <input
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={handleChange}
                  className="main-input-ions"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="field-group-ions">
              <label className="field-label-ions">Password</label>
              <div className="input-container-ions">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={handleChange}
                  className="main-input-ions"
                  required
                  disabled={isLoading}
                  style={{ paddingLeft: '1rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="toggle-pass-ions"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {form.password && (
                <div className="password-requirements-ions">
                  <div className={`requirement-ions ${passwordValidation.length ? 'valid' : ''}`}>
                    <span className="requirement-dot-ions" />
                    At least 8 characters
                  </div>
                  <div className={`requirement-ions ${passwordValidation.uppercase ? 'valid' : ''}`}>
                    <span className="requirement-dot-ions" />
                    One uppercase letter
                  </div>
                  <div className={`requirement-ions ${passwordValidation.lowercase ? 'valid' : ''}`}>
                    <span className="requirement-dot-ions" />
                    One lowercase letter
                  </div>
                  <div className={`requirement-ions ${passwordValidation.number ? 'valid' : ''}`}>
                    <span className="requirement-dot-ions" />
                    One number
                  </div>
                </div>
              )}
            </div>

            <div className="field-group-ions">
              <label className="field-label-ions">Confirm Password</label>
              <div className="input-container-ions">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirm"
                  placeholder="Confirm your password"
                  value={form.confirm}
                  onChange={handleChange}
                  className="main-input-ions"
                  required
                  disabled={isLoading}
                  style={{ paddingLeft: '1rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="toggle-pass-ions"
                  disabled={isLoading}
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="terms-checkbox-ions">
              <label className="checkbox-label-ions">
                <input
                  type="checkbox"
                  checked={agreeToTerms}
                  onChange={(e) => setAgreeToTerms(e.target.checked)}
                  className="checkbox-input-ions"
                />
                <span>I agree to the <a href="/terms" className="terms-link-ions">Terms of Service</a> and <a href="/privacy" className="terms-link-ions">Privacy Policy</a></span>
              </label>
            </div>

            <button
              type="submit"
              className="submit-btn-ions"
              disabled={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>

            <div className="divider-ions">
              <span>or continue with</span>
            </div>

            <button
              type="button"
              className="google-btn-ions"
              onClick={handleGoogleSignup}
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

          <div className="bottom-link-ions">
            Already have an account?{" "}
            <button onClick={() => navigate("/login")} className="link-btn-ions">
              Sign in
            </button>
          </div>
        </div>
      </div>

      {/* --- RIGHT SIDE: DARK ANIMATED CANVAS --- */}
      <div className="signup-right-showcase-ions">
        <div className="brand-box-ions">
          <MessageSquare size={32} />
          <span className="brand-text-ions">SENTIVIEW</span>
        </div>

        <h1 className="hero-title-ions">
          Understand Your <br />
          <span className="highlight-blue-ions">Customers Instantly.</span>
        </h1>

        {/* Animated Cards Container */}
        <div className="cards-stage-ions">
          {INTRO_CARDS.map((card, index) => (
            <div
              key={card.id}
              className={`info-card-ions ${index === activeCardIndex ? 'active' : 'inactive'}`}
            >
              <div className="icon-box-ions" style={{ background: card.color }}>
                {card.icon}
              </div>
              <div className="card-content-ions">
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Dots */}
        <div className="dots-row-ions">
          {INTRO_CARDS.map((_, index) => (
            <span
              key={index}
              className={`dot-ions ${index === activeCardIndex ? 'active' : ''}`}
              onClick={() => setActiveCardIndex(index)}
            />
          ))}
        </div>

        {/* Decorative BG */}
        <div className="bg-blob-ions blob-1-ions"></div>
        <div className="bg-blob-ions blob-2-ions"></div>
      </div>
    </div>
  );
}

export default Signup;