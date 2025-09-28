import React from "react";
import { useNavigate } from "react-router-dom";

import "./LandingPage.css";

export default function LandingPage() {
  const navigate = useNavigate();
  const user = null;

  const features = [
    {
      icon: "⚡",
      title: "Instant Connection",
      description: "Real-time WebSocket connections for immediate communication"
    },
    {
      icon: "🔒",
      title: "Enterprise Security",
      description: "End-to-end encryption with JWT authentication protocols"
    },
    {
      icon: "👥",
      title: "Team Collaboration",
      description: "Support for up to 500 members with comprehensive admin controls"
    },
    {
      icon: "⏰",
      title: "Temporary Sessions",
      description: "Time-limited rooms for secure, ephemeral meetings"
    },
    {
      icon: "💬",
      title: "Real-time Messaging",
      description: "Instant message delivery with live typing indicators"
    },
    {
      icon: "📱",
      title: "Responsive Interface",
      description: "Optimized experience across all devices and screen sizes"
    },
    {
      icon: "🎨",
      title: "Customization",
      description: "Personalized room settings and branding options"
    },
    {
      icon: "📊",
      title: "Member Analytics",
      description: "Real-time participant tracking and management tools"
    },
    {
      icon: "🔔",
      title: "Smart Notifications",
      description: "Live alerts for user activity and important events"
    },
    {
      icon: "💾",
      title: "Message Archives",
      description: "Secure storage and retrieval of conversation history"
    },
    {
      icon: "🚀",
      title: "High Performance",
      description: "Optimized architecture for minimal latency and maximum speed"
    },
    {
      icon: "🌐",
      title: "Cross-Platform",
      description: "Browser-based access without software installation required"
    }
  ];

  const stats = [
    { number: "99.9%", label: "Service Uptime" },
    { number: "⚡", label: "Real-time Speed" },
    { number: "500+", label: "Room Capacity" },
    { number: "∞", label: "Unlimited Rooms" }
  ];

  return (
    <div className="landing-container">
      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="nav-logo">

            <span className="logo-text">QuickMeet</span>
          </div>
          <div className="nav-links">
            {user ? (
              <>
                <button className="nav-btn" onClick={() => navigate("/")}>
                  Dashboard
                </button>
                <button className="nav-btn primary" onClick={() => navigate("/create-room")}>
                  New Room
                </button>
              </>
            ) : (
              <>
                <button className="nav-btn" onClick={() => navigate("/login")}>
                  Sign In
                </button>
                <button className="nav-btn primary" onClick={() => navigate("/signup")}>
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <span>✨ Enhanced Room Management Available</span>
          </div>
          <h1 className="hero-title">
            Professional Collaboration
            <span className="gradient-text"> Made Simple</span>
          </h1>
          <p className="hero-description">
            QuickMeet delivers enterprise-grade real-time communication for teams and organizations. 
            Create secure meeting rooms, collaborate instantly, and streamline your workflow with our 
            professional platform.
          </p>
          
          <div className="hero-stats">
            {stats.map((stat, index) => (
              <div key={index} className="stat-item">
                <div className="stat-number">{stat.number}</div>
                <div className="stat-label">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="hero-buttons">
            {user ? (
              <>
                <button className="btn btn-primary btn-large" onClick={() => navigate("/")}>
                  Open Dashboard
                </button>
                <button className="btn btn-secondary btn-large" onClick={() => navigate("/create-room")}>
                  Create Room
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-primary btn-large" onClick={() => navigate("/signup")}>
                  Start Free Trial
                </button>
                <button className="btn btn-secondary btn-large" onClick={() => navigate("/login")}>
                  Sign In
                </button>
              </>
            )}
          </div>

          <div className="hero-demo">
            <div className="demo-card">
              <div className="demo-header">
                <div className="demo-avatars">
                  <span className="avatar">👤</span>
                  <span className="avatar">👤</span>
                  <span className="avatar">👤</span>
                  <span className="avatar">+3</span>
                </div>
                <span className="demo-status">Active Meeting</span>
              </div>
              <div className="demo-messages">
                <div className="message incoming">
                  <span>Team, let's review the Q3 projections</span>
                </div>
                <div className="message outgoing">
                  <span>I've prepared the presentation</span>
                </div>
                <div className="message incoming">
                  <span>Perfect. Let's begin the discussion</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="features" id="features">
        <div className="container">
          <div className="section-header">
            <h2>Enterprise Features</h2>
            <p>Comprehensive tools for professional communication and collaboration</p>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>Simple Implementation</h2>
            <p>Get your team collaborating in minutes with our straightforward process</p>
          </div>
          <div className="steps">
            <div className="step">
              <div className="step-number">1</div>
              <h3>Create Account</h3>
              <p>Register your organization and set up your team workspace</p>
            </div>
            <div className="step">
              <div className="step-number">2</div>
              <h3>Configure Rooms</h3>
              <p>Create meeting rooms with custom settings and security parameters</p>
            </div>
            <div className="step">
              <div className="step-number">3</div>
              <h3>Invite Team</h3>
              <p>Share room access with team members and start collaborating instantly</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="testimonials">
        <div className="container">
          <div className="section-header">
            <h2>Client Testimonials</h2>
            <p>Trusted by professionals and organizations worldwide</p>
          </div>
          <div className="testimonials-grid">
            <div className="testimonial-card">
              <div className="testimonial-text">
                QuickMeet has revolutionized our team's communication workflow. The enterprise-grade security and reliability give us complete confidence in our daily operations.
              </div>
              <div className="testimonial-author">
                <div className="author-avatar">BG</div>
                <div className="author-info">
                  <div className="author-name">Barath G</div>
                  <div className="author-role">Senior Project Manager</div>
                </div>
              </div>
            </div>
            <div className="testimonial-card">
              <div className="testimonial-text">
                The temporary rooms feature is exceptional for our client consultations. It provides the perfect balance of accessibility and security we require.
              </div>
              <div className="testimonial-author">
                <div className="author-avatar">DJ</div>
                <div className="author-info">
                  <div className="author-name">Dhivagar J</div>
                  <div className="author-role">Technical Lead</div>
                </div>
              </div>
            </div>
            <div className="testimonial-card">
              <div className="testimonial-text">
                Our distributed team relies on QuickMeet for seamless collaboration. The platform's performance and intuitive interface have significantly improved our productivity.
              </div>
              <div className="testimonial-author">
                <div className="author-avatar">HR</div>
                <div className="author-info">
                  <div className="author-name">Hemaraj R</div>
                  <div className="author-role">Development Team Lead</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <h2>Ready to Transform Your Communication?</h2>
          <p>Join thousands of professionals who trust QuickMeet for their critical collaboration needs</p>
          <div className="cta-buttons">
            {user ? (
              <button className="btn btn-primary btn-large" onClick={() => navigate("/create-room")}>
                Create New Room
              </button>
            ) : (
              <>
                <button className="btn btn-primary btn-large" onClick={() => navigate("/signup")}>
                  Start Free Trial
                </button>
                <button className="btn btn-secondary btn-large" onClick={() => navigate("/login")}>
                  Sign In to Account
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <div className="footer-logo">
                <span className="logo-icon">💼</span>
                <span className="logo-text">QuickMeet</span>
              </div>
              <p>Enterprise-grade real-time communication platform for professional teams and organizations.</p>
            </div>
            <div className="footer-section">
              <h4>Platform</h4>
              <ul className="footer-links">
                <li><a href="#features">Features</a></li>
                <li><a href="#how-it-works">Implementation</a></li>
                <li><a href="#security">Security</a></li>
                <li><a href="#enterprise">Enterprise</a></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Company</h4>
              <ul className="footer-links">
                <li><a href="#about">About Us</a></li>
                <li><a href="#contact">Contact</a></li>
                <li><a href="#careers">Careers</a></li>
                <li><a href="#partners">Partners</a></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Resources</h4>
              <ul className="footer-links">
                <li><a href="#documentation">Documentation</a></li>
                <li><a href="#support">Support</a></li>
                <li><a href="#blog">Blog</a></li>
                <li><a href="#status">System Status</a></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Legal</h4>
              <ul className="footer-links">
                <li><a href="#privacy">Privacy Policy</a></li>
                <li><a href="#terms">Terms of Service</a></li>
                <li><a href="#compliance">Compliance</a></li>
                <li><a href="#security">Security Overview</a></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2024 QuickMeet Technologies. All rights reserved. Enterprise Communication Platform.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}