'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Zap } from 'lucide-react';

// ඔබේ වෙබ් අඩවියේ නම මෙතනින් වෙනස් කරගන්න
const SITE_NAME = "LankaTopup";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') || 'login';

  const [mode, setMode] = useState(initialMode); // 'login', 'register', 'reseller'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (searchParams.get('mode')) setMode(searchParams.get('mode'));
  }, [searchParams]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (mode === 'login') {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage('Error: ' + error.message);
      } else {
        // Admin කෙනෙක් නම් Admin Panel එකට යවන්න
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
        if (profile?.role === 'admin') {
          router.push('/admin');
        } else {
          router.push('/dashboard');
        }
      }
    } else {
      // Customer හෝ Reseller ලෙස Register වීම
      const roleToSet = mode === 'reseller' ? 'reseller' : 'customer';
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: roleToSet,
          },
        },
      });

      if (error) {
        setMessage('Error: ' + error.message);
      } else {
        setMessage(
          roleToSet === 'reseller'
            ? 'Reseller ගිණුම සාදන ලදී! Admin අනුමත කළ පසු ඔබට Reseller වාසි ලැබේ. දැන් Login වන්න.'
            : 'ගිණුම සාර්ථකව සාදන ලදී! දැන් Login වන්න.'
        );
        setMode('login');
      }
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-100">
      <div className="bg-white w-full max-w-md p-8 rounded-2xl shadow-lg border">
        <div className="flex items-center justify-center gap-2 text-blue-600 font-bold text-2xl mb-6">
          <Zap className="w-7 h-7 fill-blue-600" />
          <span>{SITE_NAME}</span>
        </div>

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl mb-6 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-lg ${mode === 'login' ? 'bg-white shadow text-blue-600' : 'text-slate-600'}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2 rounded-lg ${mode === 'register' ? 'bg-white shadow text-blue-600' : 'text-slate-600'}`}
          >
            Customer Reg
          </button>
          <button
            type="button"
            onClick={() => setMode('reseller')}
            className={`py-2 rounded-lg ${mode === 'reseller' ? 'bg-white shadow text-blue-600' : 'text-slate-600'}`}
          >
            Reseller Apply
          </button>
        </div>

        {message && (
          <div className="mb-4 p-3 rounded-lg bg-blue-50 text-blue-700 text-sm border border-blue-200">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'login' && (
            <div>
              <label className="block text-sm font-medium mb-1">සම්පූර්ණ නම (Full Name)</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Kasun Perera"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Gmail / Email ලිපිනය</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="example@gmail.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">මුරපදය (Password)</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition"
          >
            {loading
              ? 'රැඳී සිටින්න...'
              : mode === 'login'
              ? 'Login වන්න'
              : mode === 'reseller'
              ? 'Reseller ලෙස ලියාපදිංචි වන්න'
              : 'Customer ලෙස ලියාපදිංචි වන්න'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <AuthForm />
    </Suspense>
  );
}
