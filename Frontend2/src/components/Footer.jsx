import React, { useEffect, useState } from "react";
import "../assets/dashboard.css";

const Footer = () => {
  const [showFooter, setShowFooter] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setShowFooter(false); // hide on scroll down
      } else {
        setShowFooter(true); // show on scroll up
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  return (
    <footer className={`footer ${showFooter ? "" : "hide-footer"}`}>
      <p>&copy; 2025 AiForensics. All Rights Reserved.</p>
    </footer>
  );
};

export default Footer;
