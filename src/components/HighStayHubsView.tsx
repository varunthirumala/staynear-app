import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { HIGH_STAY_HUBS } from '../data/seedRooms';
import type { GeoPoint, RoomListing } from '../types/room';
import { formatCurrency } from '../utils/roomLogic';

interface HighStayHubsViewProps {
  rooms: RoomListing[];
  onExploreHub: (hubName: string, coords: GeoPoint) => void;
}

export function HighStayHubsView({ rooms, onExploreHub }: HighStayHubsViewProps) {
  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-sky-700">India rental corridors</p>
        <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          High-Demand Stay Cities in India
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Explore major Indian cities with frequent room demand near IT parks, colleges, hospitals,
          and metro stations. Select any city to center the map and check nearby rooms in ₹.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {HIGH_STAY_HUBS.map((hub) => {
          const hubRooms = rooms.filter(
            (r) => r.status === 'available' && r.highStayHub === hub.name,
          );
          const avgRent =
            hubRooms.length > 0
              ? Math.round(hubRooms.reduce((sum, r) => sum + r.monthlyRent, 0) / hubRooms.length)
              : null;

          return (
            <div
              key={hub.name}
              className="bg-white border border-sky-100 rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-sky-300 hover:shadow-sm transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    India High-Stay Hub
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
                    ~{hub.avgCommuteMin} min transit
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-slate-900">{hub.name}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{hub.tagline}</p>

                <div className="mt-4 pt-4 border-t border-sky-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="tabular-nums">
                    <strong className="text-slate-900 font-semibold">{hubRooms.length}</strong>{' '}
                    available {hubRooms.length === 1 ? 'room' : 'rooms'}
                  </span>
                  <span className="tabular-nums">
                    {avgRent !== null ? (
                      <>
                        Avg. <strong className="text-slate-900 font-semibold">{formatCurrency(avgRent, 'INR')}</strong>/mo
                      </>
                    ) : (
                      'Accepting owner listings'
                    )}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onExploreHub(hub.name, { lat: hub.lat, lng: hub.lng })}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 text-sky-800 text-sm font-semibold hover:bg-sky-100 transition-colors"
              >
                Browse {hub.name}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
