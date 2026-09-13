import { useMemo, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';

import {
  ChevronDown,
  ChevronUp,
  Search,
  PackageSearch,
  ShieldCheck,
  Truck,
  RefreshCw,
  Ruler,
  Sparkles,
  Briefcase,
  Newspaper,
  BookOpenText,
  Scale,
  LockKeyhole,
  ArrowRight,
  Mail,
} from 'lucide-react';

import toast from 'react-hot-toast';
import { orderAPI } from '../services/api';

/* =========================================================
   FAQ DATA
========================================================= */

const faqItems = [
  {
    question: 'How is Zewelra jewellery quality checked?',
    answer:
      'Each piece is selected and checked for presentation, finish and overall quality before dispatch.',
  },
  {
    question: 'How long does delivery take?',
    answer:
      'Estimated delivery generally depends on product availability and delivery location. The final estimated delivery timeline will be shown during checkout.',
  },
  {
    question: 'Can I exchange my jewellery?',
    answer:
      'Eligible products may be exchanged according to the applicable Zewelra exchange policy. Final eligibility depends on the product and order conditions.',
  },
  {
    question: 'Can I order custom jewellery?',
    answer:
      'Yes. You can use our Custom Jewellery page to share your design idea, jewellery type and requirements.',
  },
  {
    question: 'How can I contact support?',
    answer:
      'You can use the Contact Us page or reach the Zewelra support team using the contact details shown in the footer.',
  },
];

/* =========================================================
   GENERIC PAGE CONTENT
========================================================= */

const pageContent = {
  '/shipping-policy': {
    eyebrow: 'DELIVERY WITH CARE',
    title: 'Shipping Policy',
    icon: Truck,
    intro:
      'Every Zewelra order is packed with care and prepared for safe delivery.',
    sections: [
      {
        title: 'Order Processing',
        text:
          'Order processing time may vary based on jewellery availability, customisation requirements and quality checks.',
      },
      {
        title: 'Shipping Timeline',
        text:
          'Estimated delivery time is shown during checkout and may vary depending on the destination and product availability.',
      },
      {
        title: 'Insured Delivery',
        text:
          'Eligible jewellery orders are shipped through trusted delivery partners with tracking when available.',
      },
      {
        title: 'Delivery Updates',
        text:
          'When order tracking becomes available, tracking information will be shared through the order account or registered contact details.',
      },
    ],
  },

  '/returns-exchange': {
    eyebrow: 'SHOP WITH CONFIDENCE',
    title: 'Returns & Exchange',
    icon: RefreshCw,
    intro:
      'We want your Zewelra experience to feel clear, trustworthy and comfortable.',
    sections: [
      {
        title: 'Return Eligibility',
        text:
          'Return eligibility depends on the product category, product condition and applicable order policy.',
      },
      {
        title: 'Exchange Requests',
        text:
          'Eligible products may be exchanged within the applicable exchange period and after required quality checks.',
      },
      {
        title: 'Custom Jewellery',
        text:
          'Customised or personalised jewellery may have different return and exchange conditions.',
      },
      {
        title: 'Refund Processing',
        text:
          'Approved refunds will be processed according to the payment method and applicable processing timeline.',
      },
    ],
  },

  '/jewellery-care': {
    eyebrow: 'CARE FOR YOUR STORY',
    title: 'Jewellery Care',
    icon: Sparkles,
    intro:
      'A little care helps your jewellery retain its beauty for years to come.',
    sections: [
      {
        title: 'Store Separately',
        text:
          'Store jewellery separately in a soft pouch or jewellery box to reduce scratches and friction.',
      },
      {
        title: 'Avoid Chemicals',
        text:
          'Avoid direct exposure to perfumes, sprays, harsh cleaning products and other chemicals.',
      },
      {
        title: 'Keep It Dry',
        text:
          'Remove jewellery before swimming, bathing or activities involving excessive moisture.',
      },
      {
        title: 'Clean Gently',
        text:
          'Use a soft dry cloth after wearing your jewellery. Avoid abrasive materials that may damage the finish.',
      },
    ],
  },

  '/size-guide': {
    eyebrow: 'FIND YOUR PERFECT FIT',
    title: 'Jewellery Size Guide',
    icon: Ruler,
    intro:
      'Use this guide as a starting point when selecting your jewellery size.',
    sections: [
      {
        title: 'Ring Size',
        text:
          'Measure the inner diameter of a ring that already fits comfortably or measure around your finger using a flexible strip.',
      },
      {
        title: 'Bracelet Size',
        text:
          'Measure around your wrist where you normally wear a bracelet and allow a little extra room for comfort.',
      },
      {
        title: 'Bangle Size',
        text:
          'Measure across the widest part of your hand when your thumb and little finger are brought close together.',
      },
      {
        title: 'Need Help?',
        text:
          'For premium or custom pieces, contact the Zewelra team before placing your order if you are unsure about sizing.',
      },
    ],
  },

  '/our-story': {
    eyebrow: 'THE ZEWELRA JOURNEY',
    title: 'Our Story',
    icon: BookOpenText,
    intro:
      'Zewelra began with a simple belief — buying meaningful jewellery online should feel trustworthy, personal and memorable.',
    sections: [
      {
        title: 'A Simple Beginning',
        text:
          'The idea behind Zewelra is to create a jewellery experience built around trust, transparency and genuine care.',
      },
      {
        title: 'Made For Moments',
        text:
          'Jewellery often becomes part of a celebration, relationship or milestone. We want every piece to feel connected to that story.',
      },
      {
        title: 'Craftsmanship Matters',
        text:
          'Our vision is to combine thoughtful design, careful craftsmanship and reliable customer experience.',
      },
      {
        title: 'Building Together',
        text:
          'Every customer who chooses Zewelra becomes part of the journey of building a meaningful jewellery brand.',
      },
    ],
  },

  '/careers': {
    eyebrow: 'BUILD WITH US',
    title: 'Careers',
    icon: BriefcaseBusiness,
    intro:
      'We are building Zewelra with people who care about design, technology, customer experience and craftsmanship.',
    sections: [
      {
        title: 'Technology',
        text:
          'Frontend, backend, product engineering, commerce and digital experience opportunities may be added as the company grows.',
      },
      {
        title: 'Design & Brand',
        text:
          'Future roles may include jewellery design, UI/UX, visual content, branding and creative production.',
      },
      {
        title: 'Operations',
        text:
          'Operations, customer support, logistics and vendor coordination will be important parts of the Zewelra experience.',
      },
      {
        title: 'Interested?',
        text:
          'You can share your profile through the Contact page. Formal job openings will be listed here when available.',
      },
    ],
  },

  '/blog': {
    eyebrow: 'ZEWELRA JOURNAL',
    title: 'Blog',
    icon: BookOpenText,
    intro:
      'Stories, jewellery guides, gifting inspiration and behind-the-scenes moments from Zewelra.',
    sections: [
      {
        title: 'How To Choose Jewellery For A Gift',
        text:
          'Think about the person, occasion, daily style and meaning behind the gift before selecting a piece.',
      },
      {
        title: 'How To Choose A Jewellery Style',
        text:
          'Choose a style based on the occasion, outfit, colour preference and the kind of look you want to create.',
      },
      {
        title: 'Jewellery Care Basics',
        text:
          'Simple storage and cleaning habits can help protect your jewellery and maintain its finish.',
      },
      {
        title: 'The Story Behind Zewelra',
        text:
          'Follow our journey as we continue building a jewellery experience centred around trust and meaningful moments.',
      },
    ],
  },

  '/press': {
    eyebrow: 'NEWS & MEDIA',
    title: 'Press',
    icon: Newspaper,
    intro:
      'Updates, announcements and media information related to Zewelra will appear here.',
    sections: [
      {
        title: 'Media Enquiries',
        text:
          'For press, interview or brand enquiries, please contact Zewelra through our official Contact page.',
      },
      {
        title: 'Brand Information',
        text:
          'Official brand assets and approved company information may be made available as Zewelra grows.',
      },
      {
        title: 'Announcements',
        text:
          'Product launches, partnerships and important brand updates may be published here.',
      },
    ],
  },

  '/terms': {
    eyebrow: 'LEGAL',
    title: 'Terms & Conditions',
    icon: Scale,
    intro:
      'These terms provide a general framework for using the Zewelra website and services.',
    sections: [
      {
        title: 'Website Use',
        text:
          'Users should use the website lawfully and should not attempt to interfere with website security, functionality or availability.',
      },
      {
        title: 'Product Information',
        text:
          'We aim to present product information accurately. Final specifications, availability and pricing are subject to the information confirmed during purchase.',
      },
      {
        title: 'Orders & Payments',
        text:
          'Orders are subject to successful payment, product availability and order confirmation.',
      },
      {
        title: 'Policy Updates',
        text:
          'Terms and policies may be updated as Zewelra services evolve. The latest published version will apply.',
      },
    ],
  },

  '/privacy-policy': {
    eyebrow: 'YOUR PRIVACY',
    title: 'Privacy Policy',
    icon: LockKeyhole,
    intro:
      'We believe customer information should be handled responsibly and transparently.',
    sections: [
      {
        title: 'Information We Collect',
        text:
          'Information may include account details, contact details, order information and information necessary to provide website services.',
      },
      {
        title: 'How Information Is Used',
        text:
          'Information may be used to process orders, provide support, improve services and communicate relevant updates.',
      },
      {
        title: 'Payment Information',
        text:
          'Payment processing should be handled through secure payment service providers. Sensitive payment credentials should not be stored unnecessarily.',
      },
      {
        title: 'Your Choices',
        text:
          'Customers may contact Zewelra regarding questions about their personal information and applicable privacy options.',
      },
    ],
  },
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function SupportPages() {
  const { pathname } = useLocation();
  const normalizedPath = pathname === '/return-refund-policy'
    ? '/returns-exchange'
    : pathname === '/terms-and-conditions'
      ? '/terms'
      : pathname;

  if (normalizedPath === '/faq') {
    return <FAQPage />;
  }

  if (normalizedPath === '/track-order') {
    return <TrackOrder />;
  }

  const content =
    pageContent[normalizedPath] ||
    pageContent['/shipping-policy'];

  return <InformationPage content={content} />;
}

/* =========================================================
   INFORMATION PAGE
========================================================= */

function InformationPage({ content }) {
  const Icon = content.icon;

  return (
    <>
      <div className="zsp-page">

        <section className="zsp-hero">

          <div className="zsp-shell zsp-hero-inner">

            <div>

              <span className="zsp-eyebrow">
                {content.eyebrow}
              </span>

              <h1>
                {content.title}
              </h1>

              <p>
                {content.intro}
              </p>

            </div>

            <div className="zsp-hero-icon">
              <Icon size={42} strokeWidth={1.3} />
            </div>

          </div>

        </section>

        <section className="zsp-content">

          <div className="zsp-shell zsp-info-grid">

            <div className="zsp-main-card">

              {content.sections.map((section, index) => (

                <article
                  className="zsp-section-card"
                  key={section.title}
                >

                  <span>
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <div>
                    <h2>
                      {section.title}
                    </h2>

                    <p>
                      {section.text}
                    </p>
                  </div>

                </article>

              ))}

            </div>

            <aside className="zsp-help-card">

              <ShieldCheck size={27} />

              <span>
                NEED HELP?
              </span>

              <h3>
                We're Here For You.
              </h3>

              <p>
                If you have questions about a product,
                order or policy, contact the Zewelra team.
              </p>

              <Link to="/contact">
                CONTACT US
                <ArrowRight size={14} />
              </Link>

            </aside>

          </div>

        </section>

      </div>

      <SupportStyles />
    </>
  );
}

/* =========================================================
   FAQ PAGE
========================================================= */

function FAQPage() {
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();

    if (!clean) return faqItems;

    return faqItems.filter(
      (item) =>
        item.question.toLowerCase().includes(clean) ||
        item.answer.toLowerCase().includes(clean)
    );
  }, [query]);

  return (
    <>
      <div className="zsp-page">

        <section className="zsp-hero">

          <div className="zsp-shell zsp-hero-inner">

            <div>

              <span className="zsp-eyebrow">
                HOW CAN WE HELP?
              </span>

              <h1>
                Frequently Asked Questions
              </h1>

              <p>
                Find quick answers about orders, jewellery,
                delivery, exchanges and Zewelra services.
              </p>

            </div>

            <div className="zsp-hero-icon">
              <Search size={42} strokeWidth={1.3} />
            </div>

          </div>

        </section>

        <section className="zsp-content">

          <div className="zsp-shell">

            <div className="zsp-search">

              <Search size={17} />

              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your question..."
              />

            </div>

            <div className="zsp-faq-layout">

              <div className="zsp-faq-list">

                {filtered.map((item, index) => {

                  const isOpen = active === index;

                  return (
                    <div
                      className="zsp-faq-item"
                      key={item.question}
                    >

                      <button
                        type="button"
                        onClick={() =>
                          setActive(isOpen ? null : index)
                        }
                      >

                        <span>
                          {item.question}
                        </span>

                        {isOpen ? (
                          <ChevronUp size={17} />
                        ) : (
                          <ChevronDown size={17} />
                        )}

                      </button>

                      {isOpen && (
                        <p>
                          {item.answer}
                        </p>
                      )}

                    </div>
                  );
                })}

              </div>

              <aside className="zsp-help-card">

                <Mail size={27} />

                <span>
                  STILL HAVE A QUESTION?
                </span>

                <h3>
                  Talk To Zewelra.
                </h3>

                <p>
                  Our support team can help with jewellery,
                  orders and website questions.
                </p>

                <Link to="/contact">
                  CONTACT SUPPORT
                  <ArrowRight size={14} />
                </Link>

              </aside>

            </div>

          </div>

        </section>

      </div>

      <SupportStyles />
    </>
  );
}

/* =========================================================
   TRACK ORDER
========================================================= */

function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [tracking, setTracking] = useState(null);

  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();

    if (!orderNumber.trim() || !email.trim()) {
      toast.error('Please enter order number and email');
      return;
    }

    setLoading(true);
    setTracking(null);

    try {
      const { data } = await orderAPI.track({
        orderNumber: orderNumber.trim(),
        email: email.trim(),
      });
      setTracking(data.order);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to track this order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="zsp-page">

        <section className="zsp-hero">

          <div className="zsp-shell zsp-hero-inner">

            <div>

              <span className="zsp-eyebrow">
                WHERE IS MY ORDER?
              </span>

              <h1>
                Track Your Order
              </h1>

              <p>
                Enter your order details to view the latest
                available status.
              </p>

            </div>

            <div className="zsp-hero-icon">
              <PackageSearch size={42} strokeWidth={1.3} />
            </div>

          </div>

        </section>

        <section className="zsp-content">

          <div className="zsp-shell zsp-track-layout">

            <form
              className="zsp-track-card"
              onSubmit={handleTrack}
            >

              <span className="zsp-card-label">
                ORDER TRACKING
              </span>

              <h2>
                Find Your Order
              </h2>

              <label>
                Order Number

                <input
                  value={orderNumber}
                  onChange={(e) =>
                    setOrderNumber(e.target.value)
                  }
                  placeholder="Example: ZW123456"
                />
              </label>

              <label>
                Email Address

                <input
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  type="email"
                  placeholder="your@email.com"
                />
              </label>

              <button type="submit">
                {loading ? 'TRACKING...' : 'TRACK ORDER'}
                <ArrowRight size={14} />
              </button>

            </form>

            <div className="zsp-track-result">

              {!tracking ? (
                <>
                  <PackageSearch size={45} strokeWidth={1.2} />

                  <h3>
                    Your Order Journey
                  </h3>

                  <p>
                    Tracking information will appear here
                    after you submit your order details.
                  </p>
                </>
              ) : (
                <>
                  <span className="zsp-card-label">
                    ORDER FOUND
                  </span>

                  <h3>
                    #{tracking.orderNumber}
                  </h3>

                  <div className="zsp-status-list">

                    {[
                      ['Confirmed', 'confirmed'],
                      ['Processing', 'processing'],
                      ['Shipped', 'shipped'],
                      ['Out for Delivery', 'out_for_delivery'],
                      ['Delivered', 'delivered'],
                    ].map(([label, key]) => {
                      const ranks = { confirmed: 1, processing: 2, shipped: 3, out_for_delivery: 4, delivered: 5 };
                      const done = tracking.orderStatus !== 'cancelled' && (ranks[key] || 0) <= (ranks[tracking.orderStatus] || 0);
                      return (

                      <div
                        className={done ? 'active' : ''}
                        key={key}
                      >
                        <span />
                        <strong>
                          {label}
                        </strong>
                      </div>

                    );})}

                  </div>

                  <small>
                    Status: {String(tracking.orderStatus || '').replaceAll('_', ' ')}
                    {tracking.trackingNumber ? ` • Tracking: ${tracking.trackingNumber}` : ''}
                  </small>
                </>
              )}

            </div>

          </div>

        </section>

      </div>

      <SupportStyles />
    </>
  );
}

/* =========================================================
   STYLES
========================================================= */

function SupportStyles() {
  return (
    <style>{`

      :root {
        --zsp-gold:#c77822;
        --zsp-dark:#130d08;
        --zsp-cream:#fbf7f1;
        --zsp-border:#eadbca;
        --zsp-muted:#746a61;
        --zsp-serif:'Cormorant Garamond',Georgia,serif;
        --zsp-sans:'Jost',Arial,sans-serif;
      }

      .zsp-page {
        min-height:70vh;
        background:#fff;
        color:var(--zsp-dark);
        font-family:var(--zsp-sans);
      }

      .zsp-shell {
        width:min(1100px,92%);
        margin:auto;
      }

      /* HERO */

      .zsp-hero {
        position:relative;
        overflow:hidden;
        padding:58px 0;
        background:
          radial-gradient(
            circle at 80% 50%,
            rgba(221,153,62,.17),
            transparent 30%
          ),
          linear-gradient(
            120deg,
            #120c07,
            #21150c,
            #100a06
          );
        color:#fff;
      }

      .zsp-hero::after {
        content:"✦";
        position:absolute;
        right:8%;
        top:50%;
        transform:translateY(-50%);
        color:rgba(213,144,50,.09);
        font-size:200px;
      }

      .zsp-hero-inner {
        position:relative;
        z-index:2;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:40px;
      }

      .zsp-eyebrow {
        display:block;
        margin-bottom:7px;
        color:#dfa248;
        font-size:9px;
        font-weight:700;
        letter-spacing:.15em;
      }

      .zsp-hero h1 {
        max-width:700px;
        margin:0;
        font:500 clamp(38px,5vw,57px)/1 var(--zsp-serif);
      }

      .zsp-hero p {
        max-width:610px;
        margin:14px 0 0;
        color:#c5bab1;
        font-size:11px;
        line-height:1.75;
      }

      .zsp-hero-icon {
        width:86px;
        height:86px;
        display:grid;
        place-items:center;
        flex-shrink:0;
        border:1px solid rgba(220,153,62,.55);
        border-radius:50%;
        color:#dfa248;
        background:rgba(255,255,255,.03);
      }

      /* CONTENT */

      .zsp-content {
        padding:48px 0 65px;
      }

      .zsp-info-grid,
      .zsp-faq-layout {
        display:grid;
        grid-template-columns:minmax(0,1fr) 300px;
        gap:30px;
        align-items:start;
      }

      .zsp-main-card {
        border:1px solid var(--zsp-border);
        border-radius:8px;
        overflow:hidden;
      }

      .zsp-section-card {
        display:grid;
        grid-template-columns:55px 1fr;
        gap:16px;
        padding:24px;
        border-bottom:1px solid #eee2d6;
      }

      .zsp-section-card:last-child {
        border-bottom:0;
      }

      .zsp-section-card > span {
        color:#c77822;
        font:500 22px var(--zsp-serif);
      }

      .zsp-section-card h2 {
        margin:0 0 7px;
        font:600 20px var(--zsp-serif);
      }

      .zsp-section-card p {
        margin:0;
        color:#71675f;
        font-size:10px;
        line-height:1.8;
      }

      /* HELP CARD */

      .zsp-help-card {
        position:sticky;
        top:110px;
        padding:24px;
        border:1px solid #e7d5c0;
        border-radius:8px;
        background:#fff8ef;
        color:#c77822;
      }

      .zsp-help-card > span {
        display:block;
        margin-top:15px;
        color:#c77822;
        font-size:8px;
        font-weight:700;
        letter-spacing:.12em;
      }

      .zsp-help-card h3 {
        margin:5px 0 8px;
        color:#281c14;
        font:600 24px var(--zsp-serif);
      }

      .zsp-help-card p {
        color:#74685f;
        font-size:9px;
        line-height:1.7;
      }

      .zsp-help-card a {
        display:inline-flex;
        align-items:center;
        gap:6px;
        margin-top:12px;
        padding:10px 14px;
        border:1px solid #c77822;
        border-radius:4px;
        background:#d9943c;
        color:#211307;
        text-decoration:none;
        font-size:8px;
        font-weight:700;
      }

      /* FAQ SEARCH */

      .zsp-search {
        max-width:650px;
        display:flex;
        align-items:center;
        gap:9px;
        margin-bottom:25px;
        padding:0 14px;
        border:1px solid #e0d2c4;
        border-radius:6px;
        background:#fffaf6;
        color:#b76d21;
      }

      .zsp-search input {
        flex:1;
        padding:13px 0;
        border:0;
        outline:none;
        background:transparent;
        font-size:10px;
      }

      .zsp-faq-list {
        border:1px solid #eadccd;
        border-radius:8px;
        overflow:hidden;
      }

      .zsp-faq-item {
        border-bottom:1px solid #eadfd3;
      }

      .zsp-faq-item:last-child {
        border-bottom:0;
      }

      .zsp-faq-item button {
        width:100%;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:15px;
        padding:18px;
        border:0;
        background:#fff;
        color:#33251c;
        font-size:10px;
        font-weight:600;
        text-align:left;
        cursor:pointer;
      }

      .zsp-faq-item button:hover {
        background:#fffaf6;
      }

      .zsp-faq-item svg {
        flex-shrink:0;
        color:#c77822;
      }

      .zsp-faq-item p {
        margin:0;
        padding:0 18px 18px;
        color:#70665e;
        font-size:9px;
        line-height:1.75;
      }

      /* TRACK */

      .zsp-track-layout {
        display:grid;
        grid-template-columns:390px 1fr;
        gap:30px;
        align-items:stretch;
      }

      .zsp-track-card,
      .zsp-track-result {
        padding:28px;
        border:1px solid #e7d7c5;
        border-radius:9px;
        background:#fffaf6;
      }

      .zsp-card-label {
        display:block;
        color:#c77822;
        font-size:8px;
        font-weight:700;
        letter-spacing:.13em;
      }

      .zsp-track-card h2 {
        margin:6px 0 22px;
        font:600 27px var(--zsp-serif);
      }

      .zsp-track-card label {
        display:flex;
        flex-direction:column;
        gap:6px;
        margin-bottom:15px;
        color:#4f4035;
        font-size:9px;
        font-weight:600;
      }

      .zsp-track-card input {
        padding:12px;
        border:1px solid #dfd0c0;
        border-radius:5px;
        outline:none;
        background:#fff;
        font-size:10px;
      }

      .zsp-track-card input:focus {
        border-color:#c77822;
      }

      .zsp-track-card button {
        width:100%;
        display:flex;
        align-items:center;
        justify-content:center;
        gap:6px;
        padding:12px;
        border:1px solid #c77822;
        border-radius:5px;
        background:#de9d42;
        color:#211307;
        font-size:9px;
        font-weight:700;
        cursor:pointer;
      }

      .zsp-track-result {
        display:flex;
        flex-direction:column;
        justify-content:center;
        color:#c77822;
      }

      .zsp-track-result > h3 {
        margin:10px 0 5px;
        color:#2c2018;
        font:600 26px var(--zsp-serif);
      }

      .zsp-track-result > p,
      .zsp-track-result > small {
        max-width:500px;
        color:#756a61;
        font-size:9px;
        line-height:1.7;
      }

      .zsp-status-list {
        margin:18px 0;
      }

      .zsp-status-list > div {
        position:relative;
        display:flex;
        align-items:center;
        gap:12px;
        min-height:38px;
        color:#9b8e83;
        font-size:9px;
      }

      .zsp-status-list > div > span {
        width:13px;
        height:13px;
        border:2px solid #d6c9bd;
        border-radius:50%;
        background:#fff;
      }

      .zsp-status-list > div.active {
        color:#348a51;
      }

      .zsp-status-list > div.active > span {
        border-color:#348a51;
        background:#348a51;
      }

      /* TABLET */

      @media(max-width:850px) {

        .zsp-info-grid,
        .zsp-faq-layout,
        .zsp-track-layout {
          grid-template-columns:1fr;
        }

        .zsp-help-card {
          position:static;
        }

        .zsp-track-card {
          max-width:550px;
        }

      }

      /* MOBILE */

      @media(max-width:600px) {

        .zsp-shell {
          width:94%;
        }

        .zsp-hero {
          padding:42px 0;
        }

        .zsp-hero-inner {
          align-items:flex-start;
        }

        .zsp-hero-icon {
          width:60px;
          height:60px;
        }

        .zsp-hero-icon svg {
          width:29px;
        }

        .zsp-section-card {
          grid-template-columns:35px 1fr;
          padding:18px;
        }

        .zsp-section-card > span {
          font-size:17px;
        }

      }

    `}</style>
  );
}