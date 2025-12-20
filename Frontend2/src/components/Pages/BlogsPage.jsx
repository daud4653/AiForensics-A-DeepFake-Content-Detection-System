import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Shield, 
  Activity,
  BarChart3,
  PieChart,
  Zap,
  Globe,
  Clock,
  Target,
  AlertTriangle
} from 'lucide-react';

const BlogPage = () => {
  const [selectedTimeframe, setSelectedTimeframe] = useState('30d');
  const [animatedStats, setAnimatedStats] = useState({
    totalDetections: 0,
    accuracy: 0,
    threatsBlocked: 0
  });

  // Simulate real-time data updates
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimatedStats(prev => ({
        totalDetections: prev.totalDetections + Math.floor(Math.random() * 3),
        accuracy: 96.5 + (Math.random() * 0.5),
        threatsBlocked: prev.threatsBlocked + Math.floor(Math.random() * 2)
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Key Metrics
  const metrics = [
    { 
      label: 'Total Detections', 
      value: '12,847', 
      change: '+23%', 
      trend: 'up',
      icon: <Shield size={24} />,
      color: 'from-cyan-500 to-blue-500'
    },
    { 
      label: 'Detection Accuracy', 
      value: '96.8%', 
      change: '+2.1%', 
      trend: 'up',
      icon: <Target size={24} />,
      color: 'from-green-500 to-emerald-500'
    },
    { 
      label: 'Threats Blocked', 
      value: '8,432', 
      change: '+15%', 
      trend: 'up',
      icon: <Zap size={24} />,
      color: 'from-yellow-500 to-orange-500'
    },
    { 
      label: 'Active Monitoring', 
      value: '247', 
      change: 'Live', 
      trend: 'neutral',
      icon: <Activity size={24} />,
      color: 'from-purple-500 to-pink-500'
    }
  ];

  // Detection Types Distribution
  const detectionTypes = [
    { type: 'Audio Deepfake', count: 4523, percentage: 35, color: 'bg-indigo-500' },
    { type: 'Video Deepfake', count: 6124, percentage: 48, color: 'bg-blue-500' },
    { type: 'Image Deepfake', count: 2200, percentage: 17, color: 'bg-emerald-500' }
  ];

  // Detection Trends (last 7 days)
  const trends = [
    { day: 'Mon', detections: 120, threats: 85 },
    { day: 'Tue', detections: 145, threats: 92 },
    { day: 'Wed', detections: 132, threats: 78 },
    { day: 'Thu', detections: 168, threats: 105 },
    { day: 'Fri', detections: 189, threats: 118 },
    { day: 'Sat', detections: 156, threats: 98 },
    { day: 'Sun', detections: 142, threats: 89 }
  ];

  // Geographic Distribution
  const regions = [
    { region: 'North America', detections: 4520, percentage: 35 },
    { region: 'Europe', detections: 3850, percentage: 30 },
    { region: 'Asia Pacific', detections: 3210, percentage: 25 },
    { region: 'Other', detections: 1267, percentage: 10 }
  ];

  const maxDetections = Math.max(...trends.map(t => t.detections));

  return (
    <div className="text-white font-['Orbitron'] min-h-screen w-full pb-16 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <section className="text-center mb-12">
          <div className="inline-block relative">
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              Detection Analytics
            </h2>
            <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
          </div>
          <p className="text-lg md:text-xl text-gray-300 mt-8 leading-relaxed max-w-3xl mx-auto">
            Real-time insights into deepfake detection patterns, trends, and global threat landscape
          </p>
        </section>

        {/* Timeframe Selector */}
        <section className="mb-8 flex justify-center">
          <div className="flex gap-2 bg-gray-800/50 rounded-lg p-1 border border-gray-700/50">
            {['24h', '7d', '30d', 'All'].map((timeframe) => (
              <button
                key={timeframe}
                onClick={() => setSelectedTimeframe(timeframe)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  selectedTimeframe === timeframe
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                    : 'text-gray-400 hover:text-cyan-300'
                }`}
              >
                {timeframe}
              </button>
            ))}
          </div>
        </section>

        {/* Key Metrics */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {metrics.map((metric, index) => (
            <div 
              key={index}
              className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl border border-cyan-500/30 p-6 hover:border-cyan-500/50 transition-all duration-300 shadow-lg relative overflow-hidden"
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${metric.color} opacity-10 rounded-full -mr-16 -mt-16`}></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className={`text-cyan-400 bg-cyan-500/10 p-3 rounded-lg border border-cyan-500/30`}>
                    {metric.icon}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    metric.trend === 'up' ? 'bg-green-500/20 text-green-400' : 
                    metric.trend === 'down' ? 'bg-red-500/20 text-red-400' : 
                    'bg-cyan-500/20 text-cyan-400'
                  }`}>
                    {metric.change}
                  </span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-1">{metric.value}</h3>
                <p className="text-sm text-gray-400">{metric.label}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Charts Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Detection Trends Chart */}
          <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl border border-cyan-500/30 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <TrendingUp size={24} className="text-cyan-400" />
                Detection Trends
              </h3>
            </div>
            <div className="space-y-4">
              {trends.map((trend, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>{trend.day}</span>
                    <span className="text-cyan-400 font-medium">{trend.detections} detections</span>
                  </div>
                  <div className="w-full bg-gray-700/50 rounded-full h-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-1000"
                      style={{ width: `${(trend.detections / maxDetections) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detection Types Distribution */}
          <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl border border-cyan-500/30 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <PieChart size={24} className="text-cyan-400" />
                Detection Types
              </h3>
            </div>
            <div className="space-y-4">
              {detectionTypes.map((item, index) => (
                <div key={index}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-300 font-medium">{item.type}</span>
                    <span className="text-cyan-400 font-bold">{item.count}</span>
                  </div>
                  <div className="w-full bg-gray-700/50 rounded-full h-4 overflow-hidden">
                    <div 
                      className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                      style={{ width: `${item.percentage}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-400 mt-1">{item.percentage}% of total</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Geographic Distribution & Real-time Activity */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Geographic Distribution */}
          <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl border border-cyan-500/30 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Globe size={24} className="text-cyan-400" />
                Global Distribution
              </h3>
            </div>
            <div className="space-y-4">
              {regions.map((region, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">{region.region}</span>
                    <span className="text-cyan-400 font-bold">{region.detections.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-gray-700/50 rounded-full h-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-1000"
                      style={{ width: `${region.percentage}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-400">{region.percentage}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Real-time Activity Feed */}
          <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl border border-cyan-500/30 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Activity size={24} className="text-cyan-400" />
                Live Activity
              </h3>
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                Live
              </div>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {[
                { time: '2m ago', event: 'Audio deepfake detected', location: 'US-East', status: 'blocked' },
                { time: '5m ago', event: 'Video analysis completed', location: 'EU-Central', status: 'verified' },
                { time: '8m ago', event: 'Image manipulation flagged', location: 'APAC-South', status: 'reviewing' },
                { time: '12m ago', event: 'Threat pattern identified', location: 'Global', status: 'monitoring' },
                { time: '15m ago', event: 'Batch processing complete', location: 'US-West', status: 'success' },
                { time: '18m ago', event: 'Voice clone detected', location: 'EU-North', status: 'blocked' }
              ].map((activity, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-900/30 rounded-lg border border-gray-700/30 hover:border-cyan-500/30 transition-colors">
                  <div className="w-2 h-2 bg-cyan-400 rounded-full mt-2 animate-pulse"></div>
                  <div className="flex-1">
                    <p className="text-sm text-white">{activity.event}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-400">{activity.location}</span>
                      <span className="text-gray-600">•</span>
                      <span className="text-xs text-gray-400">{activity.time}</span>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    activity.status === 'blocked' ? 'bg-red-500/20 text-red-400' :
                    activity.status === 'verified' ? 'bg-green-500/20 text-green-400' :
                    activity.status === 'reviewing' ? 'bg-yellow-500/20 text-yellow-400' :
                    activity.status === 'success' ? 'bg-green-500/20 text-green-400' :
                    'bg-cyan-500/20 text-cyan-400'
                  }`}>
                    {activity.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default BlogPage;