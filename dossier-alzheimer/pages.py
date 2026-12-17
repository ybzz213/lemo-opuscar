import subprocess, json, re
pdf='Dossier_Alzheimer_L2APAS.pdf'
n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',pdf],capture_output=True,text=True).stdout).group(1))
txt=[subprocess.run(['pdftotext','-f',str(i),'-l',str(i),pdf,'-'],capture_output=True,text=True).stdout for i in range(1,n+1)]
norm=lambda s: re.sub(r'\s+',' ',s.replace('\u2019',"'").replace('\u00a0',' '))
heads=json.load(open('toc.json'))
p=next(i for i,t in enumerate(txt) if 'Sommaire' in t)+1
res={}
for h in heads:
  key=norm(h.split(' – ',1)[1] if h.startswith('Partie') else h)[:40]
  for i in range(p,n):
    if key in norm(txt[i]): res[h]=str(i+1); p=i; break
  else: print('MISSING',h)
def roman(n):
  return ['i','ii','iii','iv','v','vi','vii','viii','ix','x'][n-1]
intro=int(res['Introduction']); raw=dict(res)
res={h:(roman(int(v)) if int(v)<intro else str(int(v)-intro+1)) for h,v in raw.items()}
res=dict(res); res['_phys']=raw
json.dump(res,open('pages.json','w'),ensure_ascii=False)
print('contenu: pages 1 ->', int(raw['Annexes'])-intro, '| annexes', res['Annexes'], '| total physique', n)
