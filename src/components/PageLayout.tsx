import React, { useState } from 'react';

interface PageLayoutProps {
  children: React.ReactNode;
}

export default function PageLayout({ children }: PageLayoutProps) {
  const [particles] = useState(() =>
    Array.from({ length: 24 }).map((_, idx) => ({
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 2.5 + 1.5,
      duration: Math.random() * 10 + 14,
      delay: Math.random() * 5,
      color: idx % 2 === 0 ? '#FF5E00' : '#00B2FF',
    }))
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0a0a0a]">
      {/* Electric Xtra Animated Background Layers */}
      <div className="grid-bg" />
      <div className="gradient-overlay" />
      <div className="scanlines" />
      <div className="shapes-container">
        <div className="shape shape-circle" />
        <div className="shape shape-triangle" />
        <div className="shape shape-square" />
      </div>

      {/* Live Background Particles */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-[1]">
        {particles.map((p, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              borderRadius: '50%',
              boxShadow: `0 0 10px ${p.color}, 0 0 20px ${p.color}`,
              opacity: 0.65,
              animation: `electricLayoutFloat ${p.duration}s linear infinite`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes electricLayoutFloat {
          0% { transform: translateY(0px) translateX(0px); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.85; }
          100% { transform: translateY(-100vh) translateX(40px); opacity: 0; }
        }
      `}</style>

      {/* Page Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}