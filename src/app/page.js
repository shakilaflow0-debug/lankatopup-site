'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Smartphone, Zap, Award, ShieldCheck, ArrowRight } from 'lucide-react';

// ඔබේ වෙබ් අඩවියේ නම මෙතනින් පහසුවෙන් වෙනස් කරගන්න පුළුවන්
const SITE_NAME = "LankaTopup";

export default function HomePage() {
  const [services, setServices] = useState([]);

  useEffect(() => {
    fetchServices();
  }, []);

  async function fetchServices() {
    const { data } = await supabase.from('services').select('*').eq('is_active', true);
    if (data) setServices(data);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-blue-600">
            <Zap className="w-6 h-6 fill-blue-600" />
            <span>{SITE_NAME}</span>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-blue-600">
              Login
            </Link>
            <Link href="/login?mode=register" className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Register Now
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white py-16 px-4">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">
              ඕනෑම ජාලයකට රීලෝඩ් සහ බිල්පත් ගෙවීම් එකම තැනකින්!
            </h1>
            <p className="text-blue-100 text-lg max-w-2xl mx-auto">
              Dialog, Mobitel, Hutch, Airtel රීලෝඩ්, විදුලි හා ජල බිල්පත් ගෙවන්න. සෑම ගනුදෙනුවකටම Points සහ විශේෂ වට්ටම් දිනාගන්න.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <Link href="/login?mode=register" className="px-6 py-3 bg-white text-blue-600 font-bold rounded-xl shadow-lg hover:bg-blue-50 flex items-center gap-2">
                Customer ලෙස එක්වන්න <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/login?mode=reseller" className="px-6 py-3 bg-blue-500/30 border border-white/40 text-white font-bold rounded-xl hover:bg-blue-500/40">
                Reseller කෙනෙකු වන්න (වැඩි ලාභ)
              </Link>
            </div>
          </div>
        </section>

        {/* Available Services Preview (Login වීමට පෙර පෙන්වන සේවාවන්) */}
        <section className="max-w-6xl mx-auto py-12 px-4">
          <h2 className="text-2xl font-bold text-center mb-8">අපගේ සේවාවන් (Services & Discounts)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {services.map((srv) => (
              <div key={srv.id} className="bg-white p-6 rounded-2xl border shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full uppercase">
                    {srv.category}
                  </span>
                  <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
                    Up to {srv.reseller_discount_percent}% Off
                  </span>
                </div>
                <h3 className="font-bold text-lg">{srv.name}</h3>
                <p className="text-sm text-slate-500 mt-1">Provider: {srv.provider}</p>
                <Link href="/login" className="mt-4 block text-center w-full py-2 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-lg text-sm font-semibold transition">
                  සේවාව ලබාගන්න (Login)
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="bg-white py-12 px-4 border-t">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="p-4">
              <Smartphone className="w-10 h-10 text-blue-600 mx-auto mb-3" />
              <h3 className="font-bold text-lg">All Networks & Bills</h3>
              <p className="text-sm text-slate-600 mt-2">සියලුම දුරකථන ජාල සහ විදුලි/ජල බිල්පත් ක්ෂණිකව ගෙවීමේ හැකියාව.</p>
            </div>
            <div className="p-4">
              <Award className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="font-bold text-lg">Points, Games & Leaderboard</h3>
              <p className="text-sm text-slate-600 mt-2">Spin Wheel සහ Tasks මගින් Points එකතු කර Discount Codes දිනාගන්න.</p>
            </div>
            <div className="p-4">
              <ShieldCheck className="w-10 h-10 text-green-600 mx-auto mb-3" />
              <h3 className="font-bold text-lg">Reseller System</h3>
              <p className="text-sm text-slate-600 mt-2">ඔබේම ව්‍යාපාරයක් ලෙස Reseller ගිණුමක් හරහා වැඩි කොමිස් මුදලක් උපයන්න.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
