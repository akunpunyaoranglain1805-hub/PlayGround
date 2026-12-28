(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const canvas = $('scene'), ctx = canvas.getContext('2d');
  const money = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const state = {
    day:1, minute:240, cash:150000, dailyProfit:0, totalSales:0, totalCosts:0, bowlsSold:0,
    stock:0, stockCost:8000, recipeCost:8000, price:15000, location:'sawah', locationName:'Pinggir sawah',
    open:false, queue:0, reputation:1, upgrade:0, attended:[], missed:[], prayer:null, prayerEnd:0,
    lastArrival:0, lastTick:Date.now(), lastMinute:240, toastTimer:null, logs:[], weather:'cerah',
    sound:true, ambience:false, dailyBowls:0, rentCharged:false, review:'"Semoga laris, Pak!"', mood:0
  };
  const spots = {
    sawah:{name:'Pinggir sawah',desc:'Teduh dan nyaman · pengunjung sedikit', crowd:'Sepi',factor:.7,rent:0,icon:'🌾'},
    pasar:{name:'Dekat pasar desa',desc:'Ramai sejak pagi · sewa lapak Rp8 rb',crowd:'Ramai',factor:1.55,rent:8000,icon:'🧺'},
    sekolah:{name:'Gerbang sekolah',desc:'Pembeli berbondong saat jam pulang',crowd:'Sangat ramai',factor:2.1,rent:12000,icon:'🏫'}
  };
  const prayerTimes=[{name:'Subuh',at:270,icon:'🌙'},{name:'Dzuhur',at:720,icon:'☀️'},{name:'Ashar',at:930,icon:'🌤️'},{name:'Magrib',at:1080,icon:'🌇'}];
  const reviews=['"Kuahnya bikin kangen rumah!"','"Baksonya mantap, Pak Fil!"','"Besok saya mampir lagi."','"Murah, enak, bikin kenyang."','"Anaknya suka banget!"'];
  let raf=0, toastTimer=0, modalAction=null;

  function log(text){ state.logs.unshift({time:clockText(),text});state.logs=state.logs.slice(0,5);renderLog(); }
  function clockText(){const h=Math.floor(state.minute/60)%24,m=state.minute%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
  function showToast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
  function beep(freq=520){if(!state.sound)return;try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=freq;g.gain.setValueAtTime(.035,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.12);o.start();o.stop(a.currentTime+.13);o.onended=()=>a.close()}catch(_){}}
  function renderLog(){ $('logEntries').innerHTML=state.logs.map(x=>`<div class="log-entry"><time>${x.time}</time><span>${x.text}</span></div>`).join('')||'<span>Belum ada catatan. Mulai hari dengan belanja bahan.</span>'; $('logDate').textContent=clockText(); }
  function render(){
    const s=spots[state.location];
    $('cash').textContent=money(state.cash);$('profit').textContent=(state.dailyProfit<0?'−':'')+money(Math.abs(state.dailyProfit));
    $('reputation').textContent='Bintang '+state.reputation.toFixed(1);$('dayLabel').textContent=`HARI ${state.day} · ${['SENIN','SELASA','RABU','KAMIS','JUMAT','SABTU','MINGGU'][(state.day-1)%7]}`;
    $('clock').textContent=clockText(); const h=Math.floor(state.minute/60);$('period').textContent=h<5?'SUBUH':h<11?'PAGI':h<15?'SIANG':h<18?'SORE':'MALAM';
    $('weather').textContent=state.weather==='cerah'?'☀️ Cerah':state.weather==='mendung'?'⛅ Mendung':'🌦️ Gerimis';
    $('locationLabel').textContent=s.name;$('spotName').textContent=s.name;$('spotDesc').textContent=s.desc;
    $('crowdLabel').textContent=s.crowd;$('crowdLabel').className='crowd-pill'+(s.factor>1.3?' busy':'');
    $('queueCount').textContent=state.queue+' pelanggan';$('stockCount').textContent=state.stock+' porsi';$('stallStatus').textContent=state.open?'BUKA':'TUTUP';$('stallStatus').className='open-badge'+(state.open?' open':'');
    $('sceneStatus').textContent=state.prayer?'Pak Fil di masjid':state.open?'Melayani dengan senyum':state.minute>1200?'Hari usai, saatnya pulang': 'Gerobak siap dibuka';
    $('menuPrice').textContent=money(state.price);$('costPrice').textContent='Modal '+money(state.recipeCost);$('recipeSummary').textContent=state.upgrade>1?'Bakso urat · kuah kaldu · mie':'Kuah kaldu · mie · bawang';
    $('dishRating').textContent=(4.3+state.reputation*.15).toFixed(1);$('upgradeCost').textContent=state.upgrade>=3?'Gerobak terbaik!':`Rp${(60000+state.upgrade*90000).toLocaleString('id-ID')}`;
    $('goalText').textContent=`${money(Math.max(0,state.cash-150000))} / Rp500 rb`;$('goalBar').style.width=clamp((state.cash-150000)/5000,0,100)+'%';
    $('level').textContent=String(1+Math.floor(state.reputation/2)+state.upgrade).padStart(2,'0');$('businessTitle').textContent=state.cash>750000?'Warung Bakso Pak Fil':state.cash>350000?'Gerobak makin dikenal':'Warung gerobak';
    $('totalSales').textContent=money(state.totalSales);$('totalCosts').textContent=money(state.totalCosts);$('totalBowls').textContent=state.bowlsSold;$('prayerCount').textContent=`${state.attended.length} / 4`;$('ledgerDay').textContent=state.day;
    $('dailyGoal').textContent=`Layani ${5+state.day} pelanggan`;$('dailyCheck').textContent=state.dailyBowls>=5+state.day?'✓':'○';
    $('ledgerNote').textContent=state.dailyProfit>=0?`Hari ini usaha Pak Fil ${money(state.dailyProfit)}. Setiap pelanggan yang pulang tersenyum adalah rezeki dan doa.`:`Hari ini masih tekor ${money(-state.dailyProfit)}. Coba pindah ke tempat yang lebih ramai atau sesuaikan harga.`;
    $('reviewText').textContent=state.review;
    const banner=$('prayerBanner'); if(state.prayer){banner.classList.remove('hidden');$('prayerTitle').textContent=`Waktu ${state.prayer.name} telah tiba`}else banner.classList.add('hidden');
    $('sellBtn').querySelector('.action-copy b').textContent=state.open?'Layani pembeli':'Buka & layani pembeli';
    renderLog();
  }
  function addCost(amount,label){state.cash-=amount;state.totalCosts+=amount;state.dailyProfit-=amount;log(`${label} −${money(amount)}`)}
  function addSales(amount,label){state.cash+=amount;state.totalSales+=amount;state.dailyProfit+=amount;log(`${label} +${money(amount)}`)}
  function advance(mins,skipCross=false){const prev=state.minute;state.minute+=mins;if(state.minute>=1440){state.minute=1439;endDay(true);return}
    for(const p of prayerTimes){if(!state.attended.includes(p.name)&&!state.missed.includes(p.name)&&prev<p.at&&state.minute>=p.at&&!state.prayer){state.prayer=p;state.prayerEnd=p.at+35;state.open=false;state.queue=0;log(`Adzan ${p.name} berkumandang. Gerobak ditutup sementara.`);showToast(`Adzan ${p.name} berkumandang — waktunya ke masjid.`);beep(680)}}
    if(state.prayer&&state.minute>state.prayerEnd){state.missed.push(state.prayer.name);log(`Pak Fil melewatkan sholat ${state.prayer.name}.`);state.prayer=null}
    if(state.open&&state.minute>=1200){state.open=false;log('Gerobak ditutup menjelang malam.');showToast('Dagangan hari ini selesai. Alhamdulillah!')}
    if(state.open&&!state.prayer)spawnCustomers(mins);render();
  }
  function spawnCustomers(mins){const s=spots[state.location],hour=Math.floor(state.minute/60);let hourFactor=(hour>=6&&hour<=9?1.35:hour>=11&&hour<=13?1.5:hour>=15&&hour<=17?1.45:.65);if(state.weather==='gerimis')hourFactor*=.6;if(state.location==='sekolah'&&(hour<11||hour>15))hourFactor*=.25;
    const chance=clamp((.015*s.factor*hourFactor*mins),.02,.72);if(Math.random()<chance&&state.queue<12){state.queue++;state.mood=Math.random();if(Math.random()<.25)state.review=reviews[Math.floor(Math.random()*reviews.length)];}}
  function closeModal(){ $('modalBackdrop').classList.add('hidden');modalAction=null; }
  function openModal(kicker,title,text,choices,foot=''){ $('modalKicker').textContent=kicker;$('modalTitle').textContent=title;$('modalText').textContent=text;$('modalFoot').textContent=foot;const box=$('modalChoices');box.innerHTML='';choices.forEach((c,i)=>{const b=document.createElement('button');b.className='choice';b.innerHTML=`<span class="choice-icon">${c.icon}</span><span class="choice-copy"><b>${c.title}</b><small>${c.desc}</small></span><span class="choice-price">${c.price||'→'}</span>`;b.onclick=()=>{beep();c.action();closeModal();render()};box.append(b)});$('modalBackdrop').classList.remove('hidden'); }
  function buyStock(){openModal('BELANJA DI PASAR','Isi bahan dagangan','Beli bahan segar untuk beberapa porsi. Harga sudah termasuk bakso, mie, dan bumbu.',[
    {icon:'🧺',title:'Belanja kecil · 10 porsi',desc:'Cukup untuk mulai jualan hari ini.',price:money(80000),action:()=>purchase(10,80000)},
    {icon:'🥬',title:'Belanja sedang · 20 porsi',desc:'Lebih hemat, cocok jika memilih tempat ramai.',price:money(148000),action:()=>purchase(20,148000)},
    {icon:'🛒',title:'Belanja besar · 35 porsi',desc:'Stok banyak, modal lebih irit per mangkuk.',price:money(245000),action:()=>purchase(35,245000)}
  ],'Bahan tersisa ikut terbawa ke hari berikutnya.'); }
  function purchase(count,cost){if(state.cash<cost){showToast('Modal belum cukup, Pak. Coba belanja lebih kecil.');return}state.stock+=count;state.stockCost=Math.round(cost/count);state.recipeCost=state.stockCost;addCost(cost,`Belanja bahan ${count} porsi`);advance(20);showToast(`${count} porsi siap dimasak. Semangat, Pak Fil!`)}
  function sell(){if(state.prayer){showToast('Pak Fil sedang di masjid.');return}if(state.minute>=1200){showToast('Hari sudah malam. Istirahat dulu, Pak.');return}if(!state.open){if(state.stock<=0){buyStock();return}state.open=true;log('Gerobak dibuka. Aroma kuah kaldu mulai tercium.');showToast('Warung dibuka! Pelanggan segera datang.');advance(5);beep(590);render();return}
    if(state.stock<=0){showToast('Stok habis! Belanja bahan dulu.');state.open=false;render();return}
    if(state.queue<=0){state.queue=1;showToast('Ada warga mampir, Pak Fil!');}
    const served=Math.min(state.stock,state.queue,1+Math.floor(Math.random()*2));const total=served*state.price;state.stock-=served;state.queue-=served;state.bowlsSold+=served;state.dailyBowls+=served;addSales(total,`Jual ${served} mangkuk bakso`);state.reputation=clamp(state.reputation+(Math.random()<.35?.1:0),1,5);state.review=reviews[Math.floor(Math.random()*reviews.length)];advance(6+served*2);beep(640);showToast(`${served} mangkuk ludes! +${money(total)} 💚`);render();}
  function changeSpot(){openModal('PILIH TEMPAT JUALAN','Di mana Pak Fil mangkal?','Tempat ramai lebih banyak pembeli, tapi ada biaya sewa lapak harian.',Object.entries(spots).map(([id,s])=>({icon:s.icon,title:s.name,desc:s.desc,price:s.rent?`Sewa ${money(s.rent)}`:'Gratis',action:()=>{if(id===state.location){showToast('Pak Fil sudah di sini.');return}state.location=id;state.queue=0;if(!state.rentCharged&&s.rent){if(state.cash<s.rent){state.location='sawah';showToast('Uang belum cukup untuk sewa lapak.');return}addCost(s.rent,`Sewa lapak ${s.name}`);state.rentCharged=true}if(state.open){state.open=false}log(`Pindah mangkal ke ${s.name}.`);advance(25);showToast(`Pak Fil pindah ke ${s.name}.`)}})), 'Pindah tempat menghabiskan waktu sekitar 25 menit.'); }
  function upgrade(){if(state.upgrade>=3){showToast('Gerobak Pak Fil sudah paling bagus!');return}const cost=60000+state.upgrade*90000;openModal('KEMBANGKAN USAHA','Perbaiki gerobak','Gerobak yang lebih bersih dan menarik membuat pelanggan percaya dan mau membayar lebih.',[{icon:state.upgrade===0?'🪚':'🛠️',title:state.upgrade===0?'Cat baru & papan nama':'Gerobak kayu jati',desc:`Naikkan reputasi dan harga jual ${state.upgrade===0?'Rp1.000':'Rp2.000'} per mangkuk.`,price:money(cost),action:()=>{if(state.cash<cost){showToast('Uang belum cukup, Pak Fil.');return}addCost(cost,'Perbaikan gerobak');state.upgrade++;state.price+=state.upgrade===1?1000:2000;state.reputation=clamp(state.reputation+.3,1,5);advance(40);showToast('Gerobak makin kinclong! Pelanggan suka.');log('Gerobak direnovasi; harga jual ikut naik.')}}],`Peningkatan ${state.upgrade+1} dari 3.`)}

  function recipe(){openModal('DAPUR PAK FIL','Atur resep bakso','Pilih paduan harga dan bahan untuk menyesuaikan pelanggan di tempat mangkal.',[
    {icon:'🥣',title:'Bakso Kampung',desc:'Kuah kaldu gurih, mie, bawang goreng. Paling laris.',price:'Rp15.000',action:()=>setRecipe('kampung')},
    {icon:'🥬',title:'Bakso Hemat',desc:'Porsi pas untuk anak sekolah, pembeli lebih mudah mampir.',price:'Rp12.000',action:()=>setRecipe('hemat')},
    {icon:'🥩',title:'Bakso Spesial',desc:'Bakso urat dan pangsit. Untung lebih besar, perlu reputasi.',price:'Rp20.000',action:()=>setRecipe('spesial')}
  ],'Harga bahan yang sudah dibeli tidak berubah.')}
  function setRecipe(kind){const recipes={kampung:['Bakso Kampung',15000,8000,'Kuah kaldu · mie · bawang'],hemat:['Bakso Hemat',12000,6500,'Bakso kecil · bihun · seledri'],spesial:['Bakso Spesial',20000,11000,'Bakso urat · pangsit · kuah kaldu']};const r=recipes[kind];$('menuName').textContent=r[0];state.price=r[1]+(state.upgrade?state.upgrade*1000:0);state.recipeCost=r[2];$('recipeSummary').textContent=r[3];log(`Menu diganti menjadi ${r[0]}.`);showToast(`Menu ${r[0]} siap disajikan.`)}
  function attendPrayer(){if(!state.prayer)return;const p=state.prayer;state.attended.push(p.name);state.prayer=null;state.open=false;state.queue=0;log(`Sholat ${p.name} berjamaah di masjid. Hati terasa tenang.`);showToast(`Alhamdulillah, sholat ${p.name} berjamaah.`);beep(740);advance(25);render()}
  function endDay(auto=false){if(!auto&&state.open){state.open=false;state.queue=0;log('Pak Fil menutup gerobak untuk hari ini.');}if(!auto&&state.minute<1100)showToast('Pak Fil pulang lebih awal. Besok coba buka lebih lama.');
    if(state.prayer){state.missed.push(state.prayer.name);state.prayer=null}const result=state.dailyProfit;const upkeep=3000;state.cash-=upkeep;state.totalCosts+=upkeep;log(`Biaya kebersihan dan simpanan harian −${money(upkeep)}.`);if(result>25000)state.reputation=clamp(state.reputation+.15,1,5);else if(result<0)state.reputation=clamp(state.reputation-.05,1,5);
    state.day++;state.minute=240;state.dailyProfit=0;state.dailyBowls=0;state.attended=[];state.missed=[];state.open=false;state.queue=0;state.rentCharged=false;state.weather=['cerah','cerah','mendung','gerimis'][Math.floor(Math.random()*4)];state.review='"Hari baru, semoga laris!"';log(`Hari ${state.day} dimulai. Pak Fil membuka lembaran baru.`);showToast(`Hari baru! Kemarin ${result>=0?'untung ':'rugi '}${money(Math.abs(result))}.`);render()}
  function tick(){const now=Date.now();if(now-state.lastTick>=1000){const count=Math.floor((now-state.lastTick)/1000);state.lastTick+=count*1000;advance(count*3)}if(state.open&&!state.prayer&&Date.now()-state.lastArrival>4500){state.lastArrival=Date.now();spawnCustomers(2);render()}requestAnimationFrame(tick)}

  $('sellBtn').onclick=sell;$('stockBtn').onclick=buyStock;$('upgradeBtn').onclick=upgrade;$('recipeBtn').onclick=recipe;$('spotChange').onclick=changeSpot;$('mapBtn').onclick=changeSpot;$('prayBtn').onclick=attendPrayer;$('endDayBtn').onclick=()=>endDay(false);
  $('modalClose').onclick=closeModal;$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal()});
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===t));$('usahaTab').classList.toggle('hidden',t.dataset.tab!=='usaha');$('catatanTab').classList.toggle('hidden',t.dataset.tab!=='catatan')});
  $('soundBtn').onclick=()=>{state.sound=!state.sound;$('soundBtn').textContent=state.sound?'🔊':'🔇';showToast(state.sound?'Suara dinyalakan':'Suara dimatikan');if(state.sound)beep()};
  $('musicBtn').onclick=()=>{state.ambience=!state.ambience;$('musicBtn').innerHTML=state.ambience?'♫ <span>Suasana aktif</span>':'♫ <span>Suasana kampung</span>';showToast(state.ambience?'Suasana kampung dibayangkan 🌿':'Suasana dimatikan')};

  function poly(points,fill,stroke=null,lw=1){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
  function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
  function roundRect(x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()}
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);if(canvas.width!==Math.round(r.width*d)||canvas.height!==Math.round(r.height*d)){canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)}ctx.setTransform(d,0,0,d,0,0);drawScene()}
  function drawPerson(x,y,scale,color='#f2bd77',shirt='#6b8054',walk=0){const bob=Math.sin(Date.now()/210+walk)*2*scale;ellipse(x,y+3*scale,9*scale,3.3*scale,'#2d4b3660');
    // legs
    ctx.strokeStyle='#4b4c3b';ctx.lineWidth=3*scale;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-3*scale,y-8*scale+bob);ctx.lineTo(x-4*scale,y+1*scale+bob);ctx.moveTo(x+3*scale,y-8*scale+bob);ctx.lineTo(x+4*scale,y+1*scale+bob);ctx.stroke();
    roundRect(x-7*scale,y-24*scale+bob,14*scale,16*scale,5*scale,shirt);ellipse(x,y-29*scale+bob,6.1*scale,6.7*scale,color);roundRect(x-6.5*scale,y-36*scale+bob,13*scale,4*scale,3*scale,'#455741');}
  function tree(x,y,s=1){ellipse(x,y+2*s,17*s,5*s,'#31543a50');roundRect(x-2*s,y-27*s,4*s,29*s,s,'#806448');for(let i=0;i<5;i++){const dx=((i%3)-1)*11*s,dy=(-Math.floor(i/3)*10-(i%2)*4)*s;ellipse(x+dx,y-34*s+dy,13*s,12*s,['#547950','#63885a','#73925e'][i%3])}ellipse(x-4*s,y-42*s,8*s,6*s,'#8ba16b')}
  function house(x,y,s=1,wall='#e8dfbe',roof='#a76448'){const w=57*s,h=37*s;ellipse(x,y+3*s,38*s,8*s,'#29493239');
    poly([[x-w/2,y-h],[x+5*s,y-h-8*s],[x+w/2,y-h],[x+w/2,y],[x-w/2,y]],wall);
    poly([[x+w/2,y-h],[x+w/2+12*s,y-h-8*s],[x+w/2+12*s,y-1*s],[x+w/2,y]],'#c5b88e');
    poly([[x-w/2-7*s,y-h],[x,y-h-28*s],[x+7*s,y-h],[x,y-h+5*s]],roof);
    poly([[x,y-h-28*s],[x+w/2+16*s,y-h],[x+w/2+7*s,y-h],[x+7*s,y-h-2*s]],'#85553f');
    roundRect(x-7*s,y-22*s,13*s,22*s,5*s,'#84654b');roundRect(x+14*s,y-27*s,15*s,12*s,2*s,'#a2b9a2');ctx.strokeStyle='#f0e5c4';ctx.lineWidth=s;ctx.beginPath();ctx.moveTo(x+21*s,y-27*s);ctx.lineTo(x+21*s,y-15*s);ctx.moveTo(x+14*s,y-21*s);ctx.lineTo(x+29*s,y-21*s);ctx.stroke();}
  function mosque(x,y,s=1){ellipse(x,y+2*s,48*s,9*s,'#29493244');poly([[x-46*s,y-39*s],[x+34*s,y-39*s],[x+34*s,y],[x-46*s,y]],'#f0e6c6');poly([[x+34*s,y-39*s],[x+48*s,y-31*s],[x+48*s,y+1*s],[x+34*s,y]],'#d3c7a2');
    poly([[x-52*s,y-39*s],[x-5*s,y-62*s],[x+40*s,y-39*s]],'#547459');ellipse(x-6*s,y-63*s,11*s,5*s,'#d4b96d');roundRect(x+40*s,y-91*s,9*s,92*s,3*s,'#dcd0ac');poly([[x+36*s,y-91*s],[x+44*s,y-107*s],[x+53*s,y-91*s]],'#617f5a');roundRect(x+38*s,y-79*s,13*s,4*s,2*s,'#e1c979');
    ctx.strokeStyle='#d5c596';ctx.lineWidth=2*s;for(const dx of [-28,-12,5,21]){ctx.beginPath();ctx.arc(x+dx*s,y-13*s,6*s,Math.PI,0);ctx.lineTo(x+(dx+6)*s,y);ctx.stroke()}roundRect(x-8*s,y-25*s,15*s,25*s,7*s,'#8c704d');}
  function drawScene(){if(!canvas.width)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);const t=state.minute/60,daylight=clamp((t-4)/2,0,1)*clamp((20-t)/2,0,1);
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,t<5?'#768b9b':t>17?'#cf9b75':'#9bc7ce');sky.addColorStop(.58,t<5?'#d7c6a9':t>17?'#f0c58f':'#e7e5c7');sky.addColorStop(1,'#c7d4a9');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    // sun, clouds and distant hills
    const sunX=w*(.78-(t-12)*.008),sunY=h*(t<6?.29:t>17?.25:.17);ellipse(sunX,sunY,22,22,t<5||t>18?'#f4cf9a':'#ffe99b');ellipse(sunX,sunY,31,31,'#fff2bd20');
    for(let i=0;i<4;i++){const cx=(w*(.11+i*.24)+Math.sin(Date.now()/8000+i)*10)%(w+80)-20,cy=h*(.12+(i%2)*.12);ellipse(cx,cy,30,8,'#f8f5e9a0');ellipse(cx+18,cy-5,21,11,'#f8f5e9a0');ellipse(cx+35,cy,25,7,'#f8f5e9a0')}
    poly([[0,h*.53],[w*.16,h*.32],[w*.35,h*.51],[w*.55,h*.29],[w*.78,h*.5],[w,h*.34],[w,h*.72],[0,h*.75]],'#9bb48c');poly([[0,h*.61],[w*.18,h*.43],[w*.37,h*.6],[w*.64,h*.39],[w*.83,h*.6],[w,h*.43],[w,h*.78],[0,h*.78]],'#7d9d76');
    // rice terraces, winding road and foreground
    poly([[0,h*.62],[w*.24,h*.56],[w*.42,h*.68],[w*.15,h*.82],[0,h*.77]],'#97b477');poly([[0,h*.65],[w*.22,h*.6],[w*.36,h*.69],[w*.15,h*.78],[0,h*.75]],'#b7c88a');
    for(let i=0;i<5;i++){const xx=w*(.035+i*.047),yy=h*(.69+(i%2)*.025);ctx.strokeStyle='#799d69';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+8,yy+9);ctx.stroke()}
    poly([[0,h*.75],[w*.3,h*.64],[w*.54,h*.68],[w*.71,h*.57],[w,h*.64],[w,h]],'#b59d76');poly([[0,h*.8],[w*.31,h*.68],[w*.52,h*.72],[w*.73,h*.6],[w,h*.67],[w,h*.76],[w*.74,h*.71],[w*.52,h*.81],[w*.31,h*.77],[0,h*.89]],'#ded1aa');
    // roadside path edges and grass
    poly([[0,h*.86],[w*.31,h*.75],[w*.53,h*.8],[w*.75,h*.7],[w,h*.77],[w,h]],'#78905f');
    poly([[0,h*.91],[w*.31,h*.8],[w*.53,h*.85],[w*.75,h*.75],[w,h*.82],[w,h*.87],[w*.75,h*.8],[w*.53,h*.91],[w*.31,h*.86],[0,h*.97]],'#e4d8b7');
    // background homes, mosque and palms
    house(w*.17,h*.60,.74,'#e8d8ae','#a7694c');house(w*.83,h*.60,.83,'#d8d1ad','#98604b');mosque(w*.67,h*.54,.64);
    tree(w*.07,h*.62,.85);tree(w*.92,h*.65,1.05);tree(w*.46,h*.56,.7);tree(w*.33,h*.61,.58);
    // low village fences
    for(let i=0;i<8;i++){const x=w*(.03+i*.05),y=h*(.71+i*.005);roundRect(x,y,2,15,1,'#866d4e');if(i<7){ctx.strokeStyle='#a48a61';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+5);ctx.lineTo(x+w*.05,y+5);ctx.stroke()}}
    // passersby by road
    drawPerson(w*.24,h*.69,.69,'#d7a779','#9d6652',2);drawPerson(w*.88,h*.72,.68,'#edc290','#667b72',4);
    const cartX=w*.48,cartY=h*.77;
    if(state.prayer){ // Pak Fil walking to the mosque / seated in prayer
      const px=w*.68,py=h*.60;ellipse(px,py+5,16,5,'#29493244');roundRect(px-10,py-17,20,7,3,'#456847');ellipse(px,py-22,5,5,'#edbd8b');poly([[px-15,py-8],[px,py-16],[px+15,py-8],[px+17,py-3],[px-17,py-3]],'#d9dbbd');
    } else {
      // hand-pulled wooden cart, wheels and chunky 3D box
      ellipse(cartX+5,cartY+22,58,12,'#27443155');ctx.strokeStyle='#584838';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cartX-22,cartY+4);ctx.lineTo(cartX-46,cartY+17);ctx.stroke();
      ellipse(cartX-27,cartY+20,10,10,'#604c38');ellipse(cartX-27,cartY+20,5,5,'#c6ad7a');ellipse(cartX+31,cartY+20,10,10,'#604c38');ellipse(cartX+31,cartY+20,5,5,'#c6ad7a');
      poly([[cartX-42,cartY-11],[cartX+31,cartY-11],[cartX+43,cartY-2],[cartX-29,cartY-2]],'#a76c44');poly([[cartX-29,cartY-2],[cartX+43,cartY-2],[cartX+43,cartY+12],[cartX-29,cartY+12]],'#805438');poly([[cartX+31,cartY-11],[cartX+43,cartY-2],[cartX+43,cartY+12],[cartX+31,cartY+4]],'#684b34');
      // canopy
      poly([[cartX-39,cartY-43],[cartX+31,cartY-43],[cartX+40,cartY-30],[cartX-47,cartY-30]],'#d18d55');poly([[cartX-39,cartY-43],[cartX+31,cartY-43],[cartX+31,cartY-36],[cartX-43,cartY-36]],'#f1d897');
      for(let i=0;i<4;i++){const x=cartX-35+i*19;poly([[x,cartY-41],[x+10,cartY-41],[x+13,cartY-31],[x-1,cartY-31]],i%2?'#f1d897':'#b96c45')}
      roundRect(cartX-25,cartY-24,46,19,4,'#eee0bc');roundRect(cartX-20,cartY-21,36,13,5,'#a65036');ellipse(cartX-2,cartY-17,15,5,'#d08d46');ellipse(cartX-10,cartY-18,5,3,'#eee0a1');ellipse(cartX+5,cartY-17,4,3,'#eee0a1');
      // stall sign
      roundRect(cartX-29,cartY-58,53,13,3,'#24493b');ctx.fillStyle='#fff0c9';ctx.font=`bold ${Math.max(7,w*.012)}px sans-serif`;ctx.textAlign='center';ctx.fillText('BAKSO PAK FIL',cartX-2,cartY-49);
      drawPerson(cartX+57,cartY+4,.91,'#e7b985','#476849',1); // seller
      // customer line at left, animated with queue
      for(let i=0;i<Math.min(state.queue,6);i++){const x=cartX-71-i*20,y=cartY+6+(i%2)*3;drawPerson(x,y,.72,['#e7bd8e','#d7a273','#e8c99a'][i%3],['#bc785d','#617a62','#697991'][i%3],i)}
      if(state.open&&state.queue===0){ellipse(cartX-61,cartY-43,3,3,'#fff3b0');ellipse(cartX-53,cartY-53,2,2,'#fff3b0')}
    }
    // foreground shrubs
    for(let i=0;i<10;i++){const x=w*(.02+i*.105),y=h*(.93+(i%3)*.016);ellipse(x,y,11,5,['#688656','#738e59','#849b62'][i%3]);ellipse(x-4,y-3,5,4,'#91a36b')}
    // time-of-day color wash
    ctx.fillStyle=t<5?'rgba(26,41,61,.19)':t>18?'rgba(117,64,55,.22)':state.weather==='mendung'?'rgba(79,94,83,.12)':state.weather==='gerimis'?'rgba(57,78,94,.20)':'rgba(242,211,137,.03)';ctx.fillRect(0,0,w,h);
    if(state.weather==='gerimis'){ctx.strokeStyle='#e7f2ef55';ctx.lineWidth=1;for(let i=0;i<18;i++){let x=(i*67+Date.now()/40)%w,y=(i*43+Date.now()/18)%h;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+11);ctx.stroke()}}
  }
  function loopDraw(){drawScene();raf=requestAnimationFrame(loopDraw)}
  window.addEventListener('resize',resize);resize();render();requestAnimationFrame(tick);requestAnimationFrame(loopDraw);
})();
