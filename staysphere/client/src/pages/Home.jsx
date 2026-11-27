import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  MapPin,
  Shield,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Building2,
  Palmtree,
  Mountain,
  PartyPopper,
  Home as HomeIcon,
  Star,
  CalendarCheck,
  Clock,
  Briefcase,
  Users,
  Laptop,
  Receipt,
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import Loading from '../components/Loading';
import { propertyAPI } from '../services/api';
import { useLocalStorage } from '../hooks/useLocalStorage';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1800&q=85';

const CATEGORIES = [
  { type: 'Hotel', label: 'Luxury Hotels', desc: 'City & heritage stays', icon: <Building2 className="h-5 w-5" /> },
  { type: 'Villa', label: 'Private Villas', desc: 'Pools & beach escapes', icon: <Palmtree className="h-5 w-5" /> },
  { type: 'Resort', label: 'Mountain Resorts', desc: 'Retreats & spas', icon: <Mountain className="h-5 w-5" /> },
  { type: 'Event Venue', label: 'Event Venues', desc: 'Weddings & banquets', icon: <PartyPopper className="h-5 w-5" /> },
  { type: 'Homestay', label: 'Homestays', desc: 'Authentic local warmth', icon: <HomeIcon className="h-5 w-5" /> },
];

const EVENT_PLANNING_GUIDES = [
  {
    title: 'Weddings & Grand Celebrations',
    capacity: 'Up to 500 guests',
    icon: <PartyPopper className="h-5 w-5 text-rose-600" />,
    badgeBg: 'bg-rose-50',
    points: [
      'Book landscaped banquet lawns & bridal suites together',
      'Check valet parking, catering, and DJ/AV setup upfront',
    ],
    link: '/explore?type=Event%20Venue',
    cta: 'Browse Event Venues',
  },
  {
    title: 'Corporate Offsites & Retreats',
    capacity: '10–50 team members',
    icon: <Briefcase className="h-5 w-5 text-blue-600" />,
    badgeBg: 'bg-blue-50',
    points: [
      'Filter resorts & boutique hotels with conference rooms',
      'Predictable per-night + 12% GST budgeting for finance teams',
    ],
    link: '/explore?type=Resort',
    cta: 'Find Offsite Resorts',
  },
  {
    title: 'Family Vacations & Reunions',
    capacity: '4–10 guests',
    icon: <Users className="h-5 w-5 text-emerald-600" />,
    badgeBg: 'bg-emerald-50',
    points: [
      'Private pools, full kitchens, and flexible cancellation policies',
      'Verify exact max guest limits & check-in timings before paying',
    ],
    link: '/explore?type=Villa',
    cta: 'Explore Private Villas',
  },
  {
    title: 'Workations & Extended Stays',
    capacity: '1–4 guests',
    icon: <Laptop className="h-5 w-5 text-purple-600" />,
    badgeBg: 'bg-purple-50',
    points: [
      'High-speed WiFi apartments & city-center stays',
      'Instant digital invoices & printable travel receipts',
    ],
    link: '/explore?type=Apartment',
    cta: 'View Apartments',
  },
];

const VALUE_PILLARS = [
  {
    icon: <CalendarCheck className="h-6 w-6 text-emerald-600" />,
    title: 'Live Date-Conflict Protection',
    desc: 'Every property checks upcoming reservations in real time so your selected dates are never double-booked.',
  },
  {
    icon: <Receipt className="h-6 w-6 text-emerald-600" />,
    title: 'Transparent GST & Instant Receipts',
    desc: 'See exact nightly rates and 12% GST before checkout, and download your itemized voucher anytime.',
  },
  {
    icon: <Shield className="h-6 w-6 text-emerald-600" />,
    title: 'Clear House Policies & Reviews',
    desc: 'Know check-in/out times, cancellation terms, and verified guest ratings before you reserve.',
  },
];

const FALLBACK_DESTINATIONS = [
  { city: 'Jaipur' },
  { city: 'Goa' },
  { city: 'Delhi' },
  { city: 'Manali' },
  { city: 'Mumbai' },
  { city: 'Udaipur' },
];

const Home = () => {
  const navigate = useNavigate();
  const [recentIds] = useLocalStorage('ss_recent_properties', []);
  const [featured, setFeatured] = useState([]);
  const [cityStats, setCityStats] = useState([]);
  const [recentProperties, setRecentProperties] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [featRes, cityRes, listRes] = await Promise.all([
          propertyAPI.getFeatured(),
          propertyAPI.getCities().catch(() => ({ data: [] })),
          propertyAPI.getAll({ limit: 1 }).catch(() => ({ total: 0 })),
        ]);
        if (!active) return;
        setFeatured(featRes.data || []);
        setCityStats((cityRes.data || []).slice(0, 6));
        setTotalCount(listRes.total || featRes.data?.length || 0);
      } catch {
        if (!active) return;
        setError('Could not load featured stays. Please ensure the server is running.');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!recentIds.length) return;
    let active = true;
    Promise.all(
      recentIds.slice(0, 3).map((pid) => propertyAPI.getById(pid).catch(() => null))
    ).then((results) => {
      if (!active) return;
      setRecentProperties(results.filter((r) => r?.data).map((r) => r.data));
    });
    return () => {
      active = false;
    };
  }, [recentIds]);

  const destinations = cityStats.length > 0 ? cityStats : FALLBACK_DESTINATIONS;

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section
        className="relative min-h-[540px] flex items-center justify-center"
        style={{
          backgroundImage: `url('${HERO_IMAGE}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/50 to-black/75" />

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto py-16">
          <div className="inline-flex items-center gap-2 bg-emerald-600/20 border border-emerald-500/40 backdrop-blur-sm text-emerald-300 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            <Sparkles className="h-4 w-4" />
            Stays, Villas & Event Venues Across India
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4 leading-tight">
            Find Your <span className="text-emerald-400">Perfect Stay</span>
          </h1>
          <p className="text-gray-200 text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
            Plan memorable vacations, destination weddings, and corporate retreats with verified
            capacities, real-time availability, and instant booking vouchers.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-7 py-3.5 rounded-xl transition-colors shadow-lg text-sm sm:text-base"
            >
              Explore Stays
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/planner"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-sm text-white font-semibold px-6 py-3.5 rounded-xl transition-colors text-sm sm:text-base"
            >
              <PartyPopper className="h-4 w-4" />
              Event & Trip Planner
            </Link>
          </div>

          {/* Live Platform Snapshot */}
          <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-white">
            <div>
              <p className="text-xl sm:text-2xl font-bold text-emerald-300">{totalCount || '10'}+</p>
              <p className="text-xs text-gray-200">Verified Properties</p>
            </div>
            <div className="border-x border-white/15">
              <p className="text-xl sm:text-2xl font-bold text-emerald-300">
                {destinations.length}+
              </p>
              <p className="text-xs text-gray-200">Top Destinations</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-emerald-300">500+</p>
              <p className="text-xs text-gray-200">Max Event Capacity</p>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="bg-white py-12 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Browse by Property Type</h2>
              <p className="text-gray-500 text-xs mt-0.5">
                Choose the space that fits your trip or celebration
              </p>
            </div>
            <Link
              to="/explore"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              All stays <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.type}
                type="button"
                onClick={() => navigate(`/explore?type=${encodeURIComponent(cat.type)}`)}
                className="flex items-center gap-3 p-4 rounded-2xl border border-gray-100 bg-gray-50 hover:bg-emerald-50 hover:border-emerald-200 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors flex-shrink-0">
                  {cat.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{cat.label}</p>
                  <p className="text-xs text-gray-400 truncate">{cat.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Stays */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Featured Stays & Venues</h2>
              <p className="text-gray-500 text-sm">
                Top-rated hotels, beachfront villas, mountain resorts, and banquet spaces.
              </p>
            </div>
            <Link
              to="/explore"
              className="hidden sm:flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-sm font-medium"
            >
              View all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <Loading message="Loading featured stays…" />
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
              <p className="text-red-600 font-medium mb-1">Connection Error</p>
              <p className="text-red-500 text-sm">{error}</p>
            </div>
          ) : featured.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p>No featured properties found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Plan by Occasion / Event Value Section */}
      <section className="bg-white py-16 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                Plan Every Trip & Celebration Smarter
              </h2>
              <p className="text-gray-500 text-sm">
                Practical checklists and venue matching for weddings, offsites, family trips, and
                workations.
              </p>
            </div>
            <Link
              to="/planner"
              className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs px-4 py-2.5 rounded-xl border border-emerald-200 transition-colors"
            >
              Open Interactive Budget & Checklist Planner <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {EVENT_PLANNING_GUIDES.map((guide) => (
              <div
                key={guide.title}
                className="rounded-2xl border border-gray-100 bg-gray-50/70 p-6 flex flex-col justify-between hover:border-emerald-200 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl ${guide.badgeBg}`}>{guide.icon}</div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-base">{guide.title}</h3>
                        <span className="text-xs text-gray-500">{guide.capacity}</span>
                      </div>
                    </div>
                  </div>
                  <ul className="space-y-2 mb-5">
                    {guide.points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={guide.link}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  {guide.cta} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Viewed Stays (useLocalStorage hook) */}
      {recentProperties.length > 0 && (
        <section className="bg-gray-50 py-14 border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 mb-6">
              <Clock className="h-5 w-5 text-emerald-600" />
              <h2 className="text-xl font-bold text-gray-900">Continue Where You Left Off</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentProperties.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Popular Destinations */}
      <section className="bg-white py-14 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">Popular Destinations</h2>
            <p className="text-gray-500 text-sm">
              Compare starting prices and guest ratings across India&apos;s favorite cities
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {destinations.map((dest) => (
              <button
                key={dest.city}
                type="button"
                onClick={() => navigate(`/explore?city=${encodeURIComponent(dest.city)}`)}
                className="flex flex-col items-center gap-1.5 p-4 bg-gray-50 rounded-xl hover:bg-emerald-50 hover:border-emerald-200 border border-transparent transition-all group"
              >
                <MapPin className="h-5 w-5 text-gray-400 group-hover:text-emerald-500" />
                <span className="text-sm font-semibold text-gray-800 group-hover:text-emerald-700">
                  {dest.city}
                </span>
                {dest.minPrice && (
                  <span className="text-[11px] text-gray-500">
                    From ₹{dest.minPrice.toLocaleString('en-IN')}
                  </span>
                )}
                {dest.avgRating && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-600 font-medium">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {dest.avgRating} · {dest.propertyCount} stay
                    {dest.propertyCount === 1 ? '' : 's'}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Why Guests Choose StaySphere */}
      <section className="bg-gray-50 py-16 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Why Guests Choose StaySphere</h2>
            <p className="text-gray-500 text-sm">
              Built for worry-free stays, transparent pricing, and effortless event planning.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VALUE_PILLARS.map((f, i) => (
              <div
                key={i}
                className="bg-white text-center p-6 rounded-2xl border border-gray-100 hover:border-emerald-200 hover:shadow-sm transition-all"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-50 rounded-xl mb-4">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
