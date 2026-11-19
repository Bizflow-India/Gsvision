import React, { useState } from 'react';

const FALLBACK_CATEGORY = '/uploads/categories/placeholder-category.jpg';
const FALLBACK_PRODUCT = '/uploads/products/placeholder.jpg';
const FALLBACK_LOGO = '/assets/logo.png';

export default function SafeImage({
  src,
  alt = 'GS Vision Security',
  className = '',
  type = 'product', // 'category', 'product', 'logo', 'banner'
  fallbackSrc,
  ...props
}) {
  const defaultFallback = fallbackSrc || (type === 'category' ? FALLBACK_CATEGORY : (type === 'logo' ? FALLBACK_LOGO : FALLBACK_PRODUCT));
  const [imgSrc, setImgSrc] = useState(src || defaultFallback);
  const [hasError, setHasError] = useState(false);

  // If prop changes, update state
  React.useEffect(() => {
    setImgSrc(src || defaultFallback);
    setHasError(false);
  }, [src, defaultFallback]);

  const handleError = () => {
    if (!hasError) {
      setHasError(true);
      setImgSrc(defaultFallback);
    }
  };

  return (
    <img
      src={imgSrc}
      alt={alt}
      onError={handleError}
      loading="lazy"
      className={className}
      {...props}
    />
  );
}
