import type { CampusFacility, CampusNotice } from '../types/campus';

export function createSeedNotices(): CampusNotice[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'notice-1',
      title: 'Extended Finals Study Hours at Sterling Main Library',
      body: 'Floors 2 through 4 remain open until 2:00 AM daily through the end of the term. Quiet group study rooms can be reserved at the main desk.',
      department: 'University Libraries',
      category: 'Library',
      createdAt: now,
    },
    {
      id: 'notice-2',
      title: 'Campus Evening Shuttle Loop Running Every 12 Minutes',
      body: 'Blue Line and North Quad shuttles operate from 6:00 PM to 1:30 AM nightly. Present your student ID card when boarding.',
      department: 'Campus Transit & Parking',
      category: 'Transit',
      createdAt: now,
    },
    {
      id: 'notice-3',
      title: 'Walk-In Flu & Wellness Clinic at Health Center',
      body: 'No appointment required Monday through Thursday between 10:00 AM and 3:30 PM on the ground floor.',
      department: 'Student Health Services',
      category: 'Health',
      createdAt: now,
    },
  ];
}

export const CAMPUS_FACILITIES: CampusFacility[] = [
  {
    id: 'fac-library',
    name: 'Sterling Main Library',
    shortCode: 'SML',
    category: 'Library',
    locationDetail: 'Central Quad, North Side',
    weekdayOpenHour: 7,
    weekdayCloseHour: 24,
    weekendOpenHour: 9,
    weekendCloseHour: 22,
    services: '24h Finals Wing, Learning Commons, Printing',
    contact: 'ext. 4200 · library@example.edu',
    searchMatchKeyword: 'Library',
  },
  {
    id: 'fac-union',
    name: 'Student Union & Dining Hall',
    shortCode: 'SUN',
    category: 'Student Life',
    locationDetail: '100 Commons Way',
    weekdayOpenHour: 7,
    weekdayCloseHour: 22,
    weekendOpenHour: 8,
    weekendCloseHour: 21,
    services: 'Club Offices, Food Court, Career Advising',
    contact: 'ext. 3110 · union@example.edu',
    searchMatchKeyword: 'Student Union',
  },
  {
    id: 'fac-gates',
    name: 'Gates Hall (Engineering & CS)',
    shortCode: 'GTH',
    category: 'Academic',
    locationDetail: 'East Academic Walk',
    weekdayOpenHour: 7,
    weekdayCloseHour: 22,
    weekendOpenHour: 10,
    weekendCloseHour: 18,
    services: 'Auditorium 102, Robotics Maker Lab, IT Desk',
    contact: 'ext. 5120 · engineering@example.edu',
    searchMatchKeyword: 'Gates Hall',
  },
  {
    id: 'fac-wellness',
    name: 'Campus Wellness & Recreation',
    shortCode: 'CWR',
    category: 'Wellness',
    locationDetail: 'West Fieldhouse Drive',
    weekdayOpenHour: 6,
    weekdayCloseHour: 22,
    weekendOpenHour: 8,
    weekendCloseHour: 20,
    services: 'Fitness Center, Health Clinic, Counseling',
    contact: 'ext. 2800 · wellness@example.edu',
    searchMatchKeyword: 'Wellness',
  },
  {
    id: 'fac-registrar',
    name: 'Academic Advising & Registrar',
    shortCode: 'AAR',
    category: 'Services',
    locationDetail: 'Founders Hall, Suite 120',
    weekdayOpenHour: 8,
    weekdayCloseHour: 17,
    weekendOpenHour: null,
    weekendCloseHour: null,
    services: 'Course Registration, Transcripts, Financial Aid',
    contact: 'ext. 1900 · registrar@example.edu',
    searchMatchKeyword: 'Portal',
  },
];

function formatHour(hour24: number): string {
  if (hour24 === 24 || hour24 === 0) return '12:00 AM';
  if (hour24 === 12) return '12:00 PM';
  if (hour24 < 12) return `${hour24}:00 AM`;
  return `${hour24 - 12}:00 PM`;
}

export interface FacilityStatus {
  isOpen: boolean;
  label: string;
  hoursText: string;
}

export function getFacilityStatus(
  facility: CampusFacility,
  now: Date = new Date(),
): FacilityStatus {
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const isWeekend = day === 0 || day === 6;
  const currentHour = now.getHours() + now.getMinutes() / 60;

  const openHour = isWeekend ? facility.weekendOpenHour : facility.weekdayOpenHour;
  const closeHour = isWeekend
    ? facility.weekendCloseHour
    : facility.weekdayCloseHour;

  if (openHour === null || closeHour === null) {
    return {
      isOpen: false,
      label: 'Closed today',
      hoursText: `Mon–Fri ${formatHour(facility.weekdayOpenHour)} – ${formatHour(facility.weekdayCloseHour)}`,
    };
  }

  const isOpen = currentHour >= openHour && currentHour < closeHour;
  const hoursText = `${isWeekend ? 'Weekend' : 'Today'} ${formatHour(openHour)} – ${formatHour(closeHour)}`;

  return {
    isOpen,
    label: isOpen ? `Open until ${formatHour(closeHour)}` : `Closed · Opens ${formatHour(openHour)}`,
    hoursText,
  };
}
