import { Bookmark, MapPin } from 'lucide-react';
import type { RoomWithDistance } from '../types/room';
import {
  formatCurrency,
  formatDistance,
  formatFurnishingLabel,
  formatRoomTypeLabel,
} from '../utils/roomLogic';
import { RoomImage } from './RoomImage';

interface RoomCardProps {
  room: RoomWithDistance;
  isSaved: boolean;
  isHighlighted?: boolean;
  onSelect: (room: RoomWithDistance) => void;
  onToggleSave: (room: RoomWithDistance) => void;
  onHover?: (roomId: string | null) => void;
}

export function RoomCard({
  room,
  isSaved,
  isHighlighted = false,
  onSelect,
  onToggleSave,
  onHover,
}: RoomCardProps) {
  return (
    <article
      data-testid="room-card"
      onMouseEnter={() => onHover?.(room.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group bg-white rounded-2xl border overflow-hidden transition-all duration-150 flex flex-col ${
        isHighlighted
          ? 'border-sky-400 shadow-md -translate-y-0.5'
          : 'border-sky-100 hover:border-sky-300 hover:shadow-md hover:-translate-y-0.5'
      }`}
    >
      {/* Room Image + Bookmark Control */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-sky-50">
        <button
          type="button"
          onClick={() => onSelect(room)}
          aria-label={`Inspect photos and details for ${room.title}`}
          className="block w-full h-full text-left"
        >
          <RoomImage
            src={room.coverImage}
            alt={room.title}
            fallbackTitle={room.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(room)}
          aria-label={isSaved ? `Remove ${room.title} from saved rooms` : `Save ${room.title}`}
          aria-pressed={isSaved}
          className={`absolute top-3 right-3 w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
            isSaved
              ? 'bg-sky-700 text-white border-sky-700'
              : 'bg-white/95 text-slate-700 border-sky-100 hover:bg-sky-50 hover:text-sky-700'
          }`}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-sky-700 font-medium">
            <span>{room.highStayHub}</span>
            <span aria-hidden="true" className="text-sky-300">·</span>
            <span className="tabular-nums text-slate-600 font-normal">
              {formatDistance(room.distanceKm)}
            </span>
          </div>

          <h3 className="mt-1.5 text-base font-semibold text-slate-900 leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => onSelect(room)}
              className="text-left hover:text-sky-700 transition-colors"
            >
              {room.title}
            </button>
          </h3>

          <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{room.locationLabel}</span>
          </p>

          <p className="mt-2.5 text-xs text-slate-600">
            {formatRoomTypeLabel(room.roomType)}
            <span aria-hidden="true"> · </span>
            {formatFurnishingLabel(room.furnishing)}
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{room.areaSqFt} sq ft</span>
            {room.utilitiesIncluded && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-sky-800 font-medium">Utilities incl.</span>
              </>
            )}
          </p>
        </div>

        <div className="pt-3 border-t border-sky-100/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(room.monthlyRent, room.currency)}
            </span>
            <span className="text-xs text-slate-500"> / month</span>
          </div>
          <button
            type="button"
            onClick={() => onSelect(room)}
            className="px-3.5 py-2 rounded-lg bg-sky-50 text-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
          >
            View Room
          </button>
        </div>
      </div>
    </article>
  );
}
