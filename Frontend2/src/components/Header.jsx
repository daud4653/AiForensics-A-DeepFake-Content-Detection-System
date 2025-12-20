import React, { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Home, Info, Layers, FileText, HelpCircle, LogIn, Menu, X } from "lucide-react";
import logo from "../assets/logo.png";

const Header = () => {
  const [visible, setVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setVisible(false); // scrolling down
      } else {
        setVisible(true); // scrolling up
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  const navItems = [
    { path: "/", icon: <Home size={18} />, label: "Home" },
    { path: "/about", icon: <Info size={18} />, label: "About" },
    { path: "/features", icon: <Layers size={18} />, label: "Features" },
    { path: "/blog", icon: <FileText size={18} />, label: "Blog" },
    { path: "/support", icon: <HelpCircle size={18} />, label: "Support" }
  ];

  return (
    <header 
      className={`
        fixed top-0 left-0 w-full 
        bg-black/60
        backdrop-filter backdrop-blur-sm 
        flex justify-between items-center 
        px-6 py-4 md:px-12 
        z-50 transition-all duration-300
        h-16 font-['Orbitron']
        border-b border-cyan-500/20
        ${visible ? 'translate-y-0' : '-translate-y-full'}
      `}
    >
      <div className="flex items-center">
        <img src={logo} alt="AiForensics Logo" className="h-12 mr-3" />
      </div>

      {/* Mobile menu button */}
      <button 
        className="md:hidden text-white hover:text-cyan-400 transition-colors"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      >
        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Desktop Navigation */}
      <nav className="hidden md:flex items-center gap-8">
        {navItems.map(item => (
          <NavLink 
            key={item.path}
            to={item.path} 
            className={({ isActive }) => 
              `text-white hover:text-cyan-400 transition-all flex items-center gap-2 relative group
              ${isActive ? 'text-cyan-300' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <span className="text-cyan-400">{item.icon}</span>
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute -bottom-2 left-0 w-full h-0.5 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></span>
                )}
              </>
            )}
          </NavLink>
        ))}

        <NavLink to="/signin">
          <button className="bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 px-5 py-2 rounded-lg font-medium transition-colors border border-cyan-500/30 flex items-center gap-2 ml-4">
            <LogIn size={18} />
            <span>Sign In</span>
          </button>
        </NavLink>
      </nav>

      {/* Mobile Navigation */}
      <div 
        className={`
          fixed inset-0 bg-black/95 backdrop-blur-lg z-40 md:hidden
          flex flex-col justify-center items-center
          transition-all duration-300 
          ${mobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}
          pt-16
        `}
      >
        <nav className="flex flex-col items-center gap-8 w-full px-8">
          {navItems.map(item => (
            <NavLink 
              key={item.path}
              to={item.path} 
              className={({ isActive }) => 
                `text-white hover:text-cyan-400 transition-all flex items-center gap-3 py-3 w-full justify-center
                ${isActive ? 'bg-cyan-900/30 text-cyan-300 border border-cyan-500/30 rounded-lg' : ''}`
              }
            >
              <span className="text-cyan-400">{item.icon}</span>
              <span className="text-lg">{item.label}</span>
            </NavLink>
          ))}

          <NavLink to="/signin" className="w-full mt-4">
            <button className="bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 py-3 rounded-lg font-medium transition-colors border border-cyan-500/30 flex items-center justify-center gap-2 w-full">
              <LogIn size={18} />
              <span>Sign In</span>
            </button>
          </NavLink>
        </nav>
      </div>
    </header>
  );
};

export default Header;