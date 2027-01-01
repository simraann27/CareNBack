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
];

export type Hospital = (typeof hospitals)[number];

export function findHospitals(search: string, city: string, service: string) {
  const terms = search.toLowerCase().trim().split(/\s+/);
  return hospitals.filter(h => {
    if ((city && h.city !== city) || (service && !h.services.includes(service))) return false;
    const text = [h.name, h.address, ...h.services, h.city === 'Gurugram' ? 'Gurgaon' : ''].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
