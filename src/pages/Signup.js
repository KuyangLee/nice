import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { Mail, Lock, Eye, EyeOff, MessageSquare, ArrowLeft, Check } from "lucide-react";
import './Signup.css';

function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (error) setError('');

    // Password validation
    if (name === "password") {
      setPasswordValidation({
        length: value.length >= 8,
        uppercase: /[A-Z]/.test(value),
        lowercase: /[a-z]/.test(value),
        number: /\d/.test(value),
      });
    }
  };

  const isPasswordValid = Object.values(passwordValidation).every(Boolean);
  const doPasswordsMatch = form.password === form.confirm && form.confirm !== "";

  const handleSignup = async (e) => {
  e.preventDefault();
  setIsLoading(true);
  setError('');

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
    const userCredential = await createUserWithEmailAndPassword(auth, form.email, form.password);
    const user = userCredential.user;

    // ✅ Save user info to Firestore
    await setDoc(doc(db, "users", user.uid), {
      name: form.email.split("@")[0], // temporary name from email (or you can add a name field in the form later)
      email: form.email,
      isAdmin:false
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
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/weak-password":
        return "Password is too weak. Please use a stronger password.";
      default:
        return "Failed to create account. Please try again.";
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-content">
        {/* Header with Back Button */}
        <div className="signup-header">
          <button
            onClick={() => navigate(-1)}
            className="back-button"
            type="button"
          >
            <ArrowLeft className="back-icon" />
          </button>

          <div className="brand-section">
            <div className="brand-logo">
              <MessageSquare className="brand-icon" />
            </div>
            <h1 className="brand-title">Sentiview</h1>
            <p className="brand-subtitle">Customer Feedback Analyzer</p>
          </div>
        </div>

        {/* Signup Form */}
        <div className="form-container">
          <div className="form-header">
            <h2 className="form-title">Create Account</h2>
            <p className="form-subtitle">Join Sentiview to start analyzing feedback</p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSignup} className="signup-form">
            <div className="input-group">
              <label className="input-label">Email Address</label>
              <div className="input-wrapper">
                <Mail className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  className="form-input"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a password"
                  value={form.password}
                  onChange={handleChange}
                  className="form-input password-input"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="password-toggle"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="toggle-icon" /> : <Eye className="toggle-icon" />}
                </button>
              </div>

              {/* Password Validation */}
              {form.password && (
                <div className="password-validation">
                  <div className={`validation-item ${passwordValidation.length ? "valid" : ""}`}>
                    <Check className="validation-icon" />
                    <span>At least 8 characters</span>
                  </div>
                  <div className={`validation-item ${passwordValidation.uppercase ? "valid" : ""}`}>
                    <Check className="validation-icon" />
                    <span>One uppercase letter</span>
                  </div>
                  <div className={`validation-item ${passwordValidation.lowercase ? "valid" : ""}`}>
                    <Check className="validation-icon" />
                    <span>One lowercase letter</span>
                  </div>
                  <div className={`validation-item ${passwordValidation.number ? "valid" : ""}`}>
                    <Check className="validation-icon" />
                    <span>One number</span>
                  </div>
                </div>
              )}
            </div>

            <div className="input-group">
              <label className="input-label">Confirm Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirm"
                  placeholder="Confirm your password"
                  value={form.confirm}
                  onChange={handleChange}
                  className={`form-input password-input ${
                    form.confirm && !doPasswordsMatch ? "error" : ""
                  } ${form.confirm && doPasswordsMatch ? "success" : ""}`}
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="password-toggle"
                  disabled={isLoading}
                >
                  {showConfirmPassword ? <EyeOff className="toggle-icon" /> : <Eye className="toggle-icon" />}
                </button>
              </div>
              {form.confirm && !doPasswordsMatch && (
                <p className="field-error">Passwords do not match</p>
              )}
              {form.confirm && doPasswordsMatch && (
                <p className="field-success">Passwords match!</p>
              )}
            </div>

            <button
              type="submit"
              className={`signup-button ${isLoading ? "loading" : ""}`}
              disabled={isLoading || !isPasswordValid || !doPasswordsMatch}
            >
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="form-footer">
            <p className="login-text">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="login-link"
                disabled={isLoading}
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
