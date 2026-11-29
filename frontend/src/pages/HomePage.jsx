import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';

import {
  ArrowRight,
  Play,
  ShieldCheck,
  RefreshCw,
  Truck,
  Lock,
  Headphones,
  Package,
  Instagram,
  Heart,
  Award,
  Gem,
  Sparkles,
  BadgeCheck,
} from 'lucide-react';

import ProductCard from '../components/product/ProductCard';
import VirtualTryOn from '../components/tryon/VirtualTryOn';

import { productAPI, siteAPI } from '../services/api';
import { localProducts } from '../data/products';

import heroPortrait from '../assets/banner1.webp';

import dreamImage from '../assets/generated/dream.webp';
import storyImage from '../assets/generated/story.webp';

import catMother from '../assets/generated/cat-mother.webp';
import catSister from '../assets/generated/cat-sister.webp';
import catWife from '../assets/generated/cat-wife.webp';
import catDaughter from '../assets/generated/cat-daughter.webp';
import catFriend from '../assets/generated/cat-friend.webp';
import catYourself from '../assets/generated/cat-yourself.webp';

import review1 from '../assets/generated/review-1.webp';
import review2 from '../assets/generated/review-2.webp';
import review3 from '../assets/generated/review-3.webp';
import review4 from '../assets/generated/review-4.webp';

import community1 from '../assets/generated/community-1.webp';
import community2 from '../assets/generated/community-2.webp';
import community3 from '../assets/generated/community-3.webp';
import community4 from '../assets/generated/community-4.webp';
import community5 from '../assets/generated/community-5.webp';
import community6 from '../assets/generated/community-6.webp';

import journey1 from '../assets/generated/journey-1.webp';
import journey2 from '../assets/generated/journey-2.webp';
import journey3 from '../assets/generated/journey-3.webp';
import journey4 from '../assets/generated/journey-4.webp';
import journey5 from '../assets/generated/journey-5.webp';
import journey6 from '../assets/generated/journey-6.webp';
import journey7 from '../assets/generated/journey-7.webp';


import './HomePage.css';

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 24,
  },

  show: {
    opacity: 1,
    y: 0,
  },
};

const fallbackProducts = localProducts.filter((product) => product.featured).slice(0, 8);

export default function HomePage() {
  const heroSlides = [
    '/banner/banner1.webp',
    '/banner/banner2.webp',
    '/banner/banner3.webp',
  ];

  const [currentHeroSlide, setCurrentHeroSlide] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMessage, setNewsletterMessage] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);

  useEffect(() => {
    const slider = window.setInterval(() => {
      setCurrentHeroSlide((current) =>
        (current + 1) % heroSlides.length
      );
    }, 5000);

    return () => window.clearInterval(slider);
  }, [heroSlides.length]);

  const {
    data: featuredData,
  } = useQuery({
    queryKey: [
      'products',
      'featured',
    ],

    queryFn: () =>
      productAPI
        .getFeatured()
        .then(
          (r) =>
            r.data.products
        ),

    retry: false,
  });


  const products =
    featuredData?.length
      ? featuredData
      : fallbackProducts;

  const { data: siteStats } = useQuery({
    queryKey: ['site-stats'],
    queryFn: () => siteAPI.getStats().then((r) => r.data.stats),
    retry: false,
  });

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      setNewsletterLoading(true);
      setNewsletterMessage('');
      const response = await siteAPI.subscribe(newsletterEmail.trim());
      setNewsletterMessage(response.data.message || 'Subscribed successfully!');
      setNewsletterEmail('');
    } catch (error) {
      setNewsletterMessage(error.response?.data?.message || 'Unable to subscribe. Please try again.');
    } finally {
      setNewsletterLoading(false);
    }
  };

  const trusts = [
    {
      icon: ShieldCheck,
      title:
        'Quality Checked',
      sub:
        'Selected With Care',
    },

    {
      icon: RefreshCw,
      title:
        'Easy Exchange',
      sub:
        'Simple & Clear',
    },

    {
      icon: Truck,
      title:
        'Fast Dispatch',
      sub:
        'On Ready Styles',
    },

    {
      icon: Lock,
      title:
        'Secure Payments',
      sub:
        '100% Safe & Secure',
    },

    {
      icon: Headphones,
      title:
        '24×7 Support',
      sub:
        "We're Here For You",
    },

    {
      icon: Package,
      title:
        'Premium Packaging',
      sub:
        'Packed With Love',
    },
  ];

  const forWhom = [
    {
      label:
        'For Mother',
      image:
        catMother,
      sub:
        'Show Your Love',
    },

    {
      label:
        'For Sister',
      image:
        catSister,
      sub:
        'Celebrate Bond',
    },

    {
      label:
        'For Wife',
      image:
        catWife,
      sub:
        'Forever Special',
    },

    {
      label:
        'For Daughter',
      image:
        catDaughter,
      sub:
        'Her First Treasure',
    },

    {
      label:
        'For Friend',
      image:
        catFriend,
      sub:
        'Appreciate Them',
    },

    {
      label:
        'For Yourself',
      image:
        catYourself,
      sub:
        'You Deserve It',
    },
  ];

  const videos = localProducts.slice(0, 4).map((product, index) => ({
    name: product.name,
    price: `₹${Number(product.price).toLocaleString('en-IN')}`,
    dur: ['0:28', '0:25', '0:22', '0:30'][index],
    image: product.images?.[0]?.full,
  }));

  const promisePoints = [
    {
      icon: ShieldCheck,
      title:
        'Quality Focused',
      sub:
        'Thoughtfully selected pieces',
    },

    {
      icon: RefreshCw,
      title:
        'Easy Returns',
      sub:
        '7 days return policy',
    },

    {
      icon: Lock,
      title:
        'Transparent Pricing',
      sub:
        'What you see is what you pay',
    },

    {
      icon: Headphones,
      title:
        'Lifetime Support',
      sub:
        'We are always with you',
    },

    {
      icon: BadgeCheck,
      title:
        'Curated Designs',
      sub:
        'Quality Checked Guaranteed',
    },

    {
      icon: Truck,
      title:
        'Secure Delivery',
      sub:
        'Insured & safe delivery',
    },
  ];

  const journeySteps = [
    {
      image:
        journey1,
      title:
        '1. Inspiration',
      sub:
        'Every design starts with a story',
    },

    {
      image:
        journey2,
      title:
        '2. Sketch',
      sub:
        'Thoughtful design takes shape',
    },

    {
      image:
        journey3,
      title:
        '3. 3D Design',
      sub:
        'Precision in every detail',
    },

    {
      image:
        journey4,
      title:
        '4. Handcrafting',
      sub:
        'Carefully finished by skilled hands',
    },

    {
      image:
        journey5,
      title:
        '5. Quality Check',
      sub:
        'Every piece carefully inspected',
    },

    {
      image:
        journey6,
      title:
        '6. Final Styling',
      sub:
        'Ready for your special moments',
    },

    {
      image:
        journey7,
      title:
        '7. Delivered',
      sub:
        'Packed beautifully with care',
    },
  ];

  const reviews = [
    {
      name:
        'Priya Sharma',
      avatar:
        review1,
      text:
        'The necklace I ordered for my mom was beyond beautiful. She loved it so much!',
    },

    {
      name:
        'Neha Verma',
      avatar:
        review2,
      text:
        'The quality and packaging was top-notch. Will definitely order again.',
    },

    {
      name:
        'Ananya Iyer',
      avatar:
        review3,
      text:
        'Trusted brand, fast delivery, and excellent support. Highly recommended!',
    },

    {
      name:
        'Rohan Mehta',
      avatar:
        review4,
      text:
        'Bought a ring for my fiancée. The moment was perfect. Thank you Zewelra!',
    },
  ];

  const community = [
    community1,
    community2,
    community3,
    community4,
    community5,
    community6,
  ];


  return (
    <div className="z-home">

      {/* =========================
          HERO
      ========================= */}

      <section className="z-hero">

        <div
          className="z-hero-bg"
          aria-hidden="true"
        >
          {heroSlides.map((slide, index) => (
            <img
              key={slide}
              src={slide}
              alt=""
              className={index === currentHeroSlide ? 'active' : ''}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              decoding="async"
            />
          ))}
        </div>

        <div className="z-hero-shade" />

        <div className="z-shell z-hero-inner">

          <motion.div
            className="z-hero-copy"
            initial="hidden"
            animate="show"
            variants={fadeUp}
            transition={{
              duration: 0.6,
            }}
          >

            <span className="z-kicker">
              STYLE THAT FEELS LIKE YOU
            </span>

            <h1>
              Jewellery For Every Look.
              <br />

              Pieces Made To Become
              <br />

              Part Of{' '}

              <em>
                Your Style.
              </em>
            </h1>

            <p>
              Discover earrings, jhumkas, necklace sets and statement pieces selected for everyday, festive and special moments.
            </p>

            <div className="z-hero-actions">

              <Link
                to="/collections"
                className="z-btn z-btn-gold"
              >
                EXPLORE COLLECTION

                <ArrowRight
                  size={15}
                />
              </Link>

              <Link
                to="/about"
                className="z-btn z-btn-dark"
              >

                <Play
                  size={15}
                />

                WATCH OUR STORY

              </Link>

            </div>

          </motion.div>

          {/* RUNNING VALUES */}

          <div className="z-hero-values">

            <div className="z-hero-values-window">

              <div className="z-hero-values-track">

                {[
                  {
                    icon:
                      Sparkles,
                    a:
                      'Timeless',
                    b:
                      'Elegance',
                  },

                  {
                    icon:
                      Gem,
                    a:
                      'Crafted With',
                    b:
                      'Perfection',
                  },

                  {
                    icon:
                      Heart,
                    a:
                      'Made For',
                    b:
                      'You',
                  },

                  {
                    icon:
                      Award,
                    a:
                      'Styled With',
                    b:
                      'Care',
                  },

                  {
                    icon:
                      Sparkles,
                    a:
                      'Timeless',
                    b:
                      'Elegance',
                  },

                  {
                    icon:
                      Gem,
                    a:
                      'Crafted With',
                    b:
                      'Perfection',
                  },

                  {
                    icon:
                      Heart,
                    a:
                      'Made For',
                    b:
                      'You',
                  },

                  {
                    icon:
                      Award,
                    a:
                      'Styled With',
                    b:
                      'Care',
                  },

                ].map(
                  (
                    {
                      icon:
                        Icon,
                      a,
                      b,
                    },
                    index
                  ) => (

                    <div
                      className="z-hero-value"
                      key={`${a}-${index}`}
                    >

                      <span className="z-hero-value-icon">

                        <Icon
                          size={21}
                        />

                      </span>

                      <span className="z-hero-value-text">

                        <strong>
                          {a}
                        </strong>

                        <small>
                          {b}
                        </small>

                      </span>

                    </div>

                  )
                )}

              </div>

            </div>

            <div className="z-hero-running-arrow">
              ⌄
            </div>

          </div>

        </div>

        <div className="z-slider-dots" aria-label="Hero slider navigation">
          {heroSlides.map((slide, index) => (
            <button
              key={slide}
              type="button"
              className={index === currentHeroSlide ? 'active' : ''}
              aria-label={`Show banner ${index + 1}`}
              aria-pressed={index === currentHeroSlide}
              onClick={() => setCurrentHeroSlide(index)}
            />
          ))}
        </div>

      </section>

      {/* =========================
          TRUST
      ========================= */}

      <div className="z-trust-wrap">

        <div className="z-shell z-trust-grid">

          {trusts.map(
            ({
              icon:
                Icon,
              title,
              sub,
            }) => (

              <div
                className="z-trust-item"
                key={title}
              >

                <Icon
                  size={25}
                />

                <span>

                  <strong>
                    {title}
                  </strong>

                  <small>
                    {sub}
                  </small>

                </span>

              </div>

            )
          )}

        </div>

      </div>

      {/* =========================
          BUYING FOR
      ========================= */}

      <section className="z-section z-buying-section">

        <div className="z-shell">

          <div className="z-mini-heading">

            <span />

            WHO ARE YOU BUYING FOR?

            <span />

          </div>

          <div className="z-buying-slider">

            <div className="z-buying-track">

              {forWhom.map(
                (item) => (

                  <Link
                    to="/collections"
                    className="z-buy-card"
                    key={item.label}
                  >

                    <div className="z-buy-image">

                      <img
                        src={
                          item.image
                        }
                        alt={
                          item.label
                        }
                        loading="lazy"
                        decoding="async"
                      />

                    </div>

                    <strong>
                      {item.label}
                    </strong>

                    <small>
                      {item.sub}
                    </small>

                  </Link>

                )
              )}

            </div>

          </div>

        </div>

      </section>

      {/* =================================================
          SEE IT SPARKLE / VIDEO
      ================================================= */}

      <section className="z-section z-video-section">

        <div className="z-shell">

          {/* MOBILE HEADING */}

          <div className="z-video-mobile-head">

            <div>

              <span className="z-label">
                SEE IT SPARKLE
              </span>

              <h2>
                Jewellery Looks
                <br />
                Better In Motion.
              </h2>

              <p>
                Experience the shine,
                sparkle and beauty of
                every piece in motion.
              </p>

            </div>

            <Link
              to="/collections"
              className="z-video-mobile-view"
            >
              VIEW ALL

              <ArrowRight
                size={13}
              />
            </Link>

          </div>

          <div className="z-video-layout">

            {/* DESKTOP INTRO */}

            <div className="z-video-intro">

              <span className="z-label">
                SEE IT SPARKLE
              </span>

              <h2>
                Jewellery Looks
                <br />
                Better In Motion.
              </h2>

              <p>
                See the details, movement and styling of every piece from different angles.
              </p>

              <button
                type="button"
                className="z-outline-btn"
              >

                <Play
                  size={14}
                />

                WATCH COLLECTION VIDEO

              </button>

            </div>

            {/* VIDEO CONTENT */}

            <div className="z-video-content">

              <Link
                to="/collections"
                className="z-view-link z-video-desktop-view"
              >

                VIEW ALL VIDEOS

                <ArrowRight
                  size={13}
                />

              </Link>

              <div className="z-video-grid">

                {videos.map(
                  (
                    video,
                    index
                  ) => (

                    <motion.article
                      className="z-video-card"
                      key={
                        video.name
                      }
                      initial={{
                        opacity: 0,
                        y: 20,
                      }}
                      whileInView={{
                        opacity: 1,
                        y: 0,
                      }}
                      viewport={{
                        once: true,
                      }}
                      transition={{
                        delay:
                          index *
                          0.08,
                      }}
                    >

                      <div className="z-video-thumb">

                        <img
                          src={
                            video.image
                          }
                          alt={
                            video.name
                          }
                          loading="lazy"
                          decoding="async"
                        />

                        <div className="z-video-overlay" />

                        <button
                          type="button"
                          className="z-play-btn"
                          aria-label={`Play ${video.name}`}
                        >

                          <Play
                            size={18}
                            fill="currentColor"
                          />

                        </button>

                        <span className="z-duration">
                          {video.dur}
                        </span>

                      </div>

                      <div className="z-video-meta">

                        <strong>
                          {video.name}
                        </strong>

                        <span>
                          {video.price}
                        </span>

                      </div>

                    </motion.article>

                  )
                )}

              </div>

              {/* MOBILE SWIPE INFO */}

              <div className="z-video-swipe">

                <div className="z-video-swipe-dots">

                  <span className="active" />
                  <span />
                  <span />
                  <span />

                </div>

                <small>
                  Swipe to explore
                </small>

                <ArrowRight
                  size={13}
                />

              </div>

            </div>

          </div>

        </div>

      </section>

      {/* =========================
          PRODUCTS
      ========================= */}

      <section className="z-section z-products-section">

        <div className="z-shell">

          <div className="z-section-title-row">

            <div>

              <span className="z-label">
                FEATURED COLLECTION
              </span>

              <h2>
                Handpicked For Your Style.
              </h2>

            </div>

            <Link
              to="/collections"
              className="z-view-link"
            >

              VIEW ALL

              <ArrowRight
                size={13}
              />

            </Link>

          </div>

          <div className="z-products-grid">

            {products.map(
              (product) => (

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

        </div>

      </section>

      {/* =========================
          PROMISE
      ========================= */}

      <section className="z-section z-promise-section">

        <div className="z-shell z-promise-grid">

          <div className="z-promise-copy">

            <span className="z-label">
              OUR PROMISE TO YOU
            </span>

            <h2>
              More Than A Brand,
              <br />
              We Are A Promise.
            </h2>

            <p>
              We are not the biggest jewellery
              company. We are not the oldest
              jewellery company. But every order
              means everything to us. If we
              wouldn't gift it to our own family,
              we won't send it to yours.
            </p>

            <div className="z-signature">
              — Team Zewelra ♡
            </div>

          </div>

          <div className="z-promise-points">

            {promisePoints.map(
              ({
                icon:
                  Icon,
                title,
                sub,
              }) => (

                <div
                  className="z-promise-point"
                  key={
                    title
                  }
                >

                  <Icon
                    size={20}
                  />

                  <span>

                    <strong>
                      {title}
                    </strong>

                    <small>
                      {sub}
                    </small>

                  </span>

                </div>

              )
            )}

          </div>

          <div className="z-story-card">

            <div className="z-story-head">

              <span className="z-label">
                CUSTOMER LOVE STORY
              </span>

              <span>
                VIEW ALL STORIES →
              </span>

            </div>

            <div className="z-story-body">

              <div className="z-story-image">

                <img
                  src={storyImage}
                  alt="Customer story"
                  loading="lazy"
                />

                <button>

                  <Play
                    size={18}
                    fill="currentColor"
                  />

                </button>

              </div>

              <blockquote>

                “I bought this for my mom's
                birthday. She was in tears!”

                <cite>
                  — Priya, Delhi
                </cite>

              </blockquote>

            </div>

          </div>

        </div>

      </section>

      {/* =========================
          DREAM
      ========================= */}

      <section className="z-section z-dream-section">

        <div className="z-shell">

          <div className="z-dream-card">

            <div className="z-dream-image">

              <img
                src={
                  dreamImage
                }
                alt="Zewelra startup journey"
                loading="lazy"
              />

            </div>

            <div className="z-dream-copy">

              <span className="z-label">
                YOU'RE NOT JUST BUYING JEWELLERY.
              </span>

              <h2>
                You're Helping Build A Dream.

                <Heart
                  size={21}
                />
              </h2>

              <p>
                When you choose Zewelra,
                you're not just purchasing
                jewellery. You're believing in
                a dream — a brand built around
                trust, transparency,
                craftsmanship and genuine care.
              </p>

              <p>
                Every order helps us grow,
                support skilled artisans and
                create better experiences for
                the next customer.
              </p>

            </div>

            <div className="z-dream-note">

              <p>
                Your purchase is not just another
                order number.
              </p>

              <span>
                ♥ It's encouragement.
              </span>

              <span>
                ♥ It's trust.
              </span>

              <span>
                ♥ It's a step forward in our journey.
              </span>

              <strong>
                With gratitude,
                <br />
                Team Zewelra
              </strong>

            </div>

            <div className="z-dream-quote">

              Today you're choosing a piece of
              jewellery. Tomorrow you'll be able
              to say,

              <strong>
                “I was there when Zewelra's
                journey began.”
              </strong>

            </div>

          </div>

        </div>

      </section>

      {/* =========================
          VIRTUAL TRY ON
      ========================= */}

      <section className="z-section z-tryon-section">

        <div className="z-shell">

          <VirtualTryOn />

        </div>

      </section>

      {/* =========================
          JOURNEY
      ========================= */}

      <section className="z-section z-journey-section">

        <div className="z-shell">

          <div className="z-mini-heading">

            <span />

            THE CRAFTSMANSHIP JOURNEY

            <span />

          </div>

          <div className="z-journey-grid">

            {journeySteps.map(
              (
                step,
                index
              ) => (

                <div
                  className="z-journey-step"
                  key={
                    step.title
                  }
                >

                  <div className="z-journey-img">

                    <img
                      src={
                        step.image
                      }
                      alt={
                        step.title
                      }
                      loading="lazy"
                    />

                  </div>

                  <strong>
                    {step.title}
                  </strong>

                  <small>
                    {step.sub}
                  </small>

                  {index <
                    journeySteps.length -
                      1 && (

                    <ArrowRight
                      className="z-journey-arrow"
                      size={17}
                    />

                  )}

                </div>

              )
            )}

          </div>

        </div>

      </section>

      {/* =========================
          REVIEWS
      ========================= */}

      <section className="z-section z-reviews-section">

        <div className="z-shell">

          <div className="z-section-title-row z-review-heading">

            <div>

              <span className="z-label">
                REAL PEOPLE. REAL MOMENTS.
              </span>

              <h2>
                #MYZEWELRAMOMENT
              </h2>

            </div>

            <Link
              to="/collections"
              className="z-view-link"
            >

              VIEW ALL REVIEWS

              <ArrowRight
                size={13}
              />

            </Link>

          </div>

          <div className="z-reviews-grid">

            {reviews.map(
              (
                review
              ) => (

                <article
                  className="z-review-card"
                  key={
                    review.name
                  }
                >

                  <div className="z-review-avatar">

                    <img
                      src={
                        review.avatar
                      }
                      alt={
                        review.name
                      }
                      loading="lazy"
                    />

                    <span>

                      <Play
                        size={11}
                        fill="currentColor"
                      />

                    </span>

                  </div>

                  <div>

                    <strong>
                      {review.name}
                    </strong>

                    <div className="z-stars">
                      ★★★★★
                    </div>

                    <p>
                      {review.text}
                    </p>

                  </div>

                </article>

              )
            )}

          </div>

        </div>

      </section>

      {/* =========================
          COMMUNITY
      ========================= */}

      <section className="z-section z-community-section">

        <div className="z-shell z-community-row">

          <div className="z-community-intro">

            <span className="z-label">
              THE ZEWELRA COMMUNITY
            </span>

            <p>
              Real people. Real moments.
              Real love.
            </p>

            <button className="z-btn z-btn-gold">

              <Instagram
                size={15}
              />

              FOLLOW US ON INSTAGRAM

            </button>

          </div>

          <div className="z-community-gallery">

            {community.map(
              (
                image,
                index
              ) => (

                <div
                  key={index}
                  className="z-community-photo"
                >

                  <img
                    src={
                      image
                    }
                    alt={`Zewelra community ${
                      index +
                      1
                    }`}
                    loading="lazy"
                  />

                  {index ===
                    community.length -
                      1 && (

                    <span>

                      <Play
                        size={18}
                        fill="currentColor"
                      />

                    </span>

                  )}

                </div>

              )
            )}

          </div>

        </div>

      </section>

      {/* =========================
          FOUNDER
      ========================= */}

      <section className="z-founder-section">

        <div className="z-shell z-founder-grid">

          <div className="z-founder-photo">

            <img
              src={
                heroPortrait
              }
              alt="Zewelra founder"
              loading="lazy"
            />

          </div>

          <div className="z-founder-copy">

            <span className="z-label">
              FROM OUR FOUNDER
            </span>

            <p>
              “Zewelra started with a simple
              belief — jewellery should never
              feel risky to buy online. Thank
              you for trusting our dream and
              being a part of our beautiful
              journey.”
            </p>

            <strong>
              — Founder, Zewelra
            </strong>

          </div>

          <div className="z-newsletter">

            <span className="z-label">
              JOIN THE ZEWELRA FAMILY
            </span>

            <h3>
              Get exclusive offers,
              new launches & more
              surprises.
            </h3>

            <form className="z-newsletter-form" onSubmit={handleNewsletterSubmit}>
              <input
                type="email"
                placeholder="Enter your email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                required
              />
              <button type="submit" disabled={newsletterLoading}>
                {newsletterLoading ? 'SAVING...' : 'SUBSCRIBE'}
              </button>
            </form>
            {newsletterMessage && <small className="z-newsletter-message">{newsletterMessage}</small>}

            <small>
              We respect your privacy.
            </small>

          </div>

          <div className="z-stats-grid">

            {[
              [String(siteStats?.uniqueDesigns ?? products.length), 'Unique Designs'],
              [String(siteStats?.happyCustomers ?? 0), 'Happy Customers'],
              [siteStats?.customerRating ? `${siteStats.customerRating}★` : 'New', 'Customer Rating'],
              [siteStats?.support || '24×7', 'Support'],
            ].map(
              ([
                value,
                label,
              ]) => (

                <div
                  key={
                    label
                  }
                >

                  <strong>
                    {value}
                  </strong>

                  <span>
                    {label}
                  </span>

                </div>

              )
            )}

          </div>

        </div>

      </section>

    </div>
  );
}