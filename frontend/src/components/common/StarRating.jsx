import React from "react";
import { StarIcon } from "@heroicons/react/24/solid";
import { StarIcon as StarOutlineIcon } from "@heroicons/react/24/outline";

const StarRating = ({
  rating = 0,
  onRatingChange,
  readonly = false,
  size = "medium",
  showNumber = true,
}) => {
  // Ensure rating is a valid number
  const validRating = Number(rating) || 0;
  const sizes = {
    small: "w-4 h-4",
    medium: "w-5 h-5",
    large: "w-6 h-6",
  };

  const handleStarClick = (value) => {
    if (!readonly && onRatingChange) {
      onRatingChange(value);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => handleStarClick(star)}
            disabled={readonly}
            className={`${
              readonly ? "cursor-default" : "cursor-pointer"
            } focus:outline-none`}
          >
            {star <= validRating ? (
              <StarIcon className={`${sizes[size]} text-yellow-400`} />
            ) : (
              <StarOutlineIcon className={`${sizes[size]} text-gray-300`} />
            )}
          </button>
        ))}
      </div>
      {showNumber && (
        <span className="text-sm text-gray-600 ml-1">
          ({validRating.toFixed(1)})
        </span>
      )}
    </div>
  );
};

export default StarRating;
