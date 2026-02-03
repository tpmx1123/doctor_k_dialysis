import React, { useState, useMemo, useRef } from 'react';
import TestDetails from './TestDetails';
import BookingForm from './BookingForm';
import { beforeDialysisTests, afterDialysisTests, createPackages } from '../data/testData';

const Tests = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTest, setSelectedTest] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingTest, setBookingTest] = useState(null);
  const beforeScrollRef = useRef(null);
  const afterScrollRef = useRef(null);

  // Create packages
  const { beforePackage, afterPackage } = useMemo(() => {
    return createPackages(beforeDialysisTests, afterDialysisTests);
  }, []);

  // Filter tests based on search query
  const filteredBeforeTests = useMemo(() => {
    if (!searchQuery.trim()) return [beforePackage, ...beforeDialysisTests];
    const query = searchQuery.toLowerCase().trim();
    const allBeforeTests = [beforePackage, ...beforeDialysisTests];
    const filtered = allBeforeTests.filter(test =>
      test.name.toLowerCase().includes(query) ||
      test.description?.toLowerCase().includes(query) ||
      (test.testList && test.testList.some(item => item.toLowerCase().includes(query)))
    );
    return filtered;
  }, [searchQuery, beforePackage, beforeDialysisTests]);

  const filteredAfterTests = useMemo(() => {
    if (!searchQuery.trim()) return [afterPackage, ...afterDialysisTests];
    const query = searchQuery.toLowerCase().trim();
    const allAfterTests = [afterPackage, ...afterDialysisTests];
    const filtered = allAfterTests.filter(test =>
      test.name.toLowerCase().includes(query) ||
      test.description?.toLowerCase().includes(query) ||
      (test.testList && test.testList.some(item => item.toLowerCase().includes(query)))
    );
    return filtered;
  }, [searchQuery, afterPackage, afterDialysisTests]);

  const handleSearch = (e) => {
    if (e.key === 'Enter' || e.type === 'click') {
      // Search is already handled by filtered tests
      e.preventDefault();
    }
  };

  const handleViewDetails = (test) => {
    setSelectedTest(test);
  };

  const scrollLeft = (ref) => {
    if (ref.current) {
      ref.current.scrollBy({ left: -340, behavior: 'smooth' });
    }
  };

  const scrollRight = (ref) => {
    if (ref.current) {
      ref.current.scrollBy({ left: 340, behavior: 'smooth' });
    }
  };

  const TestCard = ({ test }) => (
    <div className="flex-shrink-0 w-80 bg-white rounded-xl shadow-2xl overflow-hidden hover:shadow-3xl transition-all transform hover:scale-105 border-2 border-white/20 my-4">
      {/* Header */}
      <div className={`bg-gradient-to-br ${
        test.category === 'before' 
          ? 'from-orange-500 to-orange-600' 
          : 'from-green-600 to-green-700'
      } text-white p-6 relative`}>
        <span className={`absolute top-3 right-3 ${
          test.category === 'before' ? 'bg-orange-800' : 'bg-green-800'
        } text-white text-xs font-semibold px-3 py-1 rounded-full shadow-lg`}>
          {test.id === 'before-package' || test.id === 'after-package' ? 'Package' : 'Test'}
        </span>
        <h3 className="text-xl font-bold pr-24 mt-2 leading-tight">{test.name}</h3>
        <div className="mt-4">
          <p className="text-sm text-white/70 line-through">₹{test.originalPrice}</p>
          <p className="text-3xl font-bold mt-1">₹{test.discountedPrice}</p>
        </div>
        <div className="mt-3">
          <span className="bg-red-500 text-white text-sm font-semibold px-3 py-1 rounded shadow-md">
            {test.discount}% Off
          </span>
        </div>
        {test.includes && (
          <p className="mt-3 text-sm text-white/90 font-medium">{test.includes}</p>
        )}
      </div>

      {/* Body */}
      <div className="p-6 bg-white">
        <div className="space-y-4 mb-6">
          <div className="flex items-center gap-3 text-gray-700">
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
              <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium">{test.parameters} parameter{test.parameters > 1 ? 's' : ''} included</span>
          </div>
          <div className="flex items-center gap-3 text-gray-700">
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium">{test.reportTime}</span>
          </div>
          {test.description && (
            <p className="text-sm text-gray-600 italic mt-2 line-clamp-2">{test.description}</p>
          )}
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => handleViewDetails(test)}
            className="flex-1 border-2 border-blue-600 text-blue-600 font-semibold py-2 rounded-lg hover:bg-blue-50 transition-colors"
          >
            View Details
          </button>
          <button 
            onClick={() => {
              setBookingTest(test);
              setIsBookingOpen(true);
            }}
            className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold py-2 rounded-lg hover:from-red-600 hover:to-red-700 transition-all shadow-md"
          >
            Book Now
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <section id="tests" className="relative py-20 min-h-screen">
        {/* Hero-style Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-500 to-blue-400 opacity-95"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-blue-900/20 to-transparent"></div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Search Section */}
          <div className="relative mb-12">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 md:p-8 border border-white/20">
              <div className="bg-white rounded-xl shadow-2xl p-4 md:p-6 flex flex-col md:flex-row gap-4 items-center">
                {/* Search Bar */}
                <div className="flex-1 w-full md:w-auto relative">
                  <input
                    type="text"
                    placeholder="Search for tests or checkups"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleSearch}
                    className="w-full px-4 py-3 pr-12 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none text-gray-700 placeholder-gray-400 transition-colors"
                  />
                  <svg
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>

                {/* Checkups Button - Acts as Enter/Submit */}
                <button
                  onClick={handleSearch}
                  className="px-6 py-3 rounded-lg font-semibold transition-all flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg hover:from-green-600 hover:to-green-700"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                  Checkups
                </button>
              </div>

              {/* Promotional Banner */}
              <div className="mt-4 bg-gray-800/90 backdrop-blur-sm text-white px-6 py-3 rounded-lg text-center border border-white/10">
                <span className="text-sm md:text-base">
                  Get <span className="text-orange-400 font-bold">10% OFF*</span> on orders above ₹500 | Use: <span className="font-semibold">DOCTOR10</span>
                </span>
              </div>
            </div>
          </div>

          {/* Before Dialysis Section */}
          <div className="mb-16 relative">
            <div className="mb-6">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-3 drop-shadow-lg">
                Tests Before Dialysis
              </h2>
              <div className="h-1 w-32 bg-red-500 rounded shadow-lg"></div>
            </div>

            {filteredBeforeTests.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-12 text-center border border-white/20">
                <p className="text-white text-xl">No tests found matching your search.</p>
              </div>
            ) : (
              <div className="relative">
                {/* Left Arrow Button */}
                <button
                  onClick={() => scrollLeft(beforeScrollRef)}
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-all hover:scale-110"
                  aria-label="Scroll left"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {/* Scrollable Container */}
                <div 
                  ref={beforeScrollRef}
                  className="overflow-x-auto pb-4 scrollbar-hide"
                >
                  <div className="flex gap-6 min-w-max">
                    {filteredBeforeTests.map((test) => (
                      <TestCard key={test.id} test={test} />
                    ))}
                  </div>
                </div>

                {/* Right Arrow Button */}
                <button
                  onClick={() => scrollRight(beforeScrollRef)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-all hover:scale-110"
                  aria-label="Scroll right"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {/* After Dialysis Section */}
          <div className="mb-16 relative">
            <div className="mb-6">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-3 drop-shadow-lg">
                Tests After Dialysis
              </h2>
              <div className="h-1 w-32 bg-red-500 rounded shadow-lg"></div>
            </div>

            {filteredAfterTests.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-12 text-center border border-white/20">
                <p className="text-white text-xl">No tests found matching your search.</p>
              </div>
            ) : (
              <div className="relative">
                {/* Left Arrow Button */}
                <button
                  onClick={() => scrollLeft(afterScrollRef)}
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-all hover:scale-110"
                  aria-label="Scroll left"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {/* Scrollable Container */}
                <div 
                  ref={afterScrollRef}
                  className="overflow-x-auto pb-4 scrollbar-hide"
                >
                  <div className="flex gap-6 min-w-max">
                    {filteredAfterTests.map((test) => (
                      <TestCard key={test.id} test={test} />
                    ))}
                  </div>
                </div>

                {/* Right Arrow Button */}
                <button
                  onClick={() => scrollRight(afterScrollRef)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-all hover:scale-110"
                  aria-label="Scroll right"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Test Details Modal */}
      {selectedTest && (
        <TestDetails 
          test={selectedTest} 
          onClose={() => setSelectedTest(null)}
          onBookNow={(test) => {
            setSelectedTest(null);
            setBookingTest(test);
            setIsBookingOpen(true);
          }}
        />
      )}

      {/* Booking Form Modal */}
      <BookingForm
        isOpen={isBookingOpen}
        onClose={() => {
          setIsBookingOpen(false);
          setBookingTest(null);
        }}
        selectedTest={bookingTest}
        allTests={[...beforeDialysisTests, ...afterDialysisTests, beforePackage, afterPackage]}
      />
    </>
  );
};

export default Tests;
