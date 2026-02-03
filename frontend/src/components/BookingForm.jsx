import React, { useState, useEffect, useRef } from 'react';

const BookingForm = ({ isOpen, onClose, selectedTest = null, allTests = [] }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    date: '',
    time: '',
    message: '',
    selectedTests: []
  });

  const [errors, setErrors] = useState({});
  const selectedTestRef = useRef(null);

  // Update selectedTests when selectedTest prop changes
  useEffect(() => {
    if (isOpen) {
      if (selectedTest) {
        setFormData(prev => ({
          ...prev,
          selectedTests: [selectedTest.id]
        }));
        // Scroll to selected test after a short delay to ensure DOM is updated
        setTimeout(() => {
          if (selectedTestRef.current) {
            selectedTestRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 100);
      } else {
        setFormData(prev => ({
          ...prev,
          selectedTests: []
        }));
      }
    }
  }, [selectedTest, isOpen]);

  if (!isOpen) return null;

  // Combine all tests for selection (include packages and individual tests)
  const availableTests = allTests.length > 0 ? allTests : [];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleTestToggle = (testId) => {
    setFormData(prev => ({
      ...prev,
      selectedTests: prev.selectedTests.includes(testId)
        ? prev.selectedTests.filter(id => id !== testId)
        : [...prev.selectedTests, testId]
    }));
  };

  const calculateTotal = () => {
    return formData.selectedTests.reduce((total, testId) => {
      const test = availableTests.find(t => t.id === testId) || 
                   allTests.find(t => t.id === testId);
      return total + (test ? test.discountedPrice : 0);
    }, 0);
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^[0-9]{10}$/.test(formData.phone.replace(/\D/g, ''))) {
      newErrors.phone = 'Invalid phone number';
    }
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.pincode.trim()) {
      newErrors.pincode = 'Pincode is required';
    } else if (!/^[0-9]{6}$/.test(formData.pincode)) {
      newErrors.pincode = 'Invalid pincode';
    }
    if (!formData.date) newErrors.date = 'Date is required';
    if (!formData.time) newErrors.time = 'Time is required';
    // Test selection is now optional, so we don't validate it

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      // Here you would typically send the data to your backend
      console.log('Form submitted:', formData);
      alert('Booking confirmed! We will contact you soon.');
      onClose();
      // Reset form
      setFormData({
        name: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        pincode: '',
        date: '',
        time: '',
        message: '',
        selectedTests: []
      });
      setErrors({});
    }
  };

  const totalAmount = calculateTotal();
  const discount = totalAmount > 500 ? Math.round(totalAmount * 0.1) : 0;
  const finalAmount = totalAmount - discount;

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[10000] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto my-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white p-6 rounded-t-2xl">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold mb-2">Book Your Test</h2>
              <p className="text-blue-100">Fill in your details to complete the booking</p>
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

        <form onSubmit={handleSubmit} className="p-6 md:p-8">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Left Column - Form Fields */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Personal Information</h3>
              
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border-2 ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  } focus:border-blue-500 focus:outline-none transition-colors`}
                  placeholder="Enter your full name"
                />
                {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border-2 ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  } focus:border-blue-500 focus:outline-none transition-colors`}
                  placeholder="your.email@example.com"
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border-2 ${
                    errors.phone ? 'border-red-500' : 'border-gray-300'
                  } focus:border-blue-500 focus:outline-none transition-colors`}
                  placeholder="10-digit mobile number"
                  maxLength="10"
                />
                {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
              </div>

              {/* Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows="3"
                  className={`w-full px-4 py-3 rounded-lg border-2 ${
                    errors.address ? 'border-red-500' : 'border-gray-300'
                  } focus:border-blue-500 focus:outline-none transition-colors resize-none`}
                  placeholder="Enter your complete address"
                />
                {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
              </div>

              {/* City and Pincode */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 rounded-lg border-2 ${
                      errors.city ? 'border-red-500' : 'border-gray-300'
                    } focus:border-blue-500 focus:outline-none transition-colors`}
                    placeholder="City"
                  />
                  {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Pincode <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 rounded-lg border-2 ${
                      errors.pincode ? 'border-red-500' : 'border-gray-300'
                    } focus:border-blue-500 focus:outline-none transition-colors`}
                    placeholder="6-digit pincode"
                    maxLength="6"
                  />
                  {errors.pincode && <p className="text-red-500 text-sm mt-1">{errors.pincode}</p>}
                </div>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Preferred Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    min={new Date().toISOString().split('T')[0]}
                    className={`w-full px-4 py-3 rounded-lg border-2 ${
                      errors.date ? 'border-red-500' : 'border-gray-300'
                    } focus:border-blue-500 focus:outline-none transition-colors`}
                  />
                  {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Preferred Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 rounded-lg border-2 ${
                      errors.time ? 'border-red-500' : 'border-gray-300'
                    } focus:border-blue-500 focus:outline-none transition-colors`}
                  />
                  {errors.time && <p className="text-red-500 text-sm mt-1">{errors.time}</p>}
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Additional Message (Optional)
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  rows="4"
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-blue-500 focus:outline-none transition-colors resize-none"
                  placeholder="Any additional information or special requests..."
                />
              </div>
            </div>

            {/* Right Column - Test Selection & Summary */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Select Tests <span className="text-sm font-normal text-gray-500">(Optional)</span></h3>
              
              {/* Test Selection */}
              <div className="max-h-[400px] overflow-y-auto space-y-3 pr-2">
                {availableTests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p className="mb-2">No tests available.</p>
                    <p className="text-sm">Please scroll down to select tests from the tests section.</p>
                  </div>
                ) : (
                  availableTests.map((test) => {
                    const isSelected = formData.selectedTests.includes(test.id);
                    return (
                    <div
                      key={test.id}
                      ref={isSelected && selectedTest && selectedTest.id === test.id ? selectedTestRef : null}
                      onClick={() => handleTestToggle(test.id)}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 shadow-md'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleTestToggle(test.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                            />
                            <h4 className={`font-semibold ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>{test.name}</h4>
                            {isSelected && (
                              <span className="ml-2 text-xs bg-blue-500 text-white px-2 py-1 rounded-full">Selected</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{test.description}</p>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>{test.parameters} parameter{test.parameters > 1 ? 's' : ''}</span>
                            <span>•</span>
                            <span>{test.reportTime}</span>
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-sm text-gray-400 line-through">₹{test.originalPrice}</p>
                          <p className="text-lg font-bold text-blue-600">₹{test.discountedPrice}</p>
                          <span className="text-xs text-red-500 font-semibold">{test.discount}% Off</span>
                        </div>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>

              {/* Price Summary */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200">
                <h4 className="text-xl font-bold text-gray-800 mb-4">Price Summary</h4>
                <div className="space-y-3">
                  {formData.selectedTests.length > 0 ? (
                    <>
                      <div className="flex justify-between text-gray-700">
                        <span>Subtotal ({formData.selectedTests.length} test{formData.selectedTests.length !== 1 ? 's' : ''})</span>
                        <span className="font-semibold">₹{totalAmount}</span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Discount (10% OFF on orders above ₹500)</span>
                          <span className="font-semibold">-₹{discount}</span>
                        </div>
                      )}
                      <div className="border-t-2 border-blue-300 pt-3 mt-3">
                        <div className="flex justify-between text-xl font-bold text-gray-800">
                          <span>Total Amount</span>
                          <span className="text-blue-600">₹{finalAmount}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-gray-600 mb-2">No tests selected</p>
                      <div className="flex justify-between text-xl font-bold text-gray-800 pt-3 border-t-2 border-blue-300">
                        <span>Total Amount</span>
                        <span className="text-blue-600">₹0</span>
                      </div>
                      <p className="text-sm text-gray-500 mt-2">Select tests above to see pricing</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="mt-8 flex gap-4 pt-6 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border-2 border-gray-300 text-gray-700 font-semibold py-3 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold py-3 rounded-lg hover:from-red-600 hover:to-red-700 transition-all shadow-lg"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingForm;

