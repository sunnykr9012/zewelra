import { useState } from 'react';
import toast from 'react-hot-toast';
import { inquiryAPI } from '../services/api';

const EMPTY_FORM = { name: '', email: '', phone: '', type: '', description: '' };

export default function CustomPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;

    try {
      setLoading(true);
      const { data } = await inquiryAPI.createCustomRequest({
        name: form.name,
        email: form.email,
        phone: form.phone,
        jewelleryType: form.type,
        description: form.description,
      });
      setSent(true);
      toast.success(data?.message || 'Custom jewellery request saved for review ✨');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to submit your request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ background: 'var(--dark)', padding: '64px 28px', textAlign: 'center' }}>
        <span className="eyebrow">CUSTOM JEWELLERY</span>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 44, color: '#fff', fontWeight: 300 }}>
          Design Your <em style={{ color: 'var(--gold)' }}>Dream Jewellery</em>
        </h1>
      </div>

      <section className="section-pad">
        <div className="container" style={{ maxWidth: 720 }}>
          {sent ? (
            <div style={{ textAlign: 'center', padding: 60 }}>
              <h2>Request Received ✨</h2>
              <p>Your request has been saved. Our team will contact you soon.</p>
              <button
                className="btn btn-gold"
                type="button"
                style={{ marginTop: 18 }}
                onClick={() => {
                  setSent(false);
                  setForm(EMPTY_FORM);
                }}
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              {[['name', 'Name', 'text'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel']].map(([k, l, t]) => (
                <div className="form-group" key={k}>
                  <label>{l} *</label>
                  <input
                    className="form-input"
                    type={t}
                    required
                    value={form[k]}
                    onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
                  />
                </div>
              ))}

              <div className="form-group">
                <label>Jewellery Type *</label>
                <select
                  className="form-input"
                  required
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                >
                  <option value="">Select type</option>
                  {['Necklace', 'Ring', 'Earrings', 'Bracelet', 'Pendant', 'Bangle', 'Other'].map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Describe Your Dream Jewellery *</label>
                <textarea
                  className="form-input"
                  rows="5"
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>

              <button className="btn btn-gold" type="submit" disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Request ✨'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
