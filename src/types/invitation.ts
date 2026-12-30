import type { Timestamp } from 'firebase/firestore';

export type EventCategoryId =
  | 'wedding'
  | 'khitanan'
  | 'tasyakuran'
  | 'halal_bihalal'
  | 'birthday'
  | 'aqiqah'
  | 'pengajian'
  | 'reunion'
  | 'seminar'
  | 'gathering'
  | 'meeting'
  | 'custom';

export type InvitationStatus = 'draft' | 'published' | 'archived' | 'expired';

export type AttendanceStatus = 'hadir' | 'tidak_hadir' | 'belum_pasti';
export type GuestAttendanceStatus = 'pending' | AttendanceStatus;

export type SectionKey =
  | 'cover'
  | 'hero'
  | 'greeting'
  | 'eventDetails'
  | 'countdown'
  | 'location'
  | 'story'
  | 'gallery'
  | 'rsvp'
  | 'wishes'
  | 'closing';

export type OrnamentKey =
  | 'none'
  | 'floral'
  | 'islamic-arch'
  | 'geometric-gold'
  | 'batik-frame'
  | 'confetti';

export type FontKey =
  | 'ubuntu'
  | 'jakarta'
  | 'playfair'
  | 'cormorant'
  | 'amiri'
  | 'great-vibes';

export type AnimationKey = 'none' | 'fade' | 'fade-up' | 'zoom';

export interface DesignSettings {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  backgroundMode: 'solid' | 'gradient' | 'image';
  backgroundImageUrl?: string;
  fontHeading: FontKey;
  fontBody: FontKey;
  fontScale: 'compact' | 'normal' | 'large';
  ornament: OrnamentKey;
  animation: AnimationKey;
  layoutVariant: 'clean' | 'centered' | 'framed' | 'card';
  musicUrl?: string;
}

export interface InvitationSettings {
  allowRsvp: boolean;
  allowWishes: boolean;
  moderateWishes: boolean;
  showGuestbookPublic: boolean;
  whatsappMessage: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  organization: string;
  defaultWhatsappMessage: string;
  role: 'user';
  isActive: boolean;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface InvitationDoc {
  id: string;
  ownerId: string;
  title: string;
  category: EventCategoryId;
  slug: string;
  templateId: string;
  status: InvitationStatus;
  eventData: Record<string, string>;
  designSettings: DesignSettings;
  sections: SectionKey[];
  enabledSections: Record<string, boolean>;
  settings: InvitationSettings;
  coverPhotoUrl: string;
  viewsCount: number;
  archivedByAdmin?: boolean;
  archivedReason?: string;
  publishedAt?: Timestamp | string | null;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface InvitationMediaDoc {
  id: string;
  invitationId: string;
  ownerId: string;
  kind: 'cover' | 'gallery' | 'bg';
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  dataBase64: string;
  caption: string;
  sortOrder: number;
  createdAt?: Timestamp | string | null;
}

export interface GalleryItem {
  id: string;
  url: string;
  caption: string;
  sortOrder: number;
}

export interface GuestDoc {
  id: string;
  invitationId: string;
  ownerId: string;
  guestName: string;
  guestCode: string;
  phone: string;
  note: string;
  attendanceStatus: GuestAttendanceStatus;
  numberOfGuests: number;
  createdAt?: Timestamp | string | null;
}

export interface RsvpDoc {
  id: string;
  invitationId: string;
  ownerId: string;
  guestName: string;
  guestCode: string;
  attendanceStatus: AttendanceStatus;
  numberOfGuests: number;
  message: string;
  createdAt?: Timestamp | string | null;
}

export interface WishDoc {
  id: string;
  invitationId: string;
  ownerId?: string;
  guestName: string;
  message: string;
  isApproved: boolean;
  createdAt?: Timestamp | string | null;
}

export interface TemplateDoc {
  id: string;
  name: string;
  styleKey: string;
  description: string;
  categories: EventCategoryId[];
  configuration: DesignSettings;
  isActive: boolean;
  createdAt?: Timestamp | string | null;
}

export interface PlatformSettingsDoc {
  appName: string;
  tagline: string;
  supportText: string;
  maxFreeInvitations: number;
  disabledCategories: string[];
  updatedAt?: Timestamp | string | null;
}

export interface AdminAuditLog {
  id: string;
  actorUid?: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  targetEmail?: string;
  targetTitle?: string;
  targetSlug?: string;
  targetOwnerId?: string;
  archivedInvitationIds?: string[];
  archivedInvitationsCount?: number;
  reason?: string;
  detail: string;
  createdAt: string | null;
}

export interface PersonalizedGuest {
  guestName: string;
  guestCode: string;
  attendanceStatus: GuestAttendanceStatus;
  numberOfGuests: number;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  mood?: string;
  categories?: EventCategoryId[];
  url: string;
}
