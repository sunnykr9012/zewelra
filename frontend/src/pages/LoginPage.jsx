import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useAuthStore } from '../store/useStore';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import logo from '../assets/logo.webp';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const setAuth = useAuthStore(s => s.setAuth);
  const navigate = useNavigate();
  const location = useLocation();

  const finishLogin = (data) => {
    setAuth(data.user, data.token);
    toast.success(`Welcome back, ${data.user.name}! ✨`);
    const intended = location.state?.from;
    navigate(data.user.role === 'admin' ? '/admin' : (intended || '/account'), { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await authAPI.login(form); finishLogin(data); }
    catch (err) { toast.error(err.response?.data?.message || 'Login failed'); }
    finally { setLoading(false); }
  };

  const handleGoogle = useCallback(async (credential) => {
    setLoading(true);
    try { const { data } = await authAPI.googleLogin(credential); finishLogin(data); }
    catch (err) { toast.error(err.response?.data?.message || 'Google login failed'); }
    finally { setLoading(false); }
  }, [location.state]);

  return (
    <div className="auth-page z-auth-page">
      <div className="auth-card z-auth-card">
        <Link to="/" className="z-auth-logo"><img src={logo} alt="Zewelra" /></Link>
        <span className="z-auth-kicker">WELCOME BACK</span>
        <h1 className="auth-title">Sign in to Zewelra</h1>
        <p className="auth-sub">Your saved jewellery, wishlist and orders are waiting.</p>
        <GoogleSignInButton onCredential={handleGoogle} disabled={loading} />
        <div className="z-auth-divider"><span>or continue with email</span></div>
        <form onSubmit={handleSubmit}>
          <div className="form-group"><label>Email Address</label><div className="z-input-icon"><Mail size={17}/><input className="form-input" type="email" required value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="your@email.com" /></div></div>
          <div className="form-group"><label>Password</label><div className="z-input-icon"><LockKeyhole size={17}/><input className="form-input" type={showPassword?'text':'password'} required value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="••••••••" /><button type="button" className="z-password-eye" onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></div>
          <div className="z-auth-row"><label className="z-remember"><input type="checkbox"/> Remember me</label><button type="button" className="z-link-button" onClick={()=>toast('Forgot-password backend route can be added next.')}>Forgot password?</button></div>
          <button type="submit" className="btn btn-gold z-auth-submit" disabled={loading}>{loading?'Signing in...':'Sign In'}</button>
        </form>
        <p className="auth-footer">New to Zewelra? <Link to="/register">Create an account</Link></p>
        <p className="z-auth-legal">By continuing, you agree to Zewelra's Terms & Privacy Policy.</p>
      </div>
    </div>
  );
}
