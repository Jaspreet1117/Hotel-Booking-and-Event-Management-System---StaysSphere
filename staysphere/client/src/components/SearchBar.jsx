import { useState } from 'react';
import { Search, MapPin, Calendar, Users } from 'lucide-react';

const getToday = () => new Date().toISOString().split('T')[0];

const getNextDay = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

const SearchBar = ({
  onSearch,
  compact = false,
  allowEmptyCity = false,
  initialCity = '',
  initialCheckIn = '',
  initialCheckOut = '',
  initialGuests = 1,
}) => {
  const [city, setCity] = useState(initialCity);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests || 1);
  const [error, setError] = useState('');
  const [today] = useState(getToday);

  const handleCheckInChange = (e) => {
    const val = e.target.value;
    setCheckIn(val);
    if (checkOut && checkOut <= val) {
      setCheckOut('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!allowEmptyCity && !city.trim()) {
      setError('Please enter a city or destination.');
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      setError('Check-out date must be after check-in date.');
      return;
    }
    if (guests < 1) {
      setError('At least 1 guest is required.');
      return;
    }
    onSearch({ city: city.trim(), checkIn, checkOut, guests: Number(guests) || 1 });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl shadow-lg p-4 ${compact ? 'border border-gray-100' : ''}`}
    >
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        {/* City */}
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-1">
            Destination
          </label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City, e.g. Jaipur, Goa…"
              className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent placeholder-gray-400"
            />
          </div>
        </div>

        {/* Check-in */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-1">
            Check-in
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
            <input
              type="date"
              value={checkIn}
              min={today}
              onChange={handleCheckInChange}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-700"
            />
          </div>
        </div>

        {/* Check-out */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-1">
            Check-out
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
            <input
              type="date"
              value={checkOut}
              min={checkIn ? getNextDay(checkIn) : today}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-700"
            />
          </div>
        </div>

        {/* Guests + Submit */}
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-1">
              Guests
            </label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
              <input
                type="number"
                value={guests}
                min={1}
                max={500}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full pl-9 pr-2 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-5 py-2.5 rounded-xl transition-colors text-sm shadow-sm"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </div>
        </div>
      </div>

      {error && <p className="text-red-500 text-xs mt-2 ml-1">{error}</p>}
    </form>
  );
};

export default SearchBar;
