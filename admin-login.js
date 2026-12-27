(()=>{"use strict";
 const form=document.getElementById("loginForm");
 const email=document.getElementById("email");
 if(email) email.addEventListener("input",()=>email.value=email.value.replace(/\s/g,""));
 if(form) form.addEventListener("submit",()=>{
  const error=document.getElementById("loginError");
  if(error){error.textContent="";error.classList.add("hidden");}
 });
})();