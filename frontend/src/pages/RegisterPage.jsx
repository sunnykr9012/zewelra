import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Phone, UserRound, LockKeyhole } from 'lucide-react';
import { authAPI } from '../services/api';
import { useAuthStore } from '../store/useStore';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import logo from '../assets/logo.webp';

export default function RegisterPage() {
  const [form,setForm]=useState({name:'',email:'',phone:'',password:''});
  const [loading,setLoading]=useState(false);
  const setAuth=useAuthStore(s=>s.setAuth); const navigate=useNavigate();
  const finish=(data)=>{setAuth(data.user,data.token);toast.success(`Welcome to Zewelra, ${data.user.name}! ✨`);navigate('/account',{replace:true});};
  const submit=async(e)=>{e.preventDefault();setLoading(true);try{const{data}=await authAPI.register(form);finish(data);}catch(err){toast.error(err.response?.data?.message||'Registration failed');}finally{setLoading(false);}};
  const google=useCallback(async(credential)=>{setLoading(true);try{const{data}=await authAPI.googleLogin(credential);finish(data);}catch(err){toast.error(err.response?.data?.message||'Google sign-up failed');}finally{setLoading(false);}},[]);
  const fields=[['name','Full Name','text','Your full name',UserRound],['email','Email Address','email','your@email.com',Mail],['phone','Phone Number','tel','+91 XXXXX XXXXX',Phone],['password','Password','password','Minimum 6 characters',LockKeyhole]];
  return <div className="auth-page z-auth-page"><div className="auth-card z-auth-card">
    <Link to="/" className="z-auth-logo"><img src={logo} alt="Zewelra"/></Link><span className="z-auth-kicker">JOIN THE ZEWELRA FAMILY</span><h1 className="auth-title">Create your account</h1><p className="auth-sub">Save favourites, checkout faster and follow every special order.</p>
    <GoogleSignInButton onCredential={google} disabled={loading}/><div className="z-auth-divider"><span>or register with email</span></div>
    <form onSubmit={submit}>{fields.map(([key,label,type,ph,Icon])=><div className="form-group" key={key}><label>{label}{key!=='phone'?' *':''}</label><div className="z-input-icon"><Icon size={17}/><input className="form-input" type={type} minLength={key==='password'?6:undefined} required={key!=='phone'} value={form[key]} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))} placeholder={ph}/></div></div>)}
      <button className="btn btn-gold z-auth-submit" disabled={loading}>{loading?'Creating Account...':'Create Account'}</button></form>
    <p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p><p className="z-auth-legal">We use your details only to manage your Zewelra account and orders.</p>
  </div></div>;
}
