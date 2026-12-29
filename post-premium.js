/* Accessible visual category picker for the public post wizard. */
(function(){
 const init=()=>{
  const select=document.querySelector("#category");
  const host=document.querySelector("#postCategoryTiles");
  if(!select||!host||host.dataset.ready==="1")return;
  const icons={"املاک":"🏛️","خودرو و موتور":"🚘","استخدام":"💼","خانه و زندگی":"🪴","موبایل و دیجیتال":"📱","خدمات":"🧰","کشاورزی":"🌾","خرید و فروش":"🛍️","سایر":"✦"};
  const draw=()=>{
   host.innerHTML=Array.from(select.options).filter(o=>o.value||o.textContent).map(o=>{
    const value=o.value||o.textContent.trim();
    return '<button type="button" class="post-category-tile" data-post-category="'+value.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'" aria-pressed="'+(select.value===value?'true':'false')+'"><span class="tile-icon" aria-hidden="true">'+(icons[value]||"✦")+'</span><span>'+value+'</span></button>';
   }).join("");
  };
  host.dataset.ready="1";
  select.classList.add("post-category-native");
  draw();
  host.addEventListener("click",e=>{
   const button=e.target.closest("[data-post-category]");
   if(!button)return;
   select.value=button.dataset.postCategory;
   select.dispatchEvent(new Event("change",{bubbles:true}));
   draw();
  });
  select.addEventListener("change",draw);
  const form=document.querySelector("#form");
  if(form)form.addEventListener("reset",()=>setTimeout(draw,0));
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
