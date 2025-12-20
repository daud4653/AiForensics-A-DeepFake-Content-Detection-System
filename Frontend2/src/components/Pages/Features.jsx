import React from "react";
import { Player } from "@lottiefiles/react-lottie-player"; 
import { Shield, Video, Mic, Image, Bot, ChevronRight } from "lucide-react";
import lottieDataVideo from "../../assets/vid.json";
import lottieDataAudio from "../../assets/mic.json";
import lottieDataImage from "../../assets/pic.json";
import lottieDataChatbot from "../../assets/bot.json";
import featureImage from "../../assets/features.jpg";

const FeaturesPage = () => {
  return (
    <div className=" text-white font-['Orbitron'] min-h-screen w-full pb-16 px-6 md:px-12">
      <div className="max-w-7xl mx-auto bg-black/30 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-8 md:p-12 shadow-[0_0_50px_rgba(0,234,255,0.15)]">
  
        {/* Intro Section */}
        <section className="flex flex-col lg:flex-row gap-16 mb-24 items-center">
          <div className="lg:w-1/2 text-left space-y-6">
            <h2 className="text-3xl md:text-4xl leading-tight font-bold bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent">
              Security made Easy, 
              <span className="block mt-1">Efficient, and Affordable</span>
            </h2>
            <p className="text-lg md:text-xl text-gray-300 leading-relaxed">
              Explore our advanced technology to detect and prevent deepfakes in digital media.
            </p>
            <button className="group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-6 rounded-lg border border-cyan-500/30 transition-all duration-300">
              Learn More
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <div className="lg:w-1/2 flex justify-center lg:justify-end">
            <img 
              src={featureImage} 
              alt="Features" 
              className="max-w-full w-full md:max-w-md rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.6)] object-cover transition-all duration-500 hover:shadow-[0_8px_30px_rgba(0,234,255,0.3)]"
            />
          </div>
        </section>

        {/* Our Features Section */}
        <section className="text-center mb-20">
          <div className="inline-block relative">
            <h2 className="text-3xl md:text-4xl font-bold">Our Features</h2>
            <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
          </div>
        </section>

        {/* Features Cards Section */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {/* Deepfake Video */}
          <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
            <div className="p-8 flex-grow flex flex-col items-center">
              <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                <Video className="w-7 h-7 text-cyan-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Deepfake Video</h3>
              <p className="text-gray-300 text-center leading-relaxed">
                Our deepfake video detection uses advanced computer vision to identify manipulated videos with high precision.
              </p>
            </div>
            <div className="bg-black/40 p-5 border-t border-gray-700/50 group-hover:border-cyan-500/30 transition-colors">
              <div className="flex items-center justify-center">
                <Player
                  autoplay
                  loop
                  src={lottieDataVideo}
                  style={{ height: "60px", width: "60px" }}
                  className="opacity-70 group-hover:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>

          {/* Deepfake Audio */}
          <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
            <div className="p-8 flex-grow flex flex-col items-center">
              <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                <Mic className="w-7 h-7 text-cyan-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Deepfake Audio</h3>
              <p className="text-gray-300 text-center leading-relaxed">
                We detect AI-generated speech by analyzing vocal tone and cadence to ensure audio authenticity.
              </p>
            </div>
            <div className="bg-black/40 p-5 border-t border-gray-700/50 group-hover:border-cyan-500/30 transition-colors">
              <div className="flex items-center justify-center">
                <Player
                  autoplay
                  loop
                  src={lottieDataAudio}
                  style={{ height: "60px", width: "60px" }}
                  className="opacity-70 group-hover:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>

          {/* Deepfake Image */}
          <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
            <div className="p-8 flex-grow flex flex-col items-center">
              <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                <Image className="w-7 h-7 text-cyan-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Deepfake Image</h3>
              <p className="text-gray-300 text-center leading-relaxed">
                We detect altered images using neural networks to analyze pixel-level inconsistencies and metadata.
              </p>
            </div>
            <div className="bg-black/40 p-5 border-t border-gray-700/50 group-hover:border-cyan-500/30 transition-colors">
              <div className="flex items-center justify-center">
                <Player
                  autoplay
                  loop
                  src={lottieDataImage}
                  style={{ height: "60px", width: "60px" }}
                  className="opacity-70 group-hover:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>

          {/* Deepfake Chatbot */}
          <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
            <div className="p-8 flex-grow flex flex-col items-center">
              <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                <Bot className="w-7 h-7 text-cyan-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Deepfake Chatbot</h3>
              <p className="text-gray-300 text-center leading-relaxed">
                Identify synthetic chatbot conversations and detect AI-generated text with our advanced language analysis.
              </p>
            </div>
            <div className="bg-black/40 p-5 border-t border-gray-700/50 group-hover:border-cyan-500/30 transition-colors">
              <div className="flex items-center justify-center">
                <Player
                  autoplay
                  loop
                  src={lottieDataChatbot}
                  style={{ height: "60px", width: "60px" }}
                  className="opacity-70 group-hover:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default FeaturesPage;