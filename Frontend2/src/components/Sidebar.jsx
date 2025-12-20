import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom"; // ✅ React Router navigation
import "../assets/dashboard.css";
import logo from "../assets/logo.png";

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);

  const toggleSidebar = (e) => {
    setCollapsed(!collapsed);

    // 🎯 Bounce animation trigger
    if (e && e.currentTarget) {
      const toggleBtn = e.currentTarget;
      toggleBtn.classList.add("bouncing");
      setTimeout(() => {
        toggleBtn.classList.remove("bouncing");
      }, 400);
    }
  };

  // ✅ Sidebar links and paths
  const navItems = [
    { icon: "fas fa-home", label: "Dashboard Home", path: "/dashboard" }, // 🆕
    { icon: "fas fa-microphone", label: "Audio Detection", path: "/dashboard/audio" },
    { icon: "fas fa-video", label: "Video Detection", path: "/dashboard/video" },
    { icon: "fas fa-image", label: "Image Detection", path: "/dashboard/image" },
    { icon: "fas fa-robot", label: "Deepfake Chatbot", path: "/dashboard/chatbot" },
    { icon: "fas fa-chart-bar", label: "Analytics", path: "/dashboard/analytics" },
    { icon: "fas fa-life-ring", label: "Support", path: "/support" },
    { icon: "fas fa-download", label: "Download App", path: "#" },
  ];
  

  // Collapse by default on smaller screens
  useEffect(() => {
    if (window.innerWidth <= 1024) setCollapsed(true);
  }, []);

  return (
    <nav className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        <div className="header-logo">
          <img src={logo} alt="Logo" />
        </div>
        {/* Toggle button inside sidebar header */}
        <button className="sidebar-toggler" onClick={toggleSidebar}>
          <span>&#9776;</span>
        </button>
      </div>

      <div className="sidebar-nav">
        <ul className="nav-list">
          {navItems.map((item, index) => (
            <li className="nav-item" key={index}>
              <NavLink
                to={item.path}
                className="nav-link"
                activeclassname="active" // use lowercase if using Tailwind etc.
              >
                <i className={item.icon}></i>
                <span className="nav-label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default Sidebar;
