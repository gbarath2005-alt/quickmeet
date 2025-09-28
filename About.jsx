import React from "react";
import "./About.css";

// Development team photos
const teamPhotos = {
  barath: "IMG_20250912_232504_711 (1).webp",
  dhivgar: "IMG-20250607-WA0005.jpg",
  hemaraj: "WhatsApp Image 2025-09-28 at 4.11.12 AM.jpeg",
  guna: "",
  logeshwaran: "WhatsApp Image 2025-09-28 at 4.12.52 AM.jpeg"
};

const About = () => {
  const teamMembers = [
    {
      id: 1,
      name: "Barath G",
      role: "Team Leader and  full stack developer",
      responsibility: "Project Architecture & Backend",
      photo: teamPhotos.barath,
      initials: "BG"
    },
    {
      id: 2,
      name: "Dhivgar",
      role: "Frontend  Developer",
      responsibility: "Frontend & API Integration",
      photo: teamPhotos.dhivgar,
      initials: "DH"
    },
    {
      id: 3,
      name: "Hemaraj",
      role: "Backend Developer",
      responsibility: "Server Infrastructure & Database",
      photo: teamPhotos.hemaraj,
      initials: "HE"
    },
    {
      id: 4,
      name: "Guna",
      role: "Frontend Developer",
      responsibility: "UI/UX Design & Components",
      photo: teamPhotos.guna,
      initials: "GU"
    },
    {
      id: 5,
      name: "Logeshwaran",
      role: "Quality Assurance",
      responsibility: "Testing & Documentation",
      photo: teamPhotos.logeshwaran,
      initials: "LO"
    }
  ];

  return (
    <div className="about-container">
      {/* Topnav - Same as Dashboard for consistency */}
      <nav className="topnav">
        <h1 className="logo">QuickMeet</h1>
        <ul className="nav-links">
          <li>Dashboard</li>
          
          <li className="active">About</li>
        </ul>
        <div className="user-info">
          <span>About QuickMeet</span>
        </div>
      </nav>

      <div className="about-content">
        {/* Project Overview */}
        <section className="about-section">
          <h1>About QuickMeet</h1>
          <div className="project-description">
            <p>
              <strong>QuickMeet</strong> is a modern, real-time video conferencing application 
              designed to make virtual meetings seamless and efficient. Our platform provides 
              users with the ability to create temporary or unlimited rooms with customizable 
              privacy settings, making it perfect for everything from quick team catch-ups to 
              extended collaborative sessions.
            </p>
          </div>
        </section>

        {/* Key Features */}
        <section className="about-section">
          <h2>✨ Key Features</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🚀</div>
              <h3>Instant Room Creation</h3>
              <p>Create meeting rooms in seconds with customizable settings</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⏳</div>
              <h3>Temporary Rooms</h3>
              <p>Set expiry times for temporary meetings that auto-cleanup</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔒</div>
              <h3>Privacy Control</h3>
              <p>Choose between public and private room visibility</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">👥</div>
              <h3>Member Management</h3>
              <p>Control room capacity with customizable member limits</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🌐</div>
              <h3>Real-time Communication</h3>
              <p>High-quality audio and video with real-time collaboration</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📱</div>
              <h3>User Friendly</h3>
              <p>Intuitive interface designed for all user levels</p>
            </div>
          </div>
        </section>

        {/* Development Team */}
        <section className="about-section">
          <h2>👨‍💻 Development Team</h2>
          <p className="team-description">
            QuickMeet was developed by a dedicated team of developers committed to 
            creating the best video conferencing experience:
          </p>
          <div className="team-grid">
            {teamMembers.map((member) => (
              <div key={member.id} className="team-member">
                <div className="member-photo-container">
                  <img 
                    src={member.photo} 
                    alt={member.name}
                    className="member-photo"
                    onError={(e) => {
                      // Fallback to initials if image fails to load
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                  <div className="member-photo-fallback">
                    {member.initials}
                  </div>
                </div>
                <div className="member-info">
                  <h3>{member.name}</h3>
                  <p className="member-role">{member.role}</p>
                  <p className="member-responsibility">{member.responsibility}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Technology Stack */}
        <section className="about-section">
          <h2>🛠 Technology Stack</h2>
          <div className="tech-stack">
            <div className="tech-category">
              <h3>Frontend</h3>
              <ul>
                <li>React.js</li>
                <li>CSS3</li>
                <li>HTML5</li>
                <li>WebRTC</li>
              </ul>
            </div>
            <div className="tech-category">
              <h3>Backend</h3>
              <ul>
                <li>Node.js / Python</li>
                <li>Express.js / FastAPI</li>
                <li>WebSocket</li>
                <li>JWT Authentication</li>
              </ul>
            </div>
            <div className="tech-category">
              <h3>Database</h3>
              <ul>
                <li>PostgreSQL / MongoDB</li>
                <li>Redis</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Project Vision */}
        <section className="about-section">
          <h2>🎯 Our Vision</h2>
          <div className="vision-content">
            <p>
              At QuickMeet, we believe that communication should be effortless and accessible to everyone. 
              Our vision is to create a platform that bridges distances and enables seamless collaboration 
              for teams, educators, friends, and families across the globe.
            </p>
            <p>
              We're committed to continuous improvement and adding features that make virtual interactions 
              as natural and productive as face-to-face meetings.
            </p>
          </div>
        </section>

        {/* Contact/Footer */}
        <footer className="about-footer">
          <div className="footer-content">
            <p>
              <strong>QuickMeet</strong> - Connecting People, Empowering Collaboration
            </p>
            <p className="footer-copyright">
              © 2024 QuickMeet. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default About;