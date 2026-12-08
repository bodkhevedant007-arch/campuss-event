import type { CampusReview } from '../types/campus';

export function createSeedReviews(): CampusReview[] {
  const now = Date.now();

  return [
    {
      id: 'seed-rev-1',
      listingId: 'seed-evt-1',
      listingTitle: 'Winter AI & Systems Engineering Colloquium',
      reviewerName: 'Elena Vance',
      reviewerRole: 'Senior · Computer Science',
      rating: 5,
      comment:
        'Last semester’s hardware demos were super engaging and the faculty Q&A helped me pick my capstone topic. Arrive 10 minutes early for front seats in Gates 102.',
      helpfulCount: 14,
      createdAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
    },
    {
      id: 'seed-rev-2',
      listingId: 'seed-evt-2',
      listingTitle: 'Portfolio & Technical Resume Critique Night',
      reviewerName: 'Marcus Chen',
      reviewerRole: 'Junior · Mechanical Engineering',
      rating: 5,
      comment:
        'Got concrete line-by-line feedback on my project portfolio from two alumni engineers. Worth bringing both a printed copy and a laptop.',
      helpfulCount: 9,
      createdAt: new Date(now - 1000 * 60 * 60 * 42).toISOString(),
    },
    {
      id: 'seed-rev-3',
      listingId: 'seed-evt-3',
      listingTitle: 'Campus Robotics Club Open Build Session',
      reviewerName: 'Priya Nair',
      reviewerRole: 'Sophomore · Electrical Engineering',
      rating: 4,
      comment:
        'Very welcoming to first-time builders! Mentors walked us through PCB soldering and rover sensor calibration.',
      helpfulCount: 7,
      createdAt: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
    },
    {
      id: 'seed-rev-4',
      listingId: 'seed-opp-2',
      listingTitle: 'Human-Computer Interaction Lab Research Assistant',
      reviewerName: 'Jordan Brooks',
      reviewerRole: 'Graduate Student · Information Science',
      rating: 5,
      comment:
        'Flexible 10-hour weekly schedule that fits cleanly around midterms, and great mentorship from the lab leads.',
      helpfulCount: 11,
      createdAt: new Date(now - 1000 * 60 * 60 * 96).toISOString(),
    },
  ];
}
