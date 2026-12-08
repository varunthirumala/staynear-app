import { useCallback, useEffect, useMemo, useState } from 'react';
import { MapPin, RefreshCw, X } from 'lucide-react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { HIGH_STAY_HUBS } from '../data/seedRooms';
import type { GeoPoint, RoomWithDistance } from '../types/room';
import {
  formatCurrency,
  formatDistance,
  formatRoomTypeLabel,
  projectPointsToViewport,
} from '../utils/roomLogic';
import { RoomImage } from './RoomImage';

interface RoomMapProps {
  rooms: RoomWithDistance[];
  center: GeoPoint;
  zoom?: number;
  userLocation: GeoPoint;
  selectedRoomId: string | null;
  hoveredRoomId?: string | null;
  onSelectRoom: (room: RoomWithDistance) => void;
  onOpenRoomDetail: (room: RoomWithDistance) => void;
  pickLocationMode?: boolean;
  pickedCoords?: GeoPoint;
  onPickCoords?: (coords: GeoPoint) => void;
  heightClassName?: string;
  mapsLoadFailed?: boolean;
  mapsApiConfigured?: boolean;
}

function MapViewportSync({ center, zoom }: { center: GeoPoint; zoom?: number }) {
  const map = useMap();
  const lat = center.lat;
  const lng = center.lng;

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
    if (typeof zoom === 'number') {
      map.setZoom(zoom);
    }
  }, [map, lat, lng, zoom]);

  return null;
}

function RoomPriceMarker({
  room,
  isSelected,
  isHovered,
  onSelect,
  onOpenDetail,
}: {
  room: RoomWithDistance;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onOpenDetail: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const activeVisual = isSelected || isHovered;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: room.lat, lng: room.lng }}
        onClick={onSelect}
        title={`${room.title} — ${formatCurrency(room.monthlyRent, room.currency)}/mo`}
        zIndex={isSelected ? 40 : isHovered ? 30 : 10}
      >
        <button
          type="button"
          aria-label={`View pin for ${room.title}, ${formatCurrency(room.monthlyRent, room.currency)} per month`}
          className={`px-2.5 py-1 rounded-lg font-display text-xs font-bold tabular-nums shadow-md border transition-transform whitespace-nowrap ${
            activeVisual
              ? 'bg-sky-700 text-white border-sky-800 scale-110'
              : 'bg-white text-slate-900 border-sky-200 hover:bg-sky-50 hover:border-sky-400'
          }`}
        >
          {formatCurrency(room.monthlyRent, room.currency)}
        </button>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onSelect}>
          <div className="p-1 font-sans">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg mb-2 bg-sky-50">
              <RoomImage
                src={room.coverImage}
                alt={room.title}
                fallbackTitle={room.title}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs text-sky-700 font-medium">
              {room.highStayHub} · {formatDistance(room.distanceKm)}
            </p>
            <h3 className="text-sm font-semibold text-slate-900 mt-0.5 line-clamp-2">
              {room.title}
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              {formatRoomTypeLabel(room.roomType)} · {room.areaSqFt} sq ft
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 tabular-nums">
                {formatCurrency(room.monthlyRent, room.currency)}
                <span className="text-xs font-normal text-slate-500">/mo</span>
              </span>
              <button
                type="button"
                onClick={onOpenDetail}
                className="px-3 py-1.5 rounded-md bg-sky-700 text-white text-xs font-medium hover:bg-sky-800 transition-colors"
              >
                View Details
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function FallbackRoomMap({
  rooms,
  userLocation,
  selectedRoomId,
  hoveredRoomId,
  onSelectRoom,
  onOpenRoomDetail,
  pickLocationMode,
  pickedCoords,
  onPickCoords,
  heightClassName,
}: {
  rooms: RoomWithDistance[];
  userLocation: GeoPoint;
  selectedRoomId: string | null;
  hoveredRoomId: string | null;
  onSelectRoom: (room: RoomWithDistance) => void;
  onOpenRoomDetail: (room: RoomWithDistance) => void;
  pickLocationMode: boolean;
  pickedCoords?: GeoPoint;
  onPickCoords?: (coords: GeoPoint) => void;
  heightClassName: string;
}) {
  const [previewRoomId, setPreviewRoomId] = useState<string | null>(selectedRoomId);

  useEffect(() => {
    setPreviewRoomId(selectedRoomId);
  }, [selectedRoomId]);

  const projection = useMemo(
    () =>
      projectPointsToViewport(
        rooms.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng })),
        userLocation,
      ),
    [rooms, userLocation],
  );

  const previewRoom = useMemo(
    () => rooms.find((r) => r.id === previewRoomId) ?? null,
    [rooms, previewRoomId],
  );

  const handleRetry = () => {
    window.location.reload();
  };

  if (pickLocationMode) {
    const activeCoords = pickedCoords ?? userLocation;
    return (
      <div
        data-testid="room-map-fallback"
        className={`w-full ${heightClassName} rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-sky-50/70 p-4 flex flex-col justify-between overflow-y-auto`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <MapPin className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
            <span>Map tiles unavailable in this browser. Pick a hub or fine-tune coordinates:</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-sky-800 text-xs font-medium hover:bg-sky-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Retry Map
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 my-3">
          <div>
            <label htmlFor="fallback-lat" className="block text-[11px] font-medium text-slate-600 mb-1">
              Latitude
            </label>
            <input
              id="fallback-lat"
              type="number"
              step="0.0001"
              value={activeCoords.lat}
              onChange={(e) => {
                const lat = Number(e.target.value);
                if (Number.isFinite(lat) && onPickCoords) {
                  onPickCoords({ lat, lng: activeCoords.lng });
                }
              }}
              className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="fallback-lng" className="block text-[11px] font-medium text-slate-600 mb-1">
              Longitude
            </label>
            <input
              id="fallback-lng"
              type="number"
              step="0.0001"
              value={activeCoords.lng}
              onChange={(e) => {
                const lng = Number(e.target.value);
                if (Number.isFinite(lng) && onPickCoords) {
                  onPickCoords({ lat: activeCoords.lat, lng });
                }
              }}
              className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {HIGH_STAY_HUBS.slice(0, 4).map((hub) => (
            <button
              key={hub.name}
              type="button"
              onClick={() => onPickCoords?.({ lat: hub.lat, lng: hub.lng })}
              className="px-2.5 py-1 rounded-md bg-white border border-sky-200 text-[11px] font-medium text-sky-800 hover:bg-sky-50 transition-colors"
            >
              Center on {hub.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="room-map-fallback"
      className={`w-full ${heightClassName} rounded-2xl overflow-hidden border border-sky-200 bg-sky-50/50 relative flex flex-col`}
    >
      {/* Top status bar */}
      <div className="px-4 py-2.5 bg-white/95 border-b border-sky-100 flex items-center justify-between gap-3 z-20 shrink-0">
        <p className="text-xs text-slate-600">
          Interactive proximity view · Live Google Map tiles could not load in this session.
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Retry Map
        </button>
      </div>

      {/* Spatial coordinate grid */}
      <div className="relative flex-1 overflow-hidden bg-[radial-gradient(#bae6fd_1px,transparent_1px)] [background-size:22px_22px]">
        {/* Concentric distance rings centered on reference location */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border border-sky-200/80 bg-sky-100/20"
          style={{ left: `${projection.userPos.xPercent}%`, top: `${projection.userPos.yPercent}%` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full border border-dashed border-sky-200/70"
          style={{ left: `${projection.userPos.xPercent}%`, top: `${projection.userPos.yPercent}%` }}
        />

        {/* Reference location marker */}
        <div
          title="Your selected reference location"
          className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-sky-600/20 border border-sky-500"
          style={{ left: `${projection.userPos.xPercent}%`, top: `${projection.userPos.yPercent}%` }}
        >
          <div className="w-3 h-3 rounded-full bg-sky-600 border-2 border-white shadow" />
        </div>

        {/* Room price pins */}
        {rooms.map((room) => {
          const pinPos = projection.pins.find((p) => p.id === room.id);
          if (!pinPos) return null;
          const isSelected = previewRoomId === room.id;
          const isHovered = hoveredRoomId === room.id;
          const activeVisual = isSelected || isHovered;

          return (
            <button
              key={room.id}
              type="button"
              aria-label={`View pin for ${room.title}, ${formatCurrency(room.monthlyRent, room.currency)} per month`}
              onClick={() => {
                if (previewRoomId === room.id) {
                  setPreviewRoomId(null);
                } else {
                  setPreviewRoomId(room.id);
                  onSelectRoom(room);
                }
              }}
              style={{ left: `${pinPos.xPercent}%`, top: `${pinPos.yPercent}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg font-display text-xs font-bold tabular-nums shadow-md border transition-transform whitespace-nowrap ${
                activeVisual
                  ? 'bg-sky-700 text-white border-sky-800 scale-110 z-30'
                  : 'bg-white text-slate-900 border-sky-200 hover:bg-sky-50 hover:border-sky-400 z-20'
              }`}
            >
              {formatCurrency(room.monthlyRent, room.currency)}
            </button>
          );
        })}

        {/* Selected room preview drawer */}
        {previewRoom && (
          <div className="absolute bottom-3 left-3 right-3 z-40 bg-white rounded-xl border border-sky-200 shadow-lg p-3 flex items-center gap-3">
            <div className="w-20 h-16 rounded-lg overflow-hidden bg-sky-50 shrink-0">
              <RoomImage
                src={previewRoom.coverImage}
                alt={previewRoom.title}
                fallbackTitle={previewRoom.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-sky-700 truncate">
                {previewRoom.highStayHub} · {formatDistance(previewRoom.distanceKm)}
              </p>
              <h3 className="text-sm font-semibold text-slate-900 truncate">{previewRoom.title}</h3>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatCurrency(previewRoom.monthlyRent, previewRoom.currency)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenRoomDetail(previewRoom)}
                  className="px-2.5 py-1 rounded-md bg-sky-700 text-white text-xs font-medium hover:bg-sky-800 transition-colors"
                >
                  View Details
                </button>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close pin preview"
              onClick={() => setPreviewRoomId(null)}
              className="self-start p-1 text-slate-400 hover:text-slate-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function RoomMap({
  rooms,
  center,
  zoom,
  userLocation,
  selectedRoomId,
  hoveredRoomId = null,
  onSelectRoom,
  onOpenRoomDetail,
  pickLocationMode = false,
  pickedCoords,
  onPickCoords,
  heightClassName = 'h-[540px]',
  mapsLoadFailed = false,
  mapsApiConfigured = true,
}: RoomMapProps) {
  const apiStatus = useApiLoadingStatus();
  const [infoRoomId, setInfoRoomId] = useState<string | null>(selectedRoomId);
  const effectiveZoom = zoom ?? (pickLocationMode ? 12 : 5);

  useEffect(() => {
    setInfoRoomId(selectedRoomId);
  }, [selectedRoomId]);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (!pickLocationMode || !onPickCoords) return;
      const latLng = ev.detail.latLng;
      if (latLng) {
        onPickCoords({ lat: latLng.lat, lng: latLng.lng });
      }
    },
    [pickLocationMode, onPickCoords],
  );

  const isFailed =
    !mapsApiConfigured ||
    mapsLoadFailed ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  if (isFailed) {
    return (
      <FallbackRoomMap
        rooms={rooms}
        userLocation={userLocation}
        selectedRoomId={selectedRoomId}
        hoveredRoomId={hoveredRoomId}
        onSelectRoom={onSelectRoom}
        onOpenRoomDetail={onOpenRoomDetail}
        pickLocationMode={pickLocationMode}
        pickedCoords={pickedCoords}
        onPickCoords={onPickCoords}
        heightClassName={heightClassName}
      />
    );
  }

  if (apiStatus !== APILoadingStatus.LOADED) {
    return (
      <div
        data-testid="room-map-loading"
        className={`w-full ${heightClassName} rounded-2xl overflow-hidden border border-sky-100 bg-sky-50/50 flex flex-col items-center justify-center gap-2 text-center px-6`}
      >
        <div className="w-8 h-8 rounded-full border-2 border-sky-200 border-t-sky-600 animate-spin" />
        <p className="text-xs font-medium text-sky-900">Loading interactive India Map...</p>
      </div>
    );
  }

  return (
    <div
      data-testid="room-google-map"
      className={`w-full ${heightClassName} rounded-2xl overflow-hidden border border-sky-100 bg-sky-50/40 relative`}
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={center}
        defaultZoom={effectiveZoom}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        onClick={handleMapClick}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <MapViewportSync center={center} zoom={effectiveZoom} />

        {!pickLocationMode && (
          <AdvancedMarker position={userLocation} title="Your selected reference location" zIndex={5}>
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-sky-600/20 border border-sky-500">
              <div className="w-3 h-3 rounded-full bg-sky-600 border-2 border-white shadow" />
            </div>
          </AdvancedMarker>
        )}

        {pickLocationMode && pickedCoords && (
          <AdvancedMarker position={pickedCoords} title="Selected room location">
            <Pin background="#0284c7" borderColor="#075985" glyphColor="#ffffff" />
          </AdvancedMarker>
        )}

        {!pickLocationMode &&
          rooms.map((room) => (
            <RoomPriceMarker
              key={room.id}
              room={room}
              isSelected={infoRoomId === room.id}
              isHovered={hoveredRoomId === room.id}
              onSelect={() => {
                if (infoRoomId === room.id) {
                  setInfoRoomId(null);
                } else {
                  setInfoRoomId(room.id);
                  onSelectRoom(room);
                }
              }}
              onOpenDetail={() => onOpenRoomDetail(room)}
            />
          ))}
      </GoogleMap>
    </div>
  );
}
