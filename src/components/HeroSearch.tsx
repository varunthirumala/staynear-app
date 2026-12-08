import { Crosshair, MapPin } from 'lucide-react';
import { HERO_IMAGE_PATH, HIGH_STAY_HUBS } from '../data/seedRooms';
import type { GeoPoint } from '../types/room';
import { LocationAutocomplete } from './LocationAutocomplete';
import { RoomImage } from './RoomImage';

interface HeroSearchProps {
  searchQuery: string;
  activeHub: string;
  locationLabel: string;
  isLocating: boolean;
  locationNotice: string | null;
  totalAvailable: number;
  onSearchQueryChange: (q: string) => void;
  onSelectPlace: (place: { label: string; coords: GeoPoint }) => void;
  onDetectLocation: () => void;
  onSelectHub: (hubName: string, coords?: GeoPoint) => void;
}

export function HeroSearch({
  searchQuery,
  activeHub,
  locationLabel,
  isLocating,
  locationNotice,
  totalAvailable,
  onSearchQueryChange,
  onSelectPlace,
  onDetectLocation,
  onSelectHub,
}: HeroSearchProps) {
  return (
    <section
      id="top"
      className="bg-gradient-to-b from-sky-50/75 via-sky-50/25 to-white border-b border-sky-100"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Headline & Location Search */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-7">
            <div>
              <p className="text-xs font-medium tracking-wide text-sky-700">
                India high-stay cities · Rent in ₹ · Live nearby map
              </p>
              <h1
                className="mt-3 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 leading-[1.12] max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                Find bright rental rooms across India right where you stay.
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                Check nearby owner-uploaded rooms around IT parks, colleges, metro stations, and
                high-demand residential hubs across India—priced in Indian Rupees (₹).
              </p>
            </div>

            {/* Integrated Location Search Surface */}
            <div className="bg-white border border-sky-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <LocationAutocomplete
                  value={searchQuery}
                  onChange={onSearchQueryChange}
                  onSelectPlace={onSelectPlace}
                  placeholder="Enter locality, metro station, college, or IT park in India..."
                />
                <button
                  type="button"
                  onClick={onDetectLocation}
                  disabled={isLocating}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 text-sm font-medium hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Crosshair className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  {isLocating ? 'Locating...' : 'Near Me'}
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                  Showing distances from <strong className="font-medium text-slate-800">{locationLabel}</strong>
                </span>
                <span className="tabular-nums text-slate-500">
                  {totalAvailable} available {totalAvailable === 1 ? 'room' : 'rooms'} listed
                </span>
              </div>

              {locationNotice && (
                <p role="status" className="mt-2.5 text-xs text-sky-800 bg-sky-50 rounded-lg px-3 py-2">
                  {locationNotice}
                </p>
              )}

              {/* High-Stay Quick Hub Filter Buttons */}
              <div className="mt-4 pt-3.5 border-t border-sky-100">
                <span className="block text-xs font-medium text-slate-500 mb-2">
                  Popular high-stay cities in India
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectHub('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      activeHub === 'all'
                        ? 'bg-sky-700 text-white'
                        : 'bg-sky-50/80 text-slate-700 hover:bg-sky-100 hover:text-sky-900'
                    }`}
                  >
                    All India
                  </button>
                  {HIGH_STAY_HUBS.map((hub) => {
                    const isSelected = activeHub === hub.name;
                    return (
                      <button
                        key={hub.name}
                        type="button"
                        onClick={() =>
                          onSelectHub(hub.name, { lat: hub.lat, lng: hub.lng })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          isSelected
                            ? 'bg-sky-700 text-white'
                            : 'bg-sky-50/80 text-slate-700 hover:bg-sky-100 hover:text-sky-900'
                        }`}
                      >
                        {hub.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Architectural Featured Room Showcase */}
          <div className="lg:col-span-5">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden border border-sky-100 bg-sky-50">
              <RoomImage
                src={HERO_IMAGE_PATH}
                alt="Sunlit modern furnished rental loft with skyline view"
                fallbackTitle="Sunlit High-Stay Rental Loft"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5 text-white">
                <p className="text-xs text-sky-200 font-medium">
                  High-Stay Locations Across India
                </p>
                <p className="text-sm sm:text-base font-semibold mt-0.5">
                  Rooms uploaded directly by property owners with monthly rent in ₹
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
