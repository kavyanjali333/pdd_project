import User from '../models/User.js';
import Country from '../models/Country.js';
import VisaType from '../models/VisaType.js';
import Requirement from '../models/Requirement.js';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import env from '../config/env.js';
import { encryptSensitive, maskIdentifier } from '../utils/crypto.js';

export const COUNTRIES_CATALOG = [
  {
    name: 'United States',
    slug: 'usa',
    isoCode: 'US',
    region: 'North America',
    capital: 'Washington, D.C.',
    currency: 'USD',
    language: 'English',
    popular: true,
    startingFeeUsd: 185,
    estimatedProcessingSummary: '15-45 business days (varies by consulate)',
    officialPortalUrl: 'https://travel.state.gov/content/travel/en/us-visas.html',
    description:
      'Explore tourism, higher education, business conferences, and specialty occupation pathways across the United States with structured DS-160 readiness checklists.',
    highlights: [
      'DS-160 / DS-260 readiness checklist',
      'SEVIS I-20 guidance for F-1 students',
      'Consular interview preparation tips',
    ],
    visas: {
      Tourist: { title: 'B-2 Tourist / Visitor Visa', code: 'B-2', govFee: 185, svcFee: 59, minDays: 15, maxDays: 45, validity: 'Up to 10 years (nationality dependent)', entryType: 'Multiple Entry', maxStay: 'Up to 6 months per entry', interview: true },
      Student: { title: 'F-1 Academic Student Visa', code: 'F-1', govFee: 185, svcFee: 79, minDays: 14, maxDays: 40, validity: 'Duration of I-20 program', entryType: 'Multiple Entry', maxStay: 'Academic program duration + OPT', interview: true },
      Business: { title: 'B-1 Business Visitor Visa', code: 'B-1', govFee: 185, svcFee: 65, minDays: 15, maxDays: 45, validity: 'Up to 10 years (nationality dependent)', entryType: 'Multiple Entry', maxStay: 'Up to 6 months per visit', interview: true },
      Work: { title: 'H-1B / Specialty Worker Visa', code: 'H-1B', govFee: 205, svcFee: 99, minDays: 30, maxDays: 90, validity: 'Up to 3 years (initial)', entryType: 'Multiple Entry', maxStay: 'Up to 3 years (renewable)', interview: true },
    },
  },
  {
    name: 'United Kingdom',
    slug: 'uk',
    isoCode: 'GB',
    region: 'Europe',
    capital: 'London',
    currency: 'GBP',
    language: 'English',
    popular: true,
    startingFeeUsd: 148,
    estimatedProcessingSummary: '15-25 business days (estimate)',
    officialPortalUrl: 'https://www.gov.uk/browse/visas-immigration',
    description:
      'Navigate UK Standard Visitor, Student Route, Business Visitor, and Skilled Worker visa requirements with clear financial and sponsorship checklists.',
    highlights: [
      'Financial maintenance rule checks',
      'CAS & Certificate of Sponsorship checklists',
      'VFS / TLS biometric appointment guide',
    ],
    visas: {
      Tourist: { title: 'UK Standard Visitor Visa', code: 'Standard Visitor', govFee: 148, svcFee: 55, minDays: 15, maxDays: 25, validity: '6 months to 10 years', entryType: 'Multiple Entry', maxStay: 'Up to 6 months per visit', interview: false },
      Student: { title: 'UK Student Route Visa', code: 'Student Route', govFee: 625, svcFee: 79, minDays: 15, maxDays: 30, validity: 'Course duration + buffer', entryType: 'Multiple Entry', maxStay: 'Full degree duration', interview: false },
      Business: { title: 'UK Business Visitor Visa', code: 'Business Visitor', govFee: 148, svcFee: 59, minDays: 15, maxDays: 25, validity: '6 months to 2 years', entryType: 'Multiple Entry', maxStay: 'Up to 6 months', interview: false },
      Work: { title: 'UK Skilled Worker Visa', code: 'Skilled Worker', govFee: 915, svcFee: 99, minDays: 15, maxDays: 40, validity: 'Up to 5 years', entryType: 'Multiple Entry', maxStay: 'Linked to CoS up to 5 years', interview: false },
    },
  },
  {
    name: 'Canada',
    slug: 'canada',
    isoCode: 'CA',
    region: 'North America',
    capital: 'Ottawa',
    currency: 'CAD',
    language: 'English / French',
    popular: true,
    startingFeeUsd: 75,
    estimatedProcessingSummary: '14-35 business days (estimate)',
    officialPortalUrl: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada.html',
    description:
      'Prepare Canadian Temporary Resident Visas (TRV), Study Permits, Business Visitor letters, and Employer-Specific Work Permits with confidence.',
    highlights: [
      'Letter of Acceptance (LOA) & PAL verification',
      'Biometrics & travel history documentation',
      'Proof of funds & home-ties checklist',
    ],
    visas: {
      Tourist: { title: 'Canada Visitor Visa (TRV)', code: 'TRV-V1', govFee: 75, svcFee: 49, minDays: 14, maxDays: 35, validity: 'Up to passport expiry', entryType: 'Multiple Entry', maxStay: 'Up to 6 months per stay', interview: false },
      Student: { title: 'Canada Study Permit', code: 'Study Permit', govFee: 112, svcFee: 75, minDays: 20, maxDays: 45, validity: 'Study program + 90 days', entryType: 'Multiple Entry', maxStay: 'Program duration', interview: false },
      Business: { title: 'Canada Business Visitor Visa', code: 'B-1 TRV', govFee: 75, svcFee: 55, minDays: 14, maxDays: 30, validity: 'Up to 10 years or passport expiry', entryType: 'Multiple Entry', maxStay: 'Up to 6 months', interview: false },
      Work: { title: 'Canada LMIA Work Permit', code: 'Work Permit', govFee: 116, svcFee: 95, minDays: 25, maxDays: 60, validity: 'Up to 2-3 years', entryType: 'Multiple Entry', maxStay: 'Contract duration', interview: false },
    },
  },
  {
    name: 'Australia',
    slug: 'australia',
    isoCode: 'AU',
    region: 'Oceania',
    capital: 'Canberra',
    currency: 'AUD',
    language: 'English',
    popular: true,
    startingFeeUsd: 128,
    estimatedProcessingSummary: '12-30 business days (estimate)',
    officialPortalUrl: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-finder',
    description:
      'Streamline Australian Subclass 600 Visitor, Subclass 500 Student, Business Stream, and Skills in Demand work visa document preparation.',
    highlights: [
      'CoE & Genuine Student statement guidance',
      'Health & character readiness checks',
      'Digital ImmiAccount document checklist',
    ],
    visas: {
      Tourist: { title: 'Visitor Visa (Subclass 600)', code: 'Subclass 600', govFee: 128, svcFee: 49, minDays: 12, maxDays: 28, validity: 'Up to 12 months', entryType: 'Multiple Entry', maxStay: 'Up to 3 months per visit', interview: false },
      Student: { title: 'Student Visa (Subclass 500)', code: 'Subclass 500', govFee: 1050, svcFee: 79, minDays: 20, maxDays: 45, validity: 'Up to 5 years', entryType: 'Multiple Entry', maxStay: 'Course duration', interview: false },
      Business: { title: 'Business Visitor Stream (600)', code: 'Subclass 600-B', govFee: 128, svcFee: 59, minDays: 10, maxDays: 25, validity: 'Up to 12 months', entryType: 'Multiple Entry', maxStay: 'Up to 3 months', interview: false },
      Work: { title: 'Skills in Demand (Subclass 482)', code: 'Subclass 482', govFee: 2050, svcFee: 99, minDays: 25, maxDays: 60, validity: 'Up to 4 years', entryType: 'Multiple Entry', maxStay: 'Up to 4 years', interview: false },
    },
  },
  {
    name: 'Germany',
    slug: 'germany',
    isoCode: 'DE',
    region: 'Europe',
    capital: 'Berlin',
    currency: 'EUR',
    language: 'German',
    popular: true,
    startingFeeUsd: 98,
    estimatedProcessingSummary: '15-30 business days (estimate)',
    officialPortalUrl: 'https://www.auswaertiges-amt.de/en/visa-service',
    description:
      'Schengen short-stay visas plus German National D-visas for university studies, EU Blue Card employment, and trade fairs.',
    highlights: [
      'Schengen travel health insurance (€30,000) check',
      'Blocked account (Sperrkonto) guidance for students',
      'EU Blue Card & Opportunity Card info',
    ],
    visas: {
      Tourist: { title: 'Germany Schengen Tourist Visa', code: 'Type C', govFee: 98, svcFee: 49, minDays: 12, maxDays: 20, validity: 'Up to 90 days in 180', entryType: 'Depends on Embassy', maxStay: '90 days within 180 days', interview: false },
      Student: { title: 'Germany National Student Visa', code: 'Type D', govFee: 82, svcFee: 75, minDays: 25, maxDays: 60, validity: '3-12 months initial entry', entryType: 'Multiple Entry', maxStay: 'Convertible to residence permit', interview: true },
      Business: { title: 'Germany Schengen Business Visa', code: 'Type C-Biz', govFee: 98, svcFee: 55, minDays: 10, maxDays: 18, validity: 'Up to 1 year', entryType: 'Multiple Entry', maxStay: '90 days in 180', interview: false },
      Work: { title: 'Germany EU Blue Card / Work Visa', code: 'Type D-Work', govFee: 82, svcFee: 95, minDays: 25, maxDays: 60, validity: '6 months entry visa', entryType: 'Multiple Entry', maxStay: 'Up to 4 years residence permit', interview: true },
    },
  },
  {
    name: 'France',
    slug: 'france',
    isoCode: 'FR',
    region: 'Europe',
    capital: 'Paris',
    currency: 'EUR',
    language: 'French',
    popular: true,
    startingFeeUsd: 98,
    estimatedProcessingSummary: '12-20 business days (estimate)',
    officialPortalUrl: 'https://france-visas.gouv.fr/',
    description:
      'France-Visas Schengen tourism, Campus France student pathways, business missions, and Talent Passport work authorizations.',
    highlights: [
      'France-Visas & Campus France step tracker',
      'Schengen insurance & hotel/flight verifier',
      'Attestation d’accueil host check',
    ],
    visas: {
      Tourist: { title: 'France Schengen Short-Stay Visa', code: 'Schengen C', govFee: 98, svcFee: 49, minDays: 10, maxDays: 20, validity: 'Up to 90 days in 180', entryType: 'Depends on Embassy', maxStay: '90 days per 180-day period', interview: false },
      Student: { title: 'France Long-Stay Student Visa', code: 'VLS-TS Etudiant', govFee: 108, svcFee: 75, minDays: 15, maxDays: 35, validity: '4-12 months', entryType: 'Multiple Entry', maxStay: '1 year (renewable)', interview: true },
      Business: { title: 'France Schengen Business Visa', code: 'Schengen C-Biz', govFee: 98, svcFee: 55, minDays: 10, maxDays: 18, validity: 'Up to 1 year', entryType: 'Multiple Entry', maxStay: '90 days in 180', interview: false },
      Work: { title: 'France Salarié / Talent Passport', code: 'VLS-TS Work', govFee: 108, svcFee: 95, minDays: 20, maxDays: 45, validity: 'Up to 4 years', entryType: 'Multiple Entry', maxStay: 'Contract duration', interview: false },
    },
  },
  {
    name: 'Italy',
    slug: 'italy',
    isoCode: 'IT',
    region: 'Europe',
    capital: 'Rome',
    currency: 'EUR',
    language: 'Italian',
    popular: false,
    startingFeeUsd: 98,
    estimatedProcessingSummary: '12-21 business days (estimate)',
    officialPortalUrl: 'https://vistoperitalia.esteri.it/home/en',
    description:
      'Italian Schengen tourism, Universitaly study visas, trade mission visas, and Nulla Osta sponsored employment pathways.',
    highlights: [
      'Schengen itinerary & financial means calculator',
      'Universitaly pre-enrollment document list',
      'Declaration of hospitality check',
    ],
    visas: {
      Tourist: { title: 'Italy Schengen Tourist Visa', code: 'Type C', govFee: 98, svcFee: 49, minDays: 12, maxDays: 21, validity: 'Up to 90 days', entryType: 'Depends on Embassy', maxStay: '90 days in 180', interview: false },
      Student: { title: 'Italy National Study Visa', code: 'Type D-Study', govFee: 55, svcFee: 75, minDays: 20, maxDays: 40, validity: '1 year', entryType: 'Multiple Entry', maxStay: 'Academic year', interview: true },
      Business: { title: 'Italy Schengen Business Visa', code: 'Type C-Biz', govFee: 98, svcFee: 55, minDays: 10, maxDays: 18, validity: 'Up to 1 year', entryType: 'Multiple Entry', maxStay: '90 days in 180', interview: false },
      Work: { title: 'Italy Subordinate Work Visa', code: 'Type D-Work', govFee: 126, svcFee: 95, minDays: 25, maxDays: 60, validity: '1-2 years', entryType: 'Multiple Entry', maxStay: 'Permesso di soggiorno term', interview: true },
    },
  },
  {
    name: 'Japan',
    slug: 'japan',
    isoCode: 'JP',
    region: 'Asia',
    capital: 'Tokyo',
    currency: 'JPY',
    language: 'Japanese',
    popular: true,
    startingFeeUsd: 25,
    estimatedProcessingSummary: '5-10 business days (estimate)',
    officialPortalUrl: 'https://www.mofa.go.jp/j_info/visit/visa/index.html',
    description:
      'Fast, structured preparation for Japan eVISA/Temporary Visitor visas, Certificate of Eligibility (CoE) student & work permits, and business stays.',
    highlights: [
      'Daily travel schedule & itinerary formatter',
      'Certificate of Eligibility (CoE) checklist',
      'Low government visa fee structure',
    ],
    visas: {
      Tourist: { title: 'Japan Temporary Visitor Visa', code: 'Short-Term Stay', govFee: 25, svcFee: 45, minDays: 5, maxDays: 10, validity: '3 months (single) / up to 5 yrs', entryType: 'Single Entry', maxStay: '15 to 90 days', interview: false },
      Student: { title: 'Japan Student Visa (with CoE)', code: 'Student', govFee: 25, svcFee: 69, minDays: 7, maxDays: 15, validity: 'Up to 4 years 3 months', entryType: 'Single Entry', maxStay: 'CoE approved period', interview: false },
      Business: { title: 'Japan Short-Term Business Visa', code: 'Business', govFee: 25, svcFee: 49, minDays: 5, maxDays: 10, validity: 'Up to 5 years (eligible)', entryType: 'Multiple Entry', maxStay: 'Up to 90 days', interview: false },
      Work: { title: 'Japan Work / Engineer Visa (CoE)', code: 'Engineer/Specialist', govFee: 25, svcFee: 89, minDays: 7, maxDays: 15, validity: '1, 3, or 5 years', entryType: 'Single Entry', maxStay: '1-5 years', interview: false },
    },
  },
  {
    name: 'Singapore',
    slug: 'singapore',
    isoCode: 'SG',
    region: 'Asia',
    capital: 'Singapore',
    currency: 'SGD',
    language: 'English / Malay / Mandarin / Tamil',
    popular: true,
    startingFeeUsd: 23,
    estimatedProcessingSummary: '3-7 business days (estimate)',
    officialPortalUrl: 'https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements',
    description:
      'Quick e-Visa preparation for Singapore tourism and business trips, plus ICA Student’s Pass and MOM Employment Pass checklists.',
    highlights: [
      'Form 14A & V39A Letter of Introduction guide',
      'Fast 3-7 business day typical turnaround',
      'Digital photo background & dimension check',
    ],
    visas: {
      Tourist: { title: 'Singapore Entry Visa (Tourist)', code: 'Social Visit', govFee: 23, svcFee: 39, minDays: 3, maxDays: 7, validity: 'Up to 2 years', entryType: 'Multiple Entry', maxStay: 'Up to 30 days per visit', interview: false },
      Student: { title: 'Singapore Student’s Pass (ICA)', code: 'STP', govFee: 68, svcFee: 65, minDays: 10, maxDays: 20, validity: 'Course duration', entryType: 'Multiple Entry', maxStay: 'Program duration', interview: false },
      Business: { title: 'Singapore Business Entry Visa', code: 'Business Visit', govFee: 23, svcFee: 45, minDays: 3, maxDays: 7, validity: 'Up to 2 years', entryType: 'Multiple Entry', maxStay: 'Up to 30 days per visit', interview: false },
      Work: { title: 'Singapore Employment Pass (EP)', code: 'EP', govFee: 170, svcFee: 89, minDays: 10, maxDays: 25, validity: 'Up to 2-3 years', entryType: 'Multiple Entry', maxStay: 'Pass validity', interview: false },
    },
  },
  {
    name: 'United Arab Emirates',
    slug: 'uae',
    isoCode: 'AE',
    region: 'Middle East',
    capital: 'Abu Dhabi',
    currency: 'AED',
    language: 'Arabic / English',
    popular: true,
    startingFeeUsd: 95,
    estimatedProcessingSummary: '3-6 business days (estimate)',
    officialPortalUrl: 'https://u.ae/en/information-and-services/visa-and-emirates-id',
    description:
      'Rapid UAE 30-day & 60-day e-Visas for tourists and business travelers, plus university-sponsored student and UAE employment residence permits.',
    highlights: [
      '3-6 business day e-Visa processing',
      'Passport 6-month validity & photo verifier',
      'No embassy visit required for tourist e-Visas',
    ],
    visas: {
      Tourist: { title: 'UAE 30/60-Day Tourist e-Visa', code: 'Tourist e-Visa', govFee: 95, svcFee: 39, minDays: 3, maxDays: 6, validity: '60 days to enter', entryType: 'Single Entry', maxStay: '30 or 60 days', interview: false },
      Student: { title: 'UAE Student Residence Visa', code: 'Student Visa', govFee: 280, svcFee: 69, minDays: 7, maxDays: 15, validity: '1 year (renewable)', entryType: 'Multiple Entry', maxStay: 'Academic year', interview: false },
      Business: { title: 'UAE Business Visit e-Visa', code: 'Business e-Visa', govFee: 115, svcFee: 45, minDays: 3, maxDays: 6, validity: '60 days', entryType: 'Multiple Entry', maxStay: '30-60 days', interview: false },
      Work: { title: 'UAE Employment Residence Visa', code: 'Work Permit', govFee: 350, svcFee: 89, minDays: 10, maxDays: 21, validity: '2 years', entryType: 'Multiple Entry', maxStay: '2 years', interview: false },
    },
  },
  {
    name: 'New Zealand',
    slug: 'new-zealand',
    isoCode: 'NZ',
    region: 'Oceania',
    capital: 'Wellington',
    currency: 'NZD',
    language: 'English / Māori',
    popular: false,
    startingFeeUsd: 145,
    estimatedProcessingSummary: '15-28 business days (estimate)',
    officialPortalUrl: 'https://www.immigration.govt.nz/new-zealand-visas',
    description:
      'Prepare New Zealand Visitor, Fee-Paying Student, Business Visitor, and Accredited Employer Work Visas (AEWV) with clear financial documentation.',
    highlights: [
      'Online Immigration NZ document checklist',
      'IVL & government fee breakdown',
      'Certified translation readiness tips',
    ],
    visas: {
      Tourist: { title: 'New Zealand Visitor Visa', code: 'Visitor', govFee: 145, svcFee: 49, minDays: 15, maxDays: 28, validity: 'Up to 9 months', entryType: 'Multiple Entry', maxStay: 'Up to 6-9 months', interview: false },
      Student: { title: 'Fee-Paying Student Visa', code: 'Student', govFee: 270, svcFee: 75, minDays: 20, maxDays: 40, validity: 'Up to 4 years', entryType: 'Multiple Entry', maxStay: 'Course duration', interview: false },
      Business: { title: 'Business Visitor Visa', code: 'Business', govFee: 145, svcFee: 55, minDays: 12, maxDays: 25, validity: 'Up to 3 months', entryType: 'Single Entry', maxStay: 'Up to 3 months', interview: false },
      Work: { title: 'Accredited Employer Work Visa', code: 'AEWV', govFee: 460, svcFee: 95, minDays: 20, maxDays: 45, validity: 'Up to 5 years', entryType: 'Multiple Entry', maxStay: 'Up to 5 years', interview: false },
    },
  },
  {
    name: 'Switzerland',
    slug: 'switzerland',
    isoCode: 'CH',
    region: 'Europe',
    capital: 'Bern',
    currency: 'CHF',
    language: 'German / French / Italian',
    popular: false,
    startingFeeUsd: 98,
    estimatedProcessingSummary: '12-20 business days (estimate)',
    officialPortalUrl: 'https://www.sem.admin.ch/sem/en/home/themen/einreise.html',
    description:
      'Swiss Schengen tourist and business visits plus Cantonal-approved student and work residence permits with transparent checklists.',
    highlights: [
      'Schengen alpine itinerary verifier',
      'Cantonal work authorization overview',
      'Mandatory €30,000 Schengen medical insurance check',
    ],
    visas: {
      Tourist: { title: 'Switzerland Schengen Tourist Visa', code: 'Type C', govFee: 98, svcFee: 49, minDays: 12, maxDays: 20, validity: 'Up to 90 days in 180', entryType: 'Depends on Embassy', maxStay: '90 days in 180', interview: false },
      Student: { title: 'Switzerland National Study Visa', code: 'Type D', govFee: 98, svcFee: 75, minDays: 30, maxDays: 60, validity: '1 year (renewable)', entryType: 'Multiple Entry', maxStay: 'Program duration', interview: true },
      Business: { title: 'Switzerland Schengen Business Visa', code: 'Type C-Biz', govFee: 98, svcFee: 55, minDays: 10, maxDays: 18, validity: 'Up to 1 year', entryType: 'Multiple Entry', maxStay: '90 days in 180', interview: false },
      Work: { title: 'Switzerland Long-Stay Work Visa', code: 'Type D-Work', govFee: 98, svcFee: 95, minDays: 35, maxDays: 70, validity: 'Permit dependent', entryType: 'Multiple Entry', maxStay: 'Cantonal permit term', interview: true },
    },
  },
  {
    name: 'Spain',
    slug: 'spain',
    isoCode: 'ES',
    region: 'Europe',
    capital: 'Madrid',
    currency: 'EUR',
    language: 'Spanish',
    popular: false,
    startingFeeUsd: 98,
    estimatedProcessingSummary: '12-22 business days (estimate)',
    officialPortalUrl: 'https://www.exteriores.gob.es/en/ServiciosAlCiudadano/Paginas/Visados.aspx',
    description:
      'Spanish Schengen short stays, university student visas, business travel, and Digital Nomad / Work authorization guidance.',
    highlights: [
      'BLS / Consulate appointment readiness',
      'IPREM financial sufficiency guidance',
      'Criminal record & apostille reminders',
    ],
    visas: {
      Tourist: { title: 'Spain Schengen Tourist Visa', code: 'Type C', govFee: 98, svcFee: 49, minDays: 12, maxDays: 22, validity: 'Up to 90 days in 180', entryType: 'Depends on Embassy', maxStay: '90 days in 180', interview: false },
      Student: { title: 'Spain Student Stay Visa', code: 'Type D-Study', govFee: 88, svcFee: 75, minDays: 20, maxDays: 45, validity: 'Course duration', entryType: 'Multiple Entry', maxStay: 'Academic year', interview: true },
      Business: { title: 'Spain Schengen Business Visa', code: 'Type C-Biz', govFee: 98, svcFee: 55, minDays: 10, maxDays: 18, validity: 'Up to 1 year', entryType: 'Multiple Entry', maxStay: '90 days in 180', interview: false },
      Work: { title: 'Spain Work / Digital Nomad Visa', code: 'Type D-Work', govFee: 98, svcFee: 95, minDays: 25, maxDays: 55, validity: '1-3 years', entryType: 'Multiple Entry', maxStay: 'Residence authorization', interview: true },
    },
  },
  {
    name: 'South Korea',
    slug: 'south-korea',
    isoCode: 'KR',
    region: 'Asia',
    capital: 'Seoul',
    currency: 'KRW',
    language: 'Korean',
    popular: false,
    startingFeeUsd: 40,
    estimatedProcessingSummary: '7-14 business days (estimate)',
    officialPortalUrl: 'https://www.visa.go.kr/',
    description:
      'South Korea C-3 short-term tourist and business visas, D-2 university study visas, and E-7 specialty employment checklists.',
    highlights: [
      'K-ETA & C-3-9 visa eligibility guidance',
      'D-2 university admission verification',
      'Clear 7-14 day processing timeline',
    ],
    visas: {
      Tourist: { title: 'South Korea Short-Term Tourist', code: 'C-3-9', govFee: 40, svcFee: 45, minDays: 7, maxDays: 14, validity: '3 months (single)', entryType: 'Single Entry', maxStay: 'Up to 90 days', interview: false },
      Student: { title: 'South Korea Student Visa', code: 'D-2', govFee: 60, svcFee: 69, minDays: 10, maxDays: 21, validity: 'Up to 2 years', entryType: 'Multiple Entry', maxStay: 'Program duration', interview: false },
      Business: { title: 'South Korea Short-Term Business', code: 'C-3-4', govFee: 40, svcFee: 49, minDays: 7, maxDays: 14, validity: '3 months - 1 year', entryType: 'Multiple Entry', maxStay: 'Up to 90 days', interview: false },
      Work: { title: 'South Korea Foreign National Work', code: 'E-7', govFee: 90, svcFee: 89, minDays: 14, maxDays: 30, validity: '1-3 years', entryType: 'Multiple Entry', maxStay: 'Contract duration', interview: false },
    },
  },
  {
    name: 'Ireland',
    slug: 'ireland',
    isoCode: 'IE',
    region: 'Europe',
    capital: 'Dublin',
    currency: 'EUR',
    language: 'English / Irish',
    popular: false,
    startingFeeUsd: 68,
    estimatedProcessingSummary: '15-30 business days (estimate)',
    officialPortalUrl: 'https://www.irishimmigration.ie/',
    description:
      'Irish Short-Stay C visas, Long-Stay D study visas, and Critical Skills Employment Permit application checklists (non-Schengen EU).',
    highlights: [
      'AVATS online summary sheet checklist',
      'Distinct from Schengen Area reminder',
      'IRP registration & employment permit guide',
    ],
    visas: {
      Tourist: { title: 'Ireland Short Stay Tourist Visa', code: 'C-Visit', govFee: 68, svcFee: 49, minDays: 15, maxDays: 30, validity: 'Up to 90 days', entryType: 'Single Entry', maxStay: 'Up to 90 days', interview: false },
      Student: { title: 'Ireland Long Stay Study Visa', code: 'D-Study', govFee: 68, svcFee: 75, minDays: 20, maxDays: 45, validity: 'Up to 1 year', entryType: 'Multiple Entry', maxStay: 'Course duration', interview: false },
      Business: { title: 'Ireland Short Stay Business Visa', code: 'C-Business', govFee: 68, svcFee: 55, minDays: 12, maxDays: 25, validity: 'Up to 90 days', entryType: 'Single Entry', maxStay: 'Up to 90 days', interview: false },
      Work: { title: 'Ireland Employment Visa (CSEP)', code: 'D-Employment', govFee: 68, svcFee: 95, minDays: 20, maxDays: 40, validity: 'Up to 2 years', entryType: 'Multiple Entry', maxStay: 'Employment permit term', interview: false },
    },
  },
];

function buildRequirementsForCategory(countryName, category) {
  const common = [
    {
      documentType: 'passport',
      title: 'Valid Passport (Bio-data Page)',
      description: `Clear color scan of your passport bio-data page with at least 6 months validity beyond your planned departure from ${countryName}.`,
      isMandatory: true,
      acceptedFormats: ['PDF', 'JPG', 'PNG'],
      tips: 'Ensure the two-line MRZ code at the bottom is crisp and uncropped.',
    },
    {
      documentType: 'photograph',
      title: 'Recent Biometric Passport Photograph',
      description: 'Recent color portrait photo against a plain light background with neutral expression.',
      isMandatory: true,
      acceptedFormats: ['JPG', 'PNG'],
      tips: 'Avoid shadows, sunglasses, or filters.',
    },
    {
      documentType: 'bank_statement',
      title: 'Recent Bank Statements (3-6 Months)',
      description: 'Official bank statements showing regular income/savings sufficient to cover travel, tuition, or living costs.',
      isMandatory: true,
      acceptedFormats: ['PDF', 'JPG', 'PNG'],
      tips: 'Statement should display account holder name, bank letterhead, and closing balance.',
    },
  ];

  const byCategory = {
    Tourist: [
      {
        documentType: 'travel_itinerary',
        title: 'Flight & Accommodation Itinerary',
        description: `Provisional round-trip flight reservation and hotel bookings or host details in ${countryName}.`,
        isMandatory: true,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Avoid purchasing non-refundable tickets prior to visa issuance unless required.',
      },
      {
        documentType: 'employment_letter',
        title: 'Employment Leave / Business Proof',
        description: 'Employer NOC/leave letter or business registration demonstrating ties to your home country.',
        isMandatory: false,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Include designation, salary, and approved return-to-work date.',
      },
    ],
    Student: [
      {
        documentType: 'admission_letter',
        title: 'Official University Offer / Admission Letter',
        description: `Unconditional offer or government enrollment form (e.g., I-20, CAS, LOA, CoE) from a recognized ${countryName} institution.`,
        isMandatory: true,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Confirm program dates and tuition deposit receipt match your application.',
      },
      {
        documentType: 'health_insurance',
        title: 'Student Health Insurance Coverage',
        description: 'Proof of valid international student medical insurance where required.',
        isMandatory: false,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Verify policy start date covers your arrival date.',
      },
    ],
    Business: [
      {
        documentType: 'invitation_letter',
        title: 'Business Invitation Letter',
        description: `Signed invitation letter on official letterhead from the partner company or conference organizer in ${countryName}.`,
        isMandatory: true,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Must list host contact, purpose of meetings, and travel dates.',
      },
      {
        documentType: 'employment_letter',
        title: 'Employer Dispatch / Cover Letter',
        description: 'Official letter from your current employer confirming role, trip sponsorship, and return to duty.',
        isMandatory: true,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Include company registration or GST/tax ID if available.',
      },
    ],
    Work: [
      {
        documentType: 'employment_letter',
        title: 'Signed Employment Contract & Sponsorship Approval',
        description: `Official job offer, employment contract, and work authorization/sponsorship letter from your ${countryName} employer.`,
        isMandatory: true,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Ensure salary and role code match official sponsor filings.',
      },
      {
        documentType: 'other',
        title: 'Academic Degrees & Experience Certificates',
        description: 'Certified copies of university diplomas and prior employment reference letters.',
        isMandatory: true,
        acceptedFormats: ['PDF', 'JPG', 'PNG'],
        tips: 'Include certified translations if not in English or the destination official language.',
      },
    ],
  };

  return [...common, ...(byCategory[category] || [])];
}

export async function ensureSeedData({
  force = false,
  includeDemoUsers = env.nodeEnv !== 'production',
} = {}) {
  const existingCountries = await Country.countDocuments();
  if (existingCountries === 0 || force) {
    if (force) {
      await Promise.all([
        Requirement.deleteMany({}),
        VisaType.deleteMany({}),
        Country.deleteMany({}),
      ]);
    }

    for (const item of COUNTRIES_CATALOG) {
      const country = await Country.create({
        name: item.name,
        slug: item.slug,
        isoCode: item.isoCode,
        region: item.region,
        capital: item.capital,
        currency: item.currency,
        language: item.language,
        description: item.description,
        highlights: item.highlights,
        popular: item.popular,
        officialPortalUrl: item.officialPortalUrl,
        estimatedProcessingSummary: item.estimatedProcessingSummary,
        startingFeeUsd: item.startingFeeUsd,
      });

      for (const [category, v] of Object.entries(item.visas)) {
        const visaType = await VisaType.create({
          country: country._id,
          category,
          title: v.title,
          visaCode: v.code,
          description: `${v.title} for ${item.name}. Processing times and fees are estimates and must be confirmed with official immigration authorities.`,
          estimatedGovernmentFeeUsd: v.govFee,
          estimatedServiceFeeUsd: v.svcFee,
          estimatedProcessingDaysMin: v.minDays,
          estimatedProcessingDaysMax: v.maxDays,
          validityPeriod: v.validity,
          entryType: v.entryType,
          maxStayDuration: v.maxStay,
          interviewRequired: v.interview,
          biometricsRequired: true,
        });

        const reqDocs = buildRequirementsForCategory(item.name, category).map((r) => ({
          ...r,
          country: country._id,
          visaType: visaType._id,
        }));
        await Requirement.insertMany(reqDocs);
      }
    }
  }

  // In production, never seed hardcoded demo users or sample passport records.
  // Optional production admin bootstrap via ADMIN_SEED_EMAIL & ADMIN_SEED_PASSWORD.
  if (!includeDemoUsers) {
    if (env.adminSeed.email && env.adminSeed.password) {
      const prodEmail = env.adminSeed.email.toLowerCase().trim();
      const existingProdAdmin = await User.findOne({ email: prodEmail });
      if (!existingProdAdmin) {
        const passwordHash = await User.hashPassword(env.adminSeed.password);
        await User.create({
          fullName: env.adminSeed.fullName,
          email: prodEmail,
          passwordHash,
          role: 'admin',
        });
      }
    }
    return;
  }

  // Ensure default Admin and Demo Applicant accounts exist ONLY in non-production environments
  let admin = await User.findOne({ email: 'admin@hasslefreevisa.local' });
  if (!admin) {
    const passwordHash = await User.hashPassword('AdminVisa@123');
    admin = await User.create({
      fullName: 'Elena Vance (Visa Admin)',
      email: 'admin@hasslefreevisa.local',
      passwordHash,
      role: 'admin',
      phone: '+1-555-0100',
      nationality: 'United States',
    });
  }

  let demoUser = await User.findOne({ email: 'demo@hasslefreevisa.local' });
  if (!demoUser) {
    const passwordHash = await User.hashPassword('DemoUser@123');
    demoUser = await User.create({
      fullName: 'Aarav Sharma',
      email: 'demo@hasslefreevisa.local',
      passwordHash,
      role: 'user',
      phone: '+91-9876543210',
      nationality: 'India',
      passportNumberMasked: maskIdentifier('Z4829104'),
      passportNumberEncrypted: encryptSensitive('Z4829104'),
      passportExpiry: new Date('2030-08-15'),
      address: '42 MG Road, Bengaluru, India',
    });

    const japan = await Country.findOne({ slug: 'japan' });
    const jpTourist = japan
      ? await VisaType.findOne({ country: japan._id, category: 'Tourist' })
      : null;

    if (japan && jpTourist) {
      const sampleApp = await Application.create({
        referenceNumber: 'HFV-2026-DEMO01',
        user: demoUser._id,
        country: japan._id,
        visaType: jpTourist._id,
        visaCategory: 'Tourist',
        personalInfo: {
          fullName: demoUser.fullName,
          email: demoUser.email,
          phone: demoUser.phone,
          dateOfBirth: new Date('1996-05-14'),
          nationality: 'India',
          gender: 'Male',
          maritalStatus: 'Single',
          residentialAddress: demoUser.address,
          occupation: 'Software Engineer',
        },
        passportDetails: {
          passportNumberEncrypted: encryptSensitive('Z4829104'),
          passportNumberMasked: maskIdentifier('Z4829104'),
          issuingCountry: 'India',
          issueDate: new Date('2020-08-16'),
          expiryDate: new Date('2030-08-15'),
        },
        travelDetails: {
          intendedArrivalDate: new Date('2027-04-10'),
          intendedDepartureDate: new Date('2027-04-22'),
          travelPurpose: 'Cherry blossom cultural tourism in Tokyo and Kyoto',
          accommodationAddress: 'Shinjuku Granbell Hotel, Tokyo',
          hasPriorVisas: true,
          priorRefusalHistory: false,
        },
        status: 'Under Verification',
        estimatedGovernmentFeeUsd: jpTourist.estimatedGovernmentFeeUsd,
        estimatedServiceFeeUsd: jpTourist.estimatedServiceFeeUsd,
        submittedAt: new Date(),
        statusHistory: [
          {
            status: 'Draft',
            comment: 'Application created.',
            updatedBy: demoUser._id,
            updatedByRole: 'user',
          },
          {
            status: 'Submitted',
            comment: 'Application submitted for AI document pre-check and coordinator review.',
            updatedBy: demoUser._id,
            updatedByRole: 'user',
          },
          {
            status: 'Under Verification',
            comment: 'Coordinator reviewing travel itinerary and passport scan.',
            updatedBy: admin._id,
            updatedByRole: 'admin',
          },
        ],
      });

      await Notification.create({
        user: demoUser._id,
        title: 'Application Under Verification',
        message: `Your Japan Tourist application (${sampleApp.referenceNumber}) is currently under verification.`,
        type: 'application',
        relatedApplication: sampleApp._id,
        emailDeliveryStatus: 'demo_logged',
      });
    }
  }
}
