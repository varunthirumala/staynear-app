import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortRooms,
  formatCurrency,
  formatDistance,
  haversineDistanceKm,
  projectPointsToViewport,
  sanitizeAmenities,
  validateInquiryInput,
  validateRoomInput,
} from './roomLogic';
import type { RoomDraftInput, RoomFilters, RoomListing } from '../types/room';

const sampleRooms: RoomListing[] = [
  {
    id: 'r1',
    ownerId: 'owner-1',
    ownerName: 'Maya Patel',
    title: 'Sunlit Corner Studio near Transit',
    description: 'Bright furnished studio room two minutes from the main transit corridor.',
    monthlyRent: 1400,
    securityDeposit: 1400,
    currency: 'USD',
    roomType: 'studio',
    furnishing: 'furnished',
    highStayHub: 'Downtown Core',
    locationLabel: 'Downtown Core, Metro Center',
    lat: 37.7897,
    lng: -122.4014,
    areaSqFt: 380,
    amenities: ['High-Speed Wi-Fi', 'Study Desk'],
    utilitiesIncluded: true,
    availableFrom: '2026-12-15',
    status: 'available',
    coverImage: '/src/assets/images/test1.jpg',
    createdAtMs: 2000,
    source: 'seed',
  },
  {
    id: 'r2',
    ownerId: 'owner-2',
    ownerName: 'Daniel Park',
    title: 'Quiet Private Room near Campus',
    description: 'Clean furnished bedroom with oak desk and daylight windows near campus.',
    monthlyRent: 950,
    securityDeposit: 950,
    currency: 'USD',
    roomType: 'private',
    furnishing: 'semi-furnished',
    highStayHub: 'University District',
    locationLabel: 'University District, North Gate',
    lat: 37.8719,
    lng: -122.2585,
    areaSqFt: 240,
    amenities: ['Laundry', 'Kitchen Access'],
    utilitiesIncluded: false,
    availableFrom: '2026-12-20',
    status: 'available',
    coverImage: '/src/assets/images/test2.jpg',
    createdAtMs: 3000,
    source: 'seed',
  },
  {
    id: 'r3',
    ownerId: 'owner-3',
    ownerName: 'Elena Cruz',
    title: 'Rented Room Should Not Appear',
    description: 'This room is already rented and should be filtered out of public results.',
    monthlyRent: 800,
    securityDeposit: 800,
    currency: 'USD',
    roomType: 'shared',
    furnishing: 'furnished',
    highStayHub: 'Downtown Core',
    locationLabel: 'Downtown Core',
    lat: 37.7897,
    lng: -122.4014,
    areaSqFt: 210,
    amenities: ['High-Speed Wi-Fi'],
    utilitiesIncluded: true,
    availableFrom: '2026-12-10',
    status: 'rented',
    coverImage: '/src/assets/images/test3.jpg',
    createdAtMs: 4000,
    source: 'seed',
  },
];

const defaultFilters: RoomFilters = {
  query: '',
  highStayHub: 'all',
  roomType: 'all',
  furnishing: 'all',
  maxRent: null,
  maxDistanceKm: null,
  utilitiesOnly: false,
  sortBy: 'nearest',
};

test('haversineDistanceKm calculates realistic distance between two coordinates', () => {
  const zero = haversineDistanceKm({ lat: 37.7897, lng: -122.4014 }, { lat: 37.7897, lng: -122.4014 });
  assert.equal(zero, 0);

  const dist = haversineDistanceKm({ lat: 37.7897, lng: -122.4014 }, { lat: 37.8719, lng: -122.2585 });
  assert.ok(dist > 14 && dist < 17, `Expected ~15.5km, got ${dist}`);
});

test('formatDistance and formatCurrency format values cleanly in INR and USD', () => {
  assert.equal(formatDistance(0.45), '450 m away');
  assert.equal(formatDistance(2.4), '2.4 km away');
  assert.equal(formatCurrency(12500), '₹12,500');
  assert.equal(formatCurrency(125000, 'INR'), '₹1,25,000');
  assert.equal(formatCurrency(1450, 'USD'), '$1,450');
});

test('filterAndSortRooms excludes non-available rooms and sorts by distance or rent', () => {
  const origin = { lat: 37.7897, lng: -122.4014 };
  const nearest = filterAndSortRooms(sampleRooms, defaultFilters, origin);
  assert.equal(nearest.length, 2);
  assert.equal(nearest[0].id, 'r1');
  assert.equal(nearest[1].id, 'r2');

  const within5km = filterAndSortRooms(sampleRooms, { ...defaultFilters, maxDistanceKm: 5 }, origin);
  assert.equal(within5km.length, 1);
  assert.equal(within5km[0].id, 'r1');

  const byLowestRent = filterAndSortRooms(sampleRooms, { ...defaultFilters, sortBy: 'rent_asc' }, origin);
  assert.equal(byLowestRent[0].id, 'r2');

  const byUtilities = filterAndSortRooms(sampleRooms, { ...defaultFilters, utilitiesOnly: true }, origin);
  assert.equal(byUtilities.length, 1);
  assert.equal(byUtilities[0].id, 'r1');
});

test('validateRoomInput enforces INR schema bounds and catches missing fields', () => {
  const validDraft: RoomDraftInput = {
    ownerName: 'Aarav Sharma',
    title: 'Sunlit Private Room near HITEC City',
    description: 'Modern bright private room with fast Wi-Fi, power backup, study desk, and balcony view.',
    monthlyRent: 14500,
    securityDeposit: 29000,
    currency: 'INR',
    roomType: 'private',
    furnishing: 'furnished',
    highStayHub: 'Hyderabad',
    locationLabel: 'Madhapur, HITEC City, Hyderabad',
    lat: 17.4435,
    lng: 78.3772,
    areaSqFt: 280,
    amenities: ['High-Speed Wi-Fi', 'Power Backup'],
    utilitiesIncluded: true,
    availableFrom: '2026-12-20',
    coverImage: '/src/assets/images/sample.jpg',
    extraImages: [],
  };

  assert.deepEqual(validateRoomInput(validDraft), {});

  const invalidDraft: RoomDraftInput = {
    ...validDraft,
    title: 'Hi',
    description: 'Too short',
    monthlyRent: 100,
    coverImage: '',
    availableFrom: 'bad-date',
  };
  const errors = validateRoomInput(invalidDraft);
  assert.ok(errors.title);
  assert.ok(errors.description);
  assert.ok(errors.monthlyRent);
  assert.ok(errors.coverImage);
  assert.ok(errors.availableFrom);
});

test('validateInquiryInput rejects incomplete requests and accepts valid ones', () => {
  assert.deepEqual(
    validateInquiryInput({
      renterName: 'Alex Rivera',
      renterContact: 'alex@example.com',
      moveInDate: '2026-12-22',
      message: 'Hi! I would love to schedule a quick tour this Friday afternoon.',
    }),
    {},
  );

  const errors = validateInquiryInput({
    renterName: 'A',
    renterContact: '123',
    moveInDate: 'tomorrow',
    message: 'Hi',
  });
  assert.ok(errors.renterName);
  assert.ok(errors.renterContact);
  assert.ok(errors.moveInDate);
  assert.ok(errors.message);
});

test('sanitizeAmenities trims, filters empty entries, and caps at 12', () => {
  const raw = Array.from({ length: 16 }, (_, i) => `  Amenity ${i + 1}  `);
  raw.push('   ');
  const cleaned = sanitizeAmenities(raw);
  assert.equal(cleaned.length, 12);
  assert.equal(cleaned[0], 'Amenity 1');
});

test('projectPointsToViewport places points within padded viewport bounds', () => {
  const ref = { lat: 37.78, lng: -122.41 };
  const result = projectPointsToViewport(
    [
      { id: 'north-east', lat: 37.87, lng: -122.25 },
      { id: 'south-west', lat: 37.75, lng: -122.45 },
    ],
    ref,
  );
  assert.equal(result.pins.length, 2);
  for (const pin of result.pins) {
    assert.ok(pin.xPercent >= 14 && pin.xPercent <= 86);
    assert.ok(pin.yPercent >= 18 && pin.yPercent <= 82);
  }
  const ne = result.pins.find((p) => p.id === 'north-east')!;
  const sw = result.pins.find((p) => p.id === 'south-west')!;
  assert.ok(ne.xPercent > sw.xPercent, 'East should be right of West');
  assert.ok(ne.yPercent < sw.yPercent, 'North should be above South');
});

