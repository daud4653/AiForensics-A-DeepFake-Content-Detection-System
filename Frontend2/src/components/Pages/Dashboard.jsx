import React from "react";
import VideoBackground from "../VideoBackground";
import UserProfile from "../UserProfile";
import Sidebar from "../Sidebar";
import { Outlet } from "react-router-dom";

const Dashboard = () => {
  return (
    <>
      <VideoBackground />
      <UserProfile />
      <Sidebar />
      
      <main className="ml-60 mt-5 p-5 flex flex-wrap justify-center">
        <Outlet /> 
      </main>
    </>
  );
};

export default Dashboard;