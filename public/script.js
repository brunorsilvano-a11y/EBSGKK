const menuButton=document.querySelector('.menu-btn');const mobileLinks=document.querySelector('.mobile-links');if(menuButton&&mobileLinks){menuButton.addEventListener('click',()=>{const open=mobileLinks.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));});}
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
async function loadAccount(){const el=document.querySelector('[data-account]');if(!el)return;try{const r=await fetch('/api/me');const data=await r.json();el.textContent=data.connected?`Conectado: ${data.user.name}`:'Nenhuma conta conectada';}catch{el.textContent='Não foi possível consultar a conexão agora.';}}
loadAccount();
