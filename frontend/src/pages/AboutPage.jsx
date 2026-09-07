import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Gem,
  Heart,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export default function AboutPage() {
  const values = [
    {
      icon: <ShieldCheck size={26} />,
      title: "Trust First",
      text: "We believe buying jewellery online should feel transparent, safe and personal.",
    },
    {
      icon: <Gem size={26} />,
      title: "Crafted With Care",
      text: "Every design is selected with attention to detail, quality and beautiful styling.",
    },
    {
      icon: <Heart size={26} />,
      title: "Made For Moments",
      text: "Our jewellery is chosen for memories, relationships and moments that stay forever.",
    },
  ];

  return (
    <>
      <main className="zw-about-page">

        {/* =====================================================
            HERO
        ===================================================== */}

        <section className="zw-about-hero">
          <div className="zw-about-hero-inner">

            <span className="zw-eyebrow">
              OUR STORY
            </span>

            <h1>
              Jewellery Crafted With
              <br />
              <em>Meaning & Trust.</em>
            </h1>

            <p>
              Zewelra started with one simple dream — to create a
              jewellery brand where beautiful designs, trust and
              genuine care come together.
            </p>

            <Link
              to="/collections"
              className="zw-gold-btn"
            >
              Explore Collection
              <ArrowRight size={16} />
            </Link>

          </div>
        </section>


        {/* =====================================================
            OUR STORY
        ===================================================== */}

        <section className="zw-about-story">

          <div className="zw-about-container zw-about-story-grid">

            {/* IMAGE */}

            <div className="zw-about-image">
  <div className="zw-about-image-frame">
    <img
      src="/products/product-016/multicolor-festive-necklace-set-detail.webp"
      alt="Zewelra Multicolor Festive Necklace Set"
      loading="lazy"
      decoding="async"
    />
  </div>
</div>


            {/* CONTENT */}

            <div className="zw-about-content">

              <span className="zw-eyebrow">
                MORE THAN A JEWELLERY BRAND
              </span>

              <h2>
                We're Building
                <br />
                Something Meaningful.
              </h2>

              <p>
                Zewelra is a growing jewellery brand built around
                a simple belief: customers should never have to
                choose between beautiful jewellery and complete trust.
              </p>

              <p>
                Every order helps us improve our collection,
                discover better designs and build a brand that puts
                customers before everything else.
              </p>

              <p>
                We may be at the beginning of our journey, but we
                want every Zewelra customer to feel like they are
                becoming part of something special.
              </p>

              <div className="zw-founder-note">

                <Sparkles size={22} />

                <div>

                  <strong>
                    Thank you for believing in our beginning.
                  </strong>

                  <span>
                    — Team Zewelra
                  </span>

                </div>

              </div>

            </div>

          </div>

        </section>


        {/* =====================================================
            VALUES
        ===================================================== */}

        <section className="zw-values">

          <div className="zw-about-container">

            <div className="zw-section-heading">

              <span className="zw-eyebrow">
                WHAT WE BELIEVE
              </span>

              <h2>
                Every Jewel. Every Promise.
              </h2>

              <p>
                The values we want every Zewelra experience
                to represent.
              </p>

            </div>


            <div className="zw-values-grid">

              {values.map((value) => (

                <div
                  className="zw-value-card"
                  key={value.title}
                >

                  <div className="zw-value-icon">
                    {value.icon}
                  </div>

                  <h3>
                    {value.title}
                  </h3>

                  <p>
                    {value.text}
                  </p>

                </div>

              ))}

            </div>

          </div>

        </section>


        {/* =====================================================
            DREAM
        ===================================================== */}

        <section className="zw-dream">

          <div className="zw-dream-inner">

            <span className="zw-eyebrow">
              YOU'RE PART OF OUR JOURNEY
            </span>

            <h2>
              You're Not Just Buying Jewellery.
            </h2>

            <h3>
              You're Helping Build A Dream.
            </h3>

            <p>
              Every Zewelra order supports our journey, helps us
              create better experiences and allows us to continue
              building a jewellery brand based on trust and care.
            </p>

            <blockquote>
              “One day you'll be able to say — I was there when
              Zewelra's journey began.”
            </blockquote>

            <Link
              to="/collections"
              className="zw-gold-btn"
            >
              Become Part Of Our Story
              <ArrowRight size={16} />
            </Link>

          </div>

        </section>

      </main>


      {/* =====================================================
          CSS
      ===================================================== */}

      <style>{`

        /* =====================================================
           PAGE
        ===================================================== */

        .zw-about-page {
          width: 100%;
          background: #ffffff;
          color: #21170f;
          overflow-x: hidden;
        }

        .zw-about-container {
          width: min(1180px, 90%);
          margin: 0 auto;
        }


        /* =====================================================
           COMMON EYEBROW
        ===================================================== */

        .zw-eyebrow {
          display: block;

          margin-bottom: 13px;

          color: #d39a42;

          font-size: 11px;
          font-weight: 700;

          letter-spacing: 2.5px;
        }


        /* =====================================================
           HERO
        ===================================================== */

        .zw-about-hero {
          min-height: 520px;

          display: flex;
          align-items: center;

          padding: 80px 20px;

          background:
            radial-gradient(
              circle at 80% 30%,
              #472b16 0%,
              #211309 42%,
              #0e0905 100%
            );
        }


        .zw-about-hero-inner {
          width: min(1180px, 90%);
          margin: 0 auto;
        }


        .zw-about-hero h1 {
          max-width: 800px;

          margin: 0;

          color: #ffffff;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: clamp(43px, 6vw, 70px);

          font-weight: 400;

          line-height: 1.08;
        }


        .zw-about-hero h1 em {
          color: #dfa546;
          font-style: normal;
        }


        .zw-about-hero p {
          max-width: 600px;

          margin: 25px 0 32px;

          color: #c7bbb0;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          font-size: 15px;

          line-height: 1.9;
        }


        /* =====================================================
           GOLD BUTTON
        ===================================================== */

        .zw-gold-btn {
          display: inline-flex;

          align-items: center;
          justify-content: center;

          gap: 9px;

          padding: 14px 25px;

          background:
            linear-gradient(
              135deg,
              #e9b755,
              #bb7321
            );

          border-radius: 4px;

          color: #191007;

          text-decoration: none;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          font-size: 12px;
          font-weight: 700;

          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease;
        }


        .zw-gold-btn:hover {
          transform: translateY(-2px);

          box-shadow:
            0 10px 30px
            rgba(213, 150, 54, 0.25);
        }


        /* =====================================================
           STORY SECTION
        ===================================================== */

        .zw-about-story {
          padding: 100px 20px;

          background: #ffffff;
        }


        .zw-about-story-grid {
          display: grid;

          grid-template-columns:
            minmax(0, 0.95fr)
            minmax(0, 1.05fr);

          align-items: center;

          gap: 80px;
        }


        /* =====================================================
           STORY IMAGE
        ===================================================== */

        .zw-about-image {
          position: relative;

          width: 100%;
        }


        /*
         * Decorative gold border behind image.
         */

        .zw-about-image::before {
          content: "";

          position: absolute;

          top: -18px;
          left: -18px;

          width: 75%;
          height: 75%;

          border: 1px solid #d7a75e;

          z-index: 0;
        }


        .zw-about-image-frame {
          position: relative;

          z-index: 2;

          width: 100%;

          min-height: 550px;

          display: flex;

          align-items: center;
          justify-content: center;

          overflow: hidden;

          background:
            linear-gradient(
              145deg,
              #fffaf3,
              #f5eadb
            );

          border-radius: 8px;

          box-shadow:
            0 18px 45px
            rgba(72, 47, 24, 0.10);
        }


        .zw-about-image img {
          display: block;

          width: 100%;
          height: 550px;

          object-fit: contain;
          object-position: center;

          border-radius: 8px;

          transition:
            transform 0.6s ease;
        }


        .zw-about-image:hover img {
          transform: scale(1.015);
        }


        /* =====================================================
           STORY CONTENT
        ===================================================== */

        .zw-about-content h2 {
          margin: 0 0 25px;

          color: #21170f;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: clamp(36px, 5vw, 48px);

          font-weight: 400;

          line-height: 1.15;
        }


        .zw-about-content > p {
          margin: 0 0 17px;

          color: #71675e;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          font-size: 14px;

          line-height: 1.9;
        }


        /* =====================================================
           FOUNDER NOTE
        ===================================================== */

        .zw-founder-note {
          display: flex;

          align-items: flex-start;

          gap: 15px;

          margin-top: 30px;

          padding: 20px 22px;

          border-left: 3px solid #c78730;

          background: #fbf5ed;
        }


        .zw-founder-note svg {
          color: #c78730;

          flex-shrink: 0;
        }


        .zw-founder-note strong {
          display: block;

          color: #2d1c10;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: 18px;

          font-weight: 600;
        }


        .zw-founder-note span {
          display: block;

          margin-top: 7px;

          color: #9b7041;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          font-size: 12px;
        }


        /* =====================================================
           VALUES SECTION
        ===================================================== */

        .zw-values {
          padding: 95px 20px;

          background: #faf7f2;
        }


        .zw-section-heading {
          max-width: 700px;

          margin: 0 auto 50px;

          text-align: center;
        }


        .zw-section-heading h2 {
          margin: 0 0 13px;

          color: #21170f;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: 42px;

          font-weight: 400;
        }


        .zw-section-heading p {
          margin: 0;

          color: #776d63;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          line-height: 1.7;
        }


        /* =====================================================
           VALUES GRID
        ===================================================== */

        .zw-values-grid {
          display: grid;

          grid-template-columns:
            repeat(3, 1fr);

          gap: 25px;
        }


        .zw-value-card {
          padding: 40px 30px;

          border: 1px solid #eee2d4;

          border-radius: 10px;

          background: #ffffff;

          text-align: center;

          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease,
            border-color 0.3s ease;
        }


        .zw-value-card:hover {
          transform: translateY(-7px);

          border-color: #e2c18e;

          box-shadow:
            0 20px 50px
            rgba(60, 40, 20, 0.08);
        }


        .zw-value-icon {
          width: 62px;
          height: 62px;

          display: grid;

          place-items: center;

          margin: 0 auto 20px;

          border: 1px solid #d69a47;

          border-radius: 50%;

          color: #c17b27;

          background: #fffdf9;
        }


        .zw-value-card h3 {
          margin: 0 0 12px;

          color: #21170f;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: 21px;

          font-weight: 600;
        }


        .zw-value-card p {
          margin: 0;

          color: #776d63;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          font-size: 13px;

          line-height: 1.8;
        }


        /* =====================================================
           DREAM SECTION
        ===================================================== */

        .zw-dream {
          padding: 110px 20px;

          background:
            radial-gradient(
              circle at center,
              #422713,
              #1b1008 55%,
              #0d0805
            );

          text-align: center;

          color: #ffffff;
        }


        .zw-dream-inner {
          max-width: 850px;

          margin: 0 auto;
        }


        .zw-dream h2 {
          margin: 0;

          color: #ffffff;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: clamp(34px, 5vw, 48px);

          font-weight: 400;
        }


        .zw-dream h3 {
          margin: 12px 0 22px;

          color: #dda143;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: 30px;

          font-weight: 400;
        }


        .zw-dream p {
          margin: 0;

          color: #c7bbb0;

          font-family:
            "Jost",
            Arial,
            sans-serif;

          line-height: 1.9;
        }


        .zw-dream blockquote {
          margin: 30px 0;

          color: #e1aa50;

          font-family:
            "Cormorant Garamond",
            Georgia,
            serif;

          font-size: 22px;

          font-style: italic;

          line-height: 1.6;
        }


        /* =====================================================
           TABLET
        ===================================================== */

        @media (max-width: 850px) {

          .zw-about-story-grid {
            grid-template-columns: 1fr;

            gap: 50px;
          }


          .zw-values-grid {
            grid-template-columns: 1fr;
          }


          .zw-about-image-frame {
            min-height: 450px;
          }


          .zw-about-image img {
            height: 450px;
          }

        }


        /* =====================================================
           MOBILE
        ===================================================== */

        @media (max-width: 600px) {

          .zw-about-container {
            width: 92%;
          }


          .zw-about-hero {
            min-height: 440px;

            padding: 60px 18px;
          }


          .zw-about-hero-inner {
            width: 92%;
          }


          .zw-about-hero h1 {
            font-size: 42px;
          }


          .zw-about-hero p {
            font-size: 14px;
          }


          .zw-about-story {
            padding: 65px 18px;
          }


          .zw-values {
            padding: 65px 18px;
          }


          .zw-about-image::before {
            top: -10px;
            left: -10px;
          }


          .zw-about-image-frame {
            min-height: 380px;
          }


          .zw-about-image img {
            height: 380px;
          }


          .zw-about-content h2 {
            font-size: 35px;
          }


          .zw-section-heading h2 {
            font-size: 33px;
          }


          .zw-dream {
            padding: 75px 18px;
          }


          .zw-dream h3 {
            font-size: 24px;
          }


          .zw-dream blockquote {
            font-size: 19px;
          }

        }


        /* =====================================================
           SMALL MOBILE
        ===================================================== */

        @media (max-width: 400px) {

          .zw-about-hero h1 {
            font-size: 36px;
          }


          .zw-about-image-frame {
            min-height: 330px;
          }


          .zw-about-image img {
            height: 330px;
          }


          .zw-founder-note {
            padding: 17px;
          }

        }

      `}</style>
    </>
  );
}