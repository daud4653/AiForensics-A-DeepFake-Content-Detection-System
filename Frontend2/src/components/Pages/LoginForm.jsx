import React, { useState } from "react";
import { FaUser, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import Divider from "../Divider";
import SocialLogin from "../SocialLogin";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../contexts/ToastContext";

const LoginForm = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");  // For displaying error messages
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning } = useToast();

  const handleLogin = async (e) => {
    e.preventDefault();

    // Basic validation logic
    if (!username || !password) {
      setError("Please fill in both fields.");
      return;
    }

    try {
      setError("");
      setIsLoading(true);
      
      // Call backend login API
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: username, // Using email as username
          password: password
        })
      });

      if (response.ok) {
        const userData = await response.json();
        console.log('Login successful:', userData);
        
        // Store user data in localStorage
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Show success toast
        showSuccess('Login successful! Welcome back!');
        
        // Redirect to dashboard
        navigate("/dashboard");
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.error || 'Login failed';
        setError(errorMessage);
        showError(errorMessage);
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // Check for specific error types
      if (error.message.includes('timeout')) {
        const errorMessage = 'Database connection timeout. Please try again.';
        setError(errorMessage);
        showError(errorMessage);
      } else if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
        const errorMessage = 'Cannot connect to server. Please check if backend is running.';
        setError(errorMessage);
        showError(errorMessage);
      } else {
        const errorMessage = 'Network error. Please try again.';
        setError(errorMessage);
        showError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePassword = () => {
    setIsAnimating(true);
    setShowPassword(!showPassword);
    setTimeout(() => setIsAnimating(false), 400);
  };

  return (
    <div className="w-80 mx-auto flex flex-col items-center animate-[fadeIn_1.2s_ease-in-out_forwards] z-10 relative mt-20 mr-[-40vw] ml-auto mb-20">
      <div className="bg-black/40 backdrop-blur-xs rounded-xl p-8 shadow-[0_0_30px_rgba(0,234,255,0.3)] ">

      <h1 className="text-5xl text-cyan-400 mb-6 text-center shadow-[0_0_5px_#00eaff,_0_0_10px_#00eaff]">AiForensics</h1>
      <form onSubmit={handleLogin} className="w-full">
        {/* Display error message */}
        {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
        
        <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
          <FaUser className="text-white mr-2" />
          <input 
            type="email" 
            placeholder="Email" 
            required 
            value={username}
            onChange={(e) => setUsername(e.target.value)} // Bind to username state
            className="w-full bg-transparent border-none outline-none text-white text-base px-2 placeholder-white/60"
          />
        </div>
        <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
          <FaLock className="text-white mr-2" />
          <input 
            type={showPassword ? "text" : "password"} 
            placeholder="Password" 
            required 
            value={password}
            onChange={(e) => setPassword(e.target.value)} // Bind to password state
            className="w-full bg-transparent border-none outline-none text-white text-base px-2 placeholder-white/60"
          />
          <button
            type="button"
            onClick={handleTogglePassword}
            className={`password-toggle-btn text-white/60 ml-2 cursor-pointer ${isAnimating ? 'animate' : ''}`}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>
        <button 
          type="submit" 
          disabled={isLoading}
          className={`w-full p-3 mt-5 font-bold text-base rounded-lg cursor-pointer transition-all duration-300 ${
            isLoading 
              ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
              : 'bg-cyan-400 text-black hover:bg-white hover:text-cyan-400 hover:shadow-[0_0_8px_#00eaff,_0_0_16px_#00eaff] animate-[pulse_2.5s_infinite_ease-in-out_alternate]'
          }`}
        >
          {isLoading ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black mr-2"></div>
              Logging in...
            </div>
          ) : (
            'Login'
          )}
        </button>
        <div className="flex justify-between mt-4 w-full gap-2">
          <a 
            href="#"
            onClick={() => navigate("/forgot")}
            className="text-cyan-400 text-sm transition-colors duration-200 hover:underline hover:text-cyan-300"
          >
            Forgot Password?
          </a>
          <a 
            href="#"
            onClick={() => navigate("/register")}
            className="text-cyan-400 text-sm text-right transition-colors duration-200 hover:underline hover:text-cyan-300"
          >
            Register User
          </a>
        </div>
      </form>

      <Divider />
      <SocialLogin />
      </div>
    </div>
  );
};

export default LoginForm;
