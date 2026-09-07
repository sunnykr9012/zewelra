import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';

import {
  SlidersHorizontal,
  X,
  ChevronDown,
  Search,
  Sparkles,
  Gem,
  ArrowRight,
  Check,
} from 'lucide-react';

import { productAPI } from '../services/api';
import ProductCard from '../components/product/ProductCard';
import { ProductGridSkeleton } from '../components/common/Skeleton';

import { localProducts } from '../data/products';

/* =========================================================
   CATEGORIES
========================================================= */

const categories = [
  'earrings',
  'jhumkas',
  'necklace-sets',
  'jewellery-sets',
  'pendants',
];

/* =========================================================
   SORT OPTIONS
========================================================= */

const sortOptions = [
  {
    value: '',
    label: 'Latest',
  },
  {
    value: 'price_low',
    label: 'Price: Low to High',
  },
  {
    value: 'price_high',
    label: 'Price: High to Low',
  },
  {
    value: 'rating',
    label: 'Top Rated',
  },
];

/* =========================================================
   FALLBACK PRODUCTS
========================================================= */

const fallbackProducts = localProducts;

/* =========================================================
   PAGE
========================================================= */

export default function CollectionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [showFilters, setShowFilters] =
    useState(false);

  const category =
    searchParams.get('category') || '';

  const sort =
    searchParams.get('sort') || '';

  const search =
    searchParams.get('search') || '';

  const min =
    searchParams.get('min') || '';

  const max =
    searchParams.get('max') || '';

  const occasion =
    searchParams.get('occasion') || '';

  const forWhom =
    searchParams.get('forWhom') || '';

  const page =
    parseInt(
      searchParams.get('page') || '1',
      10
    );

  /* ======================================================
     API
  ====================================================== */

  const {
    data: apiData,
    isLoading,
  } = useQuery({
    queryKey: [
      'products',
      {
        category,
        sort,
        search,
        min,
        max,
        occasion,
        forWhom,
        page,
      },
    ],

    queryFn: async () => {
      try {
        const response =
          await productAPI.getAll({
            category,
            sort,
            search,
            min,
            max,
            occasion,
            forWhom,
            page,
            limit: 12,
          });

        return response.data;
      } catch (error) {
        console.warn(
          'Products API unavailable. Showing frontend demo collection.',
          error
        );

        return null;
      }
    },

    retry: false,
  });

  /* ======================================================
     URL PARAM HELPER
  ====================================================== */

  const setParam = (
    key,
    value
  ) => {
    const params =
      new URLSearchParams(
        searchParams
      );

    if (
      value !== '' &&
      value !== null &&
      value !== undefined
    ) {
      params.set(
        key,
        String(value)
      );
    } else {
      params.delete(key);
    }

    if (
      key !== 'page'
    ) {
      params.delete(
        'page'
      );
    }

    setSearchParams(
      params
    );
  };

  /* ======================================================
     FRONTEND FALLBACK FILTERING
  ====================================================== */

  const fallbackFiltered =
    useMemo(() => {
      let result =
        [...fallbackProducts];

      if (category) {
        result =
          result.filter(
            (product) =>
              product.category
                ?.toLowerCase() ===
              category.toLowerCase()
          );
      }

      if (search) {
        const query =
          search.toLowerCase();

        result =
          result.filter(
            (product) =>
              product.name
                .toLowerCase()
                .includes(query) ||
              product.category
                ?.toLowerCase()
                .includes(query)
          );
      }

      if (occasion) {
        result =
          result.filter(
            (product) =>
              (Array.isArray(product.occasion)
                ? product.occasion.some((value) => value.toLowerCase() === occasion.toLowerCase())
                : product.occasion?.toLowerCase() === occasion.toLowerCase())
          );
      }

      if (forWhom) {
        result =
          result.filter(
            (product) =>
              (Array.isArray(product.forWhom)
                ? product.forWhom.some((value) => value.toLowerCase() === forWhom.toLowerCase())
                : product.forWhom?.toLowerCase() === forWhom.toLowerCase())
          );
      }

      if (min) {
        result =
          result.filter(
            (product) =>
              Number(
                product.price
              ) >=
              Number(min)
          );
      }

      if (max) {
        result =
          result.filter(
            (product) =>
              Number(
                product.price
              ) <=
              Number(max)
          );
      }

      if (
        sort ===
        'price_low'
      ) {
        result.sort(
          (a, b) =>
            Number(
              a.price
            ) -
            Number(
              b.price
            )
        );
      }

      if (
        sort ===
        'price_high'
      ) {
        result.sort(
          (a, b) =>
            Number(
              b.price
            ) -
            Number(
              a.price
            )
        );
      }

      if (
        sort ===
        'rating'
      ) {
        result.sort(
          (a, b) =>
            Number(
              b.rating
            ) -
            Number(
              a.rating
            )
        );
      }

      return result;
    }, [
      category,
      search,
      occasion,
      forWhom,
      min,
      max,
      sort,
    ]);

  /* ======================================================
     SELECT DATA
  ====================================================== */

  const apiProducts =
    Array.isArray(
      apiData?.products
    )
      ? apiData.products
      : [];

  const products =
    apiProducts.length
      ? apiProducts
      : fallbackFiltered;

  const total =
    apiProducts.length
      ? apiData?.total ||
        apiProducts.length
      : fallbackFiltered.length;

  const totalPages =
    apiProducts.length
      ? apiData?.pages || 1
      : 1;

  const activeFilters =
    Boolean(
      category ||
        min ||
        max ||
        occasion ||
        forWhom ||
        search
    );

  /* ======================================================
     HEADING
  ====================================================== */

  let pageTitle =
    'All Collections';

  let pageSub =
    'Discover jewellery made for the moments that become part of your story.';

  if (category) {
    pageTitle =
      category
        .charAt(0)
        .toUpperCase() +
      category.slice(1);

    pageSub =
      `Explore our handpicked ${pageTitle.toLowerCase()} collection.`;
  }

  if (occasion) {
    pageTitle =
      `${occasion} Collection`;

    pageSub =
      'Timeless jewellery created for your most meaningful celebrations.';
  }

  if (forWhom) {
    pageTitle =
      'Perfect Gifts';

    pageSub =
      'Thoughtful jewellery for the people who matter most.';
  }

  if (search) {
    pageTitle =
      'Search Results';

    pageSub =
      `Showing jewellery matching “${search}”.`;
  }

  /* ======================================================
     CLEAR
  ====================================================== */

  const clearFilters = () => {
    setSearchParams({});
    setShowFilters(false);
  };

  return (
    <>
      <div className="zcl-page">

        {/* =========================================
            HERO HEADER
        ========================================= */}

        <section className="zcl-hero">

          <div className="zcl-hero-shine" />

          <div className="zcl-shell zcl-hero-inner">

            <div className="zcl-hero-copy">

              <span className="zcl-kicker">
                <Sparkles size={13} />
                ZEWELRA COLLECTION
              </span>

              <h1>
                {pageTitle}
              </h1>

              <p>
                {pageSub}
              </p>

              <div className="zcl-hero-meta">

                <span>
                  <Gem size={14} />
                  {total} Designs
                </span>

                <span>
                  <Check size={14} />
                  Premium Selection
                </span>

              </div>

            </div>

          </div>

        </section>

        {/* =========================================
            CATEGORY QUICK FILTER
        ========================================= */}

        <section className="zcl-category-strip">

          <div className="zcl-shell zcl-category-row">

            <button
              type="button"
              className={
                !category
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setParam(
                  'category',
                  ''
                )
              }
            >
              All
            </button>

            {categories.map(
              (item) => (

                <button
                  type="button"
                  key={item}
                  className={
                    category ===
                    item
                      ? 'active'
                      : ''
                  }
                  onClick={() =>
                    setParam(
                      'category',
                      item
                    )
                  }
                >

                  {item
                    .charAt(0)
                    .toUpperCase() +
                    item.slice(
                      1
                    )}

                </button>

              )
            )}

          </div>

        </section>

        {/* =========================================
            MAIN
        ========================================= */}

        <section className="zcl-main">

          <div className="zcl-shell zcl-layout">

            {/* =====================================
                SIDEBAR
            ===================================== */}

            <aside
              className={
                showFilters
                  ? 'zcl-filters mobile-open'
                  : 'zcl-filters'
              }
            >

              <div className="zcl-filter-head">

                <div>

                  <span>
                    REFINE
                  </span>

                  <h3>
                    Filters
                  </h3>

                </div>

                <button
                  type="button"
                  className="zcl-filter-close"
                  onClick={() =>
                    setShowFilters(
                      false
                    )
                  }
                >
                  <X size={18} />
                </button>

              </div>

              {/* CATEGORY */}

              <div className="zcl-filter-group">

                <h4>
                  CATEGORY
                </h4>

                {categories.map(
                  (cat) => (

                    <label
                      key={cat}
                      className="zcl-filter-item"
                    >

                      <input
                        type="checkbox"
                        checked={
                          category ===
                          cat
                        }
                        onChange={() =>
                          setParam(
                            'category',
                            category ===
                              cat
                              ? ''
                              : cat
                          )
                        }
                      />

                      <span className="zcl-custom-check">
                        <Check size={10} />
                      </span>

                      <span>
                        {cat
                          .charAt(
                            0
                          )
                          .toUpperCase() +
                          cat.slice(
                            1
                          )}
                      </span>

                    </label>

                  )
                )}

              </div>

              {/* OCCASION */}

              <div className="zcl-filter-group">

                <h4>
                  OCCASION
                </h4>

                {[
                  'Wedding',
                  'Engagement',
                  'Party',
                  'Everyday',
                ].map(
                  (item) => (

                    <label
                      key={item}
                      className="zcl-filter-item"
                    >

                      <input
                        type="checkbox"
                        checked={
                          occasion ===
                          item
                        }
                        onChange={() =>
                          setParam(
                            'occasion',
                            occasion ===
                              item
                              ? ''
                              : item
                          )
                        }
                      />

                      <span className="zcl-custom-check">
                        <Check size={10} />
                      </span>

                      <span>
                        {item}
                      </span>

                    </label>

                  )
                )}

              </div>

              {/* PRICE */}

              <div className="zcl-filter-group">

                <h4>
                  PRICE RANGE
                </h4>

                <div className="zcl-price-inputs">

                  <div>
                    <span>
                      ₹
                    </span>

                    <input
                      type="number"
                      min="0"
                      placeholder="Min"
                      value={min}
                      onChange={(
                        event
                      ) =>
                        setParam(
                          'min',
                          event
                            .target
                            .value
                        )
                      }
                    />
                  </div>

                  <span className="zcl-price-dash">
                    —
                  </span>

                  <div>
                    <span>
                      ₹
                    </span>

                    <input
                      type="number"
                      min="0"
                      placeholder="Max"
                      value={max}
                      onChange={(
                        event
                      ) =>
                        setParam(
                          'max',
                          event
                            .target
                            .value
                        )
                      }
                    />
                  </div>

                </div>

              </div>

              {/* QUICK FILTER */}

              <div className="zcl-filter-group">

                <h4>
                  SHOP FOR
                </h4>

                <button
                  type="button"
                  className={
                    forWhom ===
                    'gift'
                      ? 'zcl-gift-filter active'
                      : 'zcl-gift-filter'
                  }
                  onClick={() =>
                    setParam(
                      'forWhom',
                      forWhom ===
                        'gift'
                        ? ''
                        : 'gift'
                    )
                  }
                >
                  Gifts
                </button>

              </div>

              {activeFilters && (

                <button
                  type="button"
                  className="zcl-clear-btn"
                  onClick={
                    clearFilters
                  }
                >

                  <X size={14} />

                  CLEAR ALL FILTERS

                </button>

              )}

            </aside>

            {/* =====================================
                PRODUCTS
            ===================================== */}

            <div className="zcl-content">

              {/* TOOLBAR */}

              <div className="zcl-toolbar">

                <div>

                  <button
                    type="button"
                    className="zcl-mobile-filter-btn"
                    onClick={() =>
                      setShowFilters(
                        true
                      )
                    }
                  >

                    <SlidersHorizontal
                      size={15}
                    />

                    FILTERS

                  </button>

                  <span className="zcl-results">

                    <strong>
                      {total}
                    </strong>

                    {' '}
                    products found

                  </span>

                </div>

                <div className="zcl-sort-wrap">

                  <span>
                    SORT BY
                  </span>

                  <div className="zcl-select-wrap">

                    <select
                      value={sort}
                      onChange={(
                        event
                      ) =>
                        setParam(
                          'sort',
                          event
                            .target
                            .value
                        )
                      }
                    >

                      {sortOptions.map(
                        (
                          option
                        ) => (

                          <option
                            key={
                              option.value
                            }
                            value={
                              option.value
                            }
                          >
                            {
                              option.label
                            }
                          </option>

                        )
                      )}

                    </select>

                    <ChevronDown
                      size={14}
                    />

                  </div>

                </div>

              </div>

              {/* ACTIVE FILTERS */}

              {activeFilters && (

                <div className="zcl-active-filters">

                  {category && (

                    <button
                      onClick={() =>
                        setParam(
                          'category',
                          ''
                        )
                      }
                    >
                      Category:
                      {' '}
                      {category}

                      <X size={11} />
                    </button>

                  )}

                  {occasion && (

                    <button
                      onClick={() =>
                        setParam(
                          'occasion',
                          ''
                        )
                      }
                    >
                      {occasion}

                      <X size={11} />
                    </button>

                  )}

                  {forWhom && (

                    <button
                      onClick={() =>
                        setParam(
                          'forWhom',
                          ''
                        )
                      }
                    >
                      Gifts

                      <X size={11} />
                    </button>

                  )}

                  {search && (

                    <button
                      onClick={() =>
                        setParam(
                          'search',
                          ''
                        )
                      }
                    >
                      “{search}”

                      <X size={11} />
                    </button>

                  )}

                  {(min ||
                    max) && (

                    <button
                      onClick={() => {
                        const p =
                          new URLSearchParams(
                            searchParams
                          );

                        p.delete(
                          'min'
                        );

                        p.delete(
                          'max'
                        );

                        p.delete(
                          'page'
                        );

                        setSearchParams(
                          p
                        );
                      }}
                    >
                      ₹
                      {min ||
                        '0'}
                      {' '}
                      -
                      {' '}
                      ₹
                      {max ||
                        'Any'}

                      <X size={11} />
                    </button>

                  )}

                </div>

              )}

              {/* PRODUCTS */}

              {isLoading &&
              !products.length ? (

                <ProductGridSkeleton
                  count={12}
                />

              ) : products.length >
                0 ? (

                <div className="zcl-products-grid">

                  {products.map(
                    (
                      product
                    ) => (

                      <ProductCard
                        key={
                          product._id
                        }
                        product={
                          product
                        }
                      />

                    )
                  )}

                </div>

              ) : (

                <div className="zcl-empty">

                  <div className="zcl-empty-icon">

                    <Search
                      size={30}
                    />

                  </div>

                  <span>
                    NO MATCH FOUND
                  </span>

                  <h2>
                    We couldn't find that sparkle.
                  </h2>

                  <p>
                    Try changing your category,
                    search or price filters.
                  </p>

                  <button
                    type="button"
                    onClick={
                      clearFilters
                    }
                  >
                    VIEW ALL COLLECTIONS
                  </button>

                </div>

              )}

              {/* PAGINATION */}

              {totalPages >
                1 && (

                <div className="zcl-pagination">

                  {Array.from({
                    length:
                      totalPages,
                  }).map(
                    (
                      _,
                      index
                    ) => {

                      const pageNumber =
                        index +
                        1;

                      return (

                        <button
                          type="button"
                          key={
                            pageNumber
                          }
                          className={
                            page ===
                            pageNumber
                              ? 'active'
                              : ''
                          }
                          onClick={() =>
                            setParam(
                              'page',
                              pageNumber
                            )
                          }
                        >
                          {
                            pageNumber
                          }
                        </button>

                      );
                    }
                  )}

                </div>

              )}

            </div>

          </div>

        </section>

        {/* =========================================
            BOTTOM CTA
        ========================================= */}

        <section className="zcl-bottom-cta">

          <div className="zcl-shell zcl-bottom-inner">

            <div>

              <span>
                CAN'T FIND THE PERFECT PIECE?
              </span>

              <h2>
                Let's Create It For You.
              </h2>

              <p>
                Tell us your idea and let our artisans
                help bring your dream jewellery to life.
              </p>

            </div>

            <Link
              to="/custom"
            >
              DESIGN YOUR JEWELLERY

              <ArrowRight
                size={15}
              />
            </Link>

          </div>

        </section>

      </div>

      {/* MOBILE OVERLAY */}

      {showFilters && (

        <div
          className="zcl-filter-overlay"
          onClick={() =>
            setShowFilters(
              false
            )
          }
        />

      )}

      {/* =====================================================
          CSS MERGED
      ===================================================== */}

      <style>{`

        :root {
          --zcl-gold:#c77822;
          --zcl-gold-light:#e6a64d;
          --zcl-dark:#130d08;
          --zcl-cream:#fbf7f1;
          --zcl-border:#eadbca;
          --zcl-muted:#756b62;
          --zcl-serif:'Cormorant Garamond',Georgia,serif;
          --zcl-sans:'Jost',Arial,sans-serif;
        }

        .zcl-page {
          min-height:80vh;
          background:#fff;
          color:var(--zcl-dark);
          font-family:var(--zcl-sans);
        }

        .zcl-shell {
          width:min(1320px,92%);
          margin:auto;
        }

        /* ==========================
           HERO
        ========================== */

        .zcl-hero {
          position:relative;
          overflow:hidden;

          padding:48px 0;

          background:
            radial-gradient(
              circle at 78% 50%,
              rgba(225,157,70,.17),
              transparent 30%
            ),
            linear-gradient(
              110deg,
              #120c07,
              #211309 58%,
              #100b07
            );

          color:#fff;
        }

        .zcl-hero::after {
          content:"✦";

          position:absolute;

          right:8%;
          top:50%;

          transform:
            translateY(-50%);

          color:
            rgba(
              218,
              150,
              61,
              .17
            );

          font-size:180px;

          line-height:1;
        }

        .zcl-hero-shine {
          position:absolute;

          inset:0;

          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(255,255,255,.025),
              transparent
            );

          pointer-events:none;
        }

        .zcl-hero-inner {
          position:relative;
          z-index:2;
        }

        .zcl-hero-copy {
          max-width:650px;
        }

        .zcl-kicker {
          display:flex;
          align-items:center;
          gap:7px;

          color:#e1a348;

          font-size:9px;
          font-weight:700;

          letter-spacing:.15em;
        }

        .zcl-hero h1 {
          margin:8px 0 10px;

          font:
            500
            clamp(
              37px,
              5vw,
              57px
            )/1
            var(--zcl-serif);
        }

        .zcl-hero p {
          max-width:510px;

          margin:0;

          color:#c7bcb3;

          font-size:12px;

          line-height:1.7;
        }

        .zcl-hero-meta {
          display:flex;
          flex-wrap:wrap;
          gap:20px;

          margin-top:17px;
        }

        .zcl-hero-meta span {
          display:flex;
          align-items:center;
          gap:6px;

          color:#f1e8df;

          font-size:9px;
        }

        .zcl-hero-meta svg {
          color:#dda047;
        }

        /* ==========================
           QUICK CATEGORIES
        ========================== */

        .zcl-category-strip {
          border-bottom:1px solid #ecdfd1;
          background:#fffaf6;
        }

        .zcl-category-row {
          display:flex;

          overflow-x:auto;

          scrollbar-width:none;
        }

        .zcl-category-row::-webkit-scrollbar {
          display:none;
        }

        .zcl-category-row button {
          flex:0 0 auto;

          position:relative;

          padding:15px 21px;

          border:0;

          background:transparent;

          color:#665b52;

          font-size:9px;
          font-weight:600;

          text-transform:uppercase;

          cursor:pointer;
        }

        .zcl-category-row button::after {
          content:"";

          position:absolute;

          left:20px;
          right:20px;
          bottom:0;

          height:2px;

          transform:scaleX(0);

          background:#c77822;

          transition:.2s;
        }

        .zcl-category-row button:hover,
        .zcl-category-row button.active {
          color:#b96b1d;
        }

        .zcl-category-row button.active::after {
          transform:scaleX(1);
        }

        /* ==========================
           MAIN
        ========================== */

        .zcl-main {
          padding:35px 0 55px;
        }

        .zcl-layout {
          display:grid;

          grid-template-columns:
            225px
            minmax(0,1fr);

          gap:30px;

          align-items:start;
        }

        /* ==========================
           FILTERS
        ========================== */

        .zcl-filters {
          position:sticky;
          top:110px;

          padding:18px;

          border:1px solid #ebded0;

          border-radius:8px;

          background:#fffaf6;
        }

        .zcl-filter-head {
          display:flex;

          align-items:flex-start;

          justify-content:space-between;

          padding-bottom:14px;

          border-bottom:1px solid #ebded0;
        }

        .zcl-filter-head span {
          color:#c77822;

          font-size:8px;

          font-weight:700;

          letter-spacing:.12em;
        }

        .zcl-filter-head h3 {
          margin:3px 0 0;

          font:
            600
            22px
            var(--zcl-serif);
        }

        .zcl-filter-close {
          display:none;

          padding:4px;

          border:0;

          background:none;

          cursor:pointer;
        }

        .zcl-filter-group {
          padding:17px 0;

          border-bottom:1px solid #ebded0;
        }

        .zcl-filter-group h4 {
          margin:0 0 11px;

          color:#33261d;

          font-size:9px;

          letter-spacing:.09em;
        }

        .zcl-filter-item {
          position:relative;

          display:flex;

          align-items:center;

          gap:8px;

          margin:8px 0;

          color:#655b53;

          font-size:9px;

          cursor:pointer;
        }

        .zcl-filter-item input {
          position:absolute;

          opacity:0;

          pointer-events:none;
        }

        .zcl-custom-check {
          width:16px;
          height:16px;

          display:grid;

          place-items:center;

          border:1px solid #d9cab9;

          border-radius:3px;

          background:#fff;

          color:transparent;
        }

        .zcl-filter-item input:checked +
        .zcl-custom-check {
          border-color:#c77822;

          background:#c77822;

          color:#fff;
        }

        .zcl-price-inputs {
          display:flex;

          align-items:center;

          gap:5px;
        }

        .zcl-price-inputs > div {
          min-width:0;

          display:flex;

          align-items:center;

          border:1px solid #dfd1c2;

          border-radius:4px;

          background:#fff;
        }

        .zcl-price-inputs > div > span {
          padding-left:7px;

          color:#a46a2b;

          font-size:9px;
        }

        .zcl-price-inputs input {
          width:100%;

          min-width:0;

          padding:8px 5px;

          border:0;

          outline:none;

          background:transparent;

          font-size:9px;
        }

        .zcl-price-dash {
          color:#978b80;
        }

        .zcl-gift-filter {
          width:100%;

          padding:9px;

          border:1px solid #ddcfbf;

          border-radius:4px;

          background:#fff;

          color:#5a4c41;

          font-size:9px;

          cursor:pointer;
        }

        .zcl-gift-filter.active {
          border-color:#c77822;

          background:#fff2df;

          color:#b6681c;
        }

        .zcl-clear-btn {
          width:100%;

          margin-top:16px;

          padding:10px;

          display:flex;

          align-items:center;

          justify-content:center;

          gap:6px;

          border:1px solid #332218;

          border-radius:4px;

          background:#fff;

          color:#332218;

          font-size:8px;
          font-weight:700;

          cursor:pointer;
        }

        /* ==========================
           TOOLBAR
        ========================== */

        .zcl-toolbar {
          min-height:44px;

          display:flex;

          align-items:center;

          justify-content:space-between;

          gap:15px;

          margin-bottom:18px;

          padding-bottom:12px;

          border-bottom:1px solid #eee3d8;
        }

        .zcl-toolbar > div {
          display:flex;

          align-items:center;

          gap:10px;
        }

        .zcl-results {
          color:#7c7168;

          font-size:10px;
        }

        .zcl-results strong {
          color:#261b13;
        }

        .zcl-mobile-filter-btn {
          display:none;

          align-items:center;

          gap:6px;

          padding:8px 11px;

          border:1px solid #d9c9b8;

          border-radius:4px;

          background:#fff;

          color:#392b20;

          font-size:9px;

          cursor:pointer;
        }

        .zcl-sort-wrap > span {
          color:#95887d;

          font-size:8px;

          font-weight:600;
        }

        .zcl-select-wrap {
          position:relative;
        }

        .zcl-select-wrap select {
          min-width:165px;

          padding:9px 30px 9px 10px;

          appearance:none;

          border:1px solid #dbccbc;

          border-radius:4px;

          background:#fff;

          color:#42352a;

          outline:none;

          font-size:9px;

          cursor:pointer;
        }

        .zcl-select-wrap svg {
          position:absolute;

          right:9px;
          top:50%;

          transform:
            translateY(-50%);

          pointer-events:none;

          color:#a2672a;
        }

        /* ==========================
           ACTIVE FILTERS
        ========================== */

        .zcl-active-filters {
          display:flex;

          flex-wrap:wrap;

          gap:6px;

          margin-bottom:15px;
        }

        .zcl-active-filters button {
          display:flex;

          align-items:center;

          gap:5px;

          padding:6px 9px;

          border:1px solid #ead6bf;

          border-radius:20px;

          background:#fff9f2;

          color:#a9621f;

          font-size:8px;

          text-transform:capitalize;

          cursor:pointer;
        }

        /* ==========================
           PRODUCT GRID
        ========================== */

        .zcl-products-grid {
          display:grid;

          grid-template-columns:
            repeat(
              3,
              minmax(0,1fr)
            );

          gap:18px;
        }

        /* ==========================
           EMPTY
        ========================== */

        .zcl-empty {
          min-height:420px;

          display:flex;

          flex-direction:column;

          align-items:center;

          justify-content:center;

          text-align:center;

          border:1px solid #eee1d3;

          border-radius:8px;

          background:#fffaf6;
        }

        .zcl-empty-icon {
          width:64px;
          height:64px;

          display:grid;

          place-items:center;

          margin-bottom:14px;

          border:1px solid #e1bd94;

          border-radius:50%;

          color:#c57a2a;

          background:#fff;
        }

        .zcl-empty > span {
          color:#c77822;

          font-size:8px;

          font-weight:700;

          letter-spacing:.12em;
        }

        .zcl-empty h2 {
          margin:6px 0;

          font:
            600
            28px
            var(--zcl-serif);
        }

        .zcl-empty p {
          color:#756b62;

          font-size:10px;
        }

        .zcl-empty button {
          margin-top:17px;

          padding:11px 17px;

          border:1px solid #c77822;

          border-radius:4px;

          background:#d99239;

          color:#1e1208;

          font-size:9px;

          font-weight:700;

          cursor:pointer;
        }

        /* ==========================
           PAGINATION
        ========================== */

        .zcl-pagination {
          display:flex;

          justify-content:center;

          gap:7px;

          margin-top:35px;
        }

        .zcl-pagination button {
          width:38px;
          height:38px;

          border:1px solid #ded0c0;

          border-radius:4px;

          background:#fff;

          color:#514338;

          cursor:pointer;
        }

        .zcl-pagination button.active {
          border-color:#c77822;

          background:#c77822;

          color:#fff;
        }

        /* ==========================
           BOTTOM CTA
        ========================== */

        .zcl-bottom-cta {
          padding:30px 0;

          background:#17100b;

          color:#fff;
        }

        .zcl-bottom-inner {
          display:flex;

          align-items:center;

          justify-content:space-between;

          gap:30px;
        }

        .zcl-bottom-inner span {
          color:#dc9c43;

          font-size:8px;

          font-weight:700;

          letter-spacing:.14em;
        }

        .zcl-bottom-inner h2 {
          margin:5px 0;

          font:
            500
            28px
            var(--zcl-serif);
        }

        .zcl-bottom-inner p {
          margin:0;

          color:#afa39a;

          font-size:9px;
        }

        .zcl-bottom-inner > a {
          display:flex;

          align-items:center;

          gap:7px;

          flex-shrink:0;

          padding:12px 17px;

          border:1px solid #db963e;

          border-radius:4px;

          background:#e3a147;

          color:#201308;

          text-decoration:none;

          font-size:9px;

          font-weight:700;
        }

        /* ==========================
           OVERLAY
        ========================== */

        .zcl-filter-overlay {
          display:none;
        }

        /* ==========================
           LAPTOP
        ========================== */

        @media(max-width:1050px) {

          .zcl-products-grid {
            grid-template-columns:
              repeat(
                2,
                minmax(0,1fr)
              );
          }

        }

        /* ==========================
           MOBILE
        ========================== */

        @media(max-width:760px) {

          .zcl-hero {
            padding:38px 0;
          }

          .zcl-hero::after {
            right:-25px;

            font-size:130px;
          }

          .zcl-layout {
            grid-template-columns:1fr;
          }

          .zcl-filters {
            position:fixed;

            top:0;
            left:0;
            bottom:0;

            z-index:10001;

            width:min(
              320px,
              88vw
            );

            overflow:auto;

            border:0;
            border-radius:0;

            transform:
              translateX(-105%);

            transition:
              transform .3s ease;
          }

          .zcl-filters.mobile-open {
            transform:
              translateX(0);
          }

          .zcl-filter-close {
            display:block;
          }

          .zcl-filter-overlay {
            position:fixed;

            inset:0;

            z-index:10000;

            display:block;

            background:
              rgba(
                9,
                6,
                4,
                .58
              );

            -webkit-backdrop-filter:
              blur(3px);

            backdrop-filter:
              blur(3px);
          }

          .zcl-mobile-filter-btn {
            display:flex;
          }

          .zcl-toolbar {
            align-items:flex-start;
          }

          .zcl-sort-wrap > span {
            display:none;
          }

          .zcl-select-wrap select {
            min-width:145px;
          }

          .zcl-bottom-inner {
            flex-direction:column;

            align-items:flex-start;
          }

        }

        /* ==========================
           SMALL MOBILE
        ========================== */

        @media(max-width:520px) {

          .zcl-shell {
            width:94%;
          }

          .zcl-products-grid {
            grid-template-columns:1fr;
          }

          .zcl-toolbar {
            flex-direction:column;

            align-items:stretch;
          }

          .zcl-toolbar > div {
            justify-content:space-between;
          }

          .zcl-select-wrap {
            width:100%;
          }

          .zcl-select-wrap select {
            width:100%;
          }

          .zcl-category-row button {
            padding:
              13px 15px;
          }

          .zcl-hero h1 {
            font-size:38px;
          }

        }

      `}</style>
    </>
  );
}