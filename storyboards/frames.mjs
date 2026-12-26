import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const [, , repo, media, out] = process.argv
const { chromium } = createRequire(repo + '/package.json')('playwright')
const BG='#f1f2fa',TEXT='#171721',SOFT='#55556e',HAIR='#d4d5e7',ACCENT='#6563a3',NIGHT='#171721',RED='#c92a45',GREEN='#087053',GOLD='#ffda88',SKY='#9cc4ff',LILAC='#bca4e0',MINT='#77d6b3',PAPER='#fdfdff',LINE='#b9bbd6',BAR='#e4e5f2'
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
const at=(x,y,...c)=>`<g transform="translate(${x} ${y})">${c.join('')}</g>`
const fade=(o,...c)=>`<g opacity="${o}">${c.join('')}</g>`
const t=(s,x,y,size,color=TEXT,w=500,a='start')=>`<text x="${x}" y="${y}" font-family="Inter" font-weight="${w}" font-size="${size}" fill="${color}" text-anchor="${a}">${esc(s)}</text>`
const b=(s,x,y,size,color=TEXT,a='start')=>t(s,x,y,size,color,700,a)
const box=(x,y,w,h,r,fill,stroke='none',sw=0,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${more}/>`
const card=(w,h,fill='#fff',stroke=HAIR)=>box(0,14,w,h,24,'#151134','none',0,'opacity=".07"')+box(-1,5,w+2,h,24,'#151134','none',0,'opacity=".06"')+box(0,0,w,h,22,fill,stroke,2)
const win=(w,h,title)=>card(w,h)+`<path d="M1 72V23Q1 1 23 1H${w-23}Q${w-1} 1 ${w-1} 23V72Z" fill="${BAR}"/>`+t(title,40,49,36)
const cursor=(x,y,down=0)=>at(x,y,down?`<circle r="40" fill="none" stroke="${ACCENT}" stroke-width="5" opacity=".6"/>`:'',`<g transform="scale(1.9)"><path d="M0 0V29L7 22L12 34L18 31.5L13 20H23Z" fill="${NIGHT}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></g>`)
const touch=(x,y)=>`<circle cx="${x}" cy="${y}" r="38" fill="${ACCENT}" opacity=".25"/><circle cx="${x}" cy="${y}" r="38" fill="none" stroke="${ACCENT}" stroke-width="5"/>`
const heart=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 10C-22 -4 -14 -20 -5 -17Q0 -15 0 -10Q0 -15 5 -17C14 -20 22 -4 0 10Z" fill="${c}"/>`
const tick=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s/40})" d="M-16 1L-5 12L17 -12" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
const tokens=(line,x,y,size)=>{
  let out='',i=0;const q=/^('[^']*'?|`[^`]*`?|[A-Za-z0-9_]+| +|[^A-Za-z0-9_'` ]+)/
  while(i<line.length){const m=q.exec(line.slice(i))[0];const nx=line[i+m.length]
    const c=m[0]=="'"?MINT:/^\d/.test(m)?GOLD:/^const$/.test(m)?LILAC:/^\w/.test(m)?(nx=='('||m.startsWith('with')?SKY:PAPER):'#a9aac4'
    if(m.trim())out+=`<text xml:space="preserve" x="${x+i*size*.6}" y="${y}" font-family="JetBrains Mono" font-weight="500" font-size="${size}" fill="${c}" style="font-variant-ligatures:none">${esc(m)}</text>`
    i+=m.length}
  return out}
const code=(lines,hot=1,run=-1)=>at(150,232,card(1620,238,NIGHT,NIGHT),box(24,94,1572,60,10,ACCENT,'none',0,`opacity="${hot?.42:0}"`),run>=0?box(24,28+66*run,1572,60,10,MINT,'none',0,'opacity=".35"'):'',...lines.map((l,i)=>tokens(l,48,74+66*i,42)))
const cap=(...p)=>{let s='';for(const[w,c]of p)s+=`<tspan fill="${c}">${esc(w)} </tspan>`;return`<text x="150" y="170" font-family="Inter" font-weight="700" font-size="84">${s}</text>`}
const frame=(caption,lines,app,run)=>`<rect width="1920" height="1080" fill="${BG}"/>${cap(caption)}${lines?code(lines,1,run):''}${at(150,lines?516:340,app)}`

// ---- send ----
const face=(x,y,skin,hair,mood)=>at(x,y,`<circle r="50" fill="${skin}" stroke="${TEXT}" stroke-width="4"/><path d="M-50 -4C-52 -62 52 -62 50 -4C30 -14 20 -30 8 -34C-6 -20 -30 -12 -50 -4Z" fill="${hair}" stroke="${TEXT}" stroke-width="4" stroke-linejoin="round"/>`,
  mood=='oh'?`<circle cx="-17" cy="4" r="9" fill="#fff" stroke="${TEXT}" stroke-width="3"/><circle cx="17" cy="4" r="9" fill="#fff" stroke="${TEXT}" stroke-width="3"/><circle cx="-17" cy="5" r="3.5" fill="${TEXT}"/><circle cx="17" cy="5" r="3.5" fill="${TEXT}"/><ellipse cy="29" rx="7" ry="9" fill="${TEXT}"/>`
  :`<circle cx="-16" cy="4" r="5" fill="${TEXT}"/><circle cx="16" cy="4" r="5" fill="${TEXT}"/><path d="M-13 ${mood=='joy'?20:24}Q0 ${mood=='joy'?42:32} 13 ${mood=='joy'?20:24}" fill="${mood=='joy'?'#fff':'none'}" stroke="${TEXT}" stroke-width="4" stroke-linecap="round"/>`)
const person=(x,name,skin,hair,mood,msg)=>at(x,0,face(65,60,skin,hair,mood),box(5,128,120,216,20,NIGHT),box(13,140,104,192,12,'#fff'),
  msg?box(22,152,84,60,16,msg=='gone'?'none':msg,msg=='gone'?LINE:'none',msg=='gone'?3:0,msg=='gone'?'stroke-dasharray="8 7"':'')+(msg=='gone'?'':heart(64,186,1.35,'#fff')):'',t(name,65,390,32,SOFT,500,'middle'))
const TEAM=[['Boss','#f3c9a5','#8c8da8'],['Leo','#c98d5f','#2b2f59'],['Ana','#f6d7bd','#b5482f'],['Tom','#8f5f3d','#171721']]
const crowd=(mood,msg,mia)=>at(850,30,box(-24,-20,626,440,26,'none',mood=='oh'?RED:LINE,mood=='oh'?6:3,mood=='oh'?'':'stroke-dasharray="12 10"'),t('Team',0,460,34,mood=='oh'?RED:SOFT),...TEAM.map(([n,s,h],i)=>person(i*150,n,s,h,mood,msg)),person(640,'Mia','#f3c9a5','#5b3a1e',mia?'joy':'',mia))
const bubble=(y,state,s=1)=>at(360,y,box(0,0,360,92,28,state=='wait'?'#fff':ACCENT,ACCENT,state=='wait'?4:0,state=='wait'?'stroke-dasharray="14 9"':''),t('Love you',34,60,44,state=='wait'?ACCENT:'#fff'),heart(290,52,1.6,state=='wait'?RED:'#ffb3c1'))
const chat=(to,body)=>at(0,0,win(760,520,'To: '+to),body)
const undoBtn=(y,hot)=>at(560,y,box(0,0,160,66,16,hot?ACCENT:'#eceef8'),b('Undo',80,46,36,hot?'#fff':ACCENT,'middle'))
const ring=(x,y,p,sec)=>{const c=2*Math.PI*30;return`<circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${BAR}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${ACCENT}" stroke-width="9" stroke-dasharray="${c*p} ${c}" transform="rotate(-90 ${x} ${y})"/>`}
const composer=(txt,hot)=>box(40,410,540,82,16,'#fff',ACCENT,5)+t(txt,66,465,44)+box(600,410,120,82,16,ACCENT)+`<path d="M640 470L682 451L640 432L648 451Z" fill="#fff"/>`
const S=['const send = action(postMessage, \'send\')','  .extend(withAsync(), withUndoableCommit({ delayMs: 5000 }))']
const send=[
 ['0.5 s','A message for Mia.',TEXT,null,chat('Team',composer('Love you'))+crowd('',null)+cursor(655,455)],
 ['2.5 s','It went to the team.',RED,null,chat('Team',bubble(110)+composer(''))+crowd('oh',RED)+cursor(655,455,1)],
 ['4.0 s','Undo comes too late.',RED,null,chat('Team',at(360,110,box(0,0,360,92,28,'none',LINE,3,'stroke-dasharray="10 8"'),t('Deleted',34,60,40,'#8c8da8'))+undoBtn(222,1)+composer(''))+crowd('oh','gone')+cursor(650,265,1)],
 ['9.5 s','The same wrong chat.',TEXT,[...S,"send.stage('Love you', 'Team')"],chat('Team',bubble(110,'wait')+ring(306,156,.62,'3')+undoBtn(222)+composer(''))+crowd('',null)+cursor(655,455,1),2],
 ['11.5 s','Undo and nobody gets it.',GREEN,[...S,'send.undo()'],chat('Team',undoBtn(222,1)+composer(''))+crowd('',null)+cursor(650,265,1),2],
 ['14.0 s','Now it goes to Mia.',GREEN,[...S,"send.stage('Love you', 'Mia')"],chat('Mia',bubble(110)+composer(''))+crowd('',null,GREEN)],
]
// ---- queue ----
const V=[['Mia','#f3c9a5','#5b3a1e','Buy some bread.',ACCENT,'0:03'],['Leo','#c98d5f','#2b2f59','Not the white one.','#d9640f','0:02'],['Ana','#f6d7bd','#b5482f','And two eggs.','#0b7d8f','0:03']]
const wave=(i,p,color)=>Array.from({length:30},(_,k)=>{const h=14+46*Math.abs(Math.sin(k*1.7+i*2.3)*Math.cos(k*.6+i));return box(k*15,-h/2,8,h,4,k/30<p?color:'#cfd0e4')}).join('')
const voice=(i,st,p)=>{const[n,s,h,,c,d]=V[i];return at(40,92+142*i,box(0,0,780,124,20,st=='run'?'#fff':'#f7f7fc',st=='run'?c:HAIR,st=='run'?5:2),`<g transform="translate(64 64) scale(.82)">${face(0,0,s,h,st=='run'?'joy':'')}</g>`,
  `<circle cx="158" cy="62" r="34" fill="${st=='wait'?'#fff':c}" stroke="${c}" stroke-width="4"/>`,st=='run'?box(147,46,8,32,2,'#fff')+box(161,46,8,32,2,'#fff'):st=='end'?tick(158,62,34,'#fff'):`<path d="M150 46L174 62L150 78Z" fill="${st=='wait'?c:'#fff'}"/>`,
  at(216,62,wave(i,p,c)),t(st=='wait'?'Next':d,750,74,34,st=='wait'?c:SOFT,500,'end'))}
const heard=(body,bad)=>at(920,0,card(700,520,'#fff',bad?RED:HAIR),t('What is heard',40,60,34,SOFT),body)
const lanes=(ps)=>V.map(([,,,,c],i)=>{const[a,z]=ps[i];return z>a?box(40+620*a,410+26*i,620*(z-a),16,8,c):''}).join('')
const voices=(st)=>at(0,0,win(860,520,'Family chat'),...st.map(([s,p],i)=>voice(i,s,p)))
const Q=["const queue = reatomActionQueue('queue')","const listen = (voice) =>","  queue.add(voice.from, (signal) => play(voice, signal))"]
const mess=V.map(([,,,w,c],i)=>`<g opacity=".8">${b(w,40+i*9,236+i*20-10,70,c)}</g>`).join('')
const queue=[
 ['0.5 s','Three voice messages.',TEXT,null,voices([['new',0],['new',0],['new',0]])+heard('')+cursor(620,250)],
 ['2.5 s','All talk at once.',RED,null,voices([['run',.6],['run',.5],['run',.35]])+heard(mess+lanes([[0,.6],[.08,.5],[.16,.35]]),1)+cursor(205,470,1)],
 ['8.5 s','The same three taps.',TEXT,Q,voices([['run',.2],['wait',0],['wait',0]])+heard(b('Buy some',40,190,62,ACCENT)+lanes([[0,.07],[0,0],[0,0]]))+cursor(205,470,1),2],
 ['11.5 s','One voice at a time.',GREEN,Q,voices([['end',1],['run',.7],['wait',0]])+heard(b(V[0][3],40,170,62,ACCENT)+b('Not the white',40,256,62,'#d9640f')+lanes([[0,.36],[.36,.54],[0,0]]))],
 ['14.0 s','One voice at a time.',GREEN,Q,voices([['end',1],['end',1],['end',1]])+heard(V.map(([,,,w,c],i)=>b(w,40,170+86*i,62,c)).join('')+lanes([[0,.36],[.36,.62],[.62,1]]))],
]
// ---- confirm ----
const pizza=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle r="150" fill="#d9964a" stroke="#7a4a1c" stroke-width="5"/><circle r="126" fill="#ffd36e"/>${[[-60,-50],[40,-70],[70,20],[-10,20],[-70,50],[30,80]].map(([a,c])=>`<circle cx="${a}" cy="${c}" r="24" fill="#e8604c" stroke="#a83425" stroke-width="4"/>`).join('')}${[[0,-30],[-30,-85],[-20,85],[85,-35]].map(([a,c])=>`<path d="M${a-14} ${c}Q${a} ${c-14} ${a+14} ${c}Q${a} ${c+14} ${a-14} ${c}Z" fill="#2f7d4b"/>`).join('')}<path d="M0 -150V150M-130 -75L130 75M-130 75L130 -75" stroke="#7a4a1c" stroke-width="3" opacity=".45"/></g>`
const soup=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle r="150" fill="#fff" stroke="${LINE}" stroke-width="6"/><circle r="112" fill="#e98b3a" stroke="#a85a1c" stroke-width="4"/><path d="M-60 -10Q-20 -50 20 -14T70 -20" stroke="#fff2d8" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="-30" cy="40" r="10" fill="#2f7d4b"/><circle cx="30" cy="46" r="8" fill="#2f7d4b"/></g>`
const paw=(x,y)=>at(x,y,`<g transform="rotate(82)"><path d="M-54 -1300V-20C-74 10 -70 66 -34 74C-10 82 16 82 36 74C70 66 74 10 54 -20V-1300Z" fill="#e9a04e" stroke="${TEXT}" stroke-width="5"/><path d="${Array.from({length:12},(_,i)=>`M-54 ${-140-95*i}Q0 ${-110-95*i} 54 ${-140-95*i}`).join('')}" stroke="#b96f22" stroke-width="16" fill="none"/><path d="M-22 40V72M20 40V72" stroke="${TEXT}" stroke-width="5" stroke-linecap="round"/></g>`)
const order=(y,pic,name,when,label,bar,gone)=>at(70,y,gone?box(0,0,720,176,22,'none',LINE,3,'stroke-dasharray="12 10"')+t(gone,360,102,40,SOFT,500,'middle'):box(0,0,720,176,22,'#fff',HAIR,2)+pic+b(name,190,78,46)+t(when,190,128,34,SOFT)+box(470,46,220,86,18,label=='Sure?'?RED:'#eceef8')+b(label,580,103,38,label=='Sure?'?'#fff':RED,'middle')+(bar?box(470,146,220,10,5,BAR)+box(470,146,220*bar,10,5,RED):''))
const tablet=(...rows)=>box(0,14,860,520,40,'#151134','none',0,'opacity=".1"')+box(0,0,860,520,40,NIGHT)+box(24,24,812,472,20,'#f7f7fc')+t('Orders',70,84,38,SOFT)+rows.join('')
const plate=(meal,mark)=>at(920,0,card(700,520,'#e9dcc9','#cdb999'),`<circle cx="350" cy="260" r="196" fill="#fff" stroke="${LINE}" stroke-width="4"/><circle cx="350" cy="260" r="156" fill="#fbfbfe" stroke="${HAIR}" stroke-width="3"/>`,meal,`<circle cx="350" cy="260" r="208" fill="none" stroke="${mark||'none'}" stroke-width="9"/>`,`<path d="M96 150V220M78 150V200Q78 226 96 226T114 200V150M96 220V400" stroke="#8c8da8" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M604 400V150Q634 180 630 280H604" stroke="#8c8da8" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
const pz=pizza(96,88,.44),sp=soup(96,88,.44)
const C=['const cancel = action(remove).extend(withDoubleCheck())','<button onClick={wrap(() => cancel.press(id))}>',"  {cancel.asking()?.[0] === id ? 'Sure?' : 'Cancel'}"]
const clipPaw=(x,y)=>paw(x,y)
const confirm=[
 ['0.5 s','Dinner is on its way.',TEXT,null,tablet(order(110,pz,'Pizza','At 19:30','Cancel'),order(302,sp,'Soup','At 19:50','Cancel'))+plate('')],
 ['2.0 s','The cat steps on Cancel.',RED,null,tablet(order(110,pz,'Pizza','At 19:30','Cancel'),order(302,sp,'Soup','At 19:50','Cancel'))+plate('')+clipPaw(664,200)],
 ['4.0 s','No pizza tonight.',RED,null,tablet(order(110,'','','','',0,'Pizza canceled'),order(302,sp,'Soup','At 19:50','Cancel'))+plate(soup(350,260,.86),RED)],
 ['9.0 s','The cat is back.',TEXT,C,tablet(order(110,pz,'Pizza','At 19:30','Sure?',.95),order(302,sp,'Soup','At 19:50','Cancel'))+plate('')+paw(850,215),1],
 ['14.0 s','No answer means no cancel.',GREEN,C,tablet(order(110,pz,'Pizza','At 19:30','Cancel'),order(302,sp,'Soup','At 19:50','Cancel'))+plate(pizza(350,260,1.02),GREEN)],
 ['16.5 s','The second tap is a yes.',GREEN,C,tablet(order(110,pz,'Pizza','At 19:30','Cancel'),order(302,sp,'Soup','At 19:50','Sure?',.8))+plate(pizza(350,260,1.02))+touch(650,391),1],
]
// ---- follow ----
const M=[['Ana','Come at eight.'],['Ana','Door code: 4172'],['Leo','Who has a speaker?'],['Tom','I do.'],['Leo','Great!'],['Tom','And the cake?'],['Leo','Mia has it.'],['Mia','It is huge.'],['Tom','Chairs?'],['Leo','Six.'],['Tom','We need nine.'],['Ana','The food is here!']]
const msgs=(top,n,mark)=>`<g transform="translate(0 ${-top})">${M.slice(0,n).map(([who,s],i)=>{const hot=i==1;const w=40+s.length*21.5;return at(28,100+96*i,box(0,0,w,82,24,hot?ACCENT:'#eceef8'),t(s,22,54,38,hot?'#fff':TEXT),mark&&hot?box(-8,-8,w+16,98,30,'none',mark,6):'')}).join('')}</g>`
const phone=(top,n,o={})=>`<defs><clipPath id="ph"><rect x="14" y="14" width="532" height="492" rx="34"/></clipPath></defs>`+box(0,14,560,520,48,'#151134','none',0,'opacity=".1"')+box(0,0,560,520,48,NIGHT)+`<g clip-path="url(#ph)">`+box(14,14,532,492,34,'#fff')+at(14,0,msgs(top,n,o.mark))+box(14,14,532,72,0,BAR)+t('Party at Ana\'s',44,63,36)+(o.down?at(456,440,`<circle r="42" fill="${ACCENT}"/><path d="M0 -17V15M-14 2L0 16L14 2" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`):'')+`</g>`+(o.pull?`<path d="M590 150V360M562 330L590 362L618 330" stroke="${RED}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:'')+(o.touch?touch(...o.touch):'')
const door=(digits,state)=>at(700,0,card(920,520,'#d8dcef','#c3c8e2'),box(0,470,920,50,0,'#b3b8d6'),box(120,40,340,430,14,'#8a5a44',TEXT,4),
  state=='open'?box(136,56,308,414,6,'#ffe7ad')+`<path d="M136 56L236 96V500L136 470Z" fill="#b5482f" stroke="${TEXT}" stroke-width="4" stroke-linejoin="round"/>`+`<circle cx="216" cy="300" r="9" fill="${GOLD}" stroke="${TEXT}" stroke-width="3"/>`+face(345,230,'#f6d7bd','#b5482f','joy')+`<path d="M290 470V330Q290 290 345 290T400 330V470Z" fill="${SKY}" stroke="${TEXT}" stroke-width="4"/>`
  :box(136,56,308,414,6,'#b5482f',TEXT,4)+box(170,90,240,130,8,'#9c3b25')+box(170,250,240,180,8,'#9c3b25')+`<circle cx="418" cy="270" r="12" fill="${GOLD}" stroke="${TEXT}" stroke-width="3"/>`,
  at(540,70,box(0,0,300,350,24,'#fff',state=='bad'?RED:state=='open'?GREEN:LINE,state?7:3),...[0,1,2,3].map(i=>box(28+63*i,28,54,76,10,'#f1f2fa',HAIR,3)+(digits[i]?b(digits[i],55+63*i,82,46,state=='bad'?RED:state=='open'?GREEN:TEXT,'middle'):'')),...Array.from({length:9},(_,k)=>box(28+84*(k%3),124+70*Math.floor(k/3),76,60,12,'#eceef8')+t(k+1,66+84*(k%3),167+70*Math.floor(k/3),34,SOFT,500,'middle'))))
const F=["const chat = reatomStickToBottom('chat')",'<ul ref={chat.ref}>{messages().map(row)}</ul>','{chat.isFollowing() || <Down go={wrap(chat.scrollToEnd)} />}']
const end=n=>100+96*n-500
const follow=[
 ['0.5 s','Find the door code.',TEXT,null,phone(end(8)*.55,8,{touch:[300,300]})+door('')],
 ['2.0 s','Find the door code.',TEXT,null,phone(40,8,{mark:ACCENT})+door('4')],
 ['3.0 s','New messages pull it away.',RED,null,phone(end(9),9,{pull:1})+door('4')],
 ['5.0 s','The door stays shut.',RED,null,phone(end(11),11,{pull:1})+door('4711','bad')],
 ['11.0 s','The chat stays in place.',GREEN,F,phone(40,11,{mark:GREEN,down:1})+door('417'),1],
 ['14.0 s','Down goes to the new ones.',GREEN,F,phone(end(12),12,{touch:[470,440]})+door('4172','open'),2],
]
const films={send,queue,confirm,follow}
const font=(f,n,w)=>`@font-face{font-family:'${n}';font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(`${media}/${f}`).toString('base64')})}`
const css=font('Inter-Bold.ttf','Inter',700)+font('Inter-Medium.ttf','Inter',500)+font('Mono.ttf','JetBrains Mono',500)+'body{margin:0}svg{display:block}'
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1920,height:1080}})
const all=[]
await pg.setContent(`<style>${css}</style>`+Object.entries(films).flatMap(([n,fs])=>fs.map(([,c,col,l,app,run],i)=>{all.push(`${n}-${i}`);return`<svg id="${n}-${i}" width="1920" height="1080" viewBox="0 0 1920 1080">${frame([c,col],l,app,run).replaceAll('id="ph"',`id="ph${n}${i}"`).replaceAll('#ph)',`#ph${n}${i})`)}</svg>`})).join(''))
await pg.evaluate(()=>document.fonts.ready)
for(const id of all)await pg.locator('#'+id).screenshot({path:`${out}/${id}.png`})
await br.close()
writeFileSync(out+'/films.json',JSON.stringify(Object.fromEntries(Object.entries(films).map(([n,f])=>[n,f.map(([at,c])=>({at,c}))]))))
