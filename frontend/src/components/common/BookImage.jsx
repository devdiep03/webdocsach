import React, { useState } from "react";

const BookImage = ({
  src,
  alt,
  className = "",
  width,
  height,
  size = "medium",
  showOverlay = false,
  onImageClick,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Size mapping
  const sizeMap = {
    small: { width: 150, height: 200 },
    medium: { width: 200, height: 280 },
    large: { width: 250, height: 350 },
  };

  const dimensions = sizeMap[size] || sizeMap.medium;
  const finalWidth = width || dimensions.width;
  const finalHeight = height || dimensions.height;

  // Placeholder for books without cover image
  const createPlaceholder = () => (
    <div
      className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center"
      style={{ width: finalWidth, height: finalHeight }}
    >
      <div className="text-center p-4">
        <svg
          className="w-12 h-12 mx-auto text-blue-400 mb-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
          />
        </svg>
        <p className="text-xs text-blue-600 font-medium">Chưa có ảnh</p>
      </div>
    </div>
  );

  const handleImageError = () => {
    setImageError(true);
    setImageLoading(false);
  };

  const handleImageLoad = () => {
    setImageLoading(false);
  };

  // Use placeholder if image error occurs
  const imageSrc = imageError ? null : src;

  // Show placeholder if no image source
  if (!src) {
    return (
      <div
        className={`relative ${className}`}
        onClick={onImageClick}
        style={{ width: finalWidth, height: finalHeight }}
      >
        {createPlaceholder()}
        {showOverlay && (
          <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-10 transition-all duration-200 rounded-lg" />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative ${className}`}
      onClick={onImageClick}
      style={{ width: finalWidth, height: finalHeight }}
    >
      {imageLoading && imageSrc && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse rounded-lg" />
      )}

      {imageSrc ? (
        <img
          src={imageSrc}
          alt={alt || "Book cover"}
          className={`${
            imageLoading ? "opacity-0" : "opacity-100"
          } w-full h-full transition-opacity duration-200 object-cover rounded-lg shadow-md hover:shadow-lg transition-shadow`}
          onError={handleImageError}
          onLoad={handleImageLoad}
          loading="lazy"
        />
      ) : (
        createPlaceholder()
      )}

      {showOverlay && !imageLoading && imageSrc && (
        <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center">
          <div className="text-white opacity-0 hover:opacity-100 transition-opacity">
            📖
          </div>
        </div>
      )}
    </div>
  );
};

export default BookImage;
