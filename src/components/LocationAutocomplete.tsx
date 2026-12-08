import { useCallback, useId, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  useAutocompleteSuggestions,
  type AutocompleteSuggestionLike,
} from '../hooks/useAutocompleteSuggestions';
import type { GeoPoint } from '../types/room';

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelectPlace: (result: { label: string; coords: GeoPoint }) => void;
  placeholder?: string;
  label?: string;
  inputClassName?: string;
  showClear?: boolean;
}

export function LocationAutocomplete({
  value,
  onChange,
  onSelectPlace,
  placeholder = 'Search city, locality, metro station, or IT park in India...',
  label = 'Search location',
  inputClassName = '',
  showClear = true,
}: LocationAutocompleteProps) {
  const inputId = useId();
  const places = useMapsLibrary('places');
  const [isOpen, setIsOpen] = useState(false);

  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(value);

  const handleSelectSuggestion = useCallback(
    async (suggestion: AutocompleteSuggestionLike) => {
      if (!places || !suggestion.placePrediction) return;
      const fallbackText = suggestion.placePrediction.text.text;
      const place = suggestion.placePrediction.toPlace();

      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });

        const loc = place.location;
        if (loc) {
          const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
          const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
          const labelText = place.formattedAddress || place.displayName || fallbackText;
          onChange(labelText);
          onSelectPlace({ label: labelText, coords: { lat, lng } });
        } else {
          onChange(fallbackText);
        }
        setIsOpen(false);
        resetSession();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setIsOpen(false);
      }
    },
    [places, onChange, onSelectPlace, resetSession],
  );

  const showDropdown = isOpen && (suggestions.length > 0 || isLoading || Boolean(error));

  return (
    <div className="relative flex-1 min-w-0">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-sky-600 absolute left-3.5 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setIsOpen(false), 180);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white border border-sky-200 rounded-lg focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none transition-colors ${inputClassName}`}
        />
        {showClear && value.length > 0 && (
          <button
            type="button"
            aria-label="Clear location search"
            onClick={() => {
              onChange('');
              resetSession();
            }}
            className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Location suggestions"
          className="absolute left-0 right-0 mt-1.5 bg-white border border-sky-100 rounded-xl shadow-lg overflow-hidden z-50"
        >
          {isLoading && (
            <div className="px-4 py-2.5 text-xs text-slate-500">Searching locations...</div>
          )}

          {error && !isLoading && (
            <div className="px-4 py-2.5 text-xs text-slate-600 flex items-center justify-between gap-2">
              <span>Location suggestions paused.</span>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={retry}
                className="text-sky-700 font-medium hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <button
                key={pred.placeId || pred.text.text}
                type="button"
                role="option"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  void handleSelectSuggestion(suggestion);
                }}
                className="w-full text-left px-4 py-2.5 text-sm text-slate-800 hover:bg-sky-50 flex items-start gap-2.5 transition-colors border-b border-slate-50 last:border-b-0"
              >
                <MapPin className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{pred.text.text}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
