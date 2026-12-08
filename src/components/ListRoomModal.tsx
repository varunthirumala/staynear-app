import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Link as LinkIcon, MapPin, Trash2, X } from 'lucide-react';
import { AVAILABLE_AMENITIES, DEFAULT_USER_LOCATION, HIGH_STAY_HUBS } from '../data/seedRooms';
import type {
  CurrencyCode,
  FurnishingType,
  GeoPoint,
  RoomDraftInput,
  RoomType,
} from '../types/room';
import { compressRoomImageFile } from '../utils/imageUpload';
import { getTodayIsoDate, validateRoomInput, type ValidationErrors } from '../utils/roomLogic';
import { LocationAutocomplete } from './LocationAutocomplete';
import { RoomImage } from './RoomImage';
import { RoomMap } from './RoomMap';

interface ListRoomModalProps {
  isOpen: boolean;
  isSignedIn: boolean;
  defaultOwnerName: string;
  mapsApiConfigured?: boolean;
  mapsLoadFailed?: boolean;
  onSignIn: () => Promise<unknown>;
  onClose: () => void;
  onPublishRoom: (draft: RoomDraftInput) => Promise<void>;
}

export function ListRoomModal({
  isOpen,
  isSignedIn,
  defaultOwnerName,
  mapsApiConfigured = true,
  mapsLoadFailed = false,
  onSignIn,
  onClose,
  onPublishRoom,
}: ListRoomModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [ownerName, setOwnerName] = useState(defaultOwnerName);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [currency] = useState<CurrencyCode>('INR');
  const [roomType, setRoomType] = useState<RoomType>('private');
  const [furnishing, setFurnishing] = useState<FurnishingType>('furnished');
  const [areaSqFt, setAreaSqFt] = useState('240');
  const [highStayHub, setHighStayHub] = useState(HIGH_STAY_HUBS[0].name);
  const [locationLabel, setLocationLabel] = useState('');
  const [coords, setCoords] = useState<GeoPoint>({
    lat: HIGH_STAY_HUBS[0].lat,
    lng: HIGH_STAY_HUBS[0].lng,
  });
  const [utilitiesIncluded, setUtilitiesIncluded] = useState(true);
  const [availableFrom, setAvailableFrom] = useState(getTodayIsoDate());
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'High-Speed Wi-Fi',
    'Power Backup',
  ]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const [errors, setErrors] = useState<ValidationErrors<RoomDraftInput>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (defaultOwnerName && !ownerName) {
      setOwnerName(defaultOwnerName);
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, defaultOwnerName, ownerName, onClose]);

  if (!isOpen) return null;

  const handleHubChange = (hubName: string) => {
    setHighStayHub(hubName);
    const hub = HIGH_STAY_HUBS.find((h) => h.name === hubName);
    if (hub) {
      setCoords({ lat: hub.lat, lng: hub.lng });
      if (!locationLabel.trim()) {
        setLocationLabel(`${hub.name} Area`);
      }
    }
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) => {
      if (prev.includes(amenity)) {
        return prev.filter((item) => item !== amenity);
      }
      if (prev.length >= 12) return prev;
      return [...prev, amenity];
    });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    setIsProcessingImage(true);

    try {
      const remainingSlots = Math.max(0, 5 - uploadedImages.length);
      const batch = Array.from(files).slice(0, remainingSlots);
      const compressedList: string[] = [];
      for (const file of batch) {
        const compressed = await compressRoomImageFile(file);
        compressedList.push(compressed);
      }
      setUploadedImages((prev) => [...prev, ...compressedList].slice(0, 5));
      setErrors((prev) => ({ ...prev, coverImage: undefined }));
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process uploaded photo.');
    } finally {
      setIsProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setUploadError('Image URL must start with https://');
      return;
    }
    if (uploadedImages.length >= 5) {
      setUploadError('Maximum of 5 room photos reached.');
      return;
    }
    setUploadError(null);
    setUploadedImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setErrors((prev) => ({ ...prev, coverImage: undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const draft: RoomDraftInput = {
      ownerName,
      title,
      description,
      monthlyRent: Number(monthlyRent),
      securityDeposit: securityDeposit.trim() === '' ? 0 : Number(securityDeposit),
      currency,
      roomType,
      furnishing,
      highStayHub,
      locationLabel,
      lat: coords.lat,
      lng: coords.lng,
      areaSqFt: Number(areaSqFt),
      amenities: selectedAmenities,
      utilitiesIncluded,
      availableFrom,
      coverImage: uploadedImages[0] ?? '',
      extraImages: uploadedImages.slice(1),
    };

    const nextErrors = validateRoomInput(draft);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await onPublishRoom(draft);
      setTitle('');
      setDescription('');
      setMonthlyRent('');
      setSecurityDeposit('');
      setLocationLabel('');
      setUploadedImages([]);
      onClose();
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to publish room right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="list-room-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="bg-white w-full max-w-3xl max-h-[92vh] rounded-2xl border border-sky-100 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-sky-100 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="list-room-modal-title" className="text-lg font-bold text-slate-900">
              List Your Rental Room
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload room photos, set monthly rent, and place your pin in a high-stay area.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room upload dialog"
            className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-sky-50 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="overflow-y-auto p-6 space-y-6">
          {/* Cloud Sync / Sign-in Banner */}
          {!isSignedIn && (
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-sky-900 leading-relaxed max-w-lg">
                Sign in with Google to publish permanently to the live database across devices, or
                continue below to publish an instant preview listing in this browser.
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="px-3.5 py-2 rounded-lg bg-white border border-sky-300 text-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
              >
                Sign in with Google
              </button>
            </div>
          )}

          {/* Section 1: Room Photos Upload */}
          <div>
            <span className="block text-sm font-semibold text-slate-900">
              Room Photos <span className="text-slate-400 font-normal">(up to 5 photos)</span>
            </span>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload photos directly from your device—they are optimized automatically. The first
              photo becomes your cover image.
            </p>

            <div className="mt-3 flex flex-col sm:flex-row gap-3">
              <input
                ref={fileInputRef}
                id="room-photo-file-input"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingImage || uploadedImages.length >= 5}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-sky-300 bg-sky-50/70 text-sky-800 text-sm font-medium hover:bg-sky-100 transition-colors disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                {isProcessingImage ? 'Optimizing photo...' : 'Upload Room Photos'}
              </button>

              <div className="flex-1 flex gap-2">
                <label htmlFor="room-photo-url-input" className="sr-only">
                  Add room photo by URL
                </label>
                <div className="relative flex-1">
                  <LinkIcon
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="room-photo-url-input"
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste an image URL (https://...)"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:border-sky-500 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold hover:bg-sky-100 whitespace-nowrap"
                >
                  Add URL
                </button>
              </div>
            </div>

            {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
            {errors.coverImage && <p className="mt-2 text-xs text-red-600">{errors.coverImage}</p>}

            {uploadedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {uploadedImages.map((img, idx) => (
                  <div
                    key={`${img.slice(0, 24)}-${idx}`}
                    className="relative aspect-[4/3] rounded-xl overflow-hidden border border-sky-200 bg-sky-50"
                  >
                    <RoomImage
                      src={img}
                      alt={`Uploaded room preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-medium">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove room photo ${idx + 1}`}
                      onClick={() =>
                        setUploadedImages((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                      }
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-white/90 text-slate-700 hover:text-red-600 flex items-center justify-center shadow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Title, Owner & Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="room-title" className="block text-xs font-medium text-slate-700 mb-1">
                Room listing title
              </label>
              <input
                id="room-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunlit Furnished Private Room near HITEC City"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none"
              />
              {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="room-owner" className="block text-xs font-medium text-slate-700 mb-1">
                Owner / host name
              </label>
              <input
                id="room-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none"
              />
              {errors.ownerName && <p className="mt-1 text-xs text-red-600">{errors.ownerName}</p>}
            </div>

            <div>
              <label
                htmlFor="room-available-from"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Available from
              </label>
              <input
                id="room-available-from"
                type="date"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none"
              />
              {errors.availableFrom && (
                <p className="mt-1 text-xs text-red-600">{errors.availableFrom}</p>
              )}
            </div>

            <div>
              <label htmlFor="room-rent" className="block text-xs font-medium text-slate-700 mb-1">
                Monthly rent (₹ INR)
              </label>
              <div className="flex items-stretch">
                <span className="inline-flex items-center px-3 text-sm font-semibold bg-sky-50 border border-r-0 border-sky-200 rounded-l-lg text-sky-900">
                  ₹
                </span>
                <input
                  id="room-rent"
                  type="number"
                  min={500}
                  max={500000}
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(e.target.value)}
                  placeholder="12000"
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-r-lg focus:border-sky-500 outline-none tabular-nums"
                />
              </div>
              {errors.monthlyRent && (
                <p className="mt-1 text-xs text-red-600">{errors.monthlyRent}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="room-deposit"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Security deposit (₹ INR)
              </label>
              <div className="flex items-stretch">
                <span className="inline-flex items-center px-3 text-sm font-semibold bg-sky-50 border border-r-0 border-sky-200 rounded-l-lg text-sky-900">
                  ₹
                </span>
                <input
                  id="room-deposit"
                  type="number"
                  min={0}
                  max={2000000}
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(e.target.value)}
                  placeholder="24000"
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-r-lg focus:border-sky-500 outline-none tabular-nums"
                />
              </div>
              {errors.securityDeposit && (
                <p className="mt-1 text-xs text-red-600">{errors.securityDeposit}</p>
              )}
            </div>

            <div>
              <label htmlFor="room-type" className="block text-xs font-medium text-slate-700 mb-1">
                Room type
              </label>
              <select
                id="room-type"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg"
              >
                <option value="private">Private Room</option>
                <option value="studio">Studio</option>
                <option value="ensuite">Ensuite Room</option>
                <option value="shared">Shared Suite</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="room-furnishing"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Furnishing
              </label>
              <select
                id="room-furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg"
              >
                <option value="furnished">Furnished</option>
                <option value="semi-furnished">Semi-Furnished</option>
                <option value="unfurnished">Unfurnished</option>
              </select>
            </div>

            <div>
              <label htmlFor="room-area" className="block text-xs font-medium text-slate-700 mb-1">
                Floor area (sq ft)
              </label>
              <input
                id="room-area"
                type="number"
                min={60}
                max={5000}
                value={areaSqFt}
                onChange={(e) => setAreaSqFt(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg tabular-nums"
              />
              {errors.areaSqFt && <p className="mt-1 text-xs text-red-600">{errors.areaSqFt}</p>}
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={utilitiesIncluded}
                  onChange={(e) => setUtilitiesIncluded(e.target.checked)}
                  className="w-4 h-4 rounded border-sky-300 text-sky-700 focus:ring-sky-500"
                />
                <span>Utilities included (Wi-Fi, water, electricity)</span>
              </label>
            </div>
          </div>

          {/* Section 3: High-Stay Location & Pin Placement */}
          <div className="space-y-3 pt-2 border-t border-sky-100">
            <h3 className="text-sm font-semibold text-slate-900">Location & Map Pin</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="room-hub" className="block text-xs font-medium text-slate-700 mb-1">
                  Indian city / high-stay hub
                </label>
                <select
                  id="room-hub"
                  value={highStayHub}
                  onChange={(e) => handleHubChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg"
                >
                  {HIGH_STAY_HUBS.map((hub) => (
                    <option key={hub.name} value={hub.name}>
                      {hub.name}
                    </option>
                  ))}
                </select>
                {errors.highStayHub && (
                  <p className="mt-1 text-xs text-red-600">{errors.highStayHub}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Locality or street address in India
                </span>
                <LocationAutocomplete
                  value={locationLabel}
                  onChange={setLocationLabel}
                  onSelectPlace={({ label, coords: placeCoords }) => {
                    setLocationLabel(label);
                    setCoords(placeCoords);
                  }}
                  placeholder="e.g. Koramangala 4th Block, Bengaluru..."
                  label="Room street or locality address"
                />
                {errors.locationLabel && (
                  <p className="mt-1 text-xs text-red-600">{errors.locationLabel}</p>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500 mb-2 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                Click anywhere on the India map to adjust the room pin ({coords.lat.toFixed(4)},{' '}
                {coords.lng.toFixed(4)})
              </p>
              <RoomMap
                rooms={[]}
                center={coords}
                zoom={12}
                userLocation={DEFAULT_USER_LOCATION}
                selectedRoomId={null}
                onSelectRoom={() => {}}
                onOpenRoomDetail={() => {}}
                pickLocationMode
                pickedCoords={coords}
                onPickCoords={setCoords}
                heightClassName="h-52"
                mapsApiConfigured={mapsApiConfigured}
                mapsLoadFailed={mapsLoadFailed}
              />
            </div>
          </div>

          {/* Section 4: Amenities & Description */}
          <div className="space-y-4 pt-2 border-t border-sky-100">
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Room amenities
              </span>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_AMENITIES.map((amenity) => {
                  const selected = selectedAmenities.includes(amenity);
                  return (
                    <button
                      key={amenity}
                      type="button"
                      onClick={() => toggleAmenity(amenity)}
                      aria-pressed={selected}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-sky-700 text-white border-sky-700'
                          : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                      }`}
                    >
                      {amenity}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="room-description"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Room description & nearby highlights
              </label>
              <textarea
                id="room-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe sunlight, distance to metro or IT park, power backup, house rules, and stay duration..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-lg focus:border-sky-500 outline-none resize-none"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-600">{errors.description}</p>
              )}
            </div>
          </div>

          {submitError && (
            <p role="alert" className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {submitError}
            </p>
          )}

          {/* Footer Submit Actions */}
          <div className="pt-4 border-t border-sky-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-sky-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Publishing room...' : 'Publish Room Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
