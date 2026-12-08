import { useEffect, useState, type FormEvent } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Ruler,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { InquiryDraftInput, RoomWithDistance } from '../types/room';
import {
  formatCurrency,
  formatDistance,
  formatFurnishingLabel,
  formatRoomTypeLabel,
  getTodayIsoDate,
  validateInquiryInput,
  type ValidationErrors,
} from '../utils/roomLogic';
import { fetchRoomGalleryFromFirestore } from '../lib/roomService';
import { RoomImage } from './RoomImage';

interface RoomDetailModalProps {
  room: RoomWithDistance | null;
  isSaved: boolean;
  defaultRenterName?: string;
  defaultRenterContact?: string;
  onClose: () => void;
  onToggleSave: (room: RoomWithDistance) => void;
  onSubmitInquiry: (room: RoomWithDistance, draft: InquiryDraftInput) => Promise<void>;
}

export function RoomDetailModal({
  room,
  isSaved,
  defaultRenterName = '',
  defaultRenterContact = '',
  onClose,
  onToggleSave,
  onSubmitInquiry,
}: RoomDetailModalProps) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [renterName, setRenterName] = useState(defaultRenterName);
  const [renterContact, setRenterContact] = useState(defaultRenterContact);
  const [moveInDate, setMoveInDate] = useState(getTodayIsoDate());
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ValidationErrors<InquiryDraftInput>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!room) return;
    const baseGallery = room.galleryImages && room.galleryImages.length > 0
      ? room.galleryImages
      : [room.coverImage];
    setPhotos(baseGallery);
    setActivePhotoIndex(0);
    setSubmittedSuccess(false);
    setSubmitError(null);
    setErrors({});
    setRenterName(defaultRenterName);
    setRenterContact(defaultRenterContact);
    setMoveInDate(room.availableFrom || getTodayIsoDate());
    setMessage('');

    if (room.source === 'firestore') {
      let active = true;
      fetchRoomGalleryFromFirestore(room.id)
        .then((extraUrls) => {
          if (!active || extraUrls.length === 0) return;
          const unique = [room.coverImage, ...extraUrls.filter((u) => u !== room.coverImage)];
          setPhotos(unique);
        })
        .catch(() => {
          // Keep cover image if gallery read fails
        });
      return () => {
        active = false;
      };
    }
    return undefined;
  }, [room, defaultRenterName, defaultRenterContact]);

  useEffect(() => {
    if (!room) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room, onClose]);

  if (!room) return null;

  const currentPhoto = photos[activePhotoIndex] || room.coverImage;

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const draft: InquiryDraftInput = {
      renterName,
      renterContact,
      moveInDate,
      message,
    };
    const nextErrors = validateInquiryInput(draft);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await onSubmitInquiry(room, draft);
      setSubmittedSuccess(true);
      setMessage('');
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to send inquiry right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl border border-sky-100 shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-sky-100 flex items-center justify-between gap-4 bg-white shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-sky-700 truncate">
              {room.highStayHub} · {formatDistance(room.distanceKm)} · Available {room.availableFrom}
            </p>
            <h2
              id="room-detail-title"
              className="text-lg sm:text-xl font-bold text-slate-900 truncate mt-0.5"
            >
              {room.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(room)}
              aria-pressed={isSaved}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                isSaved
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
              {isSaved ? 'Saved' : 'Save Room'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close room details"
              className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-sky-50 hover:text-slate-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left Column: Gallery & Details */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="relative aspect-[16/9] max-h-[310px] w-full rounded-xl overflow-hidden bg-sky-50 border border-sky-100">
                <RoomImage
                  src={currentPhoto}
                  alt={`${room.title} — photo ${activePhotoIndex + 1}`}
                  fallbackTitle={room.title}
                  className="w-full h-full object-cover"
                />
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous room photo"
                      onClick={() =>
                        setActivePhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 text-slate-800 shadow flex items-center justify-center hover:bg-sky-50"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next room photo"
                      onClick={() => setActivePhotoIndex((i) => (i + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 text-slate-800 shadow flex items-center justify-center hover:bg-sky-50"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((url, idx) => (
                    <button
                      key={`${url.slice(0, 32)}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      aria-label={`Show room photo ${idx + 1}`}
                      className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity ${
                        idx === activePhotoIndex
                          ? 'border-sky-600 opacity-100'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <RoomImage
                        src={url}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Facts Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-sky-100 text-sm">
              <div>
                <p className="text-xs text-slate-500">Room Type</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatRoomTypeLabel(room.roomType)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Furnishing</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatFurnishingLabel(room.furnishing)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Floor Area</p>
                <p className="font-semibold text-slate-900 mt-0.5 tabular-nums inline-flex items-center gap-1">
                  <Ruler className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  {room.areaSqFt} sq ft
                </p>
              </div>
            </div>

            {/* Location & Description */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">About this room</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{room.description}</p>
              <p className="mt-3 text-xs text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                <span>{room.locationLabel}</span>
              </p>
            </div>

            {/* Amenities */}
            {room.amenities.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Included amenities</h3>
                <ul className="mt-3 grid grid-cols-2 gap-y-2 gap-x-4">
                  {room.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="text-sm text-slate-700 flex items-center gap-2"
                    >
                      <Check className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Contiguous Rent Summary & Inquiry Form */}
          <div className="lg:col-span-5">
            <div className="bg-sky-50/55 border border-sky-100 rounded-2xl p-5 space-y-5">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="text-2xl font-bold text-slate-900 tabular-nums">
                      {formatCurrency(room.monthlyRent, room.currency)}
                    </span>
                    <span className="text-sm text-slate-600"> / month</span>
                  </div>
                  <span className="text-xs font-medium text-sky-800">
                    {room.utilitiesIncluded ? 'Utilities included' : 'Utilities billed separately'}
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t border-sky-200/70 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Refundable deposit</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(room.securityDeposit, room.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Available from</span>
                    <span className="font-semibold text-slate-900 tabular-nums inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      {room.availableFrom}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Listed by</span>
                    <span className="font-semibold text-slate-900 inline-flex items-center gap-1">
                      <UserIcon className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      {room.ownerName}
                    </span>
                  </div>
                </div>
              </div>

              {submittedSuccess ? (
                <div
                  role="status"
                  className="bg-white border border-sky-200 rounded-xl p-4 space-y-2"
                >
                  <p className="text-sm font-semibold text-sky-900">
                    Viewing inquiry sent to {room.ownerName}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Your request has been logged in your Saved & Inquiries tab. You can send another
                    note or continue browsing nearby rooms.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedSuccess(false)}
                    className="mt-2 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} noValidate className="space-y-3.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Request a room viewing
                  </h3>

                  <div>
                    <label
                      htmlFor="inq-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Your name
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      value={renterName}
                      onChange={(e) => setRenterName(e.target.value)}
                      placeholder="Priya Nair"
                      className="w-full px-3 py-2 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none"
                    />
                    {errors.renterName && (
                      <p className="mt-1 text-xs text-red-600">{errors.renterName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inq-contact"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Email or phone
                    </label>
                    <input
                      id="inq-contact"
                      type="text"
                      value={renterContact}
                      onChange={(e) => setRenterContact(e.target.value)}
                      placeholder="priya@example.com or +91 98765 43210"
                      className="w-full px-3 py-2 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none"
                    />
                    {errors.renterContact && (
                      <p className="mt-1 text-xs text-red-600">{errors.renterContact}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inq-date"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Target move-in date
                    </label>
                    <input
                      id="inq-date"
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none"
                    />
                    {errors.moveInDate && (
                      <p className="mt-1 text-xs text-red-600">{errors.moveInDate}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inq-message"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Message to owner
                    </label>
                    <textarea
                      id="inq-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your planned length of stay and preferred viewing time..."
                      className="w-full px-3 py-2 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none resize-none"
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-red-600">{errors.message}</p>
                    )}
                  </div>

                  {submitError && (
                    <p role="alert" className="text-xs text-red-600">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors disabled:opacity-60"
                  >
                    {isSubmitting ? 'Sending request...' : 'Send Viewing Request'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
