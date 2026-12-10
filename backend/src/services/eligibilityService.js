/**
 * Transparent, rule-based Visa Readiness & Eligibility Assessment.
 *
 * IMPORTANT: Never predicts or guarantees embassy approval. Measures only
 * document readiness, common prerequisite alignment, and profile completeness.
 */

export const ELIGIBILITY_DISCLAIMER =
  'This Visa Readiness Score reflects profile completeness and common prerequisite alignment only. It is NOT an approval prediction and does NOT guarantee visa approval by any embassy or government.';

export function assessVisaEligibility(input) {
  const {
    nationality = '',
    destinationSlug = '',
    destinationName = 'your selected destination',
    visaCategory = 'Tourist',
    passportValidityMonths = 0,
    financialCoverage = 'moderate', // 'strong' | 'moderate' | 'limited'
    employmentOrStudyStatus = 'employed', // 'employed' | 'student' | 'business_owner' | 'unemployed'
    hasSponsorOrInvitation = false,
    hasConfirmedAdmissionOrOffer = false,
    priorTravelHistory = 'some', // 'extensive' | 'some' | 'none'
    priorVisaRefusal = false,
    hasHealthInsurance = false,
    plannedStayDays = 14,
  } = input;

  const breakdown = [];
  const missingInformation = [];
  const potentialConcerns = [];
  const recommendations = [];

  let totalScore = 0;

  // 1. Passport Validity (25 points)
  const validity = Number(passportValidityMonths) || 0;
  if (validity >= 12) {
    totalScore += 25;
    breakdown.push({ factor: 'Passport Validity', score: 25, max: 25, note: '12+ months validity meets standard global rules.' });
  } else if (validity >= 6) {
    totalScore += 20;
    breakdown.push({ factor: 'Passport Validity', score: 20, max: 25, note: '6-11 months meets the common 6-month minimum.' });
  } else if (validity > 0) {
    totalScore += 5;
    breakdown.push({ factor: 'Passport Validity', score: 5, max: 25, note: 'Under 6 months remaining.' });
    potentialConcerns.push('Most embassies require at least 6 months of passport validity beyond your intended departure date.');
    recommendations.push('Renew your passport before submitting your visa application.');
  } else {
    breakdown.push({ factor: 'Passport Validity', score: 0, max: 25, note: 'Passport validity not provided.' });
    missingInformation.push('Remaining passport validity (in months) is required.');
  }

  // 2. Financial Readiness (25 points)
  if (financialCoverage === 'strong') {
    totalScore += 25;
    breakdown.push({ factor: 'Financial Readiness', score: 25, max: 25, note: 'Strong bank balance / liquid savings.' });
  } else if (financialCoverage === 'moderate') {
    totalScore += 18;
    breakdown.push({ factor: 'Financial Readiness', score: 18, max: 25, note: 'Moderate funds; ensure 3-6 month statements are consistent.' });
    recommendations.push('Include 6 months of bank statements and tax returns or salary slips to clearly show stable funds.');
  } else {
    totalScore += 6;
    breakdown.push({ factor: 'Financial Readiness', score: 6, max: 25, note: 'Limited liquid funds indicated.' });
    potentialConcerns.push('Insufficient or undocumented liquid funds is a common cause of delays or requests for additional documents.');
    recommendations.push('Prepare formal financial sponsorship documents if a family member, university, or employer is funding the trip.');
  }

  // 3. Purpose & Category Prerequisite Alignment (25 points)
  let categoryPoints = 0;
  if (visaCategory === 'Tourist') {
    categoryPoints = plannedStayDays <= 90 ? 22 : 14;
    if (plannedStayDays > 90) {
      potentialConcerns.push('Tourist stays longer than 90 days often exceed standard short-stay limits (e.g., Schengen 90/180 rule).');
    }
    if (hasHealthInsurance) categoryPoints += 3;
    else recommendations.push('Add travel medical insurance (mandatory for Schengen countries and recommended globally).');
  } else if (visaCategory === 'Student') {
    if (hasConfirmedAdmissionOrOffer) {
      categoryPoints = 25;
    } else {
      categoryPoints = 6;
      missingInformation.push('Official university acceptance / enrollment document (e.g., I-20, CAS, LOA, CoE).');
      recommendations.push('Obtain your formal institution offer letter before applying for a Student visa.');
    }
  } else if (visaCategory === 'Business') {
    if (hasSponsorOrInvitation) {
      categoryPoints = 25;
    } else {
      categoryPoints = 10;
      missingInformation.push('Signed business invitation letter from the host organization.');
      recommendations.push('Request an invitation letter on company letterhead stating meeting dates and purpose.');
    }
  } else if (visaCategory === 'Work') {
    if (hasConfirmedAdmissionOrOffer || hasSponsorOrInvitation) {
      categoryPoints = 25;
    } else {
      categoryPoints = 5;
      missingInformation.push('Signed job offer and employer work sponsorship/permit approval.');
      recommendations.push('Most Work visas require an employer-sponsored permit or labor market authorization prior to filing.');
    }
  }
  totalScore += categoryPoints;
  breakdown.push({
    factor: `${visaCategory} Visa Prerequisites`,
    score: categoryPoints,
    max: 25,
    note: `Evaluated alignment for ${visaCategory} travel to ${destinationName}.`,
  });

  // 4. Home Ties, Employment & Travel History (25 points)
  let tiesPoints = 0;
  if (['employed', 'business_owner', 'student'].includes(employmentOrStudyStatus)) {
    tiesPoints += 12;
  } else {
    tiesPoints += 4;
    potentialConcerns.push('Unemployed applicants should provide strong documentation of financial support and ties to home country.');
  }

  if (priorTravelHistory === 'extensive') tiesPoints += 8;
  else if (priorTravelHistory === 'some') tiesPoints += 6;
  else {
    tiesPoints += 3;
    recommendations.push('First-time international travelers should include a clear day-by-day itinerary and strong proof of ties.');
  }

  if (!priorVisaRefusal) {
    tiesPoints += 5;
  } else {
    potentialConcerns.push('Prior visa refusals must always be disclosed honestly with a clear explanation of changed circumstances.');
    recommendations.push('Prepare your previous refusal letter and write an honest cover letter addressing the earlier reason.');
  }

  if (!nationality.trim()) {
    missingInformation.push('Applicant nationality was not specified; visa exemptions and fees depend on passport nationality.');
  }
  if (!destinationSlug.trim()) {
    missingInformation.push('Destination country selection is incomplete.');
  }

  totalScore += tiesPoints;
  breakdown.push({
    factor: 'Home Ties & Travel Background',
    score: tiesPoints,
    max: 25,
    note: 'Employment/study ties, prior travel history, and disclosure readiness.',
  });

  const clampedScore = Math.max(0, Math.min(100, Math.round(totalScore)));
  let readinessLevel = 'Needs Preparation';
  if (clampedScore >= 80) readinessLevel = 'High Readiness';
  else if (clampedScore >= 55) readinessLevel = 'Moderate Readiness';

  return {
    readinessScore: clampedScore,
    readinessLevel,
    destination: destinationName,
    visaCategory,
    breakdown,
    missingInformation,
    potentialConcerns,
    recommendations: [...new Set(recommendations)],
    disclaimer: ELIGIBILITY_DISCLAIMER,
  };
}
