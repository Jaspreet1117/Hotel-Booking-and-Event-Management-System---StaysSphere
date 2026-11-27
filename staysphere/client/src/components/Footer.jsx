import { Hotel, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-gray-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-emerald-600 p-1.5 rounded-lg">
                <Hotel className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">
                Stay<span className="text-emerald-400">Sphere</span>
              </span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              Find your stay. Plan your event. Book with confidence.
            </p>
            <p className="text-xs text-gray-500 mt-3">
              Curated hotels, private villas, resorts, and celebration venues across India.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Explore & Plan</h3>
            <ul className="space-y-2 text-sm">
              {[
                { to: '/', label: 'Home' },
                { to: '/explore', label: 'Explore Stays' },
                { to: '/planner', label: 'Event & Trip Planner' },
                { to: '/bookings', label: 'My Bookings' },
                { to: '/profile', label: 'My Profile' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Guest Concierge</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2 text-gray-400">
                <Mail className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                concierge@staysphere.in
              </li>
              <li className="flex items-center gap-2 text-gray-400">
                <Phone className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                +91 98765 43210
              </li>
              <li className="flex items-center gap-2 text-gray-400">
                <MapPin className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                Jaipur · Goa · Mumbai · Delhi · Manali
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-gray-500">
            © {CURRENT_YEAR} StaySphere Hospitality & Events. All rights reserved.
          </p>
          <p className="text-xs text-gray-500">
            Verified Stays · Instant Confirmations · 24/7 Support
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
