// Public information from hospital websites. Never infer vendor approval from inclusion here.
export const hospitals = [
  {
    id: 'indraprastha-apollo-delhi',
    name: 'Indraprastha Apollo Hospitals',
    city: 'New Delhi',
    address: 'Sarita Vihar, Delhi–Mathura Road, New Delhi 110076',
    services: ['Cancer care', 'Orthopaedics', 'Health checks'],
    phone: '+91 11 7179 1090',
    contact: 'Health check appointments',
    website: 'https://www.apollohospitals.com/hospitals/apollo-hospitals-delhi',
    source: 'https://cdn.apollohospitals.com/delhi/2023/10/UPDATED_Apollo_Health_Check_Brochure.pdf#page=11',
  },
  {
    id: 'kokilaben-mumbai',
    name: 'Kokilaben Dhirubhai Ambani Hospital',
    city: 'Mumbai',
    address: 'Rao Saheb Achutrao Patwardhan Marg, Andheri West, Mumbai, Maharashtra 400053',
    services: ['Cardiac care', 'Paediatric heart care', 'Rehabilitation'],
    phone: '+91 22 4269 6969',
    contact: 'Hospital switchboard',
    website: 'https://www.kokilabenhospital.com/',
  },
  {
    id: 'manipal-bengaluru',
    name: 'Manipal Hospital – Old Airport Road',
    city: 'Bengaluru',
    address: '98, HAL Old Airport Road, Kodihalli, Bengaluru, Karnataka 560017',
    services: ['Cardiac care'],
    phone: '+91 80 2222 1111',
    contact: 'Hospital enquiries',
    website: 'https://www.manipalhospitals.com/oldairportroad/specialities/cardiology/',
    source: 'https://www.manipalhospitals.com/oldairportroad/contact-us/',
  },
  {
    id: 'rela-chennai',
    name: 'Rela Hospital',
    city: 'Chennai',
    address: '7, CLC Works Road, Chromepet, Chennai, Tamil Nadu 600044',
    services: ['Liver transplant', 'Bone marrow transplant'],
    phone: '+91 44 6666 7777',
    contact: 'Hospital enquiries',
    website: 'https://www.relainstitute.com/',
  },
  {
    id: 'manipal-kolkata',
    name: 'Manipal Hospitals – Broadway',
    city: 'Kolkata',
    address: 'JC-16 & 17, Sector III, Salt Lake City, Kolkata, West Bengal 700106',
    services: ['Cardiac care', 'Cancer care'],
    phone: '+91 33 6907 0001',
    contact: 'Doctor enquiries',
    website: 'https://www.manipalhospitals.com/broadway/about-us/',
  },
  {
    id: 'medanta-gurugram',
    name: 'Medanta – The Medicity',
    city: 'Gurugram',
    address: 'CH Baktawar Singh Road, Sector 38, Gurugram, Haryana 122001',
    services: ['Cardiac care', 'Neurosciences', 'Orthopaedics', 'Liver transplant'],
    phone: '+91 88000 01068',
    contact: 'Appointments and enquiries',
    website: 'https://www.medanta.org/hospitals-near-me/gurugram-hospital',
    source: 'https://www.medanta.org/contact-us',
  },
  {
    id: 'fortis-memorial-gurugram',
    name: 'Fortis Memorial Research Institute',
    city: 'Gurugram',
    address: 'Sector 44, Gurugram, Haryana 122001',
    services: ['Cardiac care', 'Cancer care', 'Neurosciences', 'Orthopaedics', 'Kidney care'],
    phone: '+91 124 716 2200',
    contact: 'Hospital switchboard',
    website: 'https://www.fortishealthcare.com/international-patients/hospitals/fortis-hospital-gurugram',
    source: 'https://www.fortishealthcare.com/patient-information/pdf/Cosmetic%20Eye%20Surgery%20%28Blepharoplasty%29%3A%20Patient%20Guide#page=1',
  },
  ...[
    ['Lucknow', 'Medanta Super Speciality Hospital', 'Sector A, Pocket 1, Sushant Golf City, Amar Shaheed Path, Lucknow, Uttar Pradesh 226030'],
    ['Patna', 'Jay Prabha Medanta Super Specialty Hospital', 'Housing Board Colony, Kankarbagh, Patrakar Nagar, Patna, Bihar 800020'],
    ['Indore', 'Medanta Super Speciality Hospital', 'Plot 8, PU04, Scheme 54, Rasoma Square, Vijaynagar, AB Road, Indore, Madhya Pradesh 452010'],
  ].map(([city, name, address]) => ({
    id: 'medanta-' + city.toLowerCase(),
    name, city, address,
    services: ['Cardiac care', 'Neurosciences'],
    phone: '+91 88000 01068',
    contact: 'Medanta central appointments',
    website: 'https://www.medanta.org/hospitals-near-me/' + city.toLowerCase() + '-hospital',
    source: 'https://www.medanta.org/contact-us',
  })),
];

export type Hospital = (typeof hospitals)[number];

const aliases: Record<string, string> = {
  Gurugram: 'Gurgaon', Bengaluru: 'Bangalore', Mumbai: 'Bombay', Kolkata: 'Calcutta', Chennai: 'Madras',
};

export function findHospitals(search: string, city: string, service: string) {
  const terms = search.toLowerCase().trim().split(/\s+/);
  return hospitals.filter(h => {
    if ((city && h.city !== city) || (service && !h.services.includes(service))) return false;
    const text = [h.name, h.address, ...h.services, aliases[h.city]].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
