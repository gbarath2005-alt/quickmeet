import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

export default function Login() {
  const [formData, setFormData] = useState({ 
    email: "", 
    password: "" 
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const validateForm = () => {
    if (!formData.email || !formData.password) {
      return "Please fill in all fields.";
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      return "Please enter a valid email address.";
    }
    
    if (formData.password.length < 1) {
      return "Please enter your password.";
    }
    
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/v1/auth/login", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess("Login successful! Redirecting...");
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("user_name", data.user_name);
        localStorage.setItem("user_id", data.user_id);
        
        setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 1000);
      } else {
        setError(data.detail || data.message || "Invalid email or password. Please try again.");
      }
    } catch (error) {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setFormData({
      email: "demo@quickmeet.com",
      password: "demopassword123"
    });
    setError("");
    setSuccess("Demo credentials filled. Click Login to continue.");
  };

  return (
    <div className="login-wrapper">
      <div className="login-container fade-in">
        {/* Header */}
        <div className="login-header">
          <div className="login-logo">
            <span className="logo-icon">💼</span>
            <span className="logo-text">QuickMeet</span>
          </div>
          <h1 className="login-title">Welcome Back</h1>
          <p className="login-subtitle">
            Sign in to your account to continue collaborating
          </p>
        </div>

        {/* Error/Success Messages */}
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email" className="form-label">Email Address</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="Enter your email address"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={loading}
              className="form-input"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="password" className="form-label">Password</label>
              <a 
                href="/forgot-password" 
                className="forgot-password"
                onClick={(e) => {
                  e.preventDefault();
                  // Handle forgot password logic here
                  setError("Password reset feature coming soon.");
                }}
              >
                Forgot password?
              </a>
            </div>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
              className="form-input"
              autoComplete="current-password"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className={`submit-button ${loading ? 'loading' : ''}`}
          >
            {loading ? '' : 'Sign In'}
          </button>
        </form>

        {/* Demo Credentials Section */}
        <div className="demo-credentials">
          <div className="demo-title">Demo Access</div>
          <div className="demo-info">
            Want to test the platform?{" "}
            <a 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                fillDemoCredentials();
              }}
              style={{ color: '#2563eb', textDecoration: 'none', fontWeight: '600' }}
            >
              Click here to fill demo credentials
            </a>
            <br />
            <small>Email: <code>demo@quickmeet.com</code> | Password: <code>demopassword123</code></small>
          </div>
        </div>

        {/* Footer */}
        <div className="login-footer">
          <p className="signup-link">
            Don't have an account?{" "}
            <a 
              href="/signup" 
              onClick={(e) => {
                e.preventDefault();
                navigate('/signup');
              }}
            >
              Create account here
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}