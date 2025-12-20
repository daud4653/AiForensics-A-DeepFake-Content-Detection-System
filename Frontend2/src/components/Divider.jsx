import React from "react";

const Divider = () => {
  return (
    <div className="flex items-center justify-center my-6 w-full">
      <div className="flex-1 h-px bg-cyan-400"></div>
      <span className="mx-3 text-cyan-400 font-bold text-base">OR</span>
      <div className="flex-1 h-px bg-cyan-400"></div>
    </div>
  );
};

export default Divider;