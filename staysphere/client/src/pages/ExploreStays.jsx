import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, SearchX, Search, X } from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import { useDebounce } from '../hooks/useDebounce';
import { propertyAPI } from '../services/api';

const PROPERTY_TYPES = [
  'All',
  'Hotel',
  'Villa',
  'Resort',
  'Homestay',
  'Hostel',
  'Apartment',
  'Event Venue',
];

const AMENITY_FILTERS = [
  'Free WiFi',
  'Swimming Pool',
  'Spa',
  'Restaurant',
  'Parking',
  'Air Conditioning',
  'Gym',
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

const PAGE_LIMIT = 8;

const ExploreStays = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeCity = searchParams.get('city') || '';
  const checkInParam = searchParams.get('checkIn') || '';
  const checkOutParam = searchParams.get('checkOut') || '';
  const guestsParam = Number(searchParams.get('guests')) || 1;
  const selectedType = searchParams.get('type') || 'All';
  const amenitiesKey = searchParams.get('amenities') || '';
  const selectedAmenities = amenitiesKey
    ? amenitiesKey
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const sortBy = searchParams.get('sort') || 'newest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [keyword, setKeyword] = useState(searchParams.get('search') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');

  const debouncedKeyword = useDebounce(keyword, 350);
  const debouncedMinPrice = useDebounce(minPrice, 400);
  const debouncedMaxPrice = useDebounce(maxPrice, 400);

  const buildQueryParams = () => {
    const queryParams = {
      page,
      limit: PAGE_LIMIT,
      sort: sortBy,
    };
    if (activeCity) queryParams.city = activeCity;
    if (debouncedKeyword.trim()) queryParams.search = debouncedKeyword.trim();
    if (selectedType && selectedType !== 'All') queryParams.type = selectedType;
    if (amenitiesKey) queryParams.amenities = amenitiesKey;
    if (debouncedMinPrice !== '') queryParams.minPrice = debouncedMinPrice;
    if (debouncedMaxPrice !== '') queryParams.maxPrice = debouncedMaxPrice;
    if (guestsParam > 1) queryParams.guests = guestsParam;
    if (checkInParam) queryParams.checkIn = checkInParam;
    if (checkOutParam) queryParams.checkOut = checkOutParam;
    return queryParams;
  };

  const fetchProperties = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await propertyAPI.getAll(buildQueryParams());
      setProperties(res.data || []);
      setMeta({
        total: res.total ?? (res.data?.length || 0),
        page: res.page ?? page,
        totalPages: res.totalPages ?? 1,
      });
    } catch (err) {
      setError(err.message || 'Failed to fetch properties. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const queryParams = {
      page,
      limit: PAGE_LIMIT,
      sort: sortBy,
    };
    if (activeCity) queryParams.city = activeCity;
    if (debouncedKeyword.trim()) queryParams.search = debouncedKeyword.trim();
    if (selectedType && selectedType !== 'All') queryParams.type = selectedType;
    if (amenitiesKey) queryParams.amenities = amenitiesKey;
    if (debouncedMinPrice !== '') queryParams.minPrice = debouncedMinPrice;
    if (debouncedMaxPrice !== '') queryParams.maxPrice = debouncedMaxPrice;
    if (guestsParam > 1) queryParams.guests = guestsParam;
    if (checkInParam) queryParams.checkIn = checkInParam;
    if (checkOutParam) queryParams.checkOut = checkOutParam;

    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError('');
      try {
        const res = await propertyAPI.getAll(queryParams);
        if (!active) return;
        setProperties(res.data || []);
        setMeta({
          total: res.total ?? (res.data?.length || 0),
          page: res.page ?? page,
          totalPages: res.totalPages ?? 1,
        });
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to fetch properties. Is the backend running?');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    page,
    sortBy,
    activeCity,
    debouncedKeyword,
    selectedType,
    amenitiesKey,
    debouncedMinPrice,
    debouncedMaxPrice,
    guestsParam,
    checkInParam,
    checkOutParam,
  ]);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || (k === 'type' && v === 'All')) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (resetPage) next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearch = ({ city, checkIn, checkOut, guests }) => {
    updateParams({
      city,
      checkIn,
      checkOut,
      guests: guests > 1 ? guests : '',
    });
  };

  const toggleAmenity = (amenity) => {
    const exists = selectedAmenities.includes(amenity);
    const nextList = exists
      ? selectedAmenities.filter((a) => a !== amenity)
      : [...selectedAmenities, amenity];
    updateParams({ amenities: nextList.join(',') });
  };

  const handleClearFilters = () => {
    setKeyword('');
    setMinPrice('');
    setMaxPrice('');
    setSearchParams({});
  };

  const hasFilters =
    activeCity ||
    keyword ||
    minPrice ||
    maxPrice ||
    selectedType !== 'All' ||
    selectedAmenities.length > 0 ||
    guestsParam > 1 ||
    checkInParam;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Explore Stays</h1>
          <p className="text-gray-500 text-sm mb-6">
            {activeCity
              ? `Showing stays in "${activeCity}"${
                  checkInParam && checkOutParam ? ` (${checkInParam} to ${checkOutParam})` : ''
                }`
              : 'Discover hotels, villas, resorts and more across India'}
          </p>
          <SearchBar
            key={`${activeCity}|${checkInParam}|${checkOutParam}|${guestsParam}`}
            onSearch={handleSearch}
            initialCity={activeCity}
            initialCheckIn={checkInParam}
            initialCheckOut={checkOutParam}
            initialGuests={guestsParam}
            allowEmptyCity
            compact
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters Row */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6 space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Keyword & Price Filters */}
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Search by hotel name or keyword…"
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min ₹"
                className="w-28 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max ₹"
                className="w-28 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Sort & Reset */}
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-red-600 px-3 py-2 rounded-xl border border-gray-200 hover:border-red-200"
                >
                  <X className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>

          {/* Property Type Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-gray-50">
            <SlidersHorizontal className="h-4 w-4 text-gray-400 mr-1 flex-shrink-0" />
            {PROPERTY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => updateParams({ type })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedType === type
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 border border-gray-200 hover:border-emerald-300 hover:text-emerald-700'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Amenities Filter Chips */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-gray-50">
            <span className="text-xs font-medium text-gray-400 mr-1">Amenities:</span>
            {AMENITY_FILTERS.map((amenity) => {
              const active = selectedAmenities.includes(amenity);
              return (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                      : 'bg-white text-gray-500 border border-gray-200 hover:border-emerald-200'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {amenity}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse"
              >
                <div className="h-52 bg-gray-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                  <div className="h-8 bg-gray-100 rounded w-full mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
            <p className="text-red-600 font-semibold mb-2">Failed to Load Properties</p>
            <p className="text-red-500 text-sm">{error}</p>
            <button
              type="button"
              onClick={fetchProperties}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-20">
            <SearchX className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">No properties matched your criteria</p>
            <p className="text-gray-400 text-sm mt-1 mb-4">
              Try clearing a filter, widening your price range, or choosing another city.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">
              {meta.total} propert{meta.total === 1 ? 'y' : 'ies'} found
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {properties.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={PAGE_LIMIT}
              onPageChange={(nextPage) => updateParams({ page: nextPage }, false)}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default ExploreStays;
