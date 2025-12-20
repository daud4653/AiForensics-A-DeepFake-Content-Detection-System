import React from "react";
import missionVideo from "../../assets/mission.mp4";
import storyVideo from "../../assets/story.mp4";
import modelImage from "../../assets/robot.png";
import { ChevronRight, Info, Sun, Lock, Zap } from "lucide-react";

const AboutPage = () => {
  return (
    <div className="text-white font-['Orbitron'] min-h-screen w-full pb-16 px-6 md:px-12">
      <div className="max-w-7xl mx-auto bg-black/30 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-8 md:p-12 shadow-[0_0_50px_rgba(0,234,255,0.15)]">
        {/* Page Header */}
        <section className="text-center mb-20">
          <div className="inline-block relative">
            <h2 className="text-3xl md:text-4xl font-bold">About Us</h2>
            <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
          </div>
          <p className="text-lg md:text-xl text-gray-300 mt-8 leading-relaxed">
            Discover the story, mission, and values behind our work
          </p>
        </section>

        {/* MISSION SECTION */}
        <section className="mb-24">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="w-full lg:w-1/2 aspect-video overflow-hidden rounded-xl border border-gray-700/50 relative group">
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent z-10"></div>
              <video 
                autoPlay 
                loop 
                muted 
                playsInline 
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                src={missionVideo} 
              />
              <div className="absolute bottom-0 left-0 p-6 z-20">
                <div className="bg-cyan-500/10 py-1 px-3 rounded-full text-xs font-medium border border-cyan-500/30 text-cyan-300 inline-block">
                  Our Purpose
                </div>
              </div>
            </div>
            <div className="w-full lg:w-1/2">
              <h2 className="text-3xl md:text-4xl leading-tight font-bold bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent mb-6">
                Our Mission
              </h2>
              <p className="text-lg text-gray-300 leading-relaxed mb-8">
                At AiForensics, our mission is to bring trust back to digital media. We create AI-powered tools that help detect deepfake content in real-time, empowering people to verify authenticity with ease.
              </p>
              <button className="group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-6 rounded-lg border border-cyan-500/30 transition-all duration-300">
                Learn More
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* FOUNDING STORY SECTION */}
        <section className="mb-24">
          <div className="flex flex-col lg:flex-row-reverse items-center gap-12">
            <div className="w-full lg:w-1/2 aspect-video overflow-hidden rounded-xl border border-gray-700/50 relative group">
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent z-10"></div>
              <video 
                autoPlay 
                loop 
                muted 
                playsInline 
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                src={storyVideo} 
              />
              <div className="absolute bottom-0 left-0 p-6 z-20">
                <div className="bg-cyan-500/10 py-1 px-3 rounded-full text-xs font-medium border border-cyan-500/30 text-cyan-300 inline-block">
                  Our Journey
                </div>
              </div>
            </div>
            <div className="w-full lg:w-1/2">
              <h2 className="text-3xl md:text-4xl leading-tight font-bold bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent mb-6">
                Founding Story
              </h2>
              <p className="text-lg text-gray-300 leading-relaxed mb-8">
                Born from the growing threat of misinformation, AiForensics began as a research initiative to counter deepfakes using deep learning. Today, we're building tools that empower newsrooms, investigators, and the public to uncover the truth.
              </p>
              <button className="group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-6 rounded-lg border border-cyan-500/30 transition-all duration-300">
                Our History
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* MODEL INTRO SECTION */}
        <section className="mb-24">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="w-full lg:w-1/2 aspect-video overflow-hidden rounded-xl border border-gray-700/50 relative group bg-gradient-to-br from-gray-800/50 to-gray-900/50 flex items-center justify-center p-8">
              <img 
                src={modelImage} 
                alt="Our Model" 
                className="max-w-full max-h-full object-contain transition-all duration-500 group-hover:scale-105 drop-shadow-[0_0_15px_rgba(0,234,255,0.3)]"
              />
            </div>
            <div className="w-full lg:w-1/2">
              <h2 className="text-3xl md:text-4xl leading-tight font-bold bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent mb-6">
                Introducing Our Model
              </h2>
              <p className="text-lg text-gray-300 leading-relaxed mb-4">
                At the core of AiForensics lies a powerful deep learning model designed to detect manipulated media, particularly deepfakes. Our model leverages advanced computer vision and neural networks to analyze digital content for signs of tampering, enabling us to identify subtle inconsistencies that might otherwise go unnoticed. 
              </p>
              <p className="text-lg text-gray-300 leading-relaxed mb-8">
                Trained on a vast dataset of genuine and altered media, our model is continuously refined to keep up with evolving manipulation techniques. Whether it's videos, images, or audio, our technology ensures that content authenticity is verified with the highest level of precision.
              </p>
              <button className="group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-6 rounded-lg border border-cyan-500/30 transition-all duration-300">
                Technical Details
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* VALUES SECTION */}
        <section>
          <div className="text-center mb-16">
            <div className="inline-block relative">
              <h2 className="text-3xl md:text-4xl font-bold">Our Values</h2>
              <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
            </div>
            <p className="text-lg md:text-xl text-gray-300 mt-8 leading-relaxed">
              The principles that guide our work and define our culture
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex-grow flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <Info className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Transparency</h3>
                <p className="text-gray-300 text-center leading-relaxed">
                  We believe in being open and transparent with our methods and results.
                </p>
              </div>
            </div>
            
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex-grow flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <Sun className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Innovation</h3>
                <p className="text-gray-300 text-center leading-relaxed">
                  We focus on using cutting-edge technology to solve real-world problems.
                </p>
              </div>
            </div>
            
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex-grow flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <Lock className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Security</h3>
                <p className="text-gray-300 text-center leading-relaxed">
                  We prioritize digital security to protect the authenticity of media.
                </p>
              </div>
            </div>
            
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex-grow flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <Zap className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Empowerment</h3>
                <p className="text-gray-300 text-center leading-relaxed">
                  We empower individuals and organizations to verify media content effortlessly.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AboutPage;