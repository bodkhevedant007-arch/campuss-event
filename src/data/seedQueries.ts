import type { CampusQuery, QueryCategory } from '../types/campus';

export const QUERY_CATEGORIES: QueryCategory[] = [
  'Schedule & Venue',
  'Registration & Eligibility',
  'Prerequisites & Materials',
  'Accessibility & Logistics',
  'General',
];

export function createSeedQueries(): CampusQuery[] {
  const now = Date.now();

  return [
    {
      id: 'seed-qry-1',
      listingId: 'seed-evt-1',
      listingTitle: 'Winter AI & Systems Engineering Colloquium',
      category: 'Schedule & Venue',
      authorName: 'Nadia Patel',
      authorRole: 'Junior · Data Science',
      question:
        'Will the keynote and live hardware demos in Gates Hall Auditorium 102 be recorded for students who have a lab conflict at 4:30 PM?',
      upvoteCount: 8,
      replies: [
        {
          id: 'seed-rep-1',
          authorName: 'Department of Computer Science',
          authorRole: 'Event Organizer',
          isOrganizer: true,
          body: 'Yes — the keynote will be recorded and uploaded to the CS colloquium portal within 48 hours, though the interactive demo booths are in-person only.',
          createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
        },
      ],
      createdAt: new Date(now - 1000 * 60 * 60 * 14).toISOString(),
    },
    {
      id: 'seed-qry-2',
      listingId: 'seed-evt-2',
      listingTitle: 'Portfolio & Technical Resume Critique Night',
      category: 'Prerequisites & Materials',
      authorName: 'Devon Ortiz',
      authorRole: 'Sophomore · Computer Engineering',
      question:
        'Do we need to print physical copies of our resume beforehand, or can mentors review a PDF or GitHub portfolio on a laptop?',
      upvoteCount: 6,
      replies: [
        {
          id: 'seed-rep-2',
          authorName: 'Center for Career Development',
          authorRole: 'Event Organizer',
          isOrganizer: true,
          body: 'Either works! Bringing one printed copy helps mentors mark up bullet points quickly, and laptops are welcome for live portfolio walkthroughs.',
          createdAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
        },
      ],
      createdAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: 'seed-qry-3',
      listingId: 'seed-evt-3',
      listingTitle: 'Campus Robotics Club Open Build Session',
      category: 'Registration & Eligibility',
      authorName: 'Samira Kim',
      authorRole: 'Freshman · Undeclared Engineering',
      question:
        'Can first-year students without prior CAD or soldering experience still join this open build night, or is there a safety orientation first?',
      upvoteCount: 5,
      replies: [
        {
          id: 'seed-rep-3',
          authorName: 'Autonomous Robotics Society',
          authorRole: 'Club Lead',
          isOrganizer: true,
          body: 'All experience levels are welcome! We run a quick 10-minute Maker Lab safety briefing right at 7:00 PM before stations open.',
          createdAt: new Date(now - 1000 * 60 * 60 * 28).toISOString(),
        },
      ],
      createdAt: new Date(now - 1000 * 60 * 60 * 36).toISOString(),
    },
    {
      id: 'seed-qry-4',
      listingId: 'seed-evt-4',
      listingTitle: 'Annual Global Culture & Food Showcase',
      category: 'Accessibility & Logistics',
      authorName: 'Leo Morales',
      authorRole: 'Senior · Sociology',
      question:
        'Will allergen labels (gluten-free, nut-free, vegetarian/halal) be posted at the regional tasting booths on the Memorial Quad Pavilion?',
      upvoteCount: 4,
      replies: [],
      createdAt: new Date(now - 1000 * 60 * 60 * 9).toISOString(),
    },
  ];
}
