import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LuShieldCheck, LuArrowLeft } from 'react-icons/lu';
import AuthContext from '../context/AuthContext';
import { Login_Api } from '../utils/constant';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const response = await fetch(Login_Api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to sign in.');
      if (!data.isAdmin) {
        localStorage.removeItem('isAdmin');
        throw new Error('This account does not have administrator access.');
      }
      const token = response.headers.get('authorization') || data.token;
      if (!token) throw new Error('No authentication token was returned.');
      localStorage.setItem('isAdmin', 'true');
      login(token, data._id);
      toast.success('Signed in to TripTix Admin.');
      navigate('/admin', { replace: true });
    } catch (error) {
      setMessage(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100'>
      <Card className='w-full max-w-md border-slate-800 bg-slate-900/90 shadow-2xl'>
        <CardHeader className='space-y-3 pb-4'>
          <div className='flex items-center justify-between'>
            <Badge variant='default' className='uppercase tracking-wider'>
              <LuShieldCheck className='h-3.5 w-3.5' />
              Admin Portal
            </Badge>
            <span className='text-xs font-bold uppercase tracking-[0.2em] text-emerald-400'>TripTix</span>
          </div>
          <CardTitle className='text-3xl font-bold text-white'>Admin sign in</CardTitle>
          <p className='text-sm text-slate-400'>
            Use an administrator account to manage routes, buses, seat layouts, and trips.
          </p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className='space-y-4'>
            {message && (
              <div className='rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300'>
                {message}
              </div>
            )}

            <div className='space-y-1.5'>
              <label className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
                Email
              </label>
              <Input
                required
                type='email'
                placeholder='admin@triptix.com'
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className='space-y-1.5'>
              <label className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
                Password
              </label>
              <Input
                required
                type='password'
                placeholder='••••••••'
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <div className='pt-2 space-y-2.5'>
              <Button disabled={loading} type='submit' className='w-full'>
                {loading ? 'Signing in…' : 'Sign in as admin'}
              </Button>
              <Button
                type='button'
                variant='ghost'
                onClick={() => navigate('/')}
                className='w-full text-slate-400 hover:text-white'
              >
                <LuArrowLeft className='h-4 w-4' />
                Back to customer site
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
