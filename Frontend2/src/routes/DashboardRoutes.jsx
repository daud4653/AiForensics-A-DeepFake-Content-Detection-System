import React from "react";
import { Routes, Route } from "react-router-dom";

import ImageUpload from "../components/ImageUpload";
import AudioUpload from "../components/AudioUpload";
import VideoUpload from "../components/VideoUpload";
import Chatbot from "../components/Chatbot";
import DashboardLanding from "../components/DashboardLanding";
import AnalyticsPage from "../components/AnalyticsPage"; // ✅ New
import ErrorBoundary from "../components/ErrorBoundary";

const DashboardRoutes = () => {
  return (
    <div className="text-white font-['Orbitron'] w-full px-6 md:px-12">
      <div className="max-w-7xl mx-auto bg-black/30 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-8 md:p-12 shadow-[0_0_50px_rgba(0,234,255,0.15)]">
        <Routes>
          <Route path="/" element={<ErrorBoundary><DashboardLanding /></ErrorBoundary>} />
          <Route path="image" element={<ErrorBoundary><ImageUpload /></ErrorBoundary>} />
          <Route path="audio" element={<ErrorBoundary><AudioUpload /></ErrorBoundary>} />
          <Route path="video" element={<ErrorBoundary><VideoUpload /></ErrorBoundary>} />
          <Route path="chatbot" element={<ErrorBoundary><Chatbot /></ErrorBoundary>} />
          <Route path="analytics" element={<ErrorBoundary><AnalyticsPage /></ErrorBoundary>} />
        </Routes>
      </div>
    </div>
  );
};

export default DashboardRoutes;
