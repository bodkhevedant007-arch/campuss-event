export type ListingType = 'event' | 'deadline' | 'opportunity';

export type ActiveSection =
  | 'dashboard'
  | 'events'
  | 'deadlines'
  | 'opportunities'
  | 'saved'
  | 'reviews'
  | 'queries';

export type ViewMode = 'cards' | 'table';

export type DashboardTimeFilter = 'all' | 'week' | 'attending';

export interface StudentUser {
  name: string;
  email: string;
  studentId: string;
  major: string;
  loggedInAt: string;
}

export interface Listing {
  id: string;
  type: ListingType;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm
  lastDate?: string; // Optional last date to participate/register (YYYY-MM-DD or YYYY-MM-DDTHH:mm)
  category: string;
  location: string;
  link: string;
  organizer: string;
  attendanceCount: number;
  capacity: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListingFormValues {
  type: ListingType;
  title: string;
  description: string;
  date: string;
  time: string;
  lastDate: string;
  category: string;
  location: string;
  link: string;
  organizer: string;
  attendanceCount: string;
  capacity: string;
}

export type ListingFormErrors = Partial<Record<keyof ListingFormValues, string>>;

export interface FeedbackMessage {
  id: number;
  variant: 'success' | 'error';
  text: string;
}

export type SortOrder = 'soonest' | 'latest' | 'title';

export type NoticeCategory =
  | 'Library'
  | 'Transit'
  | 'Operations'
  | 'Health'
  | 'General';

export interface CampusNotice {
  id: string;
  title: string;
  body: string;
  department: string;
  category: NoticeCategory;
  createdAt: string;
}

export interface CampusFacility {
  id: string;
  name: string;
  shortCode: string;
  category: 'Library' | 'Student Life' | 'Academic' | 'Wellness' | 'Services';
  locationDetail: string;
  weekdayOpenHour: number; // 0-23
  weekdayCloseHour: number; // 1-24
  weekendOpenHour: number | null;
  weekendCloseHour: number | null;
  services: string;
  contact: string;
  searchMatchKeyword: string;
}

export interface CampusReview {
  id: string;
  listingId: string | null; // Linked event/opportunity/deadline ID, or null for general campus review
  listingTitle: string;
  reviewerName: string;
  reviewerRole: string;
  rating: number; // 1 to 5
  comment: string;
  helpfulCount: number;
  createdAt: string;
}

export type QueryCategory =
  | 'Schedule & Venue'
  | 'Registration & Eligibility'
  | 'Prerequisites & Materials'
  | 'Accessibility & Logistics'
  | 'General';

export interface QueryReply {
  id: string;
  authorName: string;
  authorRole: string;
  isOrganizer: boolean;
  body: string;
  createdAt: string;
}

export interface CampusQuery {
  id: string;
  listingId: string | null; // Linked event/listing ID, or null for general event query
  listingTitle: string;
  category: QueryCategory;
  authorName: string;
  authorRole: string;
  question: string;
  upvoteCount: number;
  replies: QueryReply[];
  createdAt: string;
}
