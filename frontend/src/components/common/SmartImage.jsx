import { useState, useRef, useEffect } from 'react';
import { resolveAssetUrl } from '../../services/api';

/**
 * SmartImage - Zero perceived loading time image component
 *
 * How it works:
 * 1. Instantly shows a tiny 20px blur placeholder (base64, already in JS bundle)
 * 2. Lazily loads the real WebP image only when it enters the viewport (IntersectionObserver)
 * 3. Fades in the real image once loaded — user never sees a blank space
 *
 * @param {string} src       - Full image URL (/uploads/products/xyz.webp)
 * @param {string} thumb     - Thumbnail URL for list views
 * @param {string} placeholder - Tiny base64 blur placeholder (from DB)
 * @param {string} alt
 * @param {boolean} useThumb - Use thumbnail instead of full image (for cards)
 * @param {string} className
 */
const SmartImage = ({
  src,
  thumb,
  placeholder,
  alt = '',
  useThumb = true,
  className = '',
  style = {},
  onClick,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(false);
  const imgRef = useRef(null);
  const containerRef = useRef(null);

  // Use IntersectionObserver to load image only when visible
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' } // Start loading 200px before entering viewport
    );

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const actualSrc = resolveAssetUrl(useThumb ? (thumb || src) : src);
  useEffect(() => { setLoaded(false); }, [actualSrc]);
  const fallbackSrc = placeholder || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjgwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjVmMGU4Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iNDgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSIjYzlhODRjIj7inKY8L3RleHQ+PC9zdmc+';

  return (
    <div
      ref={containerRef}
      className={`smart-image-wrap ${className}`}
      style={{ position: 'relative', overflow: 'hidden', ...style }}
      onClick={onClick}
    >
      {/* Blur placeholder - shows instantly, always visible until real image loads */}
      <img
        src={fallbackSrc}
        alt=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'blur(8px)',
          transform: 'scale(1.05)', // Hide blur edges
          opacity: loaded ? 0 : 1,
          transition: 'opacity 0.4s ease',
        }}
      />

      {/* Real image - loads lazily, fades in when ready */}
      {inView && (
        <img
          key={actualSrc}
          ref={imgRef}
          src={actualSrc}
          alt={alt}
          onLoad={() => setLoaded(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: loaded ? 1 : 0,
            transition: 'opacity 0.4s ease',
          }}
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
};

export default SmartImage;
