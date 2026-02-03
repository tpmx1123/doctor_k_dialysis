import React from 'react';

const TestDetails = ({ test, onClose, onBookNow }) => {
  if (!test) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header Banner */}
        {test.includes && (
          <div className={`bg-gradient-to-r ${
            test.category === 'before' 
              ? 'from-blue-600 to-blue-700' 
              : 'from-green-600 to-green-700'
          } text-white px-6 py-3 rounded-t-2xl`}>
            <p className="text-white font-medium">{test.includes}</p>
          </div>
        )}
        
        {/* Header */}
        <div className={`bg-gradient-to-br ${
          test.category === 'before' 
            ? 'from-blue-600 to-blue-700' 
            : test.category === 'after'
            ? 'from-green-600 to-green-700'
            : 'from-blue-600 to-red-600'
        } text-white p-6 ${test.includes ? '' : 'rounded-t-2xl'}`}>
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold mb-2">{test.name}</h2>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-8">
          {/* Pricing */}
          <div className="bg-white rounded-xl p-6 mb-6 border border-gray-200">
            <div className="flex items-baseline gap-6">
              <div>
                <p className="text-gray-500 text-sm mb-1">Original Price</p>
                <p className="text-2xl text-gray-400 line-through">₹{test.originalPrice}</p>
              </div>
              <div>
                <p className="text-gray-500 text-sm mb-1">Discounted Price</p>
                <p className="text-4xl font-bold text-blue-600">₹{test.discountedPrice}</p>
              </div>
              <div className="ml-auto">
                <span className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold text-lg">
                  {test.discount}% Off
                </span>
              </div>
            </div>
          </div>

          {/* Test Information */}
          <div className="space-y-6 mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Test Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-semibold text-gray-700">Parameters</p>
                    <p className="text-gray-600">{test.parameters} parameter{test.parameters > 1 ? 's' : ''} included</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                  <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-semibold text-gray-700">Report Time</p>
                    <p className="text-gray-600">{test.reportTime}</p>
                  </div>
                </div>
              </div>
            </div>

            {test.description && (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">Description</h3>
                <p className="text-gray-700 leading-relaxed">{test.description}</p>
              </div>
            )}

            {test.testList && test.testList.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">Tests Included</h3>
                <ul className="space-y-2">
                  {test.testList.map((item, index) => (
                    <li key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-gray-700">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t">
            <button
              onClick={onClose}
              className="flex-1 border-2 border-gray-300 text-gray-700 font-semibold py-3 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
            <button 
              onClick={() => onBookNow && onBookNow(test)}
              className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold py-3 rounded-lg hover:from-red-600 hover:to-red-700 transition-all shadow-lg"
            >
              Book Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestDetails;

