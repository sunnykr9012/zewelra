const Skeleton = ({ width = '100%', height = '20px', borderRadius = '4px', className = '' }) => (
  <div
    className={`skeleton ${className}`}
    style={{ width, height, borderRadius }}
  />
);

export const ProductCardSkeleton = () => (
  <div className="product-card skeleton-card">
    <Skeleton height="280px" borderRadius="12px 12px 0 0" />
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <Skeleton height="12px" width="60%" />
      <Skeleton height="18px" />
      <Skeleton height="14px" width="40%" />
      <div style={{ display: 'flex', gap: '8px' }}>
        <Skeleton height="20px" width="80px" />
        <Skeleton height="20px" width="60px" />
      </div>
      <Skeleton height="40px" borderRadius="8px" />
    </div>
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="products-grid">
    {Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)}
  </div>
);

export const HeroSkeleton = () => (
  <div className="hero skeleton-hero">
    <Skeleton height="100%" />
  </div>
);

export default Skeleton;
