import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

import "./Signup.css";
import "./Login.css";
import "./Dashboard.css";
import "./Room.css";
import "./LandingPage.css"; // ✅ Added landing page styles

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
