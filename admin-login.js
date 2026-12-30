(()=>{"use strict";
 const form=document.getElementById("loginForm");
 const email=document.getElementById("email");
 const password=document.getElementById("password");
 const toggle=document.getElementById("togglePassword");
 const capsHint=document.getElementById("loginCapsHint");
 const error=document.getElementById("loginError");

 function clearError(){
  if(!error)return;
  error.textContent="";
  error.classList.add("hidden");
 }
 if(email){
  email.addEventListener("input",()=>{
   const start=email.selectionStart;
   const before=email.value;
   email.value=before.replace(/\s/g,"");
   if(start!==null&&before!==email.value)email.setSelectionRange(Math.max(0,start-1),Math.max(0,start-1));
   clearError();
  });
 }
 if(password){
  password.addEventListener("input",clearError);
  const checkCaps=e=>{
   const active=e.getModifierState&&e.getModifierState("CapsLock");
   if(capsHint)capsHint.textContent=active?"⚠️ کلید Caps Lock روشن است. حروف بزرگ وارد می‌شوند.":"";
  };
  password.addEventListener("keydown",checkCaps);
  password.addEventListener("keyup",checkCaps);
  password.addEventListener("blur",()=>{if(capsHint)capsHint.textContent=""});
 }
 if(toggle&&password){
  toggle.addEventListener("click",()=>{
   const reveal=password.type==="password";
   password.type=reveal?"text":"password";
   toggle.textContent=reveal?"پنهان":"نمایش";
   toggle.setAttribute("aria-label",reveal?"پنهان کردن گذرواژه":"نمایش گذرواژه");
   toggle.setAttribute("aria-pressed",String(reveal));
   password.focus();
  });
 }
 if(form)form.addEventListener("submit",()=>{
  clearError();
  if(password&&password.type!=="password"){
   password.type="password";
   if(toggle){toggle.textContent="نمایش";toggle.setAttribute("aria-label","نمایش گذرواژه");toggle.setAttribute("aria-pressed","false")}
  }
 });
})();