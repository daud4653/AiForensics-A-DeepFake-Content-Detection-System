import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../assets/dashboard.css";

const UserProfile = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userName, setUserName] = useState("User");
  const navigate = useNavigate();

  useEffect(() => {
    // Get user data from localStorage
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        // Use name field if available, otherwise fallback to email or username
        const name = parsedUser.name || parsedUser.username || parsedUser.email?.split('@')[0] || "User";
        setUserName(name);
      }
    } catch (error) {
      console.error('Error reading user data:', error);
    }
  }, []);

  const toggleDropdown = () => setDropdownOpen((prev) => !prev);

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate("/signin");
  };

  return (
    <div className="user-profile-wrapper">
      <div className="user-profile" onClick={toggleDropdown}>
        <i className="fas fa-user-circle"></i>
        <span className="username-text">
          Welcome, <span className="user-name">{userName}</span>
        </span>
        <i className="fas fa-chevron-down dropdown-arrow"></i>
      </div>

      {dropdownOpen && (
        <div className="user-dropdown">
          <button onClick={handleLogout} className="logout-btn">
            <i className="fas fa-sign-out-alt"></i> Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
