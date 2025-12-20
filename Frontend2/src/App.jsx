import React from "react";
import { BrowserRouter as Router, useLocation } from "react-router-dom";
import Header from "./components/Header";
import VideoBackground from "./components/VideoBackground";
import Footer from "./components/Footer";
import AppRoutes from "./routes/AppRoutes";
import { ToastProvider } from "./contexts/ToastContext";

const AppContent = () => {
  const location = useLocation();
  const path = location.pathname;

  const showHeader = !path.startsWith("/dashboard");
  const showFooter = path === "/signin" || path === "/register" || path === "/forgot";

  return (
    <div className="relative min-h-screen">
      {showHeader && <Header />}
      
      {/* Video always visible */}
      <VideoBackground />

      <div className="relative z-10 pt-20">
        <AppRoutes />
      </div>
      
      {showFooter && <Footer />}
    </div>
  );
};

const App = () => {
  return (
    <ToastProvider>
      <Router>
        <AppContent />
      </Router>
    </ToastProvider>
  );
};

export default App;