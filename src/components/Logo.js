import React from 'react';

const Logo = ({ className = "w-12 h-12" }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg" 
        className="w-full h-full drop-shadow-[0_0_15px_rgba(0,88,188,0.3)]"
      >
        {/* Futuristic Hexagon Frame */}
        <path 
          d="M50 5L89 27.5V72.5L50 95L11 72.5V27.5L50 5Z" 
          fill="url(#logo-gradient)" 
          stroke="white" 
          strokeWidth="1.5"
          strokeOpacity="0.2"
        />
        <path 
          d="M50 12L82 30.5V69.5L50 88L18 69.5V30.5L50 12Z" 
          stroke="white" 
          strokeWidth="0.5"
          strokeOpacity="0.3"
        />

        {/* The Lamp + Pen Nib Hybrid Silhouette */}
        <g filter="url(#glow)">
          {/* Main Body (Lamp) */}
          <path 
            d="M35 60C35 45 45 40 50 40C55 40 65 45 65 60C65 72 55 75 50 75C45 75 35 72 35 60Z" 
            fill="white" 
            fillOpacity="0.9"
          />
          {/* Lamp Spout / Pen Nib Tip */}
          <path 
            d="M50 40L42 25H58L50 40Z" 
            fill="white" 
          />
          <path 
            d="M50 15L48 25H52L50 15Z" 
            fill="white" 
          />
          {/* Lamp Handle */}
          <path 
            d="M65 60C72 60 75 55 75 50C75 45 70 42 65 45" 
            stroke="white" 
            strokeWidth="3" 
            strokeLinecap="round"
          />
        </g>

        {/* Central Magical Glow Core */}
        <circle cx="50" cy="55" r="8" fill="#c1e8ff" />
        <circle cx="50" cy="55" r="4" fill="white" className="animate-pulse" />

        <defs>
          <linearGradient id="logo-gradient" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0058bc" />
            <stop offset="1" stopColor="#0070eb" />
          </linearGradient>
          <filter id="glow" x="0" y="0" width="100" height="100" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
      </svg>
    </div>
  );
};

export default Logo;
