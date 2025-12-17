// sb-invite-page.js
;(function(window, document){
  "use strict";
  async function init(){
    const userId = window.SB.requireAuth("login.html");
    if (!userId) return;
    const toastEl = document.getElementById("invite-toast");

    try{
      const u = await window.SB.fetchUserById(userId);
      const code = u?.invite_code || "";
      const link = window.location.origin + "/signup.html?code=" + encodeURIComponent(code);

      const codeEl = document.getElementById("inviteCode");
      const linkEl = document.getElementById("inviteLink");

      if (codeEl) codeEl.textContent = code;
      if (linkEl) linkEl.value = link;

      // Prefill signup code if present in URL
      const params = new URLSearchParams(window.location.search);
      const pre = params.get("code");
      if (pre && document.getElementById("invitation-code-input")) {
        document.getElementById("invitation-code-input").value = pre;
      }

      // Copy button: try to find any button near the link field
      const btn = document.querySelector("button") || document.querySelector(".copy-btn");
      if (btn) {
        btn.addEventListener("click", async function(){
          try{
            await navigator.clipboard.writeText(link);
            window.SB.toast(toastEl, "Copied");
          }catch(e){
            window.SB.toast(toastEl, "Copy failed");
          }
        });
      }
    }catch(err){
      console.error(err);
      window.SB.toast(toastEl, "Failed to load invite");
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})(window, document);
