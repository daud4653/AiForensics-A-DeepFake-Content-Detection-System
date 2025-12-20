import React from "react";
import faceVideo from "../assets/face.mp4";

const VideoBackground = () => {
  return (
    <div className="fixed top-0 left-0 w-full h-full z-[-1] overflow-hidden">
      <video 
        className="w-full h-full object-cover absolute top-0 left-0 filter brightness-80 contrast-110" 
        autoPlay 
        muted 
        loop 
        playsInline
      >
        <source src={faceVideo} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
};

export default VideoBackground;