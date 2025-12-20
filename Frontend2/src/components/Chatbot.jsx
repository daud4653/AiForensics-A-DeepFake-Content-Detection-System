import React, { useState, useRef, useEffect } from "react";
import { Player } from "@lottiefiles/react-lottie-player";
import { Bot, Send, User, RefreshCw, Brain, Clock, CheckCircle, AlertTriangle } from "lucide-react";
import thinkingAnim from "../assets/thinking.json";
import robotIcon from "../assets/robot_3d.png";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Chatbot = () => {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! I'm the AiForensics Chatbot. Ask me anything about deepfake detection or our services.",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isSafeModeOn, setIsSafeModeOn] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = {
      sender: "user",
      text: input,
      timestamp: new Date()
    };

    setMessages(prevMessages => [...prevMessages, userMessage]);
    setInput("");
    setIsThinking(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          safeMode: isSafeModeOn
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Failed to parse error response' }));
        throw new Error(errorData.error || `Server error: ${res.status}`);
      }

      const data = await res.json();

      if (!data.reply) {
        throw new Error('No reply received from server');
      }

      const botReply = {
        sender: "bot",
        text: data.reply,
        timestamp: new Date()
      };

      setMessages(prevMessages => [...prevMessages, botReply]);
    } catch (err) {
      console.error("Backend Error:", err);
      setMessages(prevMessages => [
        ...prevMessages,
        {
          sender: "bot",
          text: err.message || "Sorry, I had trouble connecting to my knowledge base. Please try again.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (timestamp) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(timestamp);
  };

  return (
    <div className="flex flex-col">
      {/* Section Title */}
      <div className="text-center mb-8">
        <div className="inline-block relative">
          <h2 className="text-3xl md:text-3xl font-bold">AI Assistant</h2>
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex flex-col md:flex-row gap-3 h-[600px]">
        {/* Left Side - Bot Profile */}
        <div className="md:w-1/4 bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 p-6 flex flex-col items-center">
          <div className="w-32 h-32 rounded-full border-4 border-cyan-500/30 p-1 mb-4">
            <img src={robotIcon} alt="AI Assistant" className="w-full h-full object-cover rounded-full" />
          </div>
          
          <h3 className="text-xl font-bold text-cyan-300 mb-2">DeepGuard AI</h3>
          <p className="text-gray-400 text-center text-sm mb-6">Advanced neural network trained on deepfake detection</p>
          
          <div className="space-y-4 w-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Brain size={16} className="text-cyan-400 mr-2" />
                <span className="text-gray-300 text-sm">Intelligence</span>
              </div>
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className={`w-2 h-2 rounded-full mx-0.5 ${i < 4 ? 'bg-cyan-400' : 'bg-gray-700'}`}></div>
                ))}
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Clock size={16} className="text-cyan-400 mr-2" />
                <span className="text-gray-300 text-sm">Response Time</span>
              </div>
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className={`w-2 h-2 rounded-full mx-0.5 ${i < 3 ? 'bg-cyan-400' : 'bg-gray-700'}`}></div>
                ))}
              </div>
            </div>
            
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  <CheckCircle size={16} className="text-cyan-400 mr-2" />
                  <span className="text-gray-300 text-sm">Safe Mode</span>
                </div>
                <button 
                  className={`w-10 h-5 rounded-full flex items-center px-0.5 transition-colors ${isSafeModeOn ? 'bg-cyan-500/50 justify-end' : 'bg-gray-700 justify-start'}`}
                  onClick={() => setIsSafeModeOn(!isSafeModeOn)}
                >
                  <div className="w-4 h-4 rounded-full bg-white"></div>
                </button>
              </div>
              <p className="text-gray-500 text-xs">Prevents harmful or inappropriate responses</p>
            </div>
          </div>
          
          <div className="mt-auto pt-6 w-full">
            <p className="text-gray-500 text-xs text-center">
              DeepGuard AI is constantly learning from new deepfake techniques to improve detection accuracy
            </p>
          </div>
        </div>
        
        {/* Right Side - Chat Window */}
        <div className="md:w-3/4 flex flex-col bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50">
          <div className="flex-grow overflow-y-auto p-4 custom-scrollbar">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
                <div className={`flex max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'} gap-2`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      msg.sender === 'user' 
                        ? 'bg-blue-500/20 border border-blue-500/30' 
                        : 'bg-cyan-500/20 border border-cyan-500/30'
                    }`}>
                    {msg.sender === 'user' 
                      ? <User size={16} className="text-blue-400" /> 
                      : <Bot size={16} className="text-cyan-400" />
                    }
                  </div>
                  
                  <div className={`rounded-2xl py-3 px-4 ${
                      msg.sender === 'user' 
                        ? 'bg-blue-500/10 border border-blue-500/30 text-white' 
                        : 'bg-cyan-900/20 border border-cyan-500/30 text-gray-200'
                    }`}>
                    <p className="text-sm break-words whitespace-pre-wrap">{msg.text}</p>
                    <p className="text-xs mt-1 opacity-70">
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            
            {isThinking && (
              <div className="flex justify-start">
                <div className="flex flex-row">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-cyan-500/20 border border-cyan-500/30 mr-2">
                    <Bot size={16} className="text-cyan-400" />
                  </div>
                  <div className="rounded-2xl py-3 px-4 bg-cyan-900/20 border border-cyan-500/30">
                    <div className="flex items-center space-x-2">
                      <Player autoplay loop src={thinkingAnim} style={{ height: 32, width: 48 }} />
                      <div className="flex flex-col">
                        <span className="text-cyan-300 text-sm font-medium">DeepGuard AI is thinking...</span>
                        <div className="flex space-x-1 mt-1">
                          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"></div>
                          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="border-t border-gray-700 p-4">
            <div className="flex gap-3">
              <input
                ref={inputRef}
                type="text"
                placeholder="Type your message..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-grow py-3 px-4 rounded-lg bg-gray-800/50 border border-gray-700/50 hover:border-cyan-500/50 focus:outline-none focus:border-cyan-500/50 text-white placeholder-gray-400"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isThinking}
                className={`group flex items-center justify-center w-12 h-12 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 transition-all duration-300 ${
                  !input.trim() || isThinking ? 'opacity-50 cursor-not-allowed' : 'hover:bg-cyan-500/20'
                }`}
              >
                {isThinking ? (
                  <RefreshCw size={20} className="animate-spin" />
                ) : (
                  <Send size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                )}
              </button>
            </div>
            <div className="mt-3">
              <p className="text-gray-500 text-xs mb-2">
                <AlertTriangle size={12} className="inline mr-1" />
                This chatbot is powered by DeepGuard AI and trained to answer deepfake-related questions.
              </p>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => setInput("What is deepfake detection?")}
                  className="text-xs px-2 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                >
                  What is deepfake?
                </button>
                <button 
                  onClick={() => setInput("How to upload files?")}
                  className="text-xs px-2 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                >
                  How to upload?
                </button>
                <button 
                  onClick={() => setInput("What are your features?")}
                  className="text-xs px-2 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                >
                  Features
                </button>
                <button 
                  onClick={() => setInput("Help me with analysis")}
                  className="text-xs px-2 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                >
                  Analysis help
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
