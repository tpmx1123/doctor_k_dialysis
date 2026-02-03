import React from 'react';

const Hero = ({ onBookClick }) => {
  return (
    <section className="relative min-h-screen flex items-center pt-16 sm:pt-20 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-800 via-blue-600 to-blue-400 -z-20"></div>
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-blue-900/30 -z-10"></div>
      
      {/* Medical Pattern */}
      <div 
        className="absolute inset-0 opacity-10 -z-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 20 L30 20 M25 15 L25 25' stroke='white' stroke-width='2'/%3E%3Cpath d='M50 30 L60 30 M55 25 L55 35' stroke='white' stroke-width='1.5'/%3E%3Cpath d='M80 50 L90 50 M85 45 L85 55' stroke='white' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: '200px 200px'
        }}
      ></div>
      
      {/* Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center relative z-10 lg:text-left text-center">
        {/* Content */}
        <div className="text-white z-20">
          <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold leading-tight mb-6 text-white">
            Your Healthy Is<br />
            <span 
              className="inline-block"
              style={{
                WebkitTextStroke: '2px white',
                WebkitTextFillColor: 'transparent',
                color: 'transparent'
              }}
            >
              Our Priority.
            </span>
          </h1>
          <p className="text-base md:text-lg lg:text-xl leading-relaxed mb-10 text-white/95 max-w-xl mx-auto lg:mx-0">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor 
            incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud 
            exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
          </p>
          <button 
            onClick={onBookClick}
            className="bg-red-500 hover:bg-red-600 text-white border-none px-8 py-4 rounded-md font-semibold text-lg cursor-pointer inline-flex items-center gap-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg group"
          >
            Book An Appointment
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 20 20" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="transition-transform duration-300 group-hover:translate-x-1"
            >
              <path d="M7.5 15L12.5 10L7.5 5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        
        {/* Image Section */}
        <div className="relative flex justify-center items-center z-20">
          <div className="relative w-full max-w-[500px] h-[500px] lg:max-w-[500px] lg:h-[500px] md:max-w-[400px] md:h-[400px] sm:max-w-[300px] sm:h-[300px]">
            {/* Center Doctor */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[280px] lg:w-[200px] lg:h-[280px] md:w-[160px] md:h-[220px] sm:w-[120px] sm:h-[160px] rounded-lg overflow-hidden shadow-2xl z-30">
              <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-100 flex items-center justify-center relative">
                <span className="text-[120px] lg:text-[120px] md:text-[100px] sm:text-[80px] absolute">👨‍⚕️</span>
              </div>
            </div>
            
            {/* Left Doctor */}
            <div className="absolute left-[10%] top-[20%] w-[180px] h-[250px] lg:w-[180px] lg:h-[250px] md:w-[140px] md:h-[200px] sm:w-[100px] sm:h-[140px] rounded-lg overflow-hidden shadow-2xl z-20 opacity-90">
              <div className="w-full h-full bg-gradient-to-br from-blue-200 to-blue-100 flex items-center justify-center relative">
                <span className="text-[100px] lg:text-[100px] md:text-[80px] sm:text-[60px] absolute">👩‍⚕️</span>
              </div>
            </div>
            
            {/* Right Doctor */}
            <div className="absolute right-[10%] top-[25%] w-[180px] h-[250px] lg:w-[180px] lg:h-[250px] md:w-[140px] md:h-[200px] sm:w-[100px] sm:h-[140px] rounded-lg overflow-hidden shadow-2xl z-20 opacity-90">
              <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center relative">
                <span className="text-[100px] lg:text-[100px] md:text-[80px] sm:text-[60px] absolute">👩‍⚕️</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Social Sidebar */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 bg-red-500 py-6 px-3 flex-col gap-6 z-[100] rounded-l-xl hidden lg:flex">
        <a href="#twitter" className="text-white transition-all duration-300 flex items-center justify-center hover:scale-125 hover:opacity-80" aria-label="Twitter">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z"/>
          </svg>
        </a>
        <a href="#facebook" className="text-white transition-all duration-300 flex items-center justify-center hover:scale-125 hover:opacity-80" aria-label="Facebook">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/>
          </svg>
        </a>
        <a href="#instagram" className="text-white transition-all duration-300 flex items-center justify-center hover:scale-125 hover:opacity-80" aria-label="Instagram">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
            <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" fill="white"/>
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </a>
        <a href="#youtube" className="text-white transition-all duration-300 flex items-center justify-center hover:scale-125 hover:opacity-80" aria-label="YouTube">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.42a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33A2.78 2.78 0 003.4 19c1.72.42 8.6.42 8.6.42s6.88 0 8.6-.42a2.78 2.78 0 001.94-2 29 29 0 00.46-5.33 29 29 0 00-.46-5.33z"/>
            <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="white"/>
          </svg>
        </a>
      </div>
      
      {/* Dots Pattern */}
      <div 
        className="absolute top-[10%] right-[5%] w-[200px] h-[200px] z-10 opacity-50 hidden lg:block"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(255, 255, 255, 0.3) 2px, transparent 2px)',
          backgroundSize: '20px 20px'
        }}
      ></div>
    </section>
  );
};

export default Hero;
