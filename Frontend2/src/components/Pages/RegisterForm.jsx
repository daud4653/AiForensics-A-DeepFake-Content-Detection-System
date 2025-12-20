import React, { useState } from "react";
import { FaUser, FaEnvelope, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../contexts/ToastContext";

const RegisterForm = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isConfirmAnimating, setIsConfirmAnimating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(""); // For displaying error messages
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation logic
    if (!fullName || !email || !username || !password || !confirmPassword) {
      setError("All fields are required.");
      return;
    }

    // Email validation (basic)
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailPattern.test(email)) {
      setError("Please enter a valid email.");
      return;
    }

    // Password validation (basic)
    const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
    if (!passwordPattern.test(password)) {
      setError(
        "Password must be at least 8 characters long, include a number, a letter, and a special character."
      );
      return;
    }

    // Confirm password check
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setError("");
      setIsLoading(true);
      
      // Call backend registration API
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: fullName,
          email: email,
          password: password
        })
      });

      if (response.ok) {
        const userData = await response.json();
        console.log('Registration successful:', userData);
        
        // Show success toast
        showSuccess('Registration successful! Please login with your credentials.');
        
        // Redirect to login page
        navigate("/signin");
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.error || 'Registration failed';
        setError(errorMessage);
        showError(errorMessage);
      }
    } catch (error) {
      console.error('Registration error:', error);
      
      // Check for specific error types
      if (error.message.includes('timeout') || error.message.includes('buffering timed out')) {
        const errorMessage = 'Database connection timeout. The server is taking too long to respond. Please try again.';
        setError(errorMessage);
        showError(errorMessage);
      } else if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
        const errorMessage = 'Cannot connect to server. Please check if backend is running on port 5000.';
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

  const handleToggleConfirmPassword = () => {
    setIsConfirmAnimating(true);
    setShowConfirmPassword(!showConfirmPassword);
    setTimeout(() => setIsConfirmAnimating(false), 400);
  };

  return (
    <div className="w-80 mx-auto flex flex-col items-center animate-[fadeIn_1.2s_ease-in-out_forwards] z-10 relative mr-[-40vw] mb-20">
      <div className="bg-black/40 backdrop-blur-xs rounded-xl p-8 shadow-[0_0_30px_rgba(0,234,255,0.3)] ">
        <h1 className="text-4xl text-cyan-400 mb-6 text-center shadow-[0_0_5px_#00eaff,_0_0_10px_#00eaff]">Register User</h1>
        
        {/* Display error message */}
        {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
        
        <form onSubmit={handleSubmit} className="w-full">
          <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
            <FaUser className="text-white mr-2" />
            <input 
              type="text" 
              placeholder="Full Name" 
              required 
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-transparent border-none outline-none text-white text-base px-2 placeholder-white/60"
            />
          </div>
          
          <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
            <FaEnvelope className="text-white mr-2" />
            <input 
              type="email" 
              placeholder="Email" 
              required 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent border-none outline-none text-white text-base px-2 placeholder-white/60"
            />
          </div>

          <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
            <FaUser className="text-white mr-2" />
            <input 
              type="text" 
              placeholder="Username" 
              required 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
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
              onChange={(e) => setPassword(e.target.value)}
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

          <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
            <FaLock className="text-white mr-2" />
            <input 
              type={showConfirmPassword ? "text" : "password"} 
              placeholder="Confirm Password" 
              required 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-transparent border-none outline-none text-white text-base px-2 placeholder-white/60"
            />
            <button
              type="button"
              onClick={handleToggleConfirmPassword}
              className={`password-toggle-btn text-white/60 ml-2 cursor-pointer ${isConfirmAnimating ? 'animate' : ''}`}
            >
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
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
                Registering...
              </div>
            ) : (
              'Register'
            )}
          </button>

          <div className="flex mt-4 w-full">
            <a 
              href="#" 
              onClick={() => navigate("/signin")}
              className="text-cyan-400 text-sm transition-colors duration-200 hover:underline hover:text-cyan-300"
            >
              ← Back to Login
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterForm;
