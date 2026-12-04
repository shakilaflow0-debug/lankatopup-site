'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  Shield, Users, UserCheck, ShoppingBag, Wallet, Ticket,
  PlusCircle, RefreshCw, LogOut, Check, X, Settings
} from 'lucide-react';

// ඔබේ වෙබ් අඩවියේ නම මෙතනින් වෙනස් කරගන්න
const SITE_NAME = "LankaTopup Admin";

export default function AdminPanel() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'funds', 'resellers', 'customers', 'redeem', 'services', 'tickets'
  const [loading, setLoading] = useState(true);

  // Data States
  const [orders, setOrders] = useState([]);
  const [funds, setFunds] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [redeemCodes, setRedeemCodes] = useState([]);
  const [services, setServices] = useState([]);
  const [tickets, setTickets] = useState([]);

  // New Redeem Code Form
  const [newCode, setNewCode] = useState('');
  const [newCodeAmount, setNewCodeAmount] = useState('');

  // New Service Form
  const [srvCategory, setSrvCategory] = useState('reload');
  const [srvProvider, setSrvProvider] = useState('');
  const [srvName, setSrvName] = useState('');
  const [srvCustDisc, setSrvCustDisc] = useState('1');
  const [srvResellerDisc, setSrvResellerDisc] = useState('4');

  // Ticket Reply State
  const [replyText, setReplyText] = useState({});

  useEffect(() => {
    checkAdminAndLoad();
  }, []);

  async function checkAdminAndLoad() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const { data: prof } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (prof?.role !== 'admin') {
      alert('ඔබට Admin අවසර නොමැත!');
      return router.push('/dashboard');
    }

    // සියලුම දත්ත Load කිරීම
    const [ordsRes, fundsRes, profsRes, codesRes, srvsRes, tcksRes] = await Promise.all([
      supabase.from('orders').select('*, profiles(full_name, email, role), services(name)').order('created_at', { ascending: false }),
      supabase.from('fund_requests').select('*, profiles(full_name, email)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('redeem_codes').select('*, profiles(full_name)').order('created_at', { ascending: false }),
      supabase.from('services').select('*').order('id', { ascending: true }),
      supabase.from('tickets').select('*, profiles(full_name, email)').order('created_at', { ascending: false })
    ]);

    if (ordsRes.data) setOrders(ordsRes.data);
    if (fundsRes.data) setFunds(fundsRes.data);
    if (profsRes.data) setProfiles(profsRes.data);
    if (codesRes.data) setRedeemCodes(codesRes.data);
    if (srvsRes.data) setServices(srvsRes.data);
    if (tcksRes.data) setTickets(tcksRes.data);

    setLoading(false);
  }

  // 1. Order එකක් Complete හෝ Reject කිරීම
  async function handleOrderStatus(order, newStatus) {
    await supabase.from('orders').update({ status: newStatus }).eq('id', order.id);
    // Reject කළහොත් මුදල් නැවත Wallet එකට දැමීම
    if (newStatus === 'rejected') {
      const userProf = profiles.find(p => p.id === order.user_id);
      if (userProf) {
        await supabase.from('profiles').update({
          wallet_balance: Number(userProf.wallet_balance) + Number(order.payable_amount)
        }).eq('id', order.user_id);
      }
    }
    alert(`Order #${order.id} marked as ${newStatus}!`);
    checkAdminAndLoad();
  }

  // 2. Fund Request (Slip / eZ Cash) Approve කිරීම
  async function handleFundAction(fund, action) {
    await supabase.from('fund_requests').update({ status: action }).eq('id', fund.id);
    if (action === 'approved') {
      const userProf = profiles.find(p => p.id === fund.user_id);
      if (userProf) {
        await supabase.from('profiles').update({
          wallet_balance: Number(userProf.wallet_balance) + Number(fund.amount)
        }).eq('id', fund.user_id);
      }
    }
    alert(`Fund Request ${action}!`);
    checkAdminAndLoad();
  }

  // 3. Reseller කෙනෙකු Approve / Unapprove කිරීම
  async function toggleResellerApproval(userId, currentStatus) {
    await supabase.from('profiles').update({ is_reseller_approved: !currentStatus }).eq('id', userId);
    alert('Reseller තත්ත්වය යාවත්කාලීන විය!');
    checkAdminAndLoad();
  }

  // 4. පරිශීලකයෙකුගේ Wallet Balance වෙනස් කිරීම
  async function manualBalanceUpdate(user) {
    const newBal = prompt(`${user.full_name} ගේ නව Wallet Balance එක ඇතුළත් කරන්න:`, user.wallet_balance);
    if (newBal !== null && !isNaN(newBal)) {
      await supabase.from('profiles').update({ wallet_balance: parseFloat(newBal) }).eq('id', user.id);
      checkAdminAndLoad();
    }
  }

  // 5. One-Time Redeem Code එකක් සෑදීම
  async function handleCreateRedeemCode(e) {
    e.preventDefault();
    const { error } = await supabase.from('redeem_codes').insert({
      code: newCode.trim().toUpperCase(),
      amount: parseFloat(newCodeAmount),
      is_used: false
    });
    if (error) {
      alert('Error: මෙම Code එක දැනටමත් පවතී!');
    } else {
      alert('නව One-Time Redeem Code එක සාදන ලදී!');
      setNewCode('');
      setNewCodeAmount('');
      checkAdminAndLoad();
    }
  }

  // 6. අලුත් සේවාවක් (Service) එකතු කිරීම
  async function handleAddService(e) {
    e.preventDefault();
    await supabase.from('services').insert({
      category: srvCategory,
      provider: srvProvider,
      name: srvName,
      customer_discount_percent: parseFloat(srvCustDisc),
      reseller_discount_percent: parseFloat(srvResellerDisc),
      is_active: true
    });
    alert('නව සේවාව වෙබ් අඩවියට එකතු විය!');
    setSrvProvider('');
    setSrvName('');
    checkAdminAndLoad();
  }

  // සේවාවක් Active/Inactive කිරීම
  async function toggleServiceStatus(srv) {
    await supabase.from('services').update({ is_active: !srv.is_active }).eq('id', srv.id);
    checkAdminAndLoad();
  }

  // 7. Support Ticket එකකට පිළිතුරු දීම
  async function handleTicketReply(ticketId) {
    const reply = replyText[ticketId];
    if (!reply) return;
    await supabase.from('tickets').update({ admin_reply: reply, status: 'closed' }).eq('id', ticketId);
    alert('පිළිතුර යවන ලදී!');
    checkAdminAndLoad();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold">Loading Admin Panel...</div>;

  const customersList = profiles.filter(p => p.role === 'customer');
  const resellersList = profiles.filter(p => p.role === 'reseller');

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Admin Top Navbar */}
      <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-amber-400">
            <Shield className="w-6 h-6" />
            <span>{SITE_NAME}</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={checkAdminAndLoad} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg">
              <RefreshCw className="w-5 h-5" />
            </button>
            <button onClick={handleLogout} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-bold flex items-center gap-1">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 pt-6">
        {/* Quick Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-xs text-slate-500 font-bold">Pending Orders</div>
            <div className="text-2xl font-extrabold text-amber-600">{orders.filter(o => o.status === 'pending').length}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-xs text-slate-500 font-bold">Pending Slips/Funds</div>
            <div className="text-2xl font-extrabold text-blue-600">{funds.filter(f => f.status === 'pending').length}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-xs text-slate-500 font-bold">Total Customers</div>
            <div className="text-2xl font-extrabold text-slate-800">{customersList.length}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-xs text-slate-500 font-bold">Total Resellers</div>
            <div className="text-2xl font-extrabold text-green-600">{resellersList.length}</div>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border shadow-sm mb-6">
          <button onClick={() => setActiveTab('orders')} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeTab === 'orders' ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>
            <ShoppingBag className="w-4 h-4" /> Orders ({orders.filter(o => o.status === 'pending').length})
          </button>
          <button onClick={() => setActiveTab('funds')} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${activeTab === 'funds' ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>
            <Wallet className="w-4 h-4" /> Slip / Fund Approvals ({funds.filter(f => f.status === 'pending').length})
          </button>
