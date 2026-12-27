(()=>{"use strict";
 const field=document.getElementById("password");
 const toggle=document.getElementById("togglePassword");
 const form=document.getElementById("loginForm");
 if(toggle&&field){
  toggle.addEventListener("click",()=>{
   const reveal=field.type==="password";
   field.type=reveal?"text":"password";
   toggle.textContent=reveal?"مخفی‌کردن":"نمایش";
   toggle.setAttribute("aria-label",reveal?"مخفی‌کردن گذرواژه":"نمایش گذرواژه");
   toggle.setAttribute("aria-pressed",String(reveal));
   field.focus({preventScroll:true});
  });
 }
 if(form){
  const email=document.getElementById("email");
  email?.addEventListener("input",()=>email.value=email.value.replace(/\s/g,""));
  form.addEventListener("submit",()=>{
   const error=document.getElementById("loginError");
   if(error){error.textContent="";error.classList.add("hidden");}
  });
 }
})();