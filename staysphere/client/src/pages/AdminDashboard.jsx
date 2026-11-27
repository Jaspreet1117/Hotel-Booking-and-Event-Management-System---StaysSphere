import { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  CalendarCheck,
  IndianRupee,
  Users,
  Star,
  MapPin,
  Trash2,
  RefreshCw,
  BarChart3,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Plus,
  X,
  Pencil,
  Upload,
  Download,
  Search,
  Activity,
  Cpu,
  Database,
} from 'lucide-react';
import Loading from '../components/Loading';
import ConfirmModal from '../components/ConfirmModal';
import { propertyAPI, bookingAPI, authAPI, systemAPI, resolveImageUrl } from '../services/api';
import { useToast } from '../context/ToastContext';

const StatCard = ({ icon, label, value, sub, color }) => (
  <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
    <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3 ${color}`}>
      {icon}
    </div>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-sm font-medium text-gray-600">{label}</p>
    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
  </div>
);

const statusConfig = {
  confirmed: { color: 'bg-emerald-50 text-emerald-700', icon: <CheckCircle className="h-3 w-3" /> },
  pending: { color: 'bg-blue-50 text-blue-700', icon: <Clock className="h-3 w-3" /> },
  cancelled: { color: 'bg-red-50 text-red-600', icon: <XCircle className="h-3 w-3" /> },
  demo: { color: 'bg-amber-50 text-amber-700', icon: <AlertCircle className="h-3 w-3" /> },
};

const EMPTY_PROP_FORM = {
  title: '',
  type: 'Hotel',
  description: '',
  city: '',
  address: '',
  images: '',
  amenities: '',
  basePrice: '',
  maxGuests: 2,
  rating: 4.5,
  isFeatured: false,
};

const AdminDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [systemMetrics, setSystemMetrics] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  // Filters
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');

  // Property Add / Edit Modal + Multer Upload Progress
  const [showPropModal, setShowPropModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [propForm, setPropForm] = useState(EMPTY_PROP_FORM);
  const [saveLoading, setSaveLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  // Confirm delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, pRes, bRes, uRes, sysRes] = await Promise.all([
        propertyAPI.getAdminStats(),
        propertyAPI.getAll({ limit: 50 }),
        bookingAPI.getAll({ limit: 50 }),
        authAPI.getUsers({ limit: 50 }),
        systemAPI.getMetrics().catch(() => ({ data: null })),
      ]);
      setStats(sRes.data);
      setProperties(pRes.data || []);
      setBookings(bRes.data || []);
      setUsers(uRes.data || []);
      setSystemMetrics(sysRes.data || null);
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      try {
        const [sRes, pRes, bRes, uRes, sysRes] = await Promise.all([
          propertyAPI.getAdminStats(),
          propertyAPI.getAll({ limit: 50 }),
          bookingAPI.getAll({ limit: 50 }),
          authAPI.getUsers({ limit: 50 }),
          systemAPI.getMetrics().catch(() => ({ data: null })),
        ]);
        if (!active) return;
        setStats(sRes.data);
        setProperties(pRes.data || []);
        setBookings(bRes.data || []);
        setUsers(uRes.data || []);
        setSystemMetrics(sysRes.data || null);
      } catch (err) {
        if (active) showToast(err.message || 'Failed to load dashboard data.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const openCreateModal = () => {
    setEditingId(null);
    setPropForm(EMPTY_PROP_FORM);
    setFormError('');
    setUploadProgress(0);
    setShowPropModal(true);
  };

  const openEditModal = (prop) => {
    setEditingId(prop._id);
    setPropForm({
      title: prop.title || '',
      type: prop.type || 'Hotel',
      description: prop.description || '',
      city: prop.city || '',
      address: prop.address || '',
      images: (prop.images || []).join(', '),
      amenities: (prop.amenities || []).join(', '),
      basePrice: prop.basePrice ?? '',
      maxGuests: prop.maxGuests ?? 2,
      rating: prop.rating ?? 4.5,
      isFeatured: Boolean(prop.isFeatured),
    });
    setFormError('');
    setUploadProgress(0);
    setShowPropModal(true);
  };

  const handleImageFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingFiles(true);
    setUploadProgress(0);
    try {
      const res = await propertyAPI.uploadImages(files, (pct) => setUploadProgress(pct));
      const newUrls = res.urls || [];
      setPropForm((prev) => {
        const existing = prev.images
          ? prev.images
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
        return { ...prev, images: [...existing, ...newUrls].join(', ') };
      });
      showToast(`Uploaded ${newUrls.length} image(s) successfully!`, 'success');
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const handleSaveProperty = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!propForm.title || !propForm.city || !propForm.address || !propForm.basePrice || !propForm.description) {
      setFormError('Please fill in Title, City, Address, Price, and Description.');
      return;
    }

    setSaveLoading(true);
    try {
      const payload = {
        title: propForm.title.trim(),
        type: propForm.type,
        description: propForm.description.trim(),
        city: propForm.city.trim(),
        address: propForm.address.trim(),
        basePrice: Number(propForm.basePrice),
        maxGuests: Number(propForm.maxGuests) || 1,
        rating: Number(propForm.rating) || 4.5,
        isFeatured: Boolean(propForm.isFeatured),
        images: propForm.images
          ? propForm.images
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : ['https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80'],
        amenities: propForm.amenities
          ? propForm.amenities
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : ['Free WiFi', 'Air Conditioning', 'Room Service'],
      };

      if (editingId) {
        const res = await propertyAPI.update(editingId, payload);
        setProperties((prev) => prev.map((p) => (p._id === editingId ? res.data : p)));
        showToast('Property updated successfully!', 'success');
      } else {
        const res = await propertyAPI.create(payload);
        setProperties((prev) => [res.data, ...prev]);
        showToast('Property created successfully!', 'success');
      }
      setShowPropModal(false);
      setPropForm(EMPTY_PROP_FORM);
    } catch (err) {
      setFormError(err.message || 'Failed to save property.');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await propertyAPI.delete(deleteTarget._id);
      setProperties((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      showToast(`Deleted "${deleteTarget.title}"`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Failed to delete property.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (bookingId, status) => {
    try {
      const res = await bookingAPI.updateStatus(bookingId, { status });
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: res.data.status } : b))
      );
      showToast(`Booking status updated to ${status}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update booking status.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      await bookingAPI.exportCsv();
      showToast('Exported bookings CSV!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to export CSV.', 'error');
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'properties', label: `Properties (${properties.length})` },
    { id: 'bookings', label: `Bookings (${bookings.length})` },
    { id: 'users', label: `Users (${users.length})` },
    { id: 'system', label: 'System & Audit Logs' },
  ];

  const filteredBookings =
    bookingStatusFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.status === bookingStatusFilter);

  const filteredUsers = userSearch.trim()
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.email.toLowerCase().includes(userSearch.toLowerCase())
      )
    : users;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading message="Loading dashboard…" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Property"
        message={`Delete "${deleteTarget?.title}"? Associated reviews and uploaded files will also be removed.`}
        confirmLabel="Delete Property"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-50 p-2 rounded-xl">
                <BarChart3 className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-gray-500 text-sm">
                  Manage StaySphere properties, bookings, analytics, and users
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg px-3 py-2 transition-colors"
              >
                <Download className="h-3.5 w-3.5" /> Export Bookings CSV
              </button>
              <button
                type="button"
                onClick={fetchAll}
                className="flex items-center gap-2 text-sm text-gray-500 hover:text-emerald-600 border border-gray-200 rounded-lg px-3 py-2 hover:border-emerald-300 transition-colors"
              >
                <RefreshCw className="h-4 w-4" /> Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-8 w-fit flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                tab === t.id
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={<Building2 className="h-5 w-5 text-emerald-600" />}
                label="Total Properties"
                value={stats?.totalProperties ?? properties.length}
                sub={`${stats?.totalReviews ?? 0} guest reviews`}
                color="bg-emerald-50"
              />
              <StatCard
                icon={<CalendarCheck className="h-5 w-5 text-blue-600" />}
                label="Total Bookings"
                value={stats?.totalBookings ?? bookings.filter((b) => b.status !== 'demo').length}
                sub={`${stats?.statusBreakdown?.confirmed ?? 0} confirmed`}
                color="bg-blue-50"
              />
              <StatCard
                icon={<IndianRupee className="h-5 w-5 text-purple-600" />}
                label="Total Revenue"
                value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
                sub="Confirmed paid bookings"
                color="bg-purple-50"
              />
              <StatCard
                icon={<Users className="h-5 w-5 text-amber-600" />}
                label="Registered Users"
                value={stats?.totalUsers ?? users.length}
                color="bg-amber-50"
              />
            </div>

            {/* Aggregation Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="font-semibold text-gray-900 mb-4">Revenue by Property Type</h2>
                {stats?.revenueByType?.length ? (
                  <div className="space-y-3">
                    {stats.revenueByType.map((item) => {
                      const pct = stats.totalRevenue
                        ? Math.round((item.revenue / stats.totalRevenue) * 100)
                        : 0;
                      return (
                        <div key={item.type}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-gray-700">
                              {item.type} ({item.bookings} bookings)
                            </span>
                            <span className="font-semibold text-gray-900">
                              ₹{item.revenue.toLocaleString('en-IN')} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-600 h-2 rounded-full"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 py-6 text-center">
                    No confirmed revenue data yet.
                  </p>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="font-semibold text-gray-900 mb-4">Top Cities (Aggregation)</h2>
                {stats?.cityStats?.length ? (
                  <div className="space-y-2.5">
                    {stats.cityStats.slice(0, 5).map((c) => (
                      <div
                        key={c.city}
                        className="flex items-center justify-between text-sm bg-gray-50 rounded-xl px-3.5 py-2.5"
                      >
                        <div>
                          <span className="font-semibold text-gray-900">{c.city}</span>
                          <span className="text-xs text-gray-400 ml-2">
                            {c.propertyCount} propert{c.propertyCount === 1 ? 'y' : 'ies'}
                          </span>
                        </div>
                        <div className="text-right text-xs">
                          <span className="font-semibold text-emerald-700">
                            Avg ₹{c.avgPrice?.toLocaleString('en-IN')}
                          </span>
                          <span className="text-amber-600 ml-2">★ {c.avgRating}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 py-6 text-center">No city data available.</p>
                )}
              </div>
            </div>

            {/* Recent Bookings */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Recent Bookings</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Reference
                      </th>
                      <th className="text-left pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Property
                      </th>
                      <th className="text-left pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Guest
                      </th>
                      <th className="text-left pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Dates
                      </th>
                      <th className="text-left pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Amount
                      </th>
                      <th className="text-left pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {bookings.slice(0, 8).map((b) => {
                      const sc = statusConfig[b.status] || statusConfig.confirmed;
                      return (
                        <tr key={b._id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3 font-mono text-xs text-gray-500">
                            {b.bookingReference}
                          </td>
                          <td className="py-3 font-medium text-gray-900">{b.propertyName}</td>
                          <td className="py-3 text-gray-600">{b.guestName}</td>
                          <td className="py-3 text-gray-500 text-xs">
                            {new Date(b.checkIn).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}{' '}
                            →{' '}
                            {new Date(b.checkOut).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: '2-digit',
                            })}
                          </td>
                          <td className="py-3 font-semibold text-gray-900">
                            ₹{b.totalAmount?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${sc.color}`}
                            >
                              {sc.icon} {b.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {bookings.length === 0 && (
                  <p className="text-center text-gray-400 py-8 text-sm">No bookings yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Properties Tab */}
        {tab === 'properties' && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">All Properties</h2>
              <button
                type="button"
                onClick={openCreateModal}
                className="flex items-center gap-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" /> Add Property
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {properties.map((p) => (
                <div
                  key={p._id}
                  className="border border-gray-100 rounded-xl overflow-hidden hover:shadow-sm transition-shadow"
                >
                  {p.images?.[0] && (
                    <img
                      src={resolveImageUrl(p.images[0])}
                      alt={p.title}
                      className="w-full h-36 object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <div className="p-3">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2">
                        {p.title}
                      </h3>
                      {p.isFeatured && (
                        <span className="text-xs bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-md flex-shrink-0">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
                      <MapPin className="h-3 w-3 text-emerald-500" /> {p.city}
                      <span className="ml-1 text-gray-300">•</span>
                      <span>{p.type}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="font-semibold text-gray-900">
                          ₹{p.basePrice?.toLocaleString('en-IN')}
                        </span>
                        /night
                        <span className="flex items-center gap-0.5">
                          <Star className="h-3 w-3 text-amber-400 fill-amber-400" /> {p.rating}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          aria-label={`Edit ${p.title}`}
                          className="text-emerald-600 hover:text-emerald-700 p-1.5 rounded-lg hover:bg-emerald-50 transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Delete ${p.title}`}
                          className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bookings Tab */}
        {tab === 'bookings' && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-semibold text-gray-900">All Bookings</h2>
              <div className="flex gap-1.5 flex-wrap">
                {['all', 'confirmed', 'pending', 'cancelled', 'demo'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBookingStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium capitalize ${
                      bookingStatusFilter === st
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Reference', 'Property', 'Guest', 'Check-in', 'Check-out', 'Amount', 'Status', 'Action'].map(
                      (h) => (
                        <th
                          key={h}
                          className="text-left pb-3 pr-4 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredBookings.map((b) => {
                    const sc = statusConfig[b.status] || statusConfig.confirmed;
                    return (
                      <tr key={b._id} className="hover:bg-gray-50">
                        <td className="py-3 pr-4 font-mono text-xs text-gray-500">
                          {b.bookingReference}
                        </td>
                        <td className="py-3 pr-4 font-medium text-gray-900 max-w-[150px] truncate">
                          {b.propertyName}
                        </td>
                        <td className="py-3 pr-4 text-gray-600">{b.guestName}</td>
                        <td className="py-3 pr-4 text-gray-500 text-xs whitespace-nowrap">
                          {new Date(b.checkIn).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </td>
                        <td className="py-3 pr-4 text-gray-500 text-xs whitespace-nowrap">
                          {new Date(b.checkOut).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-gray-900">
                          ₹{b.totalAmount?.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${sc.color}`}
                          >
                            {sc.icon} {b.status}
                          </span>
                        </td>
                        <td className="py-3">
                          {b.status !== 'demo' && (
                            <select
                              value={b.status}
                              onChange={(e) => handleStatusChange(b._id, e.target.value)}
                              className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white text-gray-700"
                            >
                              <option value="confirmed">confirmed</option>
                              <option value="pending">pending</option>
                              <option value="cancelled">cancelled</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredBookings.length === 0 && (
                <p className="text-center text-gray-400 py-8 text-sm">No bookings found.</p>
              )}
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-semibold text-gray-900">Registered Users</h2>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Filter by name or email…"
                  className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Name', 'Email', 'Role', 'Phone', 'Joined'].map((h) => (
                      <th
                        key={h}
                        className="text-left pb-3 pr-6 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredUsers.map((u) => (
                    <tr key={u._id} className="hover:bg-gray-50">
                      <td className="py-3 pr-6">
                        <div className="flex items-center gap-2">
                          <div className="bg-emerald-100 rounded-full w-7 h-7 flex items-center justify-center flex-shrink-0">
                            <span className="text-emerald-700 text-xs font-bold">
                              {u.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="font-medium text-gray-900">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-6 text-gray-600">{u.email}</td>
                      <td className="py-3 pr-6">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            u.role === 'admin'
                              ? 'bg-purple-50 text-purple-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 pr-6 text-gray-500">{u.phone || '—'}</td>
                      <td className="py-3 text-gray-400 text-xs">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 && (
                <p className="text-center text-gray-400 py-8 text-sm">No users found.</p>
              )}
            </div>
          </div>
        )}

        {/* System & Audit Logs Tab */}
        {tab === 'system' && (
          <div className="space-y-6">
            {systemMetrics ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-emerald-600" /> Node.js HTTP Runtime
                    </h2>
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Node Version</dt>
                        <dd className="font-semibold text-gray-900 mt-0.5">{systemMetrics.node.version}</dd>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Event Loop Lag</dt>
                        <dd className="font-semibold text-emerald-700 mt-0.5">
                          {systemMetrics.node.eventLoopLagMs} ms
                        </dd>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Heap Used / Total</dt>
                        <dd className="font-semibold text-gray-900 mt-0.5">
                          {systemMetrics.node.memoryMB.heapUsed} / {systemMetrics.node.memoryMB.heapTotal} MB
                        </dd>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Server Uptime</dt>
                        <dd className="font-semibold text-gray-900 mt-0.5">
                          {systemMetrics.node.uptimeSeconds}s (PID {systemMetrics.node.pid})
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Database className="h-4 w-4 text-emerald-600" /> MongoDB Status & Collections
                    </h2>
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Connection State</dt>
                        <dd className="font-semibold text-emerald-700 uppercase mt-0.5">
                          {systemMetrics.database.status}
                        </dd>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Host / DB</dt>
                        <dd className="font-semibold text-gray-900 mt-0.5 truncate">
                          {systemMetrics.database.host} / {systemMetrics.database.name}
                        </dd>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Properties / Reviews</dt>
                        <dd className="font-semibold text-gray-900 mt-0.5">
                          {systemMetrics.database.collections.properties} /{' '}
                          {systemMetrics.database.collections.reviews}
                        </dd>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <dt className="text-gray-400">Bookings / Users</dt>
                        <dd className="font-semibold text-gray-900 mt-0.5">
                          {systemMetrics.database.collections.bookings} /{' '}
                          {systemMetrics.database.collections.users}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 p-5">
                  <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-emerald-600" /> EventEmitter Audit Stream (logs/audit.log)
                  </h2>
                  {systemMetrics.auditLogs.length === 0 ? (
                    <p className="text-sm text-gray-400 py-6 text-center">
                      No audit events recorded yet. Log in, create a property, or book a stay to emit events.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto font-mono text-xs">
                      {systemMetrics.auditLogs.map((entry, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-900 text-slate-100 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                              {entry.message || 'event'}
                            </span>
                            <span className="text-slate-300">
                              {JSON.stringify(
                                Object.fromEntries(
                                  Object.entries(entry).filter(
                                    ([k]) => !['timestamp', 'level', 'message'].includes(k)
                                  )
                                )
                              )}
                            </span>
                          </div>
                          <span className="text-slate-400">
                            {entry.timestamp ? new Date(entry.timestamp).toLocaleString('en-IN') : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-sm text-gray-500">
                System metrics unavailable. Ensure the backend server is running.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Property Modal */}
      {showPropModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Property' : 'Add New Property'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPropModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-3 py-2 mb-4">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProperty} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={propForm.title}
                  onChange={(e) => setPropForm({ ...propForm, title: e.target.value })}
                  placeholder="e.g. Royal Heritage Haveli"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Type *</label>
                  <select
                    value={propForm.type}
                    onChange={(e) => setPropForm({ ...propForm, type: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    {['Hotel', 'Villa', 'Resort', 'Homestay', 'Hostel', 'Apartment', 'Event Venue'].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={propForm.city}
                    onChange={(e) => setPropForm({ ...propForm, city: e.target.value })}
                    placeholder="e.g. Udaipur"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={propForm.address}
                  onChange={(e) => setPropForm({ ...propForm, address: e.target.value })}
                  placeholder="e.g. Lake Pichola Road, Udaipur"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Price (₹/night) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={propForm.basePrice}
                    onChange={(e) => setPropForm({ ...propForm, basePrice: e.target.value })}
                    placeholder="6500"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Max Guests</label>
                  <input
                    type="number"
                    min="1"
                    value={propForm.maxGuests}
                    onChange={(e) => setPropForm({ ...propForm, maxGuests: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Rating</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={propForm.rating}
                    onChange={(e) => setPropForm({ ...propForm, rating: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description *</label>
                <textarea
                  rows="2"
                  required
                  value={propForm.description}
                  onChange={(e) => setPropForm({ ...propForm, description: e.target.value })}
                  placeholder="Brief description of the property..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Multer Image Upload with Progress Bar */}
              <div className="bg-gray-50 rounded-xl p-3 border border-dashed border-gray-300">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-gray-700">
                    Upload Images (Multer, max 5MB)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingFiles ? 'Uploading…' : 'Choose Files'}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleImageFileUpload}
                      disabled={uploadingFiles}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploadingFiles && (
                  <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Image URLs (comma separated)
                </label>
                <input
                  type="text"
                  value={propForm.images}
                  onChange={(e) => setPropForm({ ...propForm, images: e.target.value })}
                  placeholder="https://images.unsplash.com/..., /uploads/properties/..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Amenities (comma separated)
                </label>
                <input
                  type="text"
                  value={propForm.amenities}
                  onChange={(e) => setPropForm({ ...propForm, amenities: e.target.value })}
                  placeholder="Free WiFi, Swimming Pool, Spa, Gym, Restaurant"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="featured"
                  checked={propForm.isFeatured}
                  onChange={(e) => setPropForm({ ...propForm, isFeatured: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="featured" className="text-xs text-gray-700">
                  Feature this property on homepage
                </label>
              </div>

              <div className="flex gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowPropModal(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveLoading || uploadingFiles}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                >
                  {saveLoading
                    ? 'Saving…'
                    : editingId
                    ? 'Update Property'
                    : 'Create Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
