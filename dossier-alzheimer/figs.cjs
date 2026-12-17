const { chromium } = require('playwright');
const F = "font-family='Arial' ";
const ink='#1f2937', edge='#6b7280', acc='#1d4ed8', accBg='#e8effd', tint='#f3f4f6';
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
(async()=>{const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:3});
for(const [n,s] of [['fig1',f1],['fig2',f2]]){await p.setContent(`<html><body style='margin:0'>${s}</body></html>`);const e=await p.$('svg');await e.screenshot({path:n+'.png'});}
await b.close();})();
