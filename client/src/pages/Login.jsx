import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';

export default function Login() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: params.get('role') === 'owner' ? 'owner' : 'renter' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const nav = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = await api('/auth/' + mode, { method: 'POST', body: f });
      login(data);
      nav(data.user.role === 'renter' ? '/' : '/app');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 420 }}>
      <form className="card grid" style={{ gap: 12, marginTop: 30 }} onSubmit={submit}>
        <h2>{mode === 'login' ? 'Log in' : 'Create account'}</h2>
        {mode === 'register' && (
          <>
            <input required placeholder="Full name" value={f.name} onChange={set('name')} />
            <input placeholder="Mobile number" value={f.phone} onChange={set('phone')} />
            <select value={f.role} onChange={set('role')}>
              <option value="renter">I am looking for a property</option>
              <option value="owner">I am a property owner</option>
            </select>
          </>
        )}
        <input required type="email" placeholder="Email" value={f.email} onChange={set('email')} />
        <input required type="password" placeholder="Password" value={f.password} onChange={set('password')} />
        {error && <div className="error">{error}</div>}
        <button className="btn">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" className="btn ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
        </button>
        <p className="small muted">Staff and partner accounts are created by your company admin.</p>
      </form>
    </div>
  );
}
