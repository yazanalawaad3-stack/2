// sb-auth-page.js (login + signup)
;(function (window, document) {
  "use strict";
  function q(sel){ return document.querySelector(sel); }

  function normalizePhoneFromUI() {
    // Your UI has an area code search field; keep it simple:
    // we store the visible phone input value as-is.
    const phoneInput = document.getElementById("phone-input") || q('input[type="tel"][placeholder*="phone"]');
    const phone = phoneInput ? phoneInput.value.trim() : "";
    return phone;
  }

  async function onLogin(e){
    e.preventDefault();
    const phone = normalizePhoneFromUI();
    const toastEl = document.getElementById("form-toast");
    if (!phone) { window.SB.toast(toastEl, "Enter phone"); return; }
    try{
      await window.SB.loginWithPhone(phone);
      window.location.href = "my-assets.html";
    }catch(err){
      const msg = (err && err.code === "ACCOUNT_NOT_FOUND") ? "Account not found. Please sign up." : (err.message || "Login failed");
      window.SB.toast(toastEl, msg);
      console.error(err);
    }
  }

  async function onSignup(e){
    e.preventDefault();
    const phone = (document.getElementById("phone-input")||q('input[type="tel"][placeholder*="phone"]'))?.value.trim() || "";
    const invite = (document.getElementById("invitation-code-input")||q('input[placeholder*="invitation"]')||q('input[placeholder*="Invite"]'))?.value.trim() || "";
    const toastEl = document.getElementById("form-toast");
    if (!phone) { window.SB.toast(toastEl, "Enter phone"); return; }
    if (!invite) { window.SB.toast(toastEl, "Enter invitation code"); return; }

    try{
      await window.SB.signupWithInvite(phone, invite);
      window.location.href = "my-assets.html";
    }catch(err){
      // Common Supabase error message for our triggers: "Invalid invite code" / "Invite code is required"
      window.SB.toast(toastEl, err.message || "Signup failed");
      console.error(err);
    }
  }

  document.addEventListener("DOMContentLoaded", function(){
    const isLogin = /login\.html$/i.test(location.pathname) || document.title.toLowerCase().includes("log in");
    const isSignup = /signup\.html$/i.test(location.pathname) || document.title.toLowerCase().includes("sign up");
    const form = document.querySelector("form");
    if (!form) return;
    if (isLogin) form.addEventListener("submit", onLogin);
    if (isSignup) form.addEventListener("submit", onSignup);
  });
})(window, document);
