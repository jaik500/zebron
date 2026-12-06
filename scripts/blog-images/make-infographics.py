# Draws the Cameroon blog infographics (cm-*.svg) in this folder. Python 3, no packages needed:
#   python scripts/blog-images/make-infographics.py
# Then re-run the seed script that uses them; changed files are uploaded again.
from html import escape as e
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), "")
TEAL,NAVY,AMBER,MINT,INK="#007979","#032d42","#f59e0b","#e5f4f4","#1e293b"
FONT='font-family="Segoe UI, Inter, Roboto, Arial, sans-serif"'
def svg(w,h,body,title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{e(title)}"><title>{e(title)}</title><rect width="{w}" height="{h}" rx="28" fill="#ffffff"/>{body}</svg>'
def text(x,y,s,size,fill=INK,weight=400,anchor="start"):
    return f'<text x="{x}" y="{y}" {FONT} font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{e(s)}</text>'

# 1. passport checklist
CHECK={'fr':("Avant de partir : la liste","Passeport valable 6 mois après le retour","Visa, e-visa ou CNI (zone CEMAC)","Carnet jaune : vaccin fièvre jaune","Assurance voyage avec rapatriement","Billet retour et adresse du séjour","Copies sur le téléphone et sur papier","Vérifiez auprès de l'ambassade avant de voyager"),
       'en':("Before you go: the checklist","Passport valid 6 months after your return","Visa, eVisa or ID card (CEMAC zone)","Yellow card: yellow fever vaccine","Travel insurance with repatriation","Return ticket and where you will stay","Copies on your phone and on paper","Check with the embassy before you travel")}
for lang,(title,*items,foot) in CHECK.items():
    b=[f'<rect x="0" y="0" width="1200" height="150" rx="28" fill="{NAVY}"/><rect x="0" y="120" width="1200" height="30" fill="{NAVY}"/>',text(60,98,title,52,"#fff",700)]
    for i,s in enumerate(items):
        cx=60+(i%2)*560; cy=200+(i//2)*170
        b.append(f'<rect x="{cx}" y="{cy}" width="520" height="140" rx="22" fill="{MINT}"/>')
        b.append(f'<circle cx="{cx+62}" cy="{cy+70}" r="34" fill="{TEAL}"/><path d="M{cx+45} {cy+71} l12 13 l24 -27" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        words=s.split(); l1=[]; 
        while words and len(' '.join(l1+[words[0]]))<=22: l1.append(words.pop(0))
        l2=' '.join(words)
        b.append(text(cx+118,cy+(62 if l2 else 82),' '.join(l1),32,INK,600))
        if l2: b.append(text(cx+118,cy+104,l2,32,INK,600))
    b.append(text(600,742,foot,30,TEAL,600,"middle"))
    open(OUT+f'cm-passport-checklist-{lang}.svg','w',encoding='utf8').write(svg(1200,790,''.join(b),title))

# 2. concours calendar (2026 session)
MONTHS={'fr':"J F M A M J J A S O N D".split(),'en':"J F M A M J J A S O N D".split()}
ROWS=[("EMIA",[(9,12),(1,1)],NAVY),("ENS Yaoundé",[(1,3)],TEAL),("ENSPY",[(5,7)],TEAL),("MINFOPRA · ENAM",[(6,9)],AMBER),("Police (DGSN)",[(6,10)],AMBER),("Médecine / Medicine",[(7,9)],TEAL),("ESSEC · ESSTIC",[(8,9)],NAVY)]
CAL={'fr':("Calendrier des grands concours","Session 2026 : de l'ouverture aux épreuves. Vérifiez l'arrêté de l'année."),
     'en':("Calendar of the main concours","2026 session: from opening to exams. Check the year's arrêté.")}
for lang,(title,sub) in CAL.items():
    X0,CW,Y0,RH=390,66,200,78
    b=[text(60,84,title,50,NAVY,700),text(60,134,sub,28,"#475569")]
    for m,lab in enumerate(MONTHS[lang]):
        x=X0+m*CW
        b.append(f'<rect x="{x}" y="{Y0-10}" width="{CW-6}" height="{len(ROWS)*RH+10}" rx="8" fill="{"#f8fafc" if m%2 else "#f1f5f9"}"/>')
        b.append(text(x+(CW-6)/2,Y0-24,lab,28,"#64748b",600,"middle"))
    for r,(name,spans,col) in enumerate(ROWS):
        name=name if lang=='en' or '/' not in name else name.split(' / ')[0]
        if lang=='en' and '/' in name: name=name.split(' / ')[1]
        y=Y0+r*RH
        b.append(text(60,y+46,name,30,INK,700))
        for a,z in spans:
            b.append(f'<rect x="{X0+(a-1)*CW+4}" y="{y+12}" width="{(z-a+1)*CW-14}" height="{RH-28}" rx="14" fill="{col}"/>')
    open(OUT+f'cm-concours-calendar-{lang}.svg','w',encoding='utf8').write(svg(1200,Y0+len(ROWS)*RH+50,''.join(b),title))

# 3. EMIA stages
ST={'fr':("Concours EMIA : les étapes",["Dossier","Écrits","Sport","Entretien","Visite médicale"],["MINDEF, Yaoundé","culture générale, maths, langues","épreuves physiques","devant un jury","aptitude"],"Chaque étape est éliminatoire."),
    'en':("EMIA concours: the stages",["File","Written exams","Sports","Interview","Medical"],["MINDEF, Yaoundé","general knowledge, maths, languages","physical tests","before a panel","fitness check"],"Each stage eliminates candidates.")}
for lang,(title,steps,notes,foot) in ST.items():
    b=[text(60,84,title,50,NAVY,700)]
    for i,(s,n) in enumerate(zip(steps,notes)):
        x=60+i*222
        col=TEAL if i<4 else NAVY
        b.append(f'<path d="M{x} 140 h190 l28 70 l-28 70 h-190 l28 -70 z" fill="{col}" transform="translate({-14 if i==0 else 0},0)"/>' if i else f'<path d="M{x} 140 h190 l28 70 l-28 70 h-190 z" fill="{col}"/>')
        b.append(f'<circle cx="{x+44}" cy="210" r="24" fill="#fff"/>'+text(x+44,221,str(i+1),30,col,800,"middle"))
        words=s.split(); 
        if len(words)>1 and len(s)>10: b+= [text(x+80,200,words[0],26,"#fff",700),text(x+80,232,' '.join(words[1:]),26,"#fff",700)]
        else: b.append(text(x+80,220,s,26,"#fff",700))
        nw=n.split(); lines=[]; cur=''
        for w in nw:
            if len(cur+' '+w)>16 and cur: lines.append(cur); cur=w
            else: cur=(cur+' '+w).strip()
        lines.append(cur)
        for j,l in enumerate(lines): b.append(text(x+100,330+j*34,l,26,"#475569",400,"middle"))
    b.append(text(600,470,foot,30,AMBER,700,"middle"))
    open(OUT+f'cm-emia-stages-{lang}.svg','w',encoding='utf8').write(svg(1200,510,''.join(b),title))
print('ok')
