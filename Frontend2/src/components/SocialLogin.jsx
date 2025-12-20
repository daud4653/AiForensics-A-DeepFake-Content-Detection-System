import React, { useState } from "react";
import { FaGoogle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { GOOGLE_CONFIG } from "../config/google";
import { useToast } from "../contexts/ToastContext";

const SocialLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning } = useToast();

  const handleGoogleLogin = async () => {
    console.log('Google login button clicked!');
    setIsLoading(true);
    
    try {
      // Check if Google Client ID is configured
      if (GOOGLE_CONFIG.CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID_HERE') {
        alert('Google login is not configured yet. Please set up Google Client ID in src/config/google.js');
        setIsLoading(false);
        return;
      }

      console.log('Starting Google login with Client ID:', GOOGLE_CONFIG.CLIENT_ID);

      // Load Google Identity Services
      if (!window.google) {
        console.log('Loading Google Identity Services...');
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
        
        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = reject;
        });
        console.log('Google Identity Services loaded');
      }

      // Initialize Google Identity Services
      console.log('Initializing Google Identity Services...');
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CONFIG.CLIENT_ID,
        callback: handleGoogleCallback
      });

      // Prompt the user to sign in
      console.log('Prompting Google sign-in...');
      window.google.accounts.id.prompt();
      
    } catch (error) {
      console.error('Google login error:', error);
      alert('Google login failed: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleCallback = async (response) => {
    try {
      setIsLoading(true);
      console.log('Google callback received:', response);
      
      // Send the Google token to your backend
      console.log('Sending token to backend...');
      const backendResponse = await fetch('http://localhost:5000/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: response.credential
        })
      });

      console.log('Backend response status:', backendResponse.status);

      if (backendResponse.ok) {
        const userData = await backendResponse.json();
        console.log('Login successful:', userData);
        
        // Store user data in localStorage or context
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Show success toast
        showSuccess('Google login successful! Welcome!');
        
        // Redirect to dashboard
        navigate('/dashboard');
      } else {
        const errorData = await backendResponse.json();
        console.error('Backend error:', errorData);
        throw new Error(errorData.error || 'Login failed');
      }
    } catch (error) {
      console.error('Backend login error:', error);
      
      // Check for specific error types
      if (error.message.includes('timeout') || error.message.includes('buffering timed out')) {
        showError('Database connection timeout. Please try again.');
      } else if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
        showError('Cannot connect to server. Please check if backend is running.');
      } else {
        showError('Google login failed: ' + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button 
      onClick={handleGoogleLogin}
      disabled={isLoading}
      className="w-full p-3 bg-white text-black rounded-lg font-bold text-base flex justify-center items-center cursor-pointer transition-all duration-300 shadow-[0_0_10px_white] hover:shadow-[0_0_15px_white,_0_0_30px_white] hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <FaGoogle className="mr-2 text-lg text-red-600" />
      {isLoading ? 'Signing in...' : 'Sign in with Google'}
    </button>
  );
};

export default SocialLogin;