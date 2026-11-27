import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PartyPopper,
  Briefcase,
  Users,
  Laptop,
  Calendar,
  MapPin,
  IndianRupee,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import { propertyAPI } from '../services/api';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { calculatePriceBreakdown, formatINR } from '../utils/bookingUtils';

const OCCASIONS = [
  {
    id: 'wedding',
    label: 'Wedding & Celebration',
    recommendedType: 'Event Venue',
    defaultGuests: 150,
    defaultNights: 2,
    defaultBudget: 80000,
    icon: <PartyPopper className="h-5 w-5" />,
    tips: [
      'Confirm banquet capacity and outdoor backup in case of rain.',
      'Lock rooms for close family alongside the main event venue.',
      'Check valet parking, catering, and sound curfew policies early.',
    ],
  },
  {
    id: 'corporate',
    label: 'Corporate Offsite',
    recommendedType: 'Resort',
    defaultGuests: 20,
    defaultNights: 3,
    defaultBudget: 15000,
    icon: <Briefcase className="h-5 w-5" />,
    tips: [
      'Prioritize high-speed WiFi and dedicated conference/breakout spaces.',
      'Ask for group meal packages and airport transfer coordination.',
      'Schedule team activities around check-in/check-out windows.',
    ],
  },
  {
    id: 'family',
    label: 'Family Getaway',
    recommendedType: 'Villa',
    defaultGuests: 6,
    defaultNights: 4,
    defaultBudget: 16000,
    icon: <Users className="h-5 w-5" />,
    tips: [
      'Look for private kitchens, pools, and ground-floor access for elders.',
      'Verify max guest policy before finalizing group size.',
      'Choose Flexible cancellation for stress-free family travel.',
    ],
  },
  {
    id: 'workation',
    label: 'Workation & Solo Stay',
    recommendedType: 'Apartment',
    defaultGuests: 1,
    defaultNights: 7,
    defaultBudget: 5000,
    icon: <Laptop className="h-5 w-5" />,
    tips: [
      'Verify workspace setup, high-speed WiFi, and laundry facilities.',
      'Consider apartments or boutique hotels near local cafes and transit.',
      'Review check-in timings if arriving on late evening flights.',
    ],
  },
];

const INITIAL_CHECKLIST = [
  { id: 'c1', text: 'Finalize destination city & travel dates', done: false },
  { id: 'c2', text: 'Verify property max guest capacity & house rules', done: false },
  { id: 'c3', text: 'Confirm check-in / check-out & cancellation policy', done: false },
  { id: 'c4', text: 'Compare itemized GST estimate & lock dates early', done: false },
];

const EventPlanner = () => {
  const [selectedOccasionId, setSelectedOccasionId] = useState('wedding');
  const activeOccasion = OCCASIONS.find((o) => o.id === selectedOccasionId) || OCCASIONS[0];

  const [city, setCity] = useState('');
  const [guests, setGuests] = useState(activeOccasion.defaultGuests);
  const [nights, setNights] = useState(activeOccasion.defaultNights);
  const [maxPrice, setMaxPrice] = useState(activeOccasion.defaultBudget);
  const [propertyType, setPropertyType] = useState(activeOccasion.recommendedType);

  const [cities, setCities] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  const [checklist, setChecklist] = useLocalStorage('ss_event_checklist', INITIAL_CHECKLIST);
  const [newTask, setNewTask] = useState('');

  const handleOccasionChange = (occ) => {
    setSelectedOccasionId(occ.id);
    setGuests(occ.defaultGuests);
    setNights(occ.defaultNights);
    setMaxPrice(occ.defaultBudget);
    setPropertyType(occ.recommendedType);
  };

  useEffect(() => {
    let active = true;
    propertyAPI
      .getCities()
      .then((res) => {
        if (active) setCities(res.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = { limit: 6 };
    if (city) params.city = city;
    if (propertyType && propertyType !== 'All') params.type = propertyType;
    if (guests > 1) params.guests = Math.min(guests, 500);
    if (maxPrice > 0) params.maxPrice = maxPrice;

    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoadingMatches(true);
      try {
        const res = await propertyAPI.getAll(params);
        if (active) setMatches(res.data || []);
      } catch {
        if (active) setMatches([]);
      } finally {
        if (active) setLoadingMatches(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [city, propertyType, guests, maxPrice]);

  const estimate = calculatePriceBreakdown(maxPrice, nights);

  const toggleTask = (id) => {
    setChecklist((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: `c-${Date.now()}`, text: newTask.trim(), done: false },
    ]);
    setNewTask('');
  };

  const removeTask = (id) => {
    setChecklist((prev) => prev.filter((t) => t.id !== id));
  };

  const exploreQuery = new URLSearchParams();
  if (city) exploreQuery.set('city', city);
  if (propertyType && propertyType !== 'All') exploreQuery.set('type', propertyType);
  if (guests > 1) exploreQuery.set('guests', String(guests));
  if (maxPrice > 0) exploreQuery.set('maxPrice', String(maxPrice));

  const completedCount = checklist.filter((t) => t.done).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1 rounded-full mb-3">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Planning Assistant
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Event & Trip Planner
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Estimate budgets, organize your checklist, and discover stays & venues tailored to your
            group size.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Step 1: Occasion Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {OCCASIONS.map((occ) => {
            const active = occ.id === selectedOccasionId;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => handleOccasionChange(occ)}
                className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-white text-gray-800 border-gray-200 hover:border-emerald-300'
                }`}
              >
                <div
                  className={`p-2 rounded-xl flex-shrink-0 ${
                    active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  {occ.icon}
                </div>
                <div>
                  <p className="font-semibold text-sm">{occ.label}</p>
                  <p className={`text-xs mt-0.5 ${active ? 'text-emerald-100' : 'text-gray-400'}`}>
                    Best fit: {occ.recommendedType}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step 2: Parameters + Budget Estimator + Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls & Budget */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-6">
            <h2 className="font-bold text-gray-900 text-lg">Plan Parameters & Budget Estimate</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Preferred City
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Any City in India</option>
                    {cities.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city} ({c.propertyCount} available)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Venue / Property Type
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {['All', 'Hotel', 'Villa', 'Resort', 'Event Venue', 'Homestay', 'Apartment', 'Hostel'].map(
                    (t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Estimated Guests
                </label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={guests}
                    onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Duration (Nights / Event Days)
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={nights}
                    onChange={(e) => setNights(Math.max(1, Number(e.target.value)))}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-gray-600 mb-1.5">
                <span className="flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-500" /> Max Nightly Budget
                </span>
                <span className="font-bold text-emerald-700">{formatINR(maxPrice)} / night</span>
              </div>
              <input
                type="range"
                min="1000"
                max="100000"
                step="1000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            {/* Budget Summary + Tips */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
                  Estimated Total ({nights} night{nights !== 1 ? 's' : ''})
                </p>
                <div className="flex justify-between text-xs text-gray-600">
                  <span>Base Stay / Venue Ceiling</span>
                  <span>{formatINR(estimate.subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-600">
                  <span>Estimated GST (12%)</span>
                  <span>{formatINR(estimate.taxes)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-gray-900 pt-1.5 border-t border-emerald-200">
                  <span>Estimated Budget</span>
                  <span className="text-emerald-700">{formatINR(estimate.totalAmount)}</span>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-xs font-semibold text-gray-700 mb-2">
                  Tips for {activeOccasion.label}
                </p>
                <ul className="space-y-1.5">
                  {activeOccasion.tips.map((tip, i) => (
                    <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Interactive Event Checklist */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900">Planning Checklist</h2>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                {completedCount}/{checklist.length} done
              </span>
            </div>

            <form onSubmit={addTask} className="flex gap-2 mb-4">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add custom task (e.g. Book airport cab)…"
                className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                aria-label="Add checklist item"
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <ul className="space-y-2 flex-1 overflow-y-auto max-h-72">
              {checklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-50 border border-gray-100"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(item.id)}
                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                  >
                    {item.done ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span
                      className={`text-xs truncate ${
                        item.done ? 'line-through text-gray-400' : 'text-gray-700 font-medium'
                      }`}
                    >
                      {item.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTask(item.id)}
                    aria-label="Remove item"
                    className="text-gray-400 hover:text-red-500 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Step 3: Live Matching Venues & Stays */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Matching Stays & Venues ({matches.length})
              </h2>
              <p className="text-xs text-gray-500">
                Filtered live for {guests} guest{guests !== 1 ? 's' : ''} up to{' '}
                {formatINR(maxPrice)}/night
              </p>
            </div>
            <Link
              to={`/explore?${exploreQuery.toString()}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Open in Explore Stays <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingMatches ? (
            <p className="text-sm text-gray-500 py-8 text-center">Finding matching venues…</p>
          ) : matches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
              <p className="text-gray-600 font-medium mb-1">
                No exact matches for those constraints
              </p>
              <p className="text-xs text-gray-400 mb-4">
                Try increasing your max nightly budget or switching property type to "All".
              </p>
              <button
                type="button"
                onClick={() => {
                  setPropertyType('All');
                  setMaxPrice(100000);
                }}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700"
              >
                Show All Compatible Options
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {matches.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventPlanner;
