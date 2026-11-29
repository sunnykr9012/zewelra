import { Link } from 'react-router-dom';
import { useState } from 'react';

import {
  Instagram,
  Facebook,
  Youtube,
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Truck,
  Lock,
  Package,
} from 'lucide-react';

import toast from 'react-hot-toast';
import logo from '../../assets/logo.webp';
import { SITE_CONFIG, SUPPORT_PHONE_HREF } from '../../config/site';
import { siteAPI } from '../../services/api';

export default function Footer() {
  const [email, setEmail] = useState('');

  const handleNewsletter = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error('Please enter your email');
      return;
    }

    try {
      const { data } = await siteAPI.subscribe(email.trim());
      toast.success(data?.message || 'Subscribed! Welcome to the Zewelra family ✨');
      setEmail('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to subscribe right now.');
    }
  };

  return (
    <footer className="footer z-footer">
      <div className="z-footer-shell">

        <div className="z-footer-grid">

          {/* =========================================
              BRAND
          ========================================= */}

          <div className="z-footer-brand">

            <Link to="/" aria-label="Zewelra home">
              <img
                src={logo}
                alt="Zewelra"
                className="z-footer-logo"
              />
            </Link>

            <p>
              Every Zewelra piece is more than jewellery.
              It is a memory, a feeling, a story you can
              wear forever.
            </p>

            <div className="social-links z-social-links">

              <a
                href="#"
                aria-label="Facebook"
                onClick={(e) => e.preventDefault()}
              >
                <Facebook size={16} />
              </a>

              <a
                href="#"
                aria-label="Instagram"
                onClick={(e) => e.preventDefault()}
              >
                <Instagram size={16} />
              </a>

              <a
                href="#"
                aria-label="YouTube"
                onClick={(e) => e.preventDefault()}
              >
                <Youtube size={16} />
              </a>

            </div>

          </div>

          {/* =========================================
              SHOP
          ========================================= */}

          <div className="z-footer-links">

            <h4>SHOP</h4>

            <ul>

              <li>
                <Link to="/collections">
                  All Collections
                </Link>
              </li>

              <li>
                <Link to="/collections?category=jhumkas">
                  Jhumkas
                </Link>
              </li>

              <li>
                <Link to="/collections?category=necklace-sets">
                  Necklace Sets
                </Link>
              </li>

              <li>
                <Link to="/collections?category=earrings">
                  Earrings
                </Link>
              </li>

              <li>
                <Link to="/collections?category=jewellery-sets">
                  Jewellery Sets
                </Link>
              </li>

              <li>
                <Link to="/collections?category=pendants">
                  Pendants
                </Link>
              </li>

              <li>
                <Link to="/custom">
                  Custom Jewellery
                </Link>
              </li>

            </ul>

          </div>

          {/* =========================================
              HELP
          ========================================= */}

          <div className="z-footer-links">

            <h4>HELP</h4>

            <ul>

              <li>
                <Link to="/faq">
                  FAQs
                </Link>
              </li>

              <li>
                <Link to="/shipping-policy">
                  Shipping Policy
                </Link>
              </li>

              <li>
                <Link to="/returns-exchange">
                  Returns & Exchange
                </Link>
              </li>

              <li>
                <Link to="/track-order">
                  Track Your Order
                </Link>
              </li>

              <li>
                <Link to="/jewellery-care">
                  Jewellery Care
                </Link>
              </li>

              <li>
                <Link to="/size-guide">
                  Size Guide
                </Link>
              </li>

              <li>
                <Link to="/contact">
                  Contact Us
                </Link>
              </li>

            </ul>

          </div>

          {/* =========================================
              COMPANY
          ========================================= */}

          <div className="z-footer-links">

            <h4>COMPANY</h4>

            <ul>

              <li>
                <Link to="/about">
                  About Us
                </Link>
              </li>

              <li>
                <Link to="/our-story">
                  Our Story
                </Link>
              </li>

              <li>
                <Link to="/careers">
                  Careers
                </Link>
              </li>

              <li>
                <Link to="/blog">
                  Blog
                </Link>
              </li>

              <li>
                <Link to="/press">
                  Press
                </Link>
              </li>

              <li>
                <Link to="/terms">
                  Terms & Conditions
                </Link>
              </li>

              <li>
                <Link to="/privacy-policy">
                  Privacy Policy
                </Link>
              </li>

            </ul>

          </div>

          {/* =========================================
              CONTACT
          ========================================= */}

          <div className="z-footer-contact">

            <h4>CONTACT US</h4>

            <p>
              <Phone size={13} />
              <a href={SUPPORT_PHONE_HREF}>{SITE_CONFIG.supportPhone}</a>
            </p>

            <p>
              <Mail size={13} />
              <a href={`mailto:${SITE_CONFIG.supportEmail}`}>{SITE_CONFIG.supportEmail}</a>
            </p>

            <p>
              <Clock size={13} />
              Mon - Sat: 10AM - 8PM
            </p>

            <p>
              <MapPin size={13} />
              India • Online Store
            </p>

          </div>

          {/* =========================================
              PAYMENTS / TRUST
          ========================================= */}

          <div className="z-footer-payments">

            <h4>SECURE PAYMENTS</h4>

            <p>
              100% Safe & Encrypted
            </p>

            <div className="z-payment-row">

              <b>VISA</b>

              <b>●●</b>

              <b>RuPay</b>

              <b>UPI</b>

              <b>Paytm</b>

            </div>

            <div className="z-footer-trust-grid">

              <span>
                <ShieldCheck size={14} />
                Quality Checked
              </span>

              <span>
                <Truck size={14} />
                Secure Shipping
              </span>

              <span>
                <Lock size={14} />
                Secure Payments
              </span>

              <span>
                <Package size={14} />
                Premium Packaging
              </span>

            </div>

          </div>

        </div>

        {/* =========================================
            BOTTOM
        ========================================= */}

        <div className="z-footer-bottom">

          <span>
            © 2026 Zewelra. All Rights Reserved.
          </span>

          <form onSubmit={handleNewsletter}>

            <input
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              placeholder="Join our newsletter"
              type="email"
            />

            <button type="submit">
              SUBSCRIBE
            </button>

          </form>

        </div>

      </div>
    </footer>
  );
}