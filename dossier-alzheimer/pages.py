import subprocess, json, re, sys
n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo','Dossier_Alzheimer_L2APAS.pdf'],capture_output=True,text=True).stdout).group(1))
txt=[subprocess.run(['pdftotext','-f',str(i),'-l',str(i),'-layout','Dossier_Alzheimer_L2APAS.pdf','-'],capture_output=True,text=True).stdout for i in range(1,n+1)]
heads=[l[2:].strip() if l.startswith('# ') else l.split(' ',1)[1].strip() for l in open('contenu.md') if re.match(r'#{1,3} ',l)]+['Bibliographie','Annexes','Annexe 1 – Liste des abréviations',"Annexe 2 – Fiche d'évaluation des capacités physiques"]
norm=lambda s: re.sub(r'\s+',' ',s.replace('\u2019',"'").replace('\u00a0',' '))
# skip sommaire pages: start after page containing 'Sommaire'
start=next(i for i,t in enumerate(txt) if 'Sommaire' in t)
body_start=next(i for i in range(start+1,n) if 'Introduction' in txt[i] and '.....' not in txt[i])
res={}
p=body_start
for h in heads:
  key=norm(h.split(' – ',1)[1] if h.startswith('Partie') else h)[:40]
  for i in range(p,n):
    if key in norm(txt[i]): res[h]=str(i+1); p=i; break
  else: print('MISSING',h)
json.dump(res,open('pages.json','w'),ensure_ascii=False,indent=0)
print(res); print('body pages', body_start+1, '->', int(res['Bibliographie'])-1)
