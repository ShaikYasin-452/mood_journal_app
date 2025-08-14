/* ==========  ACTIVE USER  ========== */
const activeUser = localStorage.getItem("mj_activeUser");
if (!activeUser) location.href = "login.html";

const $ = s => document.querySelector(s);

/* header labels & buttons */
$("#userLabel").textContent = `👤 ${activeUser}`;
$("#logoutBtn").onclick = () => { localStorage.removeItem("mj_activeUser"); location.href = "login.html"; };

/* ==========  USER-SCOPED KEYS  ========== */
const LS_KEY      = `moodEntries_${activeUser}`;
const STREAK_KEY  = `moodStreak_${activeUser}`;
const SUMMARY_KEY = `summary_${activeUser}`;

/* ==========  HELPERS  ========== */
const todayISO = () => new Date().toISOString().split("T")[0];
const fmtDate  = d => new Date(d).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
const load  = () => JSON.parse(localStorage.getItem(LS_KEY) || "[]");
const save  = a  => localStorage.setItem(LS_KEY, JSON.stringify(a));
const toast = txt => { const t=$("#toast"); t.textContent=txt; t.classList.add("show");
                       setTimeout(()=>t.classList.remove("show"),2000); };

/* ==========  ACCENT COLOUR  ========== */
function setAccent(avg){
  let c="#ff5c5c";
  if(avg>4) c="#3dd68c"; else if(avg>3) c="#ffbe55";
  document.documentElement.style.setProperty("--accent",c);
}

/* ==========  STREAK  ========== */
function streak(entries){
  const dates=new Set(entries.map(e=>e.date));
  let s=0,d=new Date();
  while(dates.has(d.toISOString().split("T")[0])){s++;d.setDate(d.getDate()-1);}
  $("#streakBadge").style.display = s ? "inline-block" : "none";
  $("#streakBadge").textContent   = s ? `🔥 Streak ${s}` : "";
  localStorage.setItem(STREAK_KEY,s);
  return s;
}

/* ==========  CONFETTI  ========== */
const blast = () => typeof confetti==="function" && confetti({particleCount:120,spread:80,origin:{y:.6}});

/* ==========  WEEKLY SUMMARY (once per Monday)  ========== */
function weeklySummary(entries){
  const now=new Date(); if(now.getDay()!==1) return;
  const mondayIso = now.toISOString().slice(0,10);
  if(localStorage.getItem(SUMMARY_KEY)===mondayIso) return;

  const lastWeek = entries.filter(e=>{
    const d=new Date(e.date);
    const diff=(now-d)/86400000;
    return diff>0 && diff<=7;
  });
  if(!lastWeek.length) return;

  const avg=(lastWeek.reduce((s,e)=>s+e.score,0)/lastWeek.length).toFixed(1);
  const best=lastWeek.reduce((a,b)=>a.score>=b.score?a:b);
  const bestDay=fmtDate(best.date);

  const card=document.createElement("div");
  card.className="summaryCard";
  card.innerHTML=`<button>&times;</button>
      <h3>Last week summary</h3>
      <p>Average mood: <strong>${avg}</strong></p>
      <p>Happiest day: <strong>${bestDay}</strong> ${best.emoji}</p>
      <p>New week – new vibes! ✨</p>`;
  $("#summaryContainer").append(card);
  card.querySelector("button").onclick=()=>card.remove();
  localStorage.setItem(SUMMARY_KEY,mondayIso);
}

/* ==========  DRAW CHART  ========== */
function drawChart(entries){
  const ctx=$("#moodChart").getContext("2d");
  ctx.clearRect(0,0,350,200);
  if(!entries.length) return;

  const bars=entries.slice(-7);
  const max=5, barW=35, gap=15, base=180, maxH=160;
  ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--accent");
  bars.forEach((e,i)=>{
    const h=(e.score/max)*maxH;
    const x=i*(barW+gap)+gap;
    ctx.fillRect(x,base-h,barW,h);
    ctx.fillStyle="var(--text)";
    ctx.fillText(e.emoji,x+9,base+20);
    ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--accent");
  });
}

/* ==========  RENDER LIST & UI  ========== */
function render(){
  const arr=load().sort((a,b)=>new Date(b.date)-new Date(a.date));
  weeklySummary(arr);

  const list=$("#entryList"); list.innerHTML="";
  if(!arr.length){list.innerHTML="<em>No entries yet.</em>"; drawChart([]); streak(arr); return;}

  if(arr.length){setAccent(arr.reduce((s,e)=>s+e.score,0)/arr.length);}
  arr.forEach((e,i)=>{
    const li=document.createElement("li");
    li.className="entryCard";
    li.innerHTML=`<div><strong style="font-size:1.4rem">${e.emoji}</strong>
                    <span class="meta"> ${fmtDate(e.date)}</span><br>${e.note.slice(0,80)}</div>
                  <div>
                    <button data-edit="${i}"><i class="fas fa-pen"></i></button>
                    <button data-del ="${i}"><i class="fas fa-trash"></i></button>
                  </div>`;
    list.append(li);
  });
  drawChart(arr);
  const newStreak = streak(arr);
  if(newStreak>prevStreak) blast();
  prevStreak=newStreak;
}

/* ==========  ADD / UPDATE ENTRY  ========== */
let editing = null;
$("#moodForm").addEventListener("submit",e=>{
  e.preventDefault();
  const score=+$("#moodSelect").value;
  if(!score) return alert("Choose a mood!");
  const entry={
    score,
    emoji:$("#moodSelect").selectedOptions[0].textContent.split(" ")[0],
    date :$("#dateInput").value||todayISO(),
    note :$("#noteInput").value.trim()
  };
  const arr=load();
  if(editing!==null){arr[editing]=entry; editing=null; $("#saveBtn").innerHTML='<i class="fas fa-save"></i> Save';}
  else arr.push(entry);
  save(arr);
  $("#moodForm").reset(); $("#dateInput").value=todayISO();
  render(); toast("Saved ✅");
});

/* edit / delete */
$("#entryList").addEventListener("click",e=>{
  const del=e.target.closest("[data-del]"); const ed=e.target.closest("[data-edit]");
  const arr=load();
  if(del){
    if(confirm("Delete this entry?")){arr.splice(+del.dataset.del,1); save(arr); render(); toast("Deleted 🗑️");}
  }
  if(ed){
    const en=arr[+ed.dataset.edit];
    $("#moodSelect").value=en.score; $("#dateInput").value=en.date; $("#noteInput").value=en.note;
    editing=+ed.dataset.edit; $("#saveBtn").innerHTML='<i class="fas fa-sync"></i> Update';
    window.scrollTo({top:0,behavior:"smooth"});
  }
});

/* ==========  THEME TOGGLE  ========== */
$("#themeToggle").onclick=()=>{
  document.body.classList.toggle("dark");
  $("#themeToggle").textContent=document.body.classList.contains("dark")?"☀️":"🌙";
  localStorage.setItem("theme",document.body.classList.contains("dark")?"dark":"light");
};
(()=>{if(localStorage.getItem("theme")==="dark"){document.body.classList.add("dark");$("#themeToggle").textContent="☀️";}})();

/* ==========  VOICE-TO-TEXT (20 s)  ========== */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
  const recog=new SR(); recog.lang="en-US"; recog.continuous=true;
  let timer=null;
  const mic=$("#micBtn"); mic.style.display="inline-block";
  mic.onclick=()=>{
    if(mic.classList.contains("recording")){recog.stop();return;}
    mic.classList.add("recording"); recog.start();
    clearTimeout(timer); timer=setTimeout(()=>recog.stop(),20000);
  };
  recog.onresult=e=>{
    $("#noteInput").value+=($("#noteInput").value?" ":"")+e.results[e.results.length-1][0].transcript;
  };
  const stop=()=>{mic.classList.remove("recording");clearTimeout(timer);};
  recog.onend=stop; recog.onerror=stop;
}else $("#micBtn").style.display="none";

/* ==========  EXPORT JSON  ========== */
$("#exportBtn").onclick=()=>{
  const data={user:activeUser,ts:new Date().toISOString(),entries:load(),streak:+localStorage.getItem(STREAK_KEY)||0};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download=`${activeUser}_mood_journal.json`; a.click();
  URL.revokeObjectURL(url); toast("Backup downloaded 📦");
};

/* ==========  IMPORT JSON  ========== */
$("#importBtn").onclick=()=>$("#importChooser").click();
$("#importChooser").addEventListener("change",e=>{
  const file=e.target.files[0]; if(!file) return;
  const fr=new FileReader();
  fr.onload=ev=>{
    try{
      const data=JSON.parse(ev.target.result);
      if(data.user!==activeUser) return alert(`Backup is for ${data.user}, you are ${activeUser}.`);
      if(!Array.isArray(data.entries)) return alert("Invalid backup file.");
      save(data.entries);
      localStorage.setItem(STREAK_KEY,data.streak||0);
      render(); toast("Backup imported ✅");
    }catch(_){alert("Could not read backup file.");}
  };
  fr.readAsText(file);
});

/* ==========  INIT  ========== */
let prevStreak=+localStorage.getItem(STREAK_KEY)||0;
$("#dateInput").value=todayISO();
render();
