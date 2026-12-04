'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  Wallet, Award, RefreshCw, Bell, Zap, Smartphone, FileText,
  Trophy, Gamepad2, User, History, HelpCircle, BarChart3, Settings, LogOut, CheckCircle2
} from 'lucide-react';

// ඔබේ වෙබ් අඩවියේ නම මෙතනින් වෙනස් කරගන්න
const SITE_NAME = "LankaTopup";

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [services, setServices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [fundRequests, setFundRequests] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState('services'); // 'services', 'wallet', 'points', 'reports', 'profile'
  const [reportSubTab, setReportSubTab] = useState('transactions');
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);

  // Reload / Bill Form States
  const [selectedService, setSelectedService] = useState(null);
  const [phone1, setPhone1] = useState('');
  const [phone2Reseller, setPhone2Reseller] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [amount, setAmount] = useState('');

  // Wallet Add Fund States
  const [fundMethod, setFundMethod] = useState('bank_slip');
  const [fundAmount, setFundAmount] = useState('');
  const [fundRef, setFundRef] = useState('');
  const [redeemCodeInput, setRedeemCodeInput] = useState('');

  // Spin Wheel State
  const [spinning, setSpinning] = useState(false);

  // Ticket & Profile States
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBusiness, setEditBusiness] = useState('');

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    // 1. Profile දත්ත ලබාගැනීම
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    if (prof) {
      setProfile(prof);
      setEditName(prof.full_name || '');
      setEditPhone(prof.phone || '');
      setEditBusiness(prof.business_name || '');
    }

    // 2. සේවාවන් ලබාගැනීම
    const { data: srvs } = await supabase.from('services').select('*').eq('is_active', true);
    if (srvs) {
      setServices(srvs);
      if (srvs.length > 0 && !selectedService) setSelectedService(srvs[0]);
    }

    // 3. Orders ඉතිහාසය
    const { data: ords } = await supabase.from('orders').select('*, services(name, provider)').eq('user_id', user.id).order('created_at', { ascending: false });
    if (ords) setOrders(ords);

    // 4. Add Fund ඉතිහාසය
    const { data: funds } = await supabase.from('fund_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (funds) setFundRequests(funds);

    // 5. Tickets ඉතිහාසය
    const { data: tcks } = await supabase.from('tickets').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (tcks) setTickets(tcks);

    // 6. Leaderboard (වැඩිම Points හිමි 10 දෙනා)
    const { data: lb } = await supabase.from('profiles').select('full_name, points_balance, role').order('points_balance', { ascending: false }).limit(10);
    if (lb) setLeaderboard(lb);

    // Notifications සෑදීම
    const recentNotifs = (ords || []).slice(0, 3).map(o => `Order #${o.id} (${o.services?.name}): ${o.status.toUpperCase()}`);
    setNotifications(recentNotifs.length > 0 ? recentNotifs : ['සාදරයෙන් පිළිගනිමු! නව දීමනා සඳහා Points එකතු කරන්න.']);

    setLoading(false);
  }

  // Reseller අනුමත වී ඇත්දැයි පරීක්ෂා කිරීම
  const isApprovedReseller = profile?.role === 'reseller' && profile?.is_reseller_approved;

  // වට්ටම් (Discount) ගණනය කිරීම
  function calculatePayable() {
    const numAmount = parseFloat(amount) || 0;
    if (!selectedService || numAmount <= 0) return 0;
    const discPercent = isApprovedReseller
      ? selectedService.reseller_discount_percent
      : selectedService.customer_discount_percent;
    return numAmount - (numAmount * discPercent) / 100;
  }

  // Reload / Bill Order එකක් යැවීම
  async function handleOrderSubmit(e) {
    e.preventDefault();
    const payable = calculatePayable();
    if (payable <= 0) return alert('කරුණාකර නිවැරදි මුදලක් ඇතුළත් කරන්න.');
    if (profile.wallet_balance < payable) return alert('ඔබේ Wallet Balance එක ප්‍රමාණවත් නැත! කරුණාකර මුදල් එකතු කරන්න.');

    // 1. Wallet එකෙන් මුදල් අඩු කිරීම
    const newBalance = profile.wallet_balance - payable;
    const earnedPoints = Math.floor(payable / 50); // සෑම රු. 50කටම 1 Point ලැබේ

    await supabase.from('profiles').update({
      wallet_balance: newBalance,
      points_balance: profile.points_balance + earnedPoints
    }).eq('id', profile.id);

    // 2. Order එක ඇතුළත් කිරීම
    const { error } = await supabase.from('orders').insert({
      user_id: profile.id,
      service_id: selectedService.id,
      account_or_phone_1: phone1,
      phone_2_reseller: isApprovedReseller ? phone2Reseller : null,
      account_holder_name: selectedService.category === 'bill' ? accountHolderName : null,
      amount: parseFloat(amount),
      payable_amount: payable,
      status: 'pending'
    });

    if (!error) {
      alert(`ඇණවුම සාර්ථකයි! ඔබට Points ${earnedPoints}ක් හිමිවිය.`);
      setPhone1('');
      setPhone2Reseller('');
      setAccountHolderName('');
      setAmount('');
      loadAllData();
    }
  }

  // එක් වරක් පමණක් පාවිච්චි කළ හැකි Redeem Code (One-Time Use)
  async function handleRedeemCode(e) {
    e.preventDefault();
    const codeClean = redeemCodeInput.trim();
    if (!codeClean) return;

    // Code එක පරීක්ෂා කිරීම
    const { data: codeData, error } = await supabase
      .from('redeem_codes')
      .select('*')
      .eq('code', codeClean)
      .single();

    if (error || !codeData) {
      return alert('❌ වැරදි Redeem Code එකකි!');
    }
    if (codeData.is_used) {
      return alert('⚠️ මෙම Redeem Code එක දැනටමත් පාවිච්චි කර ඇත! (එක් වරක් පමණක් භාවිතා කළ හැක)');
    }

    // Code එක පාවිච්චි කළ බවට සලකුණු කිරීම (is_used = true)
    const { error: updateErr } = await supabase
      .from('redeem_codes')
      .update({ is_used: true, used_by: profile.id, used_at: new Date().toISOString() })
      .eq('id', codeData.id)
      .eq('is_used', false);

    if (!updateErr) {
      // Wallet එකට මුදල් එකතු කිරීම
      await supabase.from('profiles').update({
        wallet_balance: Number(profile.wallet_balance) + Number(codeData.amount)
      }).eq('id', profile.id);

      alert(`🎉 සුබ පැතුම්! රු. ${codeData.amount} ක් ඔබේ Wallet එකට එකතු විය.`);
      setRedeemCodeInput('');
      loadAllData();
    }
  }

  // Bank Slip / eZ Cash / mCash ඉල්ලීමක් යැවීම
  async function handleAddFundRequest(e) {
    e.preventDefault();
    const { error } = await supabase.from('fund_requests').insert({
      user_id: profile.id,
      method: fundMethod,
      amount: parseFloat(fundAmount),
      reference_or_slip_url: fundRef,
      status: 'pending'
    });
    if (!error) {
      alert('ඔබේ ගෙවීම් විස්තර Admin වෙත යොමු කරන ලදී. පරීක්ෂා කර Wallet එකට එකතු කරනු ඇත.');
      setFundAmount('');
      setFundRef('');
      loadAllData();
    }
  }

  // Spin Wheel Game (Points දිනාගැනීමට)
  async function handleSpinWheel() {
    if (spinning) return;
    setSpinning(true);
    const prizes =;
    const wonPoints = prizes[Math.floor(Math.random() * prizes.length)];

    setTimeout(async () => {
      await supabase.from('profiles').update({
        points_balance: profile.points_balance + wonPoints
      }).eq('id', profile.id);

      await supabase.from('point_logs').insert({
        user_id: profile.id,
        points: wonPoints,
        reason: 'Spin Wheel Game Win'
      });

      alert(`🎡 ඔබ Spin Wheel එකෙන් Points ${wonPoints}ක් දිනාගත්තා!`);
      setSpinning(false);
      loadAllData();
    }, 1500);
  }

  // Points වලින් Wallet Cash ලබාගැනීම (100 Points = Rs. 10)
  async function convertPointsToCash() {
    if (profile.points_balance < 100) {
      return alert('මාරු කිරීමට අවම වශයෙන් Points 100ක් තිබිය යුතුය (100 Points = රු. 10).');
    }
    const cashEarned = Math.floor(profile.points_balance / 10);
    await supabase.from('profiles').update({
      points_balance: 0,
      wallet_balance: Number(profile.wallet_balance) + cashEarned
    }).eq('id', profile.id);

    alert(`✅ Points සියල්ල රු. ${cashEarned}ක් ලෙස ඔබේ Wallet එකට එකතු විය!`);
    loadAllData();
  }

  // Profile Update කිරීම
  async function handleProfileUpdate(e) {
    e.preventDefault();
    await supabase.from('profiles').update({
      full_name: editName,
      phone: editPhone,
      business_name: editBusiness
    }).eq('id', profile.id);
    alert('Profile විස්තර යාවත්කාලීන විය!');
    loadAllData();
  }

  // Support Ticket යැවීම
  async function handleCreateTicket(e) {
    e.preventDefault();
    await supabase.from('tickets').insert({
      user_id: profile.id,
      subject: ticketSubject,
      message: ticketMessage
    });
    alert('ඔබේ පණිවිඩය (Ticket) යොමු කරන ලදී.');
    setTicketSubject('');
    setTicketMessage('');
    loadAllData();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold">Loading Dashboard...</div>;

  // Sales Insight ගණනය කිරීම
  const totalSpent = orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + Number(o.payable_amount), 0);
