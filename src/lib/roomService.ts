import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  CurrencyCode,
  FurnishingType,
  InquiryDraftInput,
  RoomDraftInput,
  RoomInquiry,
  RoomListing,
  RoomStatus,
  RoomType,
} from '../types/room';
import { sanitizeAmenities } from '../utils/roomLogic';

const LOCAL_ROOMS_KEY = 'staynear_local_rooms_v1';
const LOCAL_SAVED_KEY = 'staynear_saved_rooms_v1';
const LOCAL_INQUIRIES_KEY = 'staynear_inquiries_v1';

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  return Date.now();
}

function mapDocToRoom(id: string, data: DocumentData): RoomListing {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    ownerName: String(data.ownerName ?? 'Room Owner'),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    monthlyRent: Number(data.monthlyRent ?? 0),
    securityDeposit: Number(data.securityDeposit ?? 0),
    currency: (data.currency as CurrencyCode) ?? 'INR',
    roomType: (data.roomType as RoomType) ?? 'private',
    furnishing: (data.furnishing as FurnishingType) ?? 'furnished',
    highStayHub: String(data.highStayHub ?? ''),
    locationLabel: String(data.locationLabel ?? ''),
    lat: Number(data.lat ?? 0),
    lng: Number(data.lng ?? 0),
    areaSqFt: Number(data.areaSqFt ?? 200),
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    utilitiesIncluded: Boolean(data.utilitiesIncluded),
    availableFrom: String(data.availableFrom ?? ''),
    status: (data.status as RoomStatus) ?? 'available',
    coverImage: String(data.coverImage ?? ''),
    createdAtMs: timestampToMs(data.createdAt),
    source: 'firestore',
  };
}

export async function fetchPublicRoomsFromFirestore(): Promise<RoomListing[]> {
  const path = 'rooms';
  try {
    const q = query(collection(db, path), where('status', '==', 'available'), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => mapDocToRoom(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerRoomsFromFirestore(ownerId: string): Promise<RoomListing[]> {
  const path = 'rooms';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => mapDocToRoom(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRoomGalleryFromFirestore(roomId: string): Promise<string[]> {
  const path = `rooms/${roomId}/photos`;
  try {
    const q = query(collection(db, 'rooms', roomId, 'photos'), where('roomId', '==', roomId), limit(8));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({
        url: String(d.data().imageUrl ?? ''),
        order: Number(d.data().sortOrder ?? 0),
      }))
      .sort((a, b) => a.order - b.order)
      .map((item) => item.url)
      .filter((url) => url.length > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishRoomToFirestore(
  draft: RoomDraftInput,
  user: User,
): Promise<RoomListing> {
  const roomId = generateSafeId('room');
  const roomPath = `rooms/${roomId}`;
  const cleanAmenities = sanitizeAmenities(draft.amenities);

  const payload = {
    ownerId: user.uid,
    ownerName: draft.ownerName.trim().slice(0, 80),
    title: draft.title.trim().slice(0, 100),
    description: draft.description.trim().slice(0, 1500),
    monthlyRent: Math.round(draft.monthlyRent),
    securityDeposit: Math.round(draft.securityDeposit),
    currency: draft.currency,
    roomType: draft.roomType,
    furnishing: draft.furnishing,
    highStayHub: draft.highStayHub.trim().slice(0, 80),
    locationLabel: draft.locationLabel.trim().slice(0, 160),
    lat: Number(draft.lat.toFixed(6)),
    lng: Number(draft.lng.toFixed(6)),
    areaSqFt: Math.round(draft.areaSqFt),
    amenities: cleanAmenities,
    utilitiesIncluded: Boolean(draft.utilitiesIncluded),
    availableFrom: draft.availableFrom.trim().slice(0, 10),
    status: 'available' as RoomStatus,
    coverImage: draft.coverImage.trim().slice(0, 200000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', roomId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, roomPath);
  }

  // Persist up to 4 additional gallery photos in subcollection
  const extras = draft.extraImages
    .map((img) => img.trim())
    .filter((img) => img.length > 0 && img.length <= 200000)
    .slice(0, 4);

  for (let i = 0; i < extras.length; i += 1) {
    const photoId = generateSafeId(`photo-${i}`);
    const photoPath = `rooms/${roomId}/photos/${photoId}`;
    try {
      await setDoc(doc(db, 'rooms', roomId, 'photos', photoId), {
        roomId,
        ownerId: user.uid,
        imageUrl: extras[i],
        caption: `Room view ${i + 2}`,
        sortOrder: i + 1,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, photoPath);
    }
  }

  return {
    id: roomId,
    ownerId: payload.ownerId,
    ownerName: payload.ownerName,
    title: payload.title,
    description: payload.description,
    monthlyRent: payload.monthlyRent,
    securityDeposit: payload.securityDeposit,
    currency: payload.currency,
    roomType: payload.roomType,
    furnishing: payload.furnishing,
    highStayHub: payload.highStayHub,
    locationLabel: payload.locationLabel,
    lat: payload.lat,
    lng: payload.lng,
    areaSqFt: payload.areaSqFt,
    amenities: payload.amenities,
    utilitiesIncluded: payload.utilitiesIncluded,
    availableFrom: payload.availableFrom,
    status: payload.status,
    coverImage: payload.coverImage,
    galleryImages: [payload.coverImage, ...extras],
    createdAtMs: Date.now(),
    source: 'firestore',
  };
}

export async function updateRoomStatusInFirestore(
  roomId: string,
  status: RoomStatus,
): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRoomFromFirestore(roomId: string): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitInquiryToFirestore(
  room: RoomListing,
  draft: InquiryDraftInput,
  user: User,
): Promise<RoomInquiry> {
  const inquiryId = generateSafeId('inq');
  const path = `rooms/${room.id}/inquiries/${inquiryId}`;

  const payload = {
    roomId: room.id,
    roomOwnerId: room.ownerId,
    renterId: user.uid,
    renterName: draft.renterName.trim().slice(0, 80),
    renterContact: draft.renterContact.trim().slice(0, 120),
    moveInDate: draft.moveInDate.trim().slice(0, 10),
    message: draft.message.trim().slice(0, 800),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', room.id, 'inquiries', inquiryId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: inquiryId,
    roomId: room.id,
    roomTitle: room.title,
    roomOwnerId: room.ownerId,
    renterId: user.uid,
    renterName: payload.renterName,
    renterContact: payload.renterContact,
    moveInDate: payload.moveInDate,
    message: payload.message,
    status: 'pending',
    createdAtMs: Date.now(),
    source: 'firestore',
  };
}

export async function fetchOwnerInquiriesFromFirestore(
  ownerRooms: RoomListing[],
  ownerUid: string,
): Promise<RoomInquiry[]> {
  const firestoreRooms = ownerRooms.filter((r) => r.source === 'firestore');
  const results: RoomInquiry[] = [];

  for (const room of firestoreRooms.slice(0, 10)) {
    const path = `rooms/${room.id}/inquiries`;
    try {
      const q = query(
        collection(db, 'rooms', room.id, 'inquiries'),
        where('roomOwnerId', '==', ownerUid),
        limit(25),
      );
      const snap = await getDocs(q);
      snap.docs.forEach((d) => {
        const data = d.data();
        results.push({
          id: d.id,
          roomId: room.id,
          roomTitle: room.title,
          roomOwnerId: String(data.roomOwnerId ?? ownerUid),
          renterId: String(data.renterId ?? ''),
          renterName: String(data.renterName ?? ''),
          renterContact: String(data.renterContact ?? ''),
          moveInDate: String(data.moveInDate ?? ''),
          message: String(data.message ?? ''),
          status: (data.status as RoomInquiry['status']) ?? 'pending',
          createdAtMs: timestampToMs(data.createdAt),
          source: 'firestore',
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  return results.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function updateInquiryStatusInFirestore(
  roomId: string,
  inquiryId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  const path = `rooms/${roomId}/inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSavedRoomIdsFromFirestore(userId: string): Promise<string[]> {
  const path = `users/${userId}/savedRooms`;
  try {
    const q = query(collection(db, 'users', userId, 'savedRooms'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleSavedRoomInFirestore(
  userId: string,
  room: RoomListing,
  shouldSave: boolean,
): Promise<void> {
  if (room.source !== 'firestore') return;
  const path = `users/${userId}/savedRooms/${room.id}`;
  try {
    if (shouldSave) {
      await setDoc(doc(db, 'users', userId, 'savedRooms', room.id), {
        userId,
        roomId: room.id,
        savedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', userId, 'savedRooms', room.id));
    }
  } catch (error) {
    handleFirestoreError(error, shouldSave ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

// --- Local storage persistence for instant guest preview & saved state ---
export function loadLocalRooms(): RoomListing[] {
  try {
    const raw = localStorage.getItem(LOCAL_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RoomListing[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalRooms(rooms: RoomListing[]): void {
  try {
    localStorage.setItem(LOCAL_ROOMS_KEY, JSON.stringify(rooms));
  } catch {
    // Ignore storage quota issues for large local previews
  }
}

export function createLocalPreviewRoom(draft: RoomDraftInput): RoomListing {
  const extras = draft.extraImages.filter((img) => img.trim().length > 0).slice(0, 4);
  return {
    id: generateSafeId('local-room'),
    ownerId: 'local-owner',
    ownerName: draft.ownerName.trim().slice(0, 80),
    title: draft.title.trim().slice(0, 100),
    description: draft.description.trim().slice(0, 1500),
    monthlyRent: Math.round(draft.monthlyRent),
    securityDeposit: Math.round(draft.securityDeposit),
    currency: draft.currency,
    roomType: draft.roomType,
    furnishing: draft.furnishing,
    highStayHub: draft.highStayHub.trim().slice(0, 80),
    locationLabel: draft.locationLabel.trim().slice(0, 160),
    lat: Number(draft.lat.toFixed(6)),
    lng: Number(draft.lng.toFixed(6)),
    areaSqFt: Math.round(draft.areaSqFt),
    amenities: sanitizeAmenities(draft.amenities),
    utilitiesIncluded: Boolean(draft.utilitiesIncluded),
    availableFrom: draft.availableFrom.trim().slice(0, 10),
    status: 'available',
    coverImage: draft.coverImage.trim(),
    galleryImages: [draft.coverImage.trim(), ...extras],
    createdAtMs: Date.now(),
    source: 'local',
  };
}

export function loadLocalSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function saveLocalSavedIds(ids: string[]): void {
  try {
    localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalInquiries(): RoomInquiry[] {
  try {
    const raw = localStorage.getItem(LOCAL_INQUIRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RoomInquiry[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalInquiries(inquiries: RoomInquiry[]): void {
  try {
    localStorage.setItem(LOCAL_INQUIRIES_KEY, JSON.stringify(inquiries));
  } catch {
    // Ignore storage quota issues
  }
}
