import React, { useState } from "react";
import { FaEnvelope, FaLock } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    // Add forgot password logic here (e.g., sending password reset email)
    navigate("/signin"); // Redirect back to login after password reset request
  };

  return (
    <div className="w-80 mx-auto flex flex-col items-center animate-[fadeIn_1.2s_ease-in-out_forwards] z-10 relative mr-[-40vw]">
      <div className="bg-black/40 backdrop-blur-xs rounded-xl p-8 shadow-[0_0_30px_rgba(0,234,255,0.3)]">
        <h1 className="text-4xl text-cyan-400 mb-6 text-center shadow-[0_0_5px_#00eaff,_0_0_10px_#00eaff]">Forgot Password</h1>
        <form onSubmit={handleSubmit} className="w-full">
          <div className="flex items-center bg-transparent p-3 mb-3 border-b border-cyan-400 transition-colors duration-300 w-full">
            <FaEnvelope className="text-white mr-2" />
            <input
              type="email"
              placeholder="Enter your Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-transparent border-none outline-none text-white text-base px-2 placeholder-white/60"
            />
          </div>
          <button
            type="submit"
            className="w-full p-3 mt-5 bg-cyan-400 text-black font-bold text-base rounded-lg cursor-pointer transition-all duration-300 hover:bg-white hover:text-cyan-400 hover:shadow-[0_0_8px_#00eaff,_0_0_16px_#00eaff] animate-[pulse_2.5s_infinite_ease-in-out_alternate]"
          >
            Reset Password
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

export default ForgotPassword;
