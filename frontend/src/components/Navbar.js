import React from 'react';

const Navbar = ({ onBookClick }) => {
  return (
    <nav className="fixed top-0 left-0 w-full bg-white shadow-md z-[1000] py-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
        {/* Logo */}
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 8L20 32" stroke="#FF6B9D" strokeWidth="3" strokeLinecap="round"/>
              <path d="M12 16L20 8L28 16" stroke="#FF6B9D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M8 20C8 20 10 22 12 20C14 18 16 20 20 20C24 20 26 18 28 20C30 22 32 20 32 20" stroke="#FF6B9D" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-black m-0 leading-tight">DOCTOR K</h2>
            <p className="text-xs text-gray-700 m-0 font-normal">Your Health Is Our Priority</p>
          </div>
        </div>
        
        {/* CTA Button */}
        <button 
          onClick={onBookClick}
          className="bg-red-500 hover:bg-red-600 text-white border-none px-3 py-2 sm:px-4 sm:py-2 lg:px-6 lg:py-3 rounded-md font-semibold text-xs sm:text-sm lg:text-base cursor-pointer flex items-center gap-1 sm:gap-2 transition-all duration-300 hover:-translate-y-0.5 group"
        >
          <span className="hidden sm:inline">Book An Appointment</span>
          <span className="sm:hidden">Book</span>
          <svg 
            width="16" 
            height="16" 
            viewBox="0 0 20 20" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            className="transition-transform duration-300 group-hover:translate-x-1 sm:w-5 sm:h-5"
          >
            <path d="M7.5 15L12.5 10L7.5 5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
