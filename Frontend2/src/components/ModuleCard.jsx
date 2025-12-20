import React from "react";
import "../assets/dashboard.css";


const ModuleCard = ({ id, title, description, onClick }) => (
  <section id={id} className="module-card">
    <h2>{title}</h2>
    <p>{description}</p>
    <button onClick={onClick}>Analyze</button>
  </section>
);

export default ModuleCard;
