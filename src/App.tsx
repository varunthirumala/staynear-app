import { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { HeroSearch } from './components/HeroSearch';
import { HighStayHubsView } from './components/HighStayHubsView';
import { ListRoomModal } from './components/ListRoomModal';
import { OwnerPortalView } from './components/OwnerPortalView';
import { RoomCard } from './components/RoomCard';
import { RoomDetailModal } from './components/RoomDetailModal';
import { RoomMap } from './components/RoomMap';
import { SavedView } from './components/SavedView';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  CITY_FOCUS_ZOOM,
  DEFAULT_INDIA_ZOOM,
  DEFAULT_LOCATION_NAME,
  DEFAULT_USER_LOCATION,
  SEED_ROOMS,
} from './data/seedRooms';
import {
  createLocalPreviewRoom,
  deleteRoomFromFirestore,
  fetchOwnerInquiriesFromFirestore,
  fetchOwnerRoomsFromFirestore,
  fetchPublicRoomsFromFirestore,
  fetchSavedRoomIdsFromFirestore,
  loadLocalInquiries,
  loadLocalRooms,
  loadLocalSavedIds,
  publishRoomToFirestore,
  saveLocalInquiries,
  saveLocalRooms,
  saveLocalSavedIds,
  submitInquiryToFirestore,
  toggleSavedRoomInFirestore,
  updateInquiryStatusInFirestore,
  updateRoomStatusInFirestore,
} from './lib/roomService';
import type {
  ActiveTab,
  ExploreLayout,
  GeoPoint,
  InquiryDraftInput,
  RoomDraftInput,
  RoomFilters,
  RoomInquiry,
  RoomListing,
  RoomStatus,
  RoomWithDistance,
} from './types/room';
import { filterAndSortRooms, haversineDistanceKm } from './utils/roomLogic';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const MAPS_LIBRARIES: string[] = ['places', 'marker'];

const INITIAL_FILTERS: RoomFilters = {
  query: '',
  highStayHub: 'all',
  roomType: 'all',
  furnishing: 'all',
  maxRent: null,
  maxDistanceKm: null,
  utilitiesOnly: false,
  sortBy: 'nearest',
};

interface StayNearContentProps {
  mapsApiConfigured: boolean;
  mapsLoadFailed: boolean;
}

function StayNearContent({ mapsApiConfigured, mapsLoadFailed }: StayNearContentProps) {
  const { user, authReady, authError, isSigningIn, signInWithGoogle, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('explore');
  const [layout, setLayout] = useState<ExploreLayout>('split');
  const [filters, setFilters] = useState<RoomFilters>(INITIAL_FILTERS);

  const [referenceLocation, setReferenceLocation] = useState<GeoPoint>(DEFAULT_USER_LOCATION);
  const [locationLabel, setLocationLabel] = useState<string>(DEFAULT_LOCATION_NAME);
  const [mapCenter, setMapCenter] = useState<GeoPoint>(DEFAULT_USER_LOCATION);
  const [mapZoom, setMapZoom] = useState<number>(DEFAULT_INDIA_ZOOM);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const [firestoreRooms, setFirestoreRooms] = useState<RoomListing[]>([]);
  const [ownerFirestoreRooms, setOwnerFirestoreRooms] = useState<RoomListing[]>([]);
  const [localRooms, setLocalRooms] = useState<RoomListing[]>(() => loadLocalRooms());
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(() => loadLocalSavedIds());
  const [localInquiries, setLocalInquiries] = useState<RoomInquiry[]>(() => loadLocalInquiries());
  const [ownerInquiries, setOwnerInquiries] = useState<RoomInquiry[]>([]);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [detailRoom, setDetailRoom] = useState<RoomWithDistance | null>(null);
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  // Load public available rooms from Firestore on mount
  useEffect(() => {
    let active = true;
    setIsLoadingRooms(true);
    fetchPublicRoomsFromFirestore()
      .then((rooms) => {
        if (!active) return;
        setFirestoreRooms(rooms);
        setSyncNotice(null);
      })
      .catch(() => {
        if (!active) return;
        setSyncNotice('Showing curated local rooms while cloud listings reconnect.');
      })
      .finally(() => {
        if (active) setIsLoadingRooms(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Load authenticated owner rooms, inquiries, and saved rooms
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setOwnerFirestoreRooms([]);
      setOwnerInquiries([]);
      return;
    }

    let active = true;
    void fetchOwnerRoomsFromFirestore(uid)
      .then((rooms) => {
        if (!active) return;
        setOwnerFirestoreRooms(rooms);
        return fetchOwnerInquiriesFromFirestore(rooms, uid);
      })
      .then((inqs) => {
        if (!active || !inqs) return;
        setOwnerInquiries(inqs);
      })
      .catch(() => {
        // Error already logged by handleFirestoreError
      });

    void fetchSavedRoomIdsFromFirestore(uid)
      .then((cloudSaved) => {
        if (!active || cloudSaved.length === 0) return;
        setSavedIds((prev) => {
          const merged = Array.from(new Set([...prev, ...cloudSaved]));
          saveLocalSavedIds(merged);
          return merged;
        });
      })
      .catch(() => {
        // Ignore if user has no cloud saved rooms yet
      });

    return () => {
      active = false;
    };
  }, [authReady, uid]);

  // Merge Firestore rooms, local owner preview rooms, and deterministic seed rooms
  const allRooms = useMemo<RoomListing[]>(() => {
    const byId: Record<string, RoomListing> = {};
    for (const room of SEED_ROOMS) {
      byId[room.id] = room;
    }
    for (const room of localRooms) {
      byId[room.id] = room;
    }
    for (const room of firestoreRooms) {
      byId[room.id] = room;
    }
    return Object.values(byId);
  }, [firestoreRooms, localRooms]);

  const ownerManagedRooms = useMemo<RoomListing[]>(() => {
    const byId: Record<string, RoomListing> = {};
    for (const room of localRooms) {
      byId[room.id] = room;
    }
    for (const room of ownerFirestoreRooms) {
      byId[room.id] = room;
    }
    return Object.values(byId).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [localRooms, ownerFirestoreRooms]);

  const filteredRooms = useMemo(
    () => filterAndSortRooms(allRooms, filters, referenceLocation),
    [allRooms, filters, referenceLocation],
  );

  const savedRoomsWithDistance = useMemo<RoomWithDistance[]>(() => {
    const savedSet = new Set(savedIds);
    return allRooms
      .filter((r) => savedSet.has(r.id))
      .map((r) => ({
        ...r,
        distanceKm: haversineDistanceKm(referenceLocation, { lat: r.lat, lng: r.lng }),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [allRooms, savedIds, referenceLocation]);

  const totalAvailableCount = useMemo(
    () => allRooms.filter((r) => r.status === 'available').length,
    [allRooms],
  );

  const hasActiveFilters = useMemo(
    () =>
      filters.query.trim().length > 0 ||
      filters.highStayHub !== 'all' ||
      filters.roomType !== 'all' ||
      filters.furnishing !== 'all' ||
      filters.maxRent !== null ||
      filters.maxDistanceKm !== null ||
      filters.utilitiesOnly,
    [filters],
  );

  const handleChangeFilters = useCallback((patch: Partial<RoomFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setLocationNotice(null);
  }, []);

  const handleSelectPlace = useCallback((place: { label: string; coords: GeoPoint }) => {
    setReferenceLocation(place.coords);
    setMapCenter(place.coords);
    setMapZoom(CITY_FOCUS_ZOOM);
    setLocationLabel(place.label);
    setFilters((prev) => ({ ...prev, query: '', highStayHub: 'all', sortBy: 'nearest' }));
    setLocationNotice(`Updated search center to ${place.label}. Rooms sorted by nearest distance.`);
  }, []);

  const handleDetectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationNotice('Location access is not available in this browser. Search a city or locality above instead.');
      return;
    }

    setIsLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: GeoPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setReferenceLocation(coords);
        setMapCenter(coords);
        setMapZoom(CITY_FOCUS_ZOOM);
        setLocationLabel('Your Current Location');
        setFilters((prev) => ({ ...prev, highStayHub: 'all', sortBy: 'nearest' }));
        setLocationNotice('Using your live location to sort nearby rooms.');
        setIsLocating(false);
      },
      () => {
        setLocationNotice(
          'Could not read device GPS permission. Select an Indian city or search your locality above.',
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  }, []);

  const handleSelectHub = useCallback((hubName: string, coords?: GeoPoint) => {
    setFilters((prev) => ({ ...prev, highStayHub: hubName }));
    if (coords && hubName !== 'all') {
      setReferenceLocation(coords);
      setMapCenter(coords);
      setMapZoom(CITY_FOCUS_ZOOM);
      setLocationLabel(hubName);
    } else if (hubName === 'all') {
      setReferenceLocation(DEFAULT_USER_LOCATION);
      setMapCenter(DEFAULT_USER_LOCATION);
      setMapZoom(DEFAULT_INDIA_ZOOM);
      setLocationLabel(DEFAULT_LOCATION_NAME);
    }
    setLocationNotice(null);
    setActiveTab('explore');
  }, []);

  const handleToggleSave = useCallback(
    (room: RoomWithDistance) => {
      const currentlySaved = savedIds.includes(room.id);
      const nextIds = currentlySaved
        ? savedIds.filter((id) => id !== room.id)
        : [...savedIds, room.id];
      setSavedIds(nextIds);
      saveLocalSavedIds(nextIds);

      if (user && room.source === 'firestore') {
        void toggleSavedRoomInFirestore(user.uid, room, !currentlySaved).catch(() => {
          // Local shortlist remains intact
        });
      }
      showToast(currentlySaved ? 'Removed from saved rooms.' : `Saved "${room.title}".`);
    },
    [savedIds, user, showToast],
  );

  const handlePublishRoom = useCallback(
    async (draft: RoomDraftInput) => {
      if (user && user.emailVerified) {
        const created = await publishRoomToFirestore(draft, user);
        setFirestoreRooms((prev) => [created, ...prev]);
        setOwnerFirestoreRooms((prev) => [created, ...prev]);
        setReferenceLocation({ lat: created.lat, lng: created.lng });
        setMapCenter({ lat: created.lat, lng: created.lng });
        setMapZoom(CITY_FOCUS_ZOOM);
        setLocationLabel(created.highStayHub);
        setFilters(INITIAL_FILTERS);
        setActiveTab('explore');
        showToast(`"${created.title}" is now live on StayNear.`);
        return;
      }

      const localRoom = createLocalPreviewRoom(draft);
      const nextLocal = [localRoom, ...localRooms];
      setLocalRooms(nextLocal);
      saveLocalRooms(nextLocal);
      setReferenceLocation({ lat: localRoom.lat, lng: localRoom.lng });
      setMapCenter({ lat: localRoom.lat, lng: localRoom.lng });
      setMapZoom(CITY_FOCUS_ZOOM);
      setLocationLabel(localRoom.highStayHub);
      setFilters(INITIAL_FILTERS);
      setActiveTab('explore');
      showToast(`Published "${localRoom.title}" (local preview). Sign in to sync globally.`);
    },
    [user, localRooms, showToast],
  );

  const handleUpdateRoomStatus = useCallback(
    async (room: RoomListing, nextStatus: RoomStatus) => {
      if (room.source === 'firestore') {
        await updateRoomStatusInFirestore(room.id, nextStatus);
        setOwnerFirestoreRooms((prev) =>
          prev.map((r) => (r.id === room.id ? { ...r, status: nextStatus } : r)),
        );
        setFirestoreRooms((prev) => {
          if (nextStatus === 'available') {
            const exists = prev.some((r) => r.id === room.id);
            return exists
              ? prev.map((r) => (r.id === room.id ? { ...r, status: nextStatus } : r))
              : [{ ...room, status: nextStatus }, ...prev];
          }
          return prev.filter((r) => r.id !== room.id);
        });
      } else {
        const nextLocal = localRooms.map((r) =>
          r.id === room.id ? { ...r, status: nextStatus } : r,
        );
        setLocalRooms(nextLocal);
        saveLocalRooms(nextLocal);
      }
      showToast(`Updated room status to ${nextStatus}.`);
    },
    [localRooms, showToast],
  );

  const handleDeleteRoom = useCallback(
    async (room: RoomListing) => {
      if (room.source === 'firestore') {
        await deleteRoomFromFirestore(room.id);
        setOwnerFirestoreRooms((prev) => prev.filter((r) => r.id !== room.id));
        setFirestoreRooms((prev) => prev.filter((r) => r.id !== room.id));
      } else {
        const nextLocal = localRooms.filter((r) => r.id !== room.id);
        setLocalRooms(nextLocal);
        saveLocalRooms(nextLocal);
      }
      showToast(`Removed "${room.title}".`);
    },
    [localRooms, showToast],
  );

  const handleSubmitInquiry = useCallback(
    async (room: RoomWithDistance, draft: InquiryDraftInput) => {
      if (user && user.emailVerified && room.source === 'firestore') {
        const created = await submitInquiryToFirestore(room, draft, user);
        const nextLocal = [created, ...localInquiries];
        setLocalInquiries(nextLocal);
        saveLocalInquiries(nextLocal);
        showToast('Viewing request sent to the room owner.');
        return;
      }

      const localInquiry: RoomInquiry = {
        id: `inq-${Date.now().toString(36)}`,
        roomId: room.id,
        roomTitle: room.title,
        roomOwnerId: room.ownerId,
        renterId: user?.uid ?? 'guest',
        renterName: draft.renterName.trim(),
        renterContact: draft.renterContact.trim(),
        moveInDate: draft.moveInDate,
        message: draft.message.trim(),
        status: 'pending',
        createdAtMs: Date.now(),
        source: 'local',
      };
      const nextInquiries = [localInquiry, ...localInquiries];
      setLocalInquiries(nextInquiries);
      saveLocalInquiries(nextInquiries);
      showToast('Viewing request saved and sent.');
    },
    [user, localInquiries, showToast],
  );

  const handleRespondInquiry = useCallback(
    async (inquiry: RoomInquiry, decision: 'accepted' | 'declined') => {
      if (inquiry.source === 'firestore') {
        await updateInquiryStatusInFirestore(inquiry.roomId, inquiry.id, decision);
        setOwnerInquiries((prev) =>
          prev.map((item) => (item.id === inquiry.id ? { ...item, status: decision } : item)),
        );
      } else {
        const next = localInquiries.map((item) =>
          item.id === inquiry.id ? { ...item, status: decision } : item,
        );
        setLocalInquiries(next);
        saveLocalInquiries(next);
      }
      showToast(`Inquiry marked as ${decision}.`);
    },
    [localInquiries, showToast],
  );

  const mergedOwnerInquiries = useMemo(() => {
    const ownedRoomIds = new Set(ownerManagedRooms.map((r) => r.id));
    const localForOwned = localInquiries.filter((inq) => ownedRoomIds.has(inq.roomId));
    const byId: Record<string, RoomInquiry> = {};
    for (const item of localForOwned) byId[item.id] = item;
    for (const item of ownerInquiries) byId[item.id] = item;
    return Object.values(byId).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [ownerManagedRooms, localInquiries, ownerInquiries]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Mandatory Demo Key Quota Banner (Google Maps Platform §8 Case A) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        activeTab={activeTab}
        savedCount={savedIds.length}
        onSelectTab={setActiveTab}
        onOpenListRoom={() => setIsListModalOpen(true)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-xl shadow-lg border border-slate-700"
        >
          {toastMessage}
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'explore' && (
          <>
            <HeroSearch
              searchQuery={filters.query}
              activeHub={filters.highStayHub}
              locationLabel={locationLabel}
              isLocating={isLocating}
              locationNotice={locationNotice}
              totalAvailable={totalAvailableCount}
              onSearchQueryChange={(q) => handleChangeFilters({ query: q })}
              onSelectPlace={handleSelectPlace}
              onDetectLocation={handleDetectLocation}
              onSelectHub={handleSelectHub}
            />

            <FilterBar
              filters={filters}
              layout={layout}
              resultCount={filteredRooms.length}
              hasActiveFilters={hasActiveFilters}
              onChangeFilters={handleChangeFilters}
              onResetFilters={handleResetFilters}
              onChangeLayout={setLayout}
            />

            <section
              aria-label="Available rental rooms"
              className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8"
            >
              {syncNotice && (
                <p className="mb-4 text-xs text-sky-800 bg-sky-50 border border-sky-100 rounded-lg px-3.5 py-2">
                  {syncNotice}
                </p>
              )}

              {layout === 'map' ? (
                <RoomMap
                  rooms={filteredRooms}
                  center={mapCenter}
                  zoom={mapZoom}
                  userLocation={referenceLocation}
                  selectedRoomId={selectedRoomId}
                  onSelectRoom={(room) => {
                    setSelectedRoomId(room.id);
                    setMapCenter({ lat: room.lat, lng: room.lng });
                    setMapZoom(CITY_FOCUS_ZOOM);
                  }}
                  onOpenRoomDetail={setDetailRoom}
                  heightClassName="h-[620px]"
                  mapsApiConfigured={mapsApiConfigured}
                  mapsLoadFailed={mapsLoadFailed}
                />
              ) : layout === 'grid' ? (
                isLoadingRooms && filteredRooms.length === 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="rounded-2xl border border-sky-100 bg-sky-50/40 h-80 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredRooms.length === 0 ? (
                  <div className="bg-sky-50/40 border border-sky-100 rounded-2xl p-12 text-center max-w-xl mx-auto my-6">
                    <h2 className="text-lg font-bold text-slate-900">
                      {allRooms.length === 0
                        ? 'No rooms listed in India yet'
                        : 'No nearby rooms match your current filters'}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600">
                      {allRooms.length === 0
                        ? 'Property owners can upload room photos, set monthly rent in Indian Rupees (₹), and pin their exact location across India.'
                        : 'Try expanding the distance radius, raising the monthly rent ceiling in ₹, or browsing All India.'}
                    </p>
                    {allRooms.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => setIsListModalOpen(true)}
                        className="mt-5 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
                      >
                        List the First Room
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-5 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
                      >
                        Reset All Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRooms.map((room) => (
                      <RoomCard
                        key={room.id}
                        room={room}
                        isSaved={savedIds.includes(room.id)}
                        onSelect={setDetailRoom}
                        onToggleSave={handleToggleSave}
                      />
                    ))}
                  </div>
                )
              ) : (
                /* Split Layout: Cards (or Empty CTA) Left + Sticky Interactive India Map Right */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                  <div className="lg:col-span-7">
                    {isLoadingRooms && filteredRooms.length === 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {[1, 2].map((n) => (
                          <div
                            key={n}
                            className="rounded-2xl border border-sky-100 bg-sky-50/40 h-80 animate-pulse"
                          />
                        ))}
                      </div>
                    ) : filteredRooms.length === 0 ? (
                      <div className="bg-sky-50/45 border border-sky-100 rounded-2xl p-8 sm:p-10 text-center">
                        <h2 className="text-lg font-bold text-slate-900">
                          {allRooms.length === 0
                            ? 'No rooms listed in India yet'
                            : 'No rooms match your current filters'}
                        </h2>
                        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                          {allRooms.length === 0
                            ? 'Are you a property owner? Upload room photos, set monthly rent in ₹, and pin your high-stay location in India so nearby renters can find your room.'
                            : 'Try increasing your ₹ monthly rent range, widening the distance radius, or switching back to All India.'}
                        </p>
                        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                          {allRooms.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => setIsListModalOpen(true)}
                              className="px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
                            >
                              List the First Room
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={handleResetFilters}
                                className="px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
                              >
                                Reset All Filters
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsListModalOpen(true)}
                                className="px-4 py-2.5 rounded-lg bg-white border border-sky-200 text-sky-800 text-sm font-semibold hover:bg-sky-50 transition-colors"
                              >
                                List a Room Here
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {filteredRooms.map((room) => (
                          <RoomCard
                            key={room.id}
                            room={room}
                            isSaved={savedIds.includes(room.id)}
                            isHighlighted={selectedRoomId === room.id || hoveredRoomId === room.id}
                            onSelect={setDetailRoom}
                            onToggleSave={handleToggleSave}
                            onHover={setHoveredRoomId}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 lg:sticky lg:top-20">
                    <RoomMap
                      rooms={filteredRooms}
                      center={mapCenter}
                      zoom={mapZoom}
                      userLocation={referenceLocation}
                      selectedRoomId={selectedRoomId}
                      hoveredRoomId={hoveredRoomId}
                      onSelectRoom={(room) => {
                        setSelectedRoomId(room.id);
                        setMapCenter({ lat: room.lat, lng: room.lng });
                        setMapZoom(CITY_FOCUS_ZOOM);
                      }}
                      onOpenRoomDetail={setDetailRoom}
                      heightClassName="h-[440px] lg:h-[620px]"
                      mapsApiConfigured={mapsApiConfigured}
                      mapsLoadFailed={mapsLoadFailed}
                    />
                    <p className="mt-2.5 text-xs text-slate-500">
                      Live map of India · Pick a city or search your locality above to check nearby
                      rooms in ₹.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'hubs' && (
          <HighStayHubsView rooms={allRooms} onExploreHub={handleSelectHub} />
        )}

        {activeTab === 'saved' && (
          <SavedView
            savedRooms={savedRoomsWithDistance}
            inquiries={localInquiries}
            onSelectRoom={setDetailRoom}
            onToggleSave={handleToggleSave}
            onGoExplore={() => setActiveTab('explore')}
          />
        )}

        {activeTab === 'owner' && (
          <OwnerPortalView
            user={user}
            authError={authError}
            isSigningIn={isSigningIn}
            ownerRooms={ownerManagedRooms}
            ownerInquiries={mergedOwnerInquiries}
            onSignIn={signInWithGoogle}
            onSignOut={logout}
            onOpenListRoom={() => setIsListModalOpen(true)}
            onUpdateRoomStatus={handleUpdateRoomStatus}
            onDeleteRoom={handleDeleteRoom}
            onRespondInquiry={handleRespondInquiry}
          />
        )}
      </main>

      <footer className="bg-sky-50/45 border-t border-sky-100 mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-display font-bold text-sm text-slate-900">
              Stay<span className="text-sky-600">Near</span>
            </span>
            <p className="mt-1">
              Nearby rental rooms in high-stay locations. Map features powered by Google Maps
              Platform.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="hover:text-sky-700 transition-colors"
            >
              Explore Rooms
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hubs')}
              className="hover:text-sky-700 transition-colors"
            >
              High-Stay Areas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('owner')}
              className="hover:text-sky-700 transition-colors"
            >
              Owner Portal
            </button>
            <a
              href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sky-700 transition-colors"
            >
              Maps Terms
            </a>
          </div>
        </div>
      </footer>

      <RoomDetailModal
        room={detailRoom}
        isSaved={detailRoom ? savedIds.includes(detailRoom.id) : false}
        defaultRenterName={user?.displayName ?? ''}
        defaultRenterContact={user?.email ?? ''}
        onClose={() => setDetailRoom(null)}
        onToggleSave={handleToggleSave}
        onSubmitInquiry={handleSubmitInquiry}
      />

      <ListRoomModal
        isOpen={isListModalOpen}
        isSignedIn={Boolean(user)}
        defaultOwnerName={user?.displayName ?? ''}
        mapsApiConfigured={mapsApiConfigured}
        mapsLoadFailed={mapsLoadFailed}
        onSignIn={signInWithGoogle}
        onClose={() => setIsListModalOpen(false)}
        onPublishRoom={handlePublishRoom}
      />
    </div>
  );
}

export default function App() {
  const [mapsLoadFailed, setMapsLoadFailed] = useState(false);
  const mapsApiConfigured = MAPS_API_KEY.length > 0;

  const handleMapsError = useCallback((err: unknown) => {
    setMapsLoadFailed(true);
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes('OverQuotaMapError') ||
      msg.includes('QuotaExceededError') ||
      msg.includes('RESOURCE_EXHAUSTED')
    ) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        {mapsApiConfigured ? (
          <APIProvider
            apiKey={MAPS_API_KEY}
            language="en"
            region="IN"
            libraries={MAPS_LIBRARIES}
            onError={handleMapsError}
          >
            <StayNearContent mapsApiConfigured mapsLoadFailed={mapsLoadFailed} />
          </APIProvider>
        ) : (
          <StayNearContent mapsApiConfigured={false} mapsLoadFailed />
        )}
      </AuthProvider>
    </ErrorBoundary>
  );
}

