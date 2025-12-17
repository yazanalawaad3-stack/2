// sb-core.js
;(function (window, document) {
  "use strict";

  function assertConfig() {
    if (!window.SB_CONFIG || !window.SB_CONFIG.url || !window.SB_CONFIG.anonKey) {
      throw new Error("SB_CONFIG missing. Load sb-config.js before sb-core.js");
    }
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error("supabase-js not loaded. Load CDN before sb-core.js");
    }
  }

  const LS_USER_ID = "sb_user_id_v1";
  const LS_PHONE = "sb_phone_v1";

  function client() {
    assertConfig();
    if (!window.__sbClient) {
      window.__sbClient = window.supabase.createClient(window.SB_CONFIG.url, window.SB_CONFIG.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    }
    return window.__sbClient;
  }

  function setUserId(id, phone) {
    if (id) localStorage.setItem(LS_USER_ID, id);
    if (phone) localStorage.setItem(LS_PHONE, phone);
  }

  function clearUser() {
    localStorage.removeItem(LS_USER_ID);
    localStorage.removeItem(LS_PHONE);
  }

  function getUserId() {
    return localStorage.getItem(LS_USER_ID);
  }

  function getPhone() {
    return localStorage.getItem(LS_PHONE);
  }

  function requireAuth(redirectTo) {
    const id = getUserId();
    if (!id) {
      window.location.href = redirectTo || "login.html";
      return null;
    }
    return id;
  }

  function formatUSDT(x) {
    const n = Number(x || 0);
    if (!isFinite(n)) return "0 USDT";
    const s = n.toFixed(2).replace(/\.00$/, "");
    return s + " USDT";
  }

  function toast(elOrId, msg, ms) {
    ms = ms || 2200;
    const el = typeof elOrId === "string" ? document.getElementById(elOrId) : elOrId;
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(el.__t);
    el.__t = setTimeout(() => { el.style.display = "none"; }, ms);
  }

  async function fetchUserByPhone(phone) {
    const sb = client();
    const { data, error } = await sb.from("users").select("id, phone, invite_code, created_at, public_id").eq("phone", phone).limit(1);
    if (error) throw error;
    return (data && data[0]) || null;
  }

  async function fetchUserById(id) {
    const sb = client();
    const { data, error } = await sb.from("users").select("id, phone, invite_code, created_at, public_id").eq("id", id).limit(1);
    if (error) throw error;
    return (data && data[0]) || null;
  }

  async function signupWithInvite(phone, inviteCode) {
    const sb = client();
    // Insert into public.users; triggers should create wallet/user_state and tree.
    const payload = { phone: phone, used_invite_code: inviteCode };
    const { data, error } = await sb.from("users").insert(payload).select("id, phone, invite_code").single();
    if (error) throw error;
    setUserId(data.id, data.phone);
    return data;
  }

  async function loginWithPhone(phone) {
    const row = await fetchUserByPhone(phone);
    if (!row) {
      const err = new Error("ACCOUNT_NOT_FOUND");
      err.code = "ACCOUNT_NOT_FOUND";
      throw err;
    }
    setUserId(row.id, row.phone);
    return row;
  }

  async function getBalance(userId) {
    const sb = client();
    const { data, error } = await sb.from("wallet_balances").select("usdt_balance, usdt_reserved, updated_at").eq("user_id", userId).limit(1);
    if (error) throw error;
    return (data && data[0]) || { usdt_balance: 0, usdt_reserved: 0 };
  }

  async function getIncomes(userId) {
    const sb = client();
    const since = new Date(Date.now() - 24*60*60*1000).toISOString();

    const [{ data: pTotal, error: e1 }, { data: pToday, error: e2 }, { data: tTotal, error: e3 }, { data: tToday, error: e4 }] =
      await Promise.all([
        sb.from("ipower_actions").select("earning_amount").eq("user_id", userId),
        sb.from("ipower_actions").select("earning_amount").eq("user_id", userId).gte("created_at", since),
        sb.from("referral_commissions").select("commission_amount").eq("earner_user_id", userId),
        sb.from("referral_commissions").select("commission_amount").eq("earner_user_id", userId).gte("created_at", since),
      ]);

    if (e1) throw e1; if (e2) throw e2; if (e3) throw e3; if (e4) throw e4;

    const sum = (arr, key) => (arr || []).reduce((a,r)=>a+Number(r[key]||0),0);

    return {
      personal_total: sum(pTotal, "earning_amount"),
      personal_today: sum(pToday, "earning_amount"),
      team_total: sum(tTotal, "commission_amount"),
      team_today: sum(tToday, "commission_amount"),
    };
  }

  async function performIpower(userId) {
    const sb = client();
    // Prefer RPC if installed.
    const { data, error } = await sb.rpc("perform_ipower_action", { p_user: userId });
    if (error) throw error;
    // data may be array (table return)
    const row = Array.isArray(data) ? data[0] : data;
    return row;
  }

  async function getLastIpowerAction(userId) {
    const sb = client();
    const { data, error } = await sb.from("ipower_actions").select("created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(1);
    if (error) throw error;
    return (data && data[0] && data[0].created_at) ? new Date(data[0].created_at) : null;
  }

  window.SB = {
    client,
    getUserId,
    getPhone,
    setUserId,
    clearUser,
    requireAuth,
    toast,
    formatUSDT,
    fetchUserById,
    fetchUserByPhone,
    signupWithInvite,
    loginWithPhone,
    getBalance,
    getIncomes,
    performIpower,
    getLastIpowerAction
  };
})(window, document);
