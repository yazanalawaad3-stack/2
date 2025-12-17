// sb-assets-page.js
;(function (window, document) {
  "use strict";
  function setTextByClass(cls, txt){
    const el = document.querySelector("." + cls);
    if (el) el.textContent = txt;
  }

  async function refresh(){
    const userId = window.SB.requireAuth("login.html");
    if (!userId) return;

    try{
      const [bal, inc] = await Promise.all([
        window.SB.getBalance(userId),
        window.SB.getIncomes(userId),
      ]);

      setTextByClass("assets-usdt-balance", window.SB.formatUSDT(bal.usdt_balance));
      setTextByClass("assets-total-personal", window.SB.formatUSDT(inc.personal_total));
      setTextByClass("assets-total-team", window.SB.formatUSDT(inc.team_total));
      setTextByClass("assets-today-personal", window.SB.formatUSDT(inc.personal_today));
      setTextByClass("assets-today-team", window.SB.formatUSDT(inc.team_today));

      // Optional approx USD spot if your UI uses it
      const approx = document.querySelector(".assets-usd-approx");
      if (approx) approx.textContent = "$" + Number(bal.usdt_balance||0).toFixed(2);
    }catch(err){
      console.error(err);
    }
  }

  document.addEventListener("DOMContentLoaded", refresh);
})(window, document);
