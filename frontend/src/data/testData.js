// Test data for Before Dialysis
export const beforeDialysisTests = [
  {
    id: 1,
    name: 'Serum Creatinine Test',
    originalPrice: 450,
    discountedPrice: 299,
    discount: 34,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Most important test for kidney assessment. This test measures how well your kidneys are cleaning waste from your blood.',
    category: 'before'
  },
  {
    id: 2,
    name: 'eGFR Calculation',
    originalPrice: 350,
    discountedPrice: 249,
    discount: 29,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Kidney function percentage calculation. Calculated from creatinine, age & gender.',
    category: 'before'
  },
  {
    id: 3,
    name: 'Blood Urea (BUN) Test',
    originalPrice: 400,
    discountedPrice: 279,
    discount: 30,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Waste buildup assessment. High urea can cause nausea, vomiting, and weakness.',
    category: 'before'
  },
  {
    id: 4,
    name: 'Potassium Level Test',
    originalPrice: 380,
    discountedPrice: 269,
    discount: 29,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Critical for heart safety. High potassium can affect the heart and is one of the most common emergency dialysis triggers.',
    category: 'before'
  },
  {
    id: 5,
    name: 'Bicarbonate Test',
    originalPrice: 420,
    discountedPrice: 289,
    discount: 31,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Acid level in blood. Low bicarbonate causes breathlessness and extreme fatigue.',
    category: 'before'
  },
  {
    id: 6,
    name: 'Ultrasound (KUB)',
    originalPrice: 1200,
    discountedPrice: 899,
    discount: 25,
    parameters: 1,
    reportTime: 'Reports within 24 hours *',
    description: 'Kidney size and structure assessment. Small/shrunken kidneys indicate long-term damage.',
    category: 'before'
  }
];

// Test data for After Dialysis
export const afterDialysisTests = [
  {
    id: 7,
    name: 'Hemoglobin (Hb) Test',
    originalPrice: 350,
    discountedPrice: 249,
    discount: 29,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Most important after dialysis. Measures blood oxygen-carrying capacity. Dialysis patients commonly have low Hb.',
    category: 'after'
  },
  {
    id: 8,
    name: 'Serum Creatinine - Trend',
    originalPrice: 450,
    discountedPrice: 299,
    discount: 34,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Trend monitoring. Creatinine will NOT become normal, doctors look at trends, not numbers.',
    category: 'after'
  },
  {
    id: 9,
    name: 'Potassium Monitoring',
    originalPrice: 380,
    discountedPrice: 269,
    discount: 29,
    parameters: 1,
    reportTime: 'Reports within 4 hours *',
    description: 'Ongoing safety check. Can rise between dialysis sessions and needs regular monitoring.',
    category: 'after'
  },
  {
    id: 10,
    name: 'Calcium & Phosphorus',
    originalPrice: 600,
    discountedPrice: 449,
    discount: 25,
    parameters: 2,
    reportTime: 'Reports within 6 hours *',
    description: 'Bone health assessment. Affects bone strength, itching, and joint pain.',
    category: 'after'
  }
];

// Helper function to create packages
export const createPackages = (beforeTests, afterTests) => {
  const beforePackage = {
    id: 'before-package',
    name: 'Complete Pre-Dialysis Test Package',
    originalPrice: beforeTests.reduce((sum, test) => sum + test.originalPrice, 0),
    discountedPrice: Math.round(beforeTests.reduce((sum, test) => sum + test.discountedPrice, 0) * 0.85),
    discount: 0, // Will be calculated
    parameters: beforeTests.length,
    reportTime: 'Reports within 24 hours *',
    description: 'All essential tests before dialysis to help doctors understand kidney damage and decide when dialysis may be needed.',
    category: 'before',
    includes: `All ${beforeTests.length} pre-dialysis tests included`,
    testList: beforeTests.map(t => t.name)
  };
  beforePackage.discount = Math.round(((beforePackage.originalPrice - beforePackage.discountedPrice) / beforePackage.originalPrice) * 100);

  const afterPackage = {
    id: 'after-package',
    name: 'Complete Post-Dialysis Monitoring Package',
    originalPrice: afterTests.reduce((sum, test) => sum + test.originalPrice, 0),
    discountedPrice: Math.round(afterTests.reduce((sum, test) => sum + test.discountedPrice, 0) * 0.85),
    discount: 0, // Will be calculated
    parameters: afterTests.length,
    reportTime: 'Reports within 24 hours *',
    description: 'Complete monitoring package after dialysis starts to keep patient safe, improve quality of life, and prevent complications.',
    category: 'after',
    includes: `All ${afterTests.length} post-dialysis tests included`,
    testList: afterTests.map(t => t.name)
  };
  afterPackage.discount = Math.round(((afterPackage.originalPrice - afterPackage.discountedPrice) / afterPackage.originalPrice) * 100);

  return { beforePackage, afterPackage };
};

