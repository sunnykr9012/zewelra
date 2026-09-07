import { useEffect, useRef, useState } from 'react';

const SCRIPT_ID = 'google-identity-services';

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google);
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google), { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ onCredential, disabled = false }) {
  const holder = useRef(null);
  const [configured, setConfigured] = useState(Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID));

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || !holder.current) { setConfigured(false); return; }
    let active = true;
    loadGoogleScript().then(() => {
      if (!active || !holder.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => onCredential(response.credential),
        ux_mode: 'popup',
      });
      holder.current.innerHTML = '';
      window.google.accounts.id.renderButton(holder.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: Math.min(holder.current.clientWidth || 360, 380),
      });
    }).catch(() => setConfigured(false));
    return () => { active = false; };
  }, [onCredential]);

  if (!configured) {
    return <button type="button" className="google-fallback-btn" disabled title="Set VITE_GOOGLE_CLIENT_ID to enable Google login"><span className="google-g">G</span> Continue with Google</button>;
  }
  return <div ref={holder} className={`google-signin-holder ${disabled ? 'is-disabled' : ''}`} />;
}
