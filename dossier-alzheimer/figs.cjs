const { chromium } = require('playwright');
const F = "font-family='Arial' ";
const ink='#1f2937', edge='#6b7280'; let acc='#2E5A9C', accBg='#EAF1FB', tint='#f3f4f6';
const box=(x,y,w,h,lines,opt={})=>{const bg=opt.main?accBg:(opt.fill||'white'), st=opt.main?acc:edge;
 let s=`<rect x='${x}' y='${y}' width='${w}' height='${h}' rx='8' fill='${bg}' stroke='${st}' stroke-width='${opt.main?2:1.2}'/>`;
 const n=lines.length, lh=18, y0=y+h/2-(n-1)*lh/2+5;
 lines.forEach((t,i)=>{const b=opt.boldFirst?i===0:!!opt.main; s+=`<text ${F}x='${x+w/2}' y='${y0+i*lh}' text-anchor='middle' font-size='${b&&opt.boldFirst?15:14}' font-weight='${b?700:400}' fill='${ink}'>${t}</text>`});return s;};
const arr=(x1,y1,x2,y2)=>`<line x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}' stroke='${edge}' stroke-width='1.4' marker-end='url(#a)'/>`;
const defs=`<defs><marker id='a' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='7' markerHeight='7' orient='auto'><path d='M0 0L10 5L0 10z' fill='${edge}'/></marker></defs>`;
// fig1
let W=760,ca=190,cb=570,bw=320,bh=52;
let f1=`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='600' viewBox='0 0 ${W} 600'>${defs}<rect width='100%' height='100%' fill='white'/>`;
f1+=`<text ${F}x='${ca}' y='40' text-anchor='middle' font-size='15' font-weight='700' fill='${ink}'>Plaques amyloïdes</text><text ${F}x='${ca}' y='60' text-anchor='middle' font-size='13' fill='${edge}'>à l’extérieur du neurone</text>`;
f1+=`<text ${F}x='${cb}' y='40' text-anchor='middle' font-size='15' font-weight='700' fill='${ink}'>Dégénérescence neurofibrillaire</text><text ${F}x='${cb}' y='60' text-anchor='middle' font-size='13' fill='${edge}'>protéine Tau, à l’intérieur du neurone</text>`;
const A=[["L’APP est coupée en fragments","bêta-amyloïdes"],["Les fragments s’accumulent","hors des neurones"],["Les plaques gênent la","communication entre neurones"]];
const B=[["La protéine Tau est","hyperphosphorylée"],["Elle s’agrège en","dégénérescences neurofibrillaires"],["Le transport interne","du neurone est perturbé"]];
const rows=[80,170,260];
rows.forEach((y,i)=>{f1+=box(ca-bw/2,y,bw,bh,A[i])+box(cb-bw/2,y,bw,bh,B[i]); if(i<2){f1+=arr(ca,y+bh,ca,rows[i+1]-2)+arr(cb,y+bh,cb,rows[i+1]-2);}});
const mw=500,mx=(W-mw)/2;
f1+=arr(ca,312,ca,378)+arr(cb,312,cb,378);
f1+=box(mx,380,mw,bh,["Dégénérescence puis mort des neurones"],{main:true});
f1+=arr(W/2,432,W/2,458)+box(mx,460,mw,bh,["Hippocampe atteint en premier :","troubles de la mémoire récente"]);
f1+=arr(W/2,512,W/2,538)+box(mx,540,mw,bh,["Extension : langage, orientation,","gestes, fonctions exécutives"])+`</svg>`;
f1=f1.replace("height='600' viewBox='0 0 760 600'","height='610' viewBox='0 0 760 610'");
acc='#17806D'; accBg='#E6F4F1'; tint='#F4FAF8';
// fig2 : parcours
let f2=`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='420' viewBox='0 0 ${W} 420'>${defs}<rect width='100%' height='100%' fill='white'/>`;
const sw=220, sy=20, sh=118, xs=[20,270,520];
const S=[["1. Détecter","Signes d’alerte","Médecin traitant","MMSE, 5 mots, horloge"],["2. Diagnostiquer","Consultation mémoire","Bilan neuropsychologique","IRM, biologie, biomarqueurs"],["3. Annoncer","Consultation dédiée","Reconnaissance ALD 15","Plan de soins et d’aides"]];
S.forEach((l,i)=>{f2+=box(xs[i],sy,sw,sh,l,{boldFirst:true,main:false}); if(i<2) f2+=arr(xs[i]+sw,sy+sh/2,xs[i+1]-2,sy+sh/2);});
f2+=`<path d='M${xs[2]+sw/2} ${sy+sh} V178 H${W/2} V196' fill='none' stroke='${edge}' stroke-width='1.4' marker-end='url(#a)'/>`;
f2+=`<rect x='20' y='198' width='720' height='200' rx='10' fill='${tint}' stroke='${edge}' stroke-width='1.2'/>`;
f2+=`<text ${F}x='${W/2}' y='224' text-anchor='middle' font-size='15' font-weight='700' fill='${ink}'>4. Traiter et accompagner</text>`;
const T=[["Médicaments","Anticholinestérasiques,","mémantine (non remboursés)","Anticorps anti-amyloïdes"],["Non médicamenteux","Orthophonie, ergothérapie,","stimulation cognitive","Activité physique adaptée"],["Accompagnement","Soutien et répit des aidants","Aides à domicile, EHPAD","Protection juridique"]];
T.forEach((l,i)=>{f2+=box(36+i*236,240,216,140,l,{boldFirst:true,main:i===1});});
f2+=`</svg>`;

// fig3 : cercle vicieux
acc='#2E5A9C'; accBg='#EAF1FB';
let f3=`<svg xmlns='http://www.w3.org/2000/svg' width='760' height='500' viewBox='0 0 760 500'>${defs}<rect width='100%' height='100%' fill='white'/>`;
const cx=380, cy=262, bw3=236, bh3=62;
const L=[["Maladie d’Alzheimer","troubles cognitifs, apathie"],["Moins d’activité","physique au quotidien"],["Perte de force, d’endurance","et d’équilibre"],["Chutes et","peur de tomber"],["Isolement et","perte d’autonomie"]];
const pos=[[380,60],[622,200],[548,440],[212,440],[138,200]];
const ar=[[498,74,600,166],[650,234,600,406],[428,444,332,444],[180,406,130,236],[160,166,262,74]];
ar.forEach(([x1,y1,x2,y2])=>{f3+=arr(x1,y1,x2,y2);});
pos.forEach(([x,y],i)=>{f3+=box(x-bw3/2,y-bh3/2,bw3,bh3,L[i],{boldFirst:true,main:i===0});});
f3+=`<circle cx='${cx}' cy='${cy}' r='78' fill='#FCF0E3' stroke='#C8691C' stroke-width='2'/>`;
f3+=`<text ${F}x='${cx}' y='${cy-8}' text-anchor='middle' font-size='16' font-weight='700' fill='#9A4E12'>L’APA casse</text><text ${F}x='${cx}' y='${cy+14}' text-anchor='middle' font-size='16' font-weight='700' fill='#9A4E12'>ce cercle</text>`;
f3+=`</svg>`;
// couverture : réseau de neurones
let seed=11; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
const pts=[]; while(pts.length<64){const x=rnd()*2-1,y=rnd()*2-1; if(x*x+y*y<=1) pts.push([380+x*330, 190+y*160]);}
let cv=`<svg xmlns='http://www.w3.org/2000/svg' width='760' height='380' viewBox='0 0 760 380'><rect width='100%' height='100%' fill='white'/>`;
const op=x=>Math.max(0.22, Math.min(1, 1.25-(x-50)/520));
for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const [x1,y1]=pts[i],[x2,y2]=pts[j];const dd=Math.hypot(x1-x2,y1-y2);
 if(dd<88){const mx=(x1+x2)/2; cv+=`<line x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}' stroke='#2E5A9C' stroke-opacity='${(op(mx)*0.65).toFixed(2)}' stroke-width='1.3' ${mx>480?"stroke-dasharray='4 5'":''}/>`;}}
pts.forEach(([x,y])=>{cv+=`<circle cx='${x}' cy='${y}' r='${x>480?4.5:6}' fill='${x>480?'#8FA6CC':'#1F3A68'}' fill-opacity='${op(x).toFixed(2)}'/>`;});
cv+=`</svg>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:3});
for(const [n,s] of [['fig1',f1],['fig2',f2],['fig3',f3],['cover',cv]]){await p.setContent(`<html><body style='margin:0'>${s}</body></html>`);const e=await p.$('svg');await e.screenshot({path:n+'.png'});}
await b.close();})();
