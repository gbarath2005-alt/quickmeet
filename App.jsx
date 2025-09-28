import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Signup from "./Signup";
import Login from "./Login";
import Dashboard from "./Dashboard";
import Room from "./Room";
import LandingPage from "./LandingPage";
import About from "./About";

// ✅ Private route wrapper
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
};

// ✅ Redirect logged-in users away from auth pages
const AuthRedirect = ({ children }) => {
  const token = localStorage.getItem("token");
  const location = useLocation();
  
  if (token && (location.pathname === "/signup" || location.pathname === "/login")) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

// ✅ Public route component
const PublicRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return !token ? children : <Navigate to="/dashboard" replace />;
};

export default function App() {
  return (
    <Routes>
      {/* ✅ Landing Page (Public) */}
      <Route 
        path="/" 
        element={
          <PublicRoute>
            <LandingPage />
          </PublicRoute>
        } 
      />

      {/* ✅ Signup Page (Public only) */}
      <Route
        path="/signup"
        element={
          <AuthRedirect>
            <Signup />
          </AuthRedirect>
        }
      />

      {/* ✅ Login Page (Public only) */}
      <Route
        path="/login"
        element={
          <AuthRedirect>
            <Login />
          </AuthRedirect>
        }
      />

      {/* ✅ Dashboard (Protected) */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />

      {/* ✅ Room Page (Protected) */}
      <Route
        path="/room/:id"
        element={
          <PrivateRoute>
            <Room />
          </PrivateRoute>
        }
      />

      {/* ✅ About Page (Public) */}
      <Route
        path="/about"
        element={
          <About />
        }
      />

      {/* ✅ 404 Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}