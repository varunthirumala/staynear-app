import type { RoomInquiry, RoomWithDistance } from '../types/room';
import { RoomCard } from './RoomCard';

interface SavedViewProps {
  savedRooms: RoomWithDistance[];
  inquiries: RoomInquiry[];
  onSelectRoom: (room: RoomWithDistance) => void;
  onToggleSave: (room: RoomWithDistance) => void;
  onGoExplore: () => void;
}

export function SavedView({
  savedRooms,
  inquiries,
  onSelectRoom,
  onToggleSave,
  onGoExplore,
}: SavedViewProps) {
  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-sky-700">Your shortlist</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Saved Rooms</h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {savedRooms.length} {savedRooms.length === 1 ? 'room' : 'rooms'}
          </span>
        </div>

        {savedRooms.length === 0 ? (
          <div className="mt-6 bg-white border border-sky-100 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-slate-900">No saved rooms yet</p>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Bookmark nearby rooms while comparing rent, utilities, and commute distances.
            </p>
            <button
              type="button"
              onClick={onGoExplore}
              className="mt-5 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
            >
              Explore Nearby Rooms
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                isSaved
                onSelect={onSelectRoom}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sent Viewing Inquiries */}
      <div className="pt-6 border-t border-sky-100">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-slate-900">Your Viewing Requests</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {inquiries.length} {inquiries.length === 1 ? 'sent' : 'sent'}
          </span>
        </div>

        {inquiries.length === 0 ? (
          <p className="text-sm text-slate-600 bg-white border border-sky-100 rounded-2xl p-6">
            You haven&apos;t sent any viewing inquiries yet. Open any room listing to contact its
            owner directly.
          </p>
        ) : (
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="bg-white border border-sky-100 rounded-xl p-5 flex flex-wrap items-start justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-sky-700">
                    Move-in {inq.moveInDate} · Status:{' '}
                    <span className="capitalize">{inq.status}</span>
                  </p>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900">{inq.roomTitle}</h4>
                  <p className="mt-1 text-sm text-slate-600">{inq.message}</p>
                </div>
                <span className="text-xs text-slate-500">{inq.renterContact}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
