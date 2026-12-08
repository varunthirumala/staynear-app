import { LogIn, LogOut, Plus, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { RoomInquiry, RoomListing, RoomStatus } from '../types/room';
import { formatCurrency, formatRoomTypeLabel } from '../utils/roomLogic';
import { RoomImage } from './RoomImage';

interface OwnerPortalViewProps {
  user: User | null;
  authError: string | null;
  isSigningIn: boolean;
  ownerRooms: RoomListing[];
  ownerInquiries: RoomInquiry[];
  onSignIn: () => Promise<unknown>;
  onSignOut: () => Promise<void>;
  onOpenListRoom: () => void;
  onUpdateRoomStatus: (room: RoomListing, nextStatus: RoomStatus) => Promise<void>;
  onDeleteRoom: (room: RoomListing) => Promise<void>;
  onRespondInquiry: (inquiry: RoomInquiry, decision: 'accepted' | 'declined') => Promise<void>;
}

export function OwnerPortalView({
  user,
  authError,
  isSigningIn,
  ownerRooms,
  ownerInquiries,
  onSignIn,
  onSignOut,
  onOpenListRoom,
  onUpdateRoomStatus,
  onDeleteRoom,
  onRespondInquiry,
}: OwnerPortalViewProps) {
  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Account Status */}
      <div className="bg-sky-50/60 border border-sky-100 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">Property Owner Workspace</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Owner Portal</h2>
          <p className="mt-1 text-sm text-slate-600">
            {user
              ? `Signed in as ${user.displayName || user.email}. Listings publish live to StayNear.`
              : 'Sign in with Google to sync room listings and inquiries across devices, or preview listings locally.'}
          </p>
          {authError && (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {authError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-sky-200 text-slate-700 text-sm font-medium hover:bg-sky-50 transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={isSigningIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-sky-300 text-sky-800 text-sm font-semibold hover:bg-sky-100 transition-colors disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenListRoom}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Upload New Room
          </button>
        </div>
      </div>

      {/* Owner's Listings */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-slate-900">Your Uploaded Rooms</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {ownerRooms.length} {ownerRooms.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {ownerRooms.length === 0 ? (
          <div className="bg-white border border-sky-100 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-slate-900">No rooms uploaded yet</p>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Have an open room in a high-demand neighborhood? Upload photos, set monthly rent, and
              help nearby renters discover it immediately.
            </p>
            <button
              type="button"
              onClick={onOpenListRoom}
              className="mt-5 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
            >
              Upload Your First Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ownerRooms.map((room) => (
              <div
                key={room.id}
                className="bg-white border border-sky-100 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] w-full bg-sky-50 overflow-hidden">
                    <RoomImage
                      src={room.coverImage}
                      alt={room.title}
                      fallbackTitle={room.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-sky-700 font-medium">
                      {room.highStayHub} · {room.source === 'firestore' ? 'Synced live' : 'Local preview'}
                    </p>
                    <h4 className="mt-1 text-base font-semibold text-slate-900">{room.title}</h4>
                    <p className="mt-1 text-xs text-slate-600">
                      {formatRoomTypeLabel(room.roomType)} ·{' '}
                      <span className="tabular-nums font-semibold text-slate-900">
                        {formatCurrency(room.monthlyRent, room.currency)}/mo
                      </span>
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-sky-100 flex items-center justify-between gap-3 bg-sky-50/30">
                  <div>
                    <label htmlFor={`status-${room.id}`} className="sr-only">
                      Room occupancy status for {room.title}
                    </label>
                    <select
                      id={`status-${room.id}`}
                      value={room.status}
                      onChange={(e) => void onUpdateRoomStatus(room, e.target.value as RoomStatus)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-white border border-sky-200 rounded-lg text-slate-800"
                    >
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="rented">Rented</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteRoom(room)}
                    aria-label={`Delete listing ${room.title}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming Renter Inquiries */}
      <div className="pt-4 border-t border-sky-100">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-slate-900">Incoming Viewing Requests</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {ownerInquiries.length} {ownerInquiries.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

        {ownerInquiries.length === 0 ? (
          <p className="text-sm text-slate-600 bg-white border border-sky-100 rounded-2xl p-6">
            No viewing requests received yet. When renters contact you about one of your rooms,
            their move-in date and contact details will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {ownerInquiries.map((inq) => (
              <div
                key={inq.id}
                className="bg-white border border-sky-100 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-1 max-w-2xl">
                  <p className="text-xs font-medium text-sky-700">
                    {inq.roomTitle} · Move-in {inq.moveInDate} · Status:{' '}
                    <span className="capitalize">{inq.status}</span>
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    {inq.renterName} — <span className="font-normal text-slate-600">{inq.renterContact}</span>
                  </p>
                  <p className="text-sm text-slate-600">{inq.message}</p>
                </div>

                {inq.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onRespondInquiry(inq, 'accepted')}
                      className="px-3.5 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors"
                    >
                      Accept Viewing
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRespondInquiry(inq, 'declined')}
                      className="px-3.5 py-2 rounded-lg bg-white border border-sky-200 text-slate-700 text-xs font-medium hover:bg-sky-50 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
