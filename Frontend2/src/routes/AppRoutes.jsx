import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Public components
import LoginForm from "../components/Pages/LoginForm";
import RegisterForm from "../components/Pages/RegisterForm";
import ForgotPasswordForm from "../components/Pages/ForgotPasswordForm";
import AboutPage from "../components/Pages/AboutPage";
import FeaturesPage from "../components/Pages/Features"; // Importing the Features Page
import SupportPage from "../components/Pages/SupportPage";
import BlogPage from "../components/Pages/BlogsPage";
// Dashboard layout and nested routes
import Dashboard from "../components/Pages/Dashboard";
import DashboardRoutes from "./DashboardRoutes"; // 🆕 

const AppRoutes = () => {
  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/signin" element={<LoginForm />} />
      <Route path="/register" element={<RegisterForm />} />
      <Route path="/forgot" element={<ForgotPasswordForm />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/blog" element={<BlogPage />} />


      {/* Static pages */}
      <Route path="/about" element={<AboutPage />} />
      <Route path="/features" element={<FeaturesPage />} /> {/* Add route for the Features page */}

      {/* Dashboard with nested routes */}
      <Route path="/dashboard/*" element={<Dashboard />}>
        <Route path="*" element={<DashboardRoutes />} />
      </Route>

      {/* Redirect root to signin */}
      <Route path="/" element={<Navigate to="/signin" replace />} />
    </Routes>
  );
};

export default AppRoutes;
