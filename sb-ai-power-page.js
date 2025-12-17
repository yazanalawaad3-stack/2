// sb-ai-power-page.js
;(function(window, document){
  "use strict";
  function findRunButton(){
    const btns = Array.from(document.querySelectorAll("button"));
    return btns.find(b => (b.textContent||"").trim().toLowerCase() === "run record") || btns[0] || null;
  }
  function openModal(id){
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = "block";
  }
  function closeModal(id){
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = "none";
  }

  function renderCountdown(msLeft){
    const modal = document.getElementById("runModalCountdown");
    if (!modal) return;
    openModal("runModalCountdown");
    const span = modal.querySelector(".countdown-time") || modal.querySelector("span") || null;
    if (!span) return;
    function tick(){
      const s = Math.max(0, Math.floor(msLeft/1000));
      const h = Math.floor(s/3600);
      const m = Math.floor((s%3600)/60);
      const ss = s%60;
      span.textContent = String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+":"+String(ss).padStart(2,"0");
      if (msLeft <= 0) return;
      msLeft -= 1000;
      setTimeout(tick, 1000);
    }
    tick();
  }

  async function onRun(){
    const userId = window.SB.requireAuth("login.html");
    if (!userId) return;

    try{
      openModal("runModal");
      const row = await window.SB.performIpower(userId);
      // If your modal has a place to show earning/new balance, fill it if possible
      const modal = document.getElementById("runModal");
      if (modal) {
        const earning = row?.earning_amount ?? row?.earningAmount;
        const bal = row?.new_balance ?? row?.newBalance;
        const earningEl = modal.querySelector(".earning-amount");
        const balEl = modal.querySelector(".new-balance");
        if (earningEl && earning != null) earningEl.textContent = window.SB.formatUSDT(earning);
        if (balEl && bal != null) balEl.textContent = window.SB.formatUSDT(bal);
      }
    }catch(err){
      console.error(err);
      // Compute wait time from last action
      try{
        const last = await window.SB.getLastIpowerAction(userId);
        if (last) {
          const next = new Date(last.getTime() + 24*60*60*1000);
          const msLeft = next.getTime() - Date.now();
          if (msLeft > 0) renderCountdown(msLeft);
        }
      }catch(e){}
    }
  }

  document.addEventListener("DOMContentLoaded", function(){
    const btn = findRunButton();
    if (btn) btn.addEventListener("click", onRun);

    // Close modals when clicking elements with data-close, or overlay click
    ["runModal","runModalCountdown"].forEach(id=>{
      const el=document.getElementById(id);
      if(!el) return;
      el.addEventListener("click", function(ev){
        if(ev.target===el) closeModal(id);
      });
      const c = el.querySelector(".close") || el.querySelector("[data-close]") || null;
      if(c) c.addEventListener("click", ()=>closeModal(id));
    });
  });
})(window, document);
