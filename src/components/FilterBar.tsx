import { Columns2, LayoutGrid, Map as MapIcon, RotateCcw } from 'lucide-react';
import type {
  ExploreLayout,
  FurnishingType,
  RoomFilters,
  RoomType,
  SortOption,
} from '../types/room';

interface FilterBarProps {
  filters: RoomFilters;
  layout: ExploreLayout;
  resultCount: number;
  hasActiveFilters: boolean;
  onChangeFilters: (next: Partial<RoomFilters>) => void;
  onResetFilters: () => void;
  onChangeLayout: (layout: ExploreLayout) => void;
}

const ROOM_TYPE_TABS: { value: RoomType | 'all'; label: string }[] = [
  { value: 'all', label: 'All Rooms' },
  { value: 'private', label: 'Private' },
  { value: 'studio', label: 'Studio' },
  { value: 'ensuite', label: 'Ensuite' },
  { value: 'shared', label: 'Shared' },
];

export function FilterBar({
  filters,
  layout,
  resultCount,
  hasActiveFilters,
  onChangeFilters,
  onResetFilters,
  onChangeLayout,
}: FilterBarProps) {
  return (
    <div className="bg-white border-b border-sky-100">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Room Type Segmented Control */}
          <div
            role="group"
            aria-label="Filter by room type"
            className="inline-flex items-center p-1 bg-sky-50/90 rounded-xl border border-sky-100 overflow-x-auto max-w-full"
          >
            {ROOM_TYPE_TABS.map((tab) => {
              const active = filters.roomType === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onChangeFilters({ roomType: tab.value })}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-sky-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Layout Switcher */}
          <div
            role="group"
            aria-label="Choose results view layout"
            className="inline-flex items-center p-1 bg-sky-50/90 rounded-xl border border-sky-100"
          >
            <button
              type="button"
              onClick={() => onChangeLayout('split')}
              aria-pressed={layout === 'split'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                layout === 'split'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              Split
            </button>
            <button
              type="button"
              onClick={() => onChangeLayout('grid')}
              aria-pressed={layout === 'grid'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                layout === 'grid'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => onChangeLayout('map')}
              aria-pressed={layout === 'map'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                layout === 'map'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Map
            </button>
          </div>
        </div>

        {/* Secondary Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label htmlFor="filter-max-rent" className="sr-only">
                Maximum monthly rent
              </label>
              <select
                id="filter-max-rent"
                value={filters.maxRent ?? ''}
                onChange={(e) =>
                  onChangeFilters({
                    maxRent: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-sky-200 rounded-lg hover:border-sky-300"
              >
                <option value="">Any monthly rent (₹)</option>
                <option value="8000">Up to ₹8,000/mo</option>
                <option value="12000">Up to ₹12,000/mo</option>
                <option value="18000">Up to ₹18,000/mo</option>
                <option value="25000">Up to ₹25,000/mo</option>
                <option value="40000">Up to ₹40,000/mo</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-distance" className="sr-only">
                Maximum distance
              </label>
              <select
                id="filter-distance"
                value={filters.maxDistanceKm ?? ''}
                onChange={(e) =>
                  onChangeFilters({
                    maxDistanceKm: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-sky-200 rounded-lg hover:border-sky-300"
              >
                <option value="">Any distance</option>
                <option value="2">Within 2 km</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-furnishing" className="sr-only">
                Furnishing
              </label>
              <select
                id="filter-furnishing"
                value={filters.furnishing}
                onChange={(e) =>
                  onChangeFilters({
                    furnishing: e.target.value as FurnishingType | 'all',
                  })
                }
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-sky-200 rounded-lg hover:border-sky-300"
              >
                <option value="all">Any furnishing</option>
                <option value="furnished">Furnished</option>
                <option value="semi-furnished">Semi-Furnished</option>
                <option value="unfurnished">Unfurnished</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => onChangeFilters({ utilitiesOnly: !filters.utilitiesOnly })}
              aria-pressed={filters.utilitiesOnly}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                filters.utilitiesOnly
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-white text-slate-700 border-sky-200 hover:border-sky-300'
              }`}
            >
              Utilities included
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-sky-700 hover:text-sky-900 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 tabular-nums" data-testid="results-count">
              {resultCount} {resultCount === 1 ? 'room' : 'rooms'} found
            </span>
            <div>
              <label htmlFor="filter-sort" className="sr-only">
                Sort rooms
              </label>
              <select
                id="filter-sort"
                value={filters.sortBy}
                onChange={(e) => onChangeFilters({ sortBy: e.target.value as SortOption })}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-sky-200 rounded-lg hover:border-sky-300"
              >
                <option value="nearest">Nearest first</option>
                <option value="rent_asc">Lowest rent</option>
                <option value="rent_desc">Highest rent</option>
                <option value="newest">Newest listed</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
