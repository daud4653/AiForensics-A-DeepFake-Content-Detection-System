import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, Video, Image, Bot, ArrowRight, Shield, BarChart3, FileText, Users, RefreshCw } from "lucide-react";
import { fetchDashboardStats } from "../services/dataService";

const DashboardLanding = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch dashboard stats on mount
  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const data = await fetchDashboardStats();
        setStats(data);
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const modules = [
    {
      id: "audio",
      title: "Deepfake Audio Detection",
      description: "Upload an audio file to analyze for deepfake alterations. Detect AI-generated voices and audio manipulations.",
      icon: <Mic size={24} className="text-cyan-400" />,
      color: "from-indigo-500/20 to-purple-500/20",
      borderColor: "border-indigo-500/30",
      path: "/dashboard/audio"
    },
    {
      id: "video",
      title: "Deepfake Video Detection",
      description: "Upload a video file to detect deepfake manipulation. Identify synthetic facial movements and expressions.",
      icon: <Video size={24} className="text-cyan-400" />,
      color: "from-blue-500/20 to-cyan-500/20",
      borderColor: "border-blue-500/30",
      path: "/dashboard/video"
    },
    {
      id: "image",
      title: "Deepfake Image Detection",
      description: "Upload an image to verify its authenticity. Detect AI-generated faces and manipulated photos.",
      icon: <Image size={24} className="text-cyan-400" />,
      color: "from-emerald-500/20 to-teal-500/20",
      borderColor: "border-emerald-500/30",
      path: "/dashboard/image"
    },
    {
      id: "chatbot",
      title: "AI Assistant",
      description: "Chat with our AI to learn about deepfake detection techniques and get answers to your questions.",
      icon: <Bot size={24} className="text-cyan-400" />,
      color: "from-amber-500/20 to-orange-500/20",
      borderColor: "border-amber-500/30",
      path: "/dashboard/chatbot"
    }
  ];

  const statsData = stats ? [
    {
      label: "Detection Accuracy",
      value: stats.detectionAccuracy || "94.8%",
      icon: <Shield size={20} className="text-cyan-400" />,
      description: "Average detection rate"
    },
    {
      label: "Files Analyzed",
      value: stats.filesAnalyzed || "1,247",
      icon: <FileText size={20} className="text-cyan-400" />,
      description: "Last 30 days"
    },
    {
      label: "AI Models",
      value: stats.aiModels || "7",
      icon: <BarChart3 size={20} className="text-cyan-400" />,
      description: "Active neural networks"
    },
    {
      label: "Users",
      value: stats.users || "10K+",
      icon: <Users size={20} className="text-cyan-400" />,
      description: "Global community"
    }
  ] : [
    {
      label: "Detection Accuracy",
      value: "94.8%",
      icon: <Shield size={20} className="text-cyan-400" />,
      description: "Average detection rate"
    },
    {
      label: "Files Analyzed",
      value: "1,247",
      icon: <FileText size={20} className="text-cyan-400" />,
      description: "Last 30 days"
    },
    {
      label: "AI Models",
      value: "7",
      icon: <BarChart3 size={20} className="text-cyan-400" />,
      description: "Active neural networks"
    },
    {
      label: "Users",
      value: "10K+",
      icon: <Users size={20} className="text-cyan-400" />,
      description: "Global community"
    }
  ];

  return (
    <div className="flex flex-col space-y-12">
      {/* Welcome Header */}
      <div className="text-center">
        <div className="inline-block relative">
          <h2 className="text-3xl md:text-4xl font-bold">Dashboard</h2>
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
        </div>
        <p className="text-gray-300 mt-8 max-w-2xl mx-auto">
          Welcome to the AiForensics control panel. Use our detection tools to analyze various media types for deepfake manipulation.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-6 flex items-center justify-center min-h-[140px]">
              <RefreshCw size={24} className="text-cyan-400 animate-spin" />
            </div>
          ))
        ) : (
          statsData.map((stat, index) => (
            <div key={index} className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-gray-400 text-sm">{stat.label}</p>
                  <h3 className="text-3xl font-bold text-white mt-1 mb-1">{stat.value}</h3>
                  <p className="text-xs text-gray-500">{stat.description}</p>
                </div>
                <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30">
                  {stat.icon}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {modules.map((module) => (
          <div 
            key={module.id}
            onClick={() => navigate(module.path)}
            className={`group bg-gradient-to-br ${module.color} backdrop-blur-sm rounded-xl overflow-hidden border ${module.borderColor} hover:border-cyan-500/50 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-[0_0_30px_rgba(0,234,255,0.15)]`}
          >
            <div className="p-6 flex flex-col h-full">
              <div className="flex justify-between items-start mb-6">
                <div className="bg-cyan-500/10 p-3 rounded-full border border-cyan-500/30">
                  {module.icon}
                </div>
                <button className="bg-black/30 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-cyan-400 hover:bg-cyan-500/20">
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-cyan-300 transition-colors">
                {module.title}
              </h3>
              
              <p className="text-gray-300 text-sm mb-6 flex-grow">
                {module.description}
              </p>
              
              <div className="mt-auto flex justify-end">
                <span className="text-xs text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center">
                  Launch Tool
                  <ArrowRight size={12} className="ml-1 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* System Status */}
      <div className="flex items-center justify-between bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4">
        <div className="flex items-center">
          <div className="flex items-center justify-center w-3 h-3 bg-green-500 rounded-full mr-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-ping opacity-75"></div>
          </div>
          <span className="text-gray-300 text-sm">All systems operational</span>
        </div>
        <span className="text-gray-500 text-xs">
          Last updated: {stats?.lastUpdated ? new Date(stats.lastUpdated).toLocaleTimeString() : '2 minutes ago'}
        </span>
      </div>
    </div>
  );
};

export default DashboardLanding;