import { Star } from 'lucide-react';

const StarRating = ({ value = 5, onChange = null, size = 'sm' }) => {
  const iconClass = size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-0.5" role={onChange ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return onChange ? (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} out of 5`}
            className="p-0.5 hover:scale-110 transition-transform"
          >
            <Star
              className={`${iconClass} ${
                filled ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
              }`}
            />
          </button>
        ) : (
          <Star
            key={star}
            className={`${iconClass} ${
              filled ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
            }`}
          />
        );
      })}
    </div>
  );
};

export default StarRating;
