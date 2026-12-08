import type {
  CurrencyCode,
  FurnishingType,
  GeoPoint,
  InquiryDraftInput,
  RoomDraftInput,
  RoomFilters,
  RoomListing,
  RoomType,
  RoomWithDistance,
} from '../types/room';

const EARTH_RADIUS_KM = 6371;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function haversineDistanceKm(origin: GeoPoint, target: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(target.lat - origin.lat);
  const dLng = toRad(target.lng - origin.lng);
  const lat1 = toRad(origin.lat);
  const lat2 = toRad(target.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return 'Nearby';
  if (km < 1) {
    return `${Math.max(100, Math.round(km * 1000))} m away`;
  }
  return `${km.toFixed(1)} km away`;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const symbols: Record<CurrencyCode, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
  };
  const symbol = symbols[currency] ?? '₹';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${symbol}${Math.round(amount).toLocaleString(locale)}`;
}

export function formatRoomTypeLabel(type: RoomType): string {
  const labels: Record<RoomType, string> = {
    private: 'Private Room',
    studio: 'Studio',
    shared: 'Shared Suite',
    ensuite: 'Ensuite Room',
  };
  return labels[type];
}

export function formatFurnishingLabel(furnishing: FurnishingType): string {
  const labels: Record<FurnishingType, string> = {
    furnished: 'Furnished',
    'semi-furnished': 'Semi-Furnished',
    unfurnished: 'Unfurnished',
  };
  return labels[furnishing];
}

export function filterAndSortRooms(
  rooms: RoomListing[],
  filters: RoomFilters,
  referenceLocation: GeoPoint,
): RoomWithDistance[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const enriched: RoomWithDistance[] = rooms
    .filter((room) => room.status === 'available')
    .map((room) => ({
      ...room,
      distanceKm: haversineDistanceKm(referenceLocation, { lat: room.lat, lng: room.lng }),
    }));

  const filtered = enriched.filter((room) => {
    if (filters.highStayHub && filters.highStayHub !== 'all' && room.highStayHub !== filters.highStayHub) {
      return false;
    }
    if (filters.roomType !== 'all' && room.roomType !== filters.roomType) {
      return false;
    }
    if (filters.furnishing !== 'all' && room.furnishing !== filters.furnishing) {
      return false;
    }
    if (filters.maxRent !== null && room.monthlyRent > filters.maxRent) {
      return false;
    }
    if (filters.maxDistanceKm !== null && room.distanceKm > filters.maxDistanceKm) {
      return false;
    }
    if (filters.utilitiesOnly && !room.utilitiesIncluded) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const searchable = [
        room.title,
        room.locationLabel,
        room.highStayHub,
        room.description,
        room.amenities.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'nearest':
        return a.distanceKm - b.distanceKm || a.monthlyRent - b.monthlyRent;
      case 'rent_asc':
        return a.monthlyRent - b.monthlyRent || a.distanceKm - b.distanceKm;
      case 'rent_desc':
        return b.monthlyRent - a.monthlyRent || a.distanceKm - b.distanceKm;
      case 'newest':
        return b.createdAtMs - a.createdAtMs;
      default:
        return a.distanceKm - b.distanceKm;
    }
  });
}

export type ValidationErrors<T> = Partial<Record<keyof T, string>>;

/**
 * Validates outgoing room listing payloads against firebase-blueprint.json bounds verbatim.
 */
export function validateRoomInput(input: RoomDraftInput): ValidationErrors<RoomDraftInput> {
  const errors: ValidationErrors<RoomDraftInput> = {};

  const ownerName = input.ownerName.trim();
  if (ownerName.length < 2 || ownerName.length > 80) {
    errors.ownerName = 'Owner name must be between 2 and 80 characters.';
  }

  const title = input.title.trim();
  if (title.length < 5 || title.length > 100) {
    errors.title = 'Room title must be between 5 and 100 characters.';
  }

  const description = input.description.trim();
  if (description.length < 20 || description.length > 1500) {
    errors.description = 'Description must be between 20 and 1,500 characters.';
  }

  if (!Number.isFinite(input.monthlyRent) || input.monthlyRent < 500 || input.monthlyRent > 500000) {
    errors.monthlyRent = 'Monthly rent must be between ₹500 and ₹5,00,000.';
  }

  if (
    !Number.isFinite(input.securityDeposit) ||
    input.securityDeposit < 0 ||
    input.securityDeposit > 2000000
  ) {
    errors.securityDeposit = 'Security deposit must be between ₹0 and ₹20,00,000.';
  }

  if (!Number.isFinite(input.areaSqFt) || input.areaSqFt < 60 || input.areaSqFt > 5000) {
    errors.areaSqFt = 'Room area must be between 60 and 5,000 sq ft.';
  }

  const highStayHub = input.highStayHub.trim();
  if (highStayHub.length < 2 || highStayHub.length > 80) {
    errors.highStayHub = 'Select or enter a high-stay location hub (2–80 characters).';
  }

  const locationLabel = input.locationLabel.trim();
  if (locationLabel.length < 3 || locationLabel.length > 160) {
    errors.locationLabel = 'Enter a neighborhood or street address (3–160 characters).';
  }

  if (!Number.isFinite(input.lat) || input.lat < -90 || input.lat > 90) {
    errors.lat = 'Latitude must be between -90 and 90.';
  }

  if (!Number.isFinite(input.lng) || input.lng < -180 || input.lng > 180) {
    errors.lng = 'Longitude must be between -180 and 180.';
  }

  if (!DATE_REGEX.test(input.availableFrom)) {
    errors.availableFrom = 'Choose a valid availability date (YYYY-MM-DD).';
  }

  if (input.amenities.length > 12) {
    errors.amenities = 'Select up to 12 amenities.';
  }

  const coverImage = input.coverImage.trim();
  if (coverImage.length < 1) {
    errors.coverImage = 'Upload at least one room photo.';
  } else if (coverImage.length > 200000) {
    errors.coverImage = 'Primary room photo is too large. Please upload a smaller image.';
  }

  return errors;
}

export function validateInquiryInput(input: InquiryDraftInput): ValidationErrors<InquiryDraftInput> {
  const errors: ValidationErrors<InquiryDraftInput> = {};

  const renterName = input.renterName.trim();
  if (renterName.length < 2 || renterName.length > 80) {
    errors.renterName = 'Please enter your name (2–80 characters).';
  }

  const renterContact = input.renterContact.trim();
  if (renterContact.length < 5 || renterContact.length > 120) {
    errors.renterContact = 'Please enter a valid phone number or email address.';
  }

  if (!DATE_REGEX.test(input.moveInDate)) {
    errors.moveInDate = 'Please select your target move-in date.';
  }

  const message = input.message.trim();
  if (message.length < 10 || message.length > 800) {
    errors.message = 'Please include a brief note (10–800 characters).';
  }

  return errors;
}

export function sanitizeAmenities(amenities: string[]): string[] {
  return amenities
    .map((item) => item.trim().slice(0, 40))
    .filter((item) => item.length > 0)
    .slice(0, 12);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface ProjectedPin {
  id: string;
  xPercent: number;
  yPercent: number;
}

/**
 * Projects geographic coordinates onto a padded [12..88]% 2D viewport box
 * so nearby rooms remain spatially browsable if external map tiles cannot load.
 */
export function projectPointsToViewport(
  points: Array<{ id: string; lat: number; lng: number }>,
  reference: GeoPoint,
): { userPos: { xPercent: number; yPercent: number }; pins: ProjectedPin[] } {
  const allLats = [reference.lat, ...points.map((p) => p.lat)];
  const allLngs = [reference.lng, ...points.map((p) => p.lng)];

  const minLat = Math.min(...allLats);
  const maxLat = Math.max(...allLats);
  const minLng = Math.min(...allLngs);
  const maxLng = Math.max(...allLngs);

  const latSpan = Math.max(maxLat - minLat, 0.01);
  const lngSpan = Math.max(maxLng - minLng, 0.01);

  const toPercent = (lat: number, lng: number) => {
    const xRaw = (lng - minLng) / lngSpan;
    const yRaw = 1 - (lat - minLat) / latSpan;
    return {
      xPercent: Math.round((14 + xRaw * 72) * 10) / 10,
      yPercent: Math.round((18 + yRaw * 64) * 10) / 10,
    };
  };

  return {
    userPos: toPercent(reference.lat, reference.lng),
    pins: points.map((p) => ({
      id: p.id,
      ...toPercent(p.lat, p.lng),
    })),
  };
}

