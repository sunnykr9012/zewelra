import { useState } from "react";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  Headphones,
} from "lucide-react";
import toast from "react-hot-toast";
import { inquiryAPI } from "../services/api";
import { SITE_CONFIG, SUPPORT_PHONE_HREF } from '../config/site';

export default function ContactPage() {

  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    try {
      setLoading(true);
      const { data } = await inquiryAPI.createContact(form);
      setSent(true);
      toast.success(data?.message || "Thank you! Your message has been received.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to send your message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>

      <main className="zw-contact-page">

        {/* HERO */}

        <section className="zw-contact-hero">

          <span className="zw-contact-eyebrow">
            WE'RE HERE FOR YOU
          </span>

          <h1>Let's Talk.</h1>

          <p>
            Questions about jewellery, your order or a custom
            design? We'd love to hear from you.
          </p>

        </section>

        {/* CONTACT */}

        <section className="zw-contact-section">

          <div className="zw-contact-container">

            {/* LEFT */}

            <div className="zw-contact-info">

              <span className="zw-contact-eyebrow">
                CONTACT ZEWELRA
              </span>

              <h2>
                Jewellery Feels Personal.
                <br />
                So Should Support.
              </h2>

              <p className="zw-contact-intro">
                Whether you're choosing your first Zewelra piece,
                checking an order or designing something completely
                custom, our team is here to help.
              </p>

              <div className="zw-contact-details">

                <div className="zw-contact-detail">

                  <div className="zw-contact-icon">
                    <Phone size={20} />
                  </div>

                  <div>
                    <strong>Call Us</strong>
                    <a href={SUPPORT_PHONE_HREF}>{SITE_CONFIG.supportPhone}</a>
                  </div>

                </div>

                <div className="zw-contact-detail">

                  <div className="zw-contact-icon">
                    <Mail size={20} />
                  </div>

                  <div>
                    <strong>Email Us</strong>
                    <a href={`mailto:${SITE_CONFIG.supportEmail}`}>{SITE_CONFIG.supportEmail}</a>
                  </div>

                </div>

                <div className="zw-contact-detail">

                  <div className="zw-contact-icon">
                    <MapPin size={20} />
                  </div>

                  <div>
                    <strong>Our Location</strong>
                    <span>India</span>
                  </div>

                </div>

                <div className="zw-contact-detail">

                  <div className="zw-contact-icon">
                    <Clock size={20} />
                  </div>

                  <div>
                    <strong>Support Hours</strong>
                    <span>
                      Monday – Saturday, 10 AM – 8 PM
                    </span>
                  </div>

                </div>

              </div>

              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noreferrer"
                className="zw-whatsapp"
              >
                <MessageCircle size={18} />

                Chat On WhatsApp
              </a>

              <div className="zw-support-box">

                <Headphones size={24} />

                <div>
                  <strong>Need Immediate Help?</strong>

                  <p>
                    Our customer care team is ready to assist
                    you with your Zewelra experience.
                  </p>
                </div>

              </div>

            </div>

            {/* FORM */}

            <div className="zw-contact-card">

              {sent ? (

                <div className="zw-contact-success">

                  <div className="zw-success-icon">
                    ✓
                  </div>

                  <h2>
                    Message Received!
                  </h2>

                  <p>
                    Thank you for contacting Zewelra.
                    Our team will get back to you as
                    soon as possible.
                  </p>

                  <button
                    className="zw-submit"
                    type="button"
                    onClick={() => {

                      setSent(false);

                      setForm({
                        name: "",
                        email: "",
                        phone: "",
                        subject: "",
                        message: "",
                      });

                    }}
                  >
                    Send Another Message
                  </button>

                </div>

              ) : (

                <form onSubmit={handleSubmit}>

                  <span className="zw-contact-eyebrow">
                    SEND A MESSAGE
                  </span>

                  <h2>
                    How Can We Help?
                  </h2>

                  <div className="zw-form-row">

                    <div>

                      <label>
                        Your Name *
                      </label>

                      <input
                        type="text"
                        required
                        placeholder="Your full name"
                        value={form.name}
                        onChange={(e) =>
                          updateField(
                            "name",
                            e.target.value
                          )
                        }
                      />

                    </div>

                    <div>

                      <label>
                        Email Address *
                      </label>

                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) =>
                          updateField(
                            "email",
                            e.target.value
                          )
                        }
                      />

                    </div>

                  </div>

                  <label>
                    Phone Number
                  </label>

                  <input
                    type="tel"
                    placeholder="+91 XXXXX XXXXX"
                    value={form.phone}
                    onChange={(e) =>
                      updateField(
                        "phone",
                        e.target.value
                      )
                    }
                  />

                  <label>
                    Subject *
                  </label>

                  <input
                    type="text"
                    required
                    placeholder="How can we help?"
                    value={form.subject}
                    onChange={(e) =>
                      updateField(
                        "subject",
                        e.target.value
                      )
                    }
                  />

                  <label>
                    Your Message *
                  </label>

                  <textarea
                    required
                    rows="6"
                    placeholder="Tell us more..."
                    value={form.message}
                    onChange={(e) =>
                      updateField(
                        "message",
                        e.target.value
                      )
                    }
                  />

                  <button
                    type="submit"
                    className="zw-submit"
                    disabled={loading}
                  >

                    {loading
                      ? "Sending..."
                      : "Send Message"}

                    {!loading && <Send size={15} />}

                  </button>

                </form>

              )}

            </div>

          </div>

        </section>

      </main>

      {/* ================= CSS ================= */}

      <style>{`

        .zw-contact-page {
          min-height: 100vh;
          background: #fdfbf8;
          color: #21170f;
        }

        .zw-contact-eyebrow {
          display: block;
          margin-bottom: 12px;

          color: #d39a42;

          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2.4px;
        }

        /* HERO */

        .zw-contact-hero {
          padding: 90px 20px;

          background:
            radial-gradient(
              circle at 50% -30%,
              #482c17,
              #1c1109 55%,
              #0d0905
            );

          color: #ffffff;

          text-align: center;
        }

        .zw-contact-hero h1 {
          margin: 0 0 14px;

          font-family: Georgia, serif;
          font-size: clamp(44px, 7vw, 65px);
          font-weight: 400;
        }

        .zw-contact-hero p {
          max-width: 610px;
          margin: auto;

          color: #c6bbb0;

          font-size: 15px;
          line-height: 1.8;
        }

        /* MAIN */

        .zw-contact-section {
          padding: 95px 20px;
        }

        .zw-contact-container {
          width: min(1150px, 100%);
          margin: auto;

          display: grid;

          grid-template-columns:
            0.9fr 1.1fr;

          gap: 80px;

          align-items: start;
        }

        /* INFO */

        .zw-contact-info h2 {
          margin: 0 0 20px;

          font-family: Georgia, serif;

          font-size: 40px;
          font-weight: 400;
          line-height: 1.18;
        }

        .zw-contact-intro {
          color: #71675e;

          font-size: 14px;
          line-height: 1.85;
        }

        .zw-contact-details {
          margin: 35px 0;
        }

        .zw-contact-detail {
          display: flex;
          align-items: flex-start;

          gap: 15px;

          margin-bottom: 24px;
        }

        .zw-contact-icon {
          width: 45px;
          height: 45px;

          flex-shrink: 0;

          display: grid;
          place-items: center;

          border-radius: 50%;

          background: #f7eee3;
          color: #bd7726;
        }

        .zw-contact-detail strong {
          display: block;

          margin-bottom: 5px;

          font-size: 14px;
        }

        .zw-contact-detail span {
          color: #776d63;
          font-size: 13px;
        }

        .zw-whatsapp {
          display: inline-flex;
          align-items: center;

          gap: 9px;

          padding: 13px 21px;

          background: #17110b;

          border-radius: 5px;

          color: #ffffff;
          text-decoration: none;

          font-size: 12px;
          font-weight: 600;

          transition: 0.25s ease;
        }

        .zw-whatsapp:hover {
          transform: translateY(-2px);
        }

        .zw-support-box {
          display: flex;
          gap: 14px;

          margin-top: 30px;
          padding: 20px;

          background: #f8f1e8;

          border: 1px solid #eadac7;
          border-radius: 8px;
        }

        .zw-support-box svg {
          flex-shrink: 0;
          color: #bf7b2b;
        }

        .zw-support-box strong {
          font-size: 14px;
        }

        .zw-support-box p {
          margin: 5px 0 0;

          color: #766b61;

          font-size: 12px;
          line-height: 1.6;
        }

        /* FORM */

        .zw-contact-card {
          padding: 40px;

          background: #ffffff;

          border: 1px solid #eee3d7;
          border-radius: 14px;

          box-shadow:
            0 20px 60px rgba(
              67,
              44,
              24,
              0.07
            );
        }

        .zw-contact-card h2 {
          margin: 0 0 28px;

          font-family: Georgia, serif;

          font-size: 31px;
          font-weight: 400;
        }

        .zw-contact-card label {
          display: block;

          margin-bottom: 7px;

          color: #493d33;

          font-size: 12px;
          font-weight: 600;
        }

        .zw-contact-card input,
        .zw-contact-card textarea {

          box-sizing: border-box;

          width: 100%;

          margin-bottom: 17px;
          padding: 13px 14px;

          border: 1px solid #e5ddd4;
          border-radius: 6px;

          outline: none;

          background: #ffffff;

          color: #26201b;

          font-family: inherit;
          font-size: 13px;

          transition: 0.2s ease;
        }

        .zw-contact-card input:focus,
        .zw-contact-card textarea:focus {

          border-color: #c98b39;

          box-shadow:
            0 0 0 3px
            rgba(201, 139, 57, 0.08);
        }

        .zw-contact-card textarea {
          resize: vertical;
        }

        .zw-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .zw-submit {
          display: inline-flex;
          align-items: center;
          justify-content: center;

          gap: 9px;

          min-width: 160px;

          padding: 14px 24px;

          border: none;
          border-radius: 5px;

          background:
            linear-gradient(
              135deg,
              #e5af4a,
              #bb7423
            );

          color: #181007;

          font-family: inherit;
          font-size: 12px;
          font-weight: 700;

          cursor: pointer;

          transition: 0.25s ease;
        }

        .zw-submit:hover {
          transform: translateY(-2px);

          box-shadow:
            0 10px 25px
            rgba(196, 126, 36, 0.2);
        }

        .zw-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        /* SUCCESS */

        .zw-contact-success {
          padding: 60px 15px;
          text-align: center;
        }

        .zw-success-icon {
          width: 70px;
          height: 70px;

          display: grid;
          place-items: center;

          margin: 0 auto 20px;

          border-radius: 50%;

          background:
            linear-gradient(
              135deg,
              #e2aa43,
              #bc7625
            );

          color: #ffffff;

          font-size: 30px;
        }

        .zw-contact-success h2 {
          margin-bottom: 10px;
        }

        .zw-contact-success p {
          max-width: 430px;

          margin: 0 auto 26px;

          color: #766c63;

          line-height: 1.75;
        }

        /* TABLET */

        @media (max-width: 850px) {

          .zw-contact-container {
            grid-template-columns: 1fr;
            gap: 50px;
          }

        }

        /* MOBILE */

        @media (max-width: 600px) {

          .zw-contact-hero {
            padding: 65px 18px;
          }

          .zw-contact-section {
            padding: 60px 18px;
          }

          .zw-contact-info h2 {
            font-size: 32px;
          }

          .zw-contact-card {
            padding: 27px 20px;
          }

          .zw-form-row {
            grid-template-columns: 1fr;
            gap: 0;
          }

          .zw-submit {
            width: 100%;
          }

        }

      `}</style>

    </>
  );
}