import type { GeoPoint, HighStayHubInfo, RoomListing } from '../types/room';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_sunlit_loft_1796725905479.jpg';

export const DEFAULT_USER_LOCATION: GeoPoint = {
  lat: 20.5937,
  lng: 78.9629,
};

export const DEFAULT_LOCATION_NAME = 'India';
export const DEFAULT_INDIA_ZOOM = 5;
export const CITY_FOCUS_ZOOM = 12;

export const HIGH_STAY_HUBS: HighStayHubInfo[] = [
  {
    name: 'Bengaluru',
    tagline: 'IT parks, startups, and metro corridors across Koramangala, Indiranagar & Whitefield',
    lat: 12.9352,
    lng: 77.6245,
    avgCommuteMin: 12,
  },
  {
    name: 'Hyderabad',
    tagline: 'Tech campuses, hostels, and rooms around HITEC City, Madhapur & Gachibowli',
    lat: 17.4435,
    lng: 78.3772,
    avgCommuteMin: 10,
  },
  {
    name: 'Mumbai',
    tagline: 'Metro and local rail-connected stays near Andheri, Powai, Bandra & BKC',
    lat: 19.1197,
    lng: 72.9051,
    avgCommuteMin: 15,
  },
  {
    name: 'Delhi NCR',
    tagline: 'Metro-linked rooms near Gurugram Cyber City, Noida Sector 62 & South Delhi',
    lat: 28.4595,
    lng: 77.0266,
    avgCommuteMin: 14,
  },
  {
    name: 'Pune',
    tagline: 'Student and IT corridors across Hinjewadi, Baner, Kharadi & Viman Nagar',
    lat: 18.5913,
    lng: 73.7389,
    avgCommuteMin: 11,
  },
  {
    name: 'Chennai',
    tagline: 'OMR IT Expressway, Tidel Park, Guindy & Velachery residential stays',
    lat: 12.9791,
    lng: 80.2185,
    avgCommuteMin: 12,
  },
];

export const AVAILABLE_AMENITIES = [
  'High-Speed Wi-Fi',
  'Air Conditioning',
  'Attached Bath',
  'Power Backup',
  'RO Drinking Water',
  'Study Desk',
  'Washing Machine',
  'Kitchen Access',
  'Near Metro',
  'Two-Wheeler Parking',
  '24/7 Security / CCTV',
  'Balcony',
];

// No pre-listed demo rooms — only real owner-uploaded rooms appear on StayNear.
export const SEED_ROOMS: RoomListing[] = [];
