import React, { useState, useEffect } from "react";
import { 
  BarChart3, 
  LineChart as LineChartIcon, 
  PieChart, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight, 
  Filter, 
  Download,
  Clock,
  Users,
  FileText,
  Shield,
  RefreshCw
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart as RechartPieChart,
  Pie,
  Cell
} from "recharts";
import { fetchAnalyticsData, fetchRecentActivity, fetchAllModelStats } from "../services/dataService";

const AnalyticsPage = () => {
  const [dateRange, setDateRange] = useState("30d");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState({
    mediaType: 'all',
    status: 'all',
    dateFrom: '',
    dateTo: ''
  });
  const [analyticsData, setAnalyticsData] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [modelStats, setModelStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch analytics data on mount and when filters change
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [analytics, activity, stats] = await Promise.all([
          fetchAnalyticsData(dateRange, filters),
          fetchRecentActivity(10),
          fetchAllModelStats()
        ]);
        setAnalyticsData(analytics);
        setRecentActivity(activity);
        setModelStats(stats);
      } catch (err) {
        console.error('Error loading analytics data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [dateRange, filters]);

  // Image Model Performance Over Time (based on actual training epochs starting from 47)
  const imageLineData = analyticsData?.imageLineData || [
    { name: "Epoch 47", accuracy: 94.2, f1: 0.93, precision: 0.94 },
    { name: "Epoch 50", accuracy: 95.8, f1: 0.95, precision: 0.96 },
    { name: "Epoch 55", accuracy: 96.5, f1: 0.96, precision: 0.97 },
    { name: "Epoch 60", accuracy: 97.2, f1: 0.97, precision: 0.98 },
    { name: "Epoch 65", accuracy: 98.1, f1: 0.98, precision: 0.98 },
    { name: "Epoch 70", accuracy: 98.6, f1: 0.985, precision: 0.99 },
    { name: "Final", accuracy: 99.05, f1: 0.99, precision: 0.99 }
  ];

  // Audio Model Performance Over Time (based on training epochs/validation)
  const audioLineData = analyticsData?.audioLineData || [
    { name: "Epoch 1", accuracy: 75.3, f1: 0.73, precision: 0.75 },
    { name: "Epoch 5", accuracy: 85.7, f1: 0.84, precision: 0.86 },
    { name: "Epoch 10", accuracy: 91.2, f1: 0.90, precision: 0.92 },
    { name: "Epoch 15", accuracy: 94.8, f1: 0.94, precision: 0.95 },
    { name: "Epoch 20", accuracy: 97.1, f1: 0.96, precision: 0.97 },
    { name: "Final", accuracy: 98.6, f1: 0.971, precision: 0.95 }
  ];

  // Model Performance Comparison by Type
  const barData = analyticsData?.barData || [
    { name: "Accuracy", image: 99.05, audio: 98.6, average: 98.83 },
    { name: "F1 Score", image: 0.99, audio: 0.971, average: 0.981 },
    { name: "Precision", image: 0.99, audio: 0.95, average: 0.97 },
    { name: "Recall", image: 0.99, audio: 0.97, average: 0.98 }
  ];

  // Model Distribution (showing both models are active)
  const pieData = analyticsData?.pieData || [
    { name: "Image Model", value: 50, color: "#10B981" },
    { name: "Audio Model", value: 50, color: "#4F46E5" }
  ];

  // Filter functions
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    console.log('Applying filters:', filters);
    setShowFilterModal(false);
    // Here you would typically filter your data based on the selected filters
  };

  const clearFilters = () => {
    setFilters({
      mediaType: 'all',
      status: 'all',
      dateFrom: '',
      dateTo: ''
    });
  };

  // Export functions
  const handleExport = (format) => {
    console.log(`Exporting data as ${format}`);
    
    // Create dummy data for export
    const exportData = {
      csv: generateCSVData(),
      pdf: generatePDFData(),
      excel: generateExcelData()
    };

    // Simulate file download
    const blob = new Blob([exportData[format]], { 
      type: format === 'csv' ? 'text/csv' : 
            format === 'pdf' ? 'application/pdf' : 
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics_data_${new Date().toISOString().split('T')[0]}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  // Generate dummy CSV data
  const generateCSVData = () => {
    return `Date,Media Type,Status,Confidence,Processing Time
2024-01-15,Audio,Authentic,98.5%,2.1s
2024-01-15,Video,Deepfake,94.2%,3.8s
2024-01-14,Image,Authentic,99.1%,1.2s
2024-01-14,Audio,Suspicious,87.3%,2.5s
2024-01-13,Video,Authentic,96.8%,4.2s`;
  };

  // Generate dummy PDF data (simplified)
  const generatePDFData = () => {
    return `Analytics Report
Generated: ${new Date().toLocaleDateString()}

Summary:
- Total Scans: 5,842
- Detection Rate: 96.3%
- Active Users: 1,247
- Processing Time: 2.3s

Media Type Distribution:
- Audio: 35%
- Video: 42%
- Image: 23%

Recent Activity:
- 15 Audio files processed
- 12 Video files analyzed
- 8 Image files scanned`;
  };

  // Generate dummy Excel data (CSV format for simplicity)
  const generateExcelData = () => {
    return `Date\tMedia Type\tStatus\tConfidence\tProcessing Time
2024-01-15\tAudio\tAuthentic\t98.5%\t2.1s
2024-01-15\tVideo\tDeepfake\t94.2%\t3.8s
2024-01-14\tImage\tAuthentic\t99.1%\t1.2s
2024-01-14\tAudio\tSuspicious\t87.3%\t2.5s
2024-01-13\tVideo\tAuthentic\t96.8%\t4.2s`;
  };

  // Real model metrics
  const imageModelMetrics = analyticsData?.imageModelMetrics || modelStats?.image ? {
    accuracy: parseFloat(modelStats.image.image?.accuracyValue?.replace('%', '') || '99.05'),
    f1Score: parseFloat(modelStats.image.image?.f1Score || '0.99'),
    precision: parseFloat(modelStats.image.image?.precision || '0.99')
  } : {
    accuracy: 99.05,
    f1Score: 0.99,
    precision: 0.99
  };

  const audioModelMetrics = analyticsData?.audioModelMetrics || modelStats?.audio ? {
    accuracy: parseFloat(modelStats.audio.default?.accuracyValue?.replace('%', '') || modelStats.audio.default?.accuracy?.replace('%', '') || '98.6'),
    f1Score: parseFloat(modelStats.audio.default?.f1Score || '0.971'),
    precision: parseFloat(modelStats.audio.default?.precision || '0.95')
  } : {
    accuracy: 98.6,
    f1Score: 0.971,
    precision: 0.95
  };

  // Calculate averages
  const avgAccuracy = ((imageModelMetrics.accuracy + audioModelMetrics.accuracy) / 2).toFixed(2);
  const avgF1 = ((imageModelMetrics.f1Score + audioModelMetrics.f1Score) / 2).toFixed(3);
  const avgPrecision = ((imageModelMetrics.precision + audioModelMetrics.precision) / 2).toFixed(3);

  const stats = [
    {
      label: "Average Accuracy",
      value: `${avgAccuracy}%`,
      subtitle: "Combined model performance",
      icon: <Shield size={20} className="text-cyan-400" />
    },
    {
      label: "Average F1 Score",
      value: avgF1,
      subtitle: "Combined model performance",
      icon: <BarChart3 size={20} className="text-cyan-400" />
    },
    {
      label: "Average Precision",
      value: avgPrecision,
      subtitle: "Combined model performance",
      icon: <Users size={20} className="text-cyan-400" />
    },
    {
      label: "Active Models",
      value: "2",
      subtitle: "Image & Audio Detection",
      icon: <Clock size={20} className="text-cyan-400" />
    }
  ];


  return (
    <div className="flex flex-col space-y-6 md:space-y-8 lg:space-y-12 w-full overflow-x-hidden">
      {/* Header */}
      <div className="text-center px-4">
        <div className="inline-block relative">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold">Analytics</h2>
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
        </div>
        <p className="text-gray-300 mt-6 md:mt-8 max-w-2xl mx-auto text-sm md:text-base px-4">
          Track your detection activity and monitor system performance with our comprehensive analytics tools.
        </p>
      </div>

      {/* Date Filter and Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-4">
        <div className="flex flex-wrap gap-2">
          {["7d", "30d", "90d", "1y", "All"].map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3 py-1.5 rounded-lg text-xs md:text-sm whitespace-nowrap ${
                dateRange === range
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/50"
                  : "bg-gray-800/50 text-gray-300 border border-gray-700 hover:bg-gray-700/50"
              }`}
            >
              {range}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <button 
            onClick={() => setShowFilterModal(true)}
            className="flex items-center px-3 py-1.5 bg-gray-800/70 hover:bg-gray-700/70 rounded-lg text-xs md:text-sm text-gray-300 border border-gray-700 transition-all duration-200 whitespace-nowrap"
          >
            <Filter size={14} className="mr-2" /> Filter
          </button>
          <div className="relative group">
            <button className="flex items-center px-3 py-1.5 bg-gray-800/70 hover:bg-gray-700/70 rounded-lg text-xs md:text-sm text-gray-300 border border-gray-700 transition-all duration-200 whitespace-nowrap">
              <Download size={14} className="mr-2" /> Export
            </button>
            <div className="absolute right-0 top-full mt-1 w-32 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
              <button 
                onClick={() => handleExport('csv')}
                className="w-full px-3 py-2 text-left text-xs md:text-sm text-gray-300 hover:bg-gray-700/50 rounded-t-lg"
              >
                Export as CSV
              </button>
              <button 
                onClick={() => handleExport('pdf')}
                className="w-full px-3 py-2 text-left text-xs md:text-sm text-gray-300 hover:bg-gray-700/50"
              >
                Export as PDF
              </button>
              <button 
                onClick={() => handleExport('excel')}
                className="w-full px-3 py-2 text-left text-xs md:text-sm text-gray-300 hover:bg-gray-700/50 rounded-b-lg"
              >
                Export as Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 px-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 flex items-center justify-center min-h-[140px]">
              <RefreshCw size={24} className="text-cyan-400 animate-spin" />
            </div>
          ))
        ) : (
          stats.map((stat, index) => (
          <div key={index} className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6">
            <div className="flex justify-between items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-gray-400 text-xs md:text-sm mb-2">{stat.label}</p>
                <h3 className="text-2xl md:text-3xl font-bold text-white mb-2 leading-tight">{stat.value}</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  {stat.subtitle}
                </p>
              </div>
              <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
                {stat.icon}
              </div>
            </div>
          </div>
          ))
        )}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 px-4">
        {/* Image Model Performance Evolution */}
        <div className="lg:col-span-2 bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-base md:text-lg font-semibold text-white break-words">Image Model Performance Evolution</h3>
              <p className="text-gray-400 text-xs md:text-sm break-words">Hybrid EfficientNet-ViT training progress</p>
            </div>
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
              <LineChartIcon size={18} className="text-cyan-400 md:w-5 md:h-5" />
            </div>
          </div>
          <div className="h-64 md:h-72 w-full overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={imageLineData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis 
                  yAxisId="left"
                  stroke="#9CA3AF" 
                  label={{ value: 'Accuracy (%)', angle: -90, position: 'insideLeft' }}
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  stroke="#9CA3AF"
                  domain={[0, 1]}
                  label={{ value: 'F1 & Precision', angle: 90, position: 'insideRight' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#1F2937", 
                    borderColor: "#374151",
                    borderRadius: "0.5rem" 
                  }}
                  formatter={(value, name) => {
                    if (name === 'accuracy') return [`${value}%`, 'Accuracy'];
                    return [value.toFixed(3), name === 'f1' ? 'F1 Score' : 'Precision'];
                  }}
                />
                <Legend />
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="accuracy" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                  name="Accuracy (%)"
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="f1" 
                  stroke="#4F46E5" 
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                  name="F1 Score"
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="precision" 
                  stroke="#0EA5E9" 
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                  name="Precision"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart - Model Distribution */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-base md:text-lg font-semibold text-white break-words">Model Distribution</h3>
              <p className="text-gray-400 text-xs md:text-sm break-words">Active detection models</p>
            </div>
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
              <PieChart size={18} className="text-cyan-400 md:w-5 md:h-5" />
            </div>
          </div>
          <div className="h-56 md:h-64 flex items-center justify-center w-full overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <RechartPieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name}\n${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#1F2937", 
                    borderColor: "#374151",
                    borderRadius: "0.5rem" 
                  }}
                  formatter={(value) => [`${value}%`, 'Usage']}
                />
              </RechartPieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Audio Model Performance Evolution */}
      <div className="px-4">
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-base md:text-lg font-semibold text-white break-words">Audio Model Performance Evolution</h3>
            <p className="text-gray-400 text-xs md:text-sm break-words">LSTM-based Audio Detector training progress</p>
          </div>
          <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
            <LineChartIcon size={18} className="text-cyan-400 md:w-5 md:h-5" />
          </div>
        </div>
        <div className="h-64 md:h-72 w-full overflow-hidden">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={audioLineData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" />
              <YAxis 
                yAxisId="left"
                stroke="#9CA3AF" 
                label={{ value: 'Accuracy (%)', angle: -90, position: 'insideLeft' }}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                stroke="#9CA3AF"
                domain={[0, 1]}
                label={{ value: 'F1 & Precision', angle: 90, position: 'insideRight' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "#1F2937", 
                  borderColor: "#374151",
                  borderRadius: "0.5rem" 
                }}
                formatter={(value, name) => {
                  if (name === 'accuracy') return [`${value}%`, 'Accuracy'];
                  return [value.toFixed(3), name === 'f1' ? 'F1 Score' : 'Precision'];
                }}
              />
              <Legend />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="accuracy" 
                stroke="#10B981" 
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                name="Accuracy (%)"
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="f1" 
                stroke="#4F46E5" 
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                name="F1 Score"
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="precision" 
                stroke="#0EA5E9" 
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                name="Precision"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        </div>
      </div>

      {/* Bar Chart and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 lg:gap-8 px-4">
        {/* Bar Chart - Model Performance Comparison */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-base md:text-lg font-semibold text-white break-words">Model Performance Comparison</h3>
              <p className="text-gray-400 text-xs md:text-sm break-words">Metrics by model type</p>
            </div>
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
              <BarChart3 size={18} className="text-cyan-400 md:w-5 md:h-5" />
            </div>
          </div>
          <div className="h-56 md:h-64 w-full overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis 
                  stroke="#9CA3AF"
                  domain={[90, 100]}
                  label={{ value: 'Score (%)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#1F2937", 
                    borderColor: "#374151",
                    borderRadius: "0.5rem" 
                  }}
                  formatter={(value, name) => {
                    const formattedValue = typeof value === 'number' ? value.toFixed(2) : value;
                    const label = name === 'image' ? 'Image Model' : name === 'audio' ? 'Audio Model' : 'Average';
                    return [`${formattedValue}%`, label];
                  }}
                />
                <Legend />
                <Bar 
                  dataKey="image" 
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  name="Image Model"
                />
                <Bar 
                  dataKey="audio" 
                  fill="#4F46E5"
                  radius={[4, 4, 0, 0]}
                  name="Audio Model"
                />
                <Bar 
                  dataKey="average" 
                  fill="#0EA5E9"
                  radius={[4, 4, 0, 0]}
                  name="Average"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-base md:text-lg font-semibold text-white break-words">Recent Activity</h3>
              <p className="text-gray-400 text-xs md:text-sm break-words">Latest detection results</p>
            </div>
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
              <FileText size={18} className="text-cyan-400 md:w-5 md:h-5" />
            </div>
          </div>
          <div className="space-y-3 md:space-y-4">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <RefreshCw size={24} className="text-cyan-400 animate-spin" />
              </div>
            ) : recentActivity.length > 0 ? (
              recentActivity.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-gray-800/40 rounded-lg p-3 border border-gray-700/50 min-w-0">
                <div className="flex items-center min-w-0 flex-1">
                  <div className={`w-2 h-2 rounded-full mr-2 sm:mr-3 flex-shrink-0 ${
                    item.result === "Authentic" ? "bg-green-500" : "bg-red-500"
                  }`}></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-xs md:text-sm font-medium truncate">{item.filename}</p>
                    <div className="flex flex-wrap items-center text-xs text-gray-400 mt-1 gap-1">
                      <span className={`uppercase text-xs px-1.5 py-0.5 rounded ${
                        item.type === "audio" ? "bg-indigo-500/20 text-indigo-300" :
                        item.type === "video" ? "bg-blue-500/20 text-blue-300" : 
                        "bg-emerald-500/20 text-emerald-300"
                      }`}>
                        {item.type}
                      </span>
                      <span>{item.time}</span>
                      {item.confidence && (
                        <span className="text-cyan-400">Confidence: {item.confidence}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right sm:text-left sm:ml-2 flex-shrink-0">
                  <span className={`text-xs md:text-sm font-medium ${
                    item.result === "Authentic" ? "text-green-400" : "text-red-400"
                  }`}>
                    {item.result}
                  </span>
                </div>
              </div>
              ))
            ) : (
              <div className="text-center text-gray-400 p-8">
                <p>No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Model Performance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 px-4">
        {/* Image Model Metrics */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
          <div className="flex items-center gap-2 md:gap-3 mb-4">
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
              <Shield size={18} className="text-cyan-400 md:w-5 md:h-5" />
            </div>
            <h3 className="text-base md:text-lg font-semibold text-white break-words">Image Model Performance</h3>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 md:gap-3">
              <div className="bg-gray-800/50 p-2 md:p-3 rounded min-w-0">
                <p className="text-xs text-gray-400 mb-1">Accuracy</p>
                <p className="text-lg md:text-xl font-bold text-green-400 break-words">{imageModelMetrics.accuracy}%</p>
              </div>
              <div className="bg-gray-800/50 p-2 md:p-3 rounded min-w-0">
                <p className="text-xs text-gray-400 mb-1">F1 Score</p>
                <p className="text-lg md:text-xl font-bold text-cyan-400 break-words">{imageModelMetrics.f1Score}</p>
              </div>
              <div className="bg-gray-800/50 p-2 md:p-3 rounded min-w-0">
                <p className="text-xs text-gray-400 mb-1">Precision</p>
                <p className="text-lg md:text-xl font-bold text-blue-400 break-words">{imageModelMetrics.precision}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-gray-700/50">
              <p className="text-xs md:text-sm text-gray-400 break-words">Hybrid EfficientNet-ViT Architecture</p>
            </div>
          </div>
        </div>

        {/* Audio Model Metrics */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 md:p-6 min-w-0">
          <div className="flex items-center gap-2 md:gap-3 mb-4">
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30 flex-shrink-0">
              <Shield size={18} className="text-cyan-400 md:w-5 md:h-5" />
            </div>
            <h3 className="text-base md:text-lg font-semibold text-white break-words">Audio Model Performance</h3>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 md:gap-3">
              <div className="bg-gray-800/50 p-2 md:p-3 rounded min-w-0">
                <p className="text-xs text-gray-400 mb-1">Accuracy</p>
                <p className="text-lg md:text-xl font-bold text-green-400 break-words">{audioModelMetrics.accuracy}%</p>
              </div>
              <div className="bg-gray-800/50 p-2 md:p-3 rounded min-w-0">
                <p className="text-xs text-gray-400 mb-1">F1 Score</p>
                <p className="text-lg md:text-xl font-bold text-cyan-400 break-words">{audioModelMetrics.f1Score}</p>
              </div>
              <div className="bg-gray-800/50 p-2 md:p-3 rounded min-w-0">
                <p className="text-xs text-gray-400 mb-1">Precision</p>
                <p className="text-lg md:text-xl font-bold text-blue-400 break-words">{audioModelMetrics.precision}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-gray-700/50">
              <p className="text-xs md:text-sm text-gray-400 break-words">LSTM-based Audio Detector with LFCC Features</p>
            </div>
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-4 mx-4">
        <div className="flex items-center">
          <div className="flex items-center justify-center w-3 h-3 bg-green-500 rounded-full mr-2 flex-shrink-0">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-ping opacity-75"></div>
          </div>
          <span className="text-gray-300 text-xs md:text-sm">All systems operational</span>
        </div>
        <span className="text-gray-500 text-xs">Last updated: {new Date().toLocaleTimeString()}</span>
      </div>

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-start justify-center z-50 pt-10 md:pt-20 px-4 overflow-y-auto">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 md:p-6 w-full max-w-md mb-4 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-white">Filter Analytics</h3>
              <button 
                onClick={() => setShowFilterModal(false)}
                className="text-gray-400 hover:text-cyan-300 transition-colors duration-200 p-1 rounded hover:bg-gray-800/50"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Media Type</label>
                <select 
                  value={filters.mediaType}
                  onChange={(e) => handleFilterChange('mediaType', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="all">All Types</option>
                  <option value="audio">Audio</option>
                  <option value="video">Video</option>
                  <option value="image">Image</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <select 
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="all">All Status</option>
                  <option value="authentic">Authentic</option>
                  <option value="deepfake">Deepfake</option>
                  <option value="suspicious">Suspicious</option>
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">From Date</label>
                  <input 
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">To Date</label>
                  <input 
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button 
                onClick={clearFilters}
                className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
              >
                Clear
              </button>
              <button 
                onClick={applyFilters}
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;