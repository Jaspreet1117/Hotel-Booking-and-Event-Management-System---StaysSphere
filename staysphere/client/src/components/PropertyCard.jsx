import { MapPin, Users, Star, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../services/api';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=75';

const typeColors = {
  Hotel: 'bg-blue-50 text-blue-700',
  Villa: 'bg-purple-50 text-purple-700',
  Resort: 'bg-amber-50 text-amber-700',
  Homestay: 'bg-green-50 text-green-700',
  Hostel: 'bg-orange-50 text-orange-700',
  Apartment: 'bg-pink-50 text-pink-700',
  'Event Venue': 'bg-rose-50 text-rose-700',
};

const PropertyCard = ({ property }) => {
  const {
    _id,
    title,
    city,
    type,
    basePrice,
    maxGuests,
    rating,
    reviewCount = 0,
    images,
    amenities = [],
  } = property;

  const imageUrl = images?.length > 0 ? resolveImageUrl(images[0]) : FALLBACK_IMAGE;

  return (
    <article className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
      {/* Image */}
      <div className="relative overflow-hidden h-52">
        <img
          src={imageUrl}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = FALLBACK_IMAGE;
          }}
        />
        <span
          className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${
            typeColors[type] || 'bg-gray-100 text-gray-700'
          }`}
        >
          {type}
        </span>
        {rating && (
          <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1 text-amber-600">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {Number(rating).toFixed(1)}
            {reviewCount > 0 && <span className="text-gray-400 font-normal">({reviewCount})</span>}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-grow">
        <h3 className="font-semibold text-gray-900 text-base leading-tight mb-1 line-clamp-2">
          {title}
        </h3>

        <div className="flex items-center gap-1 text-gray-500 text-sm mb-3">
          <MapPin className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
          {city}
        </div>

        {amenities.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="text-xs bg-gray-50 text-gray-600 px-2 py-0.5 rounded-md border border-gray-100"
              >
                {amenity}
              </span>
            ))}
            {amenities.length > 3 && (
              <span className="text-xs text-gray-400 px-1">+{amenities.length - 3} more</span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-50">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-gray-900">
                ₹{basePrice?.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-gray-400">/night</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
              <Users className="h-3 w-3" />
              Up to {maxGuests} guests
            </div>
          </div>
          <Link
            to={`/property/${_id}`}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            View Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PropertyCard;
