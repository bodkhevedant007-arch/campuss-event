import type { ActiveSection, Listing } from '../types/campus';

export interface CampusPhotoAsset {
  src: string;
  alt: string;
}

export interface CampusSpaceCard {
  id: string;
  title: string;
  subtitle: string;
  photo: CampusPhotoAsset;
  filterKeyword: string;
  targetSection?: ActiveSection;
}

export const CAMPUS_PHOTOS = {
  quadHero: {
    src: '/src/assets/images/campus_quad_hero_1796706615399.jpg',
    alt: 'Sunlit university campus quad and brick-and-glass library courtyard with students walking along stone pathways',
  },
  library: {
    src: '/src/assets/images/campus_library_study_1796708035536.jpg',
    alt: 'Students studying at oak tables inside the sunlit university main library reading room',
  },
  engineeringLab: {
    src: '/src/assets/images/campus_engineering_lab_1796708036647.jpg',
    alt: 'College students collaborating on robotics prototypes and laptops in the campus engineering maker lab',
  },
  studentUnion: {
    src: '/src/assets/images/campus_student_union_1796708035685.jpg',
    alt: 'Students gathering and studying inside the glass-walled college student union commons',
  },
  academicHall: {
    src: '/src/assets/images/campus_academic_hall_1796708035362.jpg',
    alt: 'Classic collegiate red-brick academic hall and stone steps surrounded by autumn trees',
  },
  careerCommons: {
    src: '/src/assets/images/campus_career_commons_1796708036299.jpg',
    alt: 'Students and an advisor reviewing portfolios together at the university career center lounge',
  },
} as const satisfies Record<string, CampusPhotoAsset>;

export const CAMPUS_SPACE_GALLERY: CampusSpaceCard[] = [
  {
    id: 'space-library',
    title: 'Sterling Main Library',
    subtitle: 'Quiet reading halls & tutoring commons',
    photo: CAMPUS_PHOTOS.library,
    filterKeyword: 'Library',
  },
  {
    id: 'space-lab',
    title: 'Engineering Maker Lab',
    subtitle: 'Robotics builds & systems colloquiums',
    photo: CAMPUS_PHOTOS.engineeringLab,
    filterKeyword: 'Lab',
  },
  {
    id: 'space-union',
    title: 'Student Union Commons',
    subtitle: 'Club meetups & portfolio workshops',
    photo: CAMPUS_PHOTOS.studentUnion,
    filterKeyword: 'Student Union',
  },
  {
    id: 'space-hall',
    title: 'Academic & Advising Hall',
    subtitle: 'Registration, aid & graduation milestones',
    photo: CAMPUS_PHOTOS.academicHall,
    filterKeyword: '',
    targetSection: 'deadlines',
  },
  {
    id: 'space-career',
    title: 'Career & Mentoring Lounge',
    subtitle: 'Internships, research & fellowships',
    photo: CAMPUS_PHOTOS.careerCommons,
    filterKeyword: '',
    targetSection: 'opportunities',
  },
];

export function getFacilityCampusPhoto(facilityId: string): CampusPhotoAsset {
  switch (facilityId) {
    case 'fac-library':
      return CAMPUS_PHOTOS.library;
    case 'fac-union':
      return CAMPUS_PHOTOS.studentUnion;
    case 'fac-gates':
      return CAMPUS_PHOTOS.engineeringLab;
    case 'fac-wellness':
      return CAMPUS_PHOTOS.quadHero;
    case 'fac-registrar':
    default:
      return CAMPUS_PHOTOS.academicHall;
  }
}

export function getListingCampusPhoto(listing: Listing): CampusPhotoAsset {
  const haystack = `${listing.location} ${listing.category} ${listing.title}`.toLowerCase();

  if (haystack.includes('library') || haystack.includes('tutor')) {
    return CAMPUS_PHOTOS.library;
  }
  if (
    haystack.includes('robotics') ||
    haystack.includes('maker') ||
    haystack.includes('gates') ||
    haystack.includes('engineering') ||
    haystack.includes('systems')
  ) {
    return CAMPUS_PHOTOS.engineeringLab;
  }
  if (
    haystack.includes('union') ||
    haystack.includes('culture') ||
    haystack.includes('quad')
  ) {
    return CAMPUS_PHOTOS.studentUnion;
  }
  if (listing.type === 'opportunity' || haystack.includes('resume') || haystack.includes('career')) {
    return CAMPUS_PHOTOS.careerCommons;
  }
  if (listing.type === 'deadline') {
    return CAMPUS_PHOTOS.academicHall;
  }
  return CAMPUS_PHOTOS.quadHero;
}
