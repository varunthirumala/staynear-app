export type RoomType = 'private' | 'studio' | 'shared' | 'ensuite';
export type FurnishingType = 'furnished' | 'semi-furnished' | 'unfurnished';
export type RoomStatus = 'available' | 'reserved' | 'rented';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';
export type SortOption = 'nearest' | 'rent_asc' | 'rent_desc' | 'newest';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface RoomPhotoItem {
  id: string;
  imageUrl: string;
  caption: string;
  sortOrder: number;
}

export interface RoomListing {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  monthlyRent: number;
  securityDeposit: number;
  currency: CurrencyCode;
  roomType: RoomType;
  furnishing: FurnishingType;
  highStayHub: string;
  locationLabel: string;
  lat: number;
  lng: number;
  areaSqFt: number;
  amenities: string[];
  utilitiesIncluded: boolean;
  availableFrom: string;
  status: RoomStatus;
  coverImage: string;
  galleryImages?: string[];
  createdAtMs: number;
  source: 'firestore' | 'seed' | 'local';
}

export interface RoomWithDistance extends RoomListing {
  distanceKm: number;
}

export interface RoomFilters {
  query: string;
  highStayHub: string;
  roomType: RoomType | 'all';
  furnishing: FurnishingType | 'all';
  maxRent: number | null;
  maxDistanceKm: number | null;
  utilitiesOnly: boolean;
  sortBy: SortOption;
}

export interface RoomDraftInput {
  ownerName: string;
  title: string;
  description: string;
  monthlyRent: number;
  securityDeposit: number;
  currency: CurrencyCode;
  roomType: RoomType;
  furnishing: FurnishingType;
  highStayHub: string;
  locationLabel: string;
  lat: number;
  lng: number;
  areaSqFt: number;
  amenities: string[];
  utilitiesIncluded: boolean;
  availableFrom: string;
  coverImage: string;
  extraImages: string[];
}

export interface RoomInquiry {
  id: string;
  roomId: string;
  roomTitle: string;
  roomOwnerId: string;
  renterId: string;
  renterName: string;
  renterContact: string;
  moveInDate: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
  source: 'firestore' | 'local';
}

export interface InquiryDraftInput {
  renterName: string;
  renterContact: string;
  moveInDate: string;
  message: string;
}

export interface HighStayHubInfo {
  name: string;
  tagline: string;
  lat: number;
  lng: number;
  avgCommuteMin: number;
}

export type ActiveTab = 'explore' | 'hubs' | 'saved' | 'owner';
export type ExploreLayout = 'split' | 'grid' | 'map';
