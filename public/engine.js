// Match rules, shared by the overlay and the control panel.
function pb(s){var a=String(s==null?0:s).split('.');return (+a[0]||0)*6+(+a[1]||0)}
function ovs(b){return Math.floor(b/6)+'.'+b%6}
function quota(tot){return Math.ceil(tot/5)}
// Delivery codes joined with +, e.g. 4, Wd+2, Nb+4, Lb1, Wc, RO+1, Wd+Ws
function parseBall(tok){
  var e={x:'',n:0,by:0,bt:'',w:'',t:''},seen={},p=String(tok).toLowerCase().split('+');
  for(var i=0;i<p.length;i++){var s=p[i],m,kind;
    if(s==='wd'||s==='nb'){kind='x';e.x=s}
    else if(/^[0-7]$/.test(s)){kind='n';e.n=+s}
    else if(m=/^(b|lb)([1-7])$/.exec(s)){kind='by';e.bt=m[1];e.by=+m[2]}
    else if(/^(w[bclsh]?|ron?)$/.test(s)){kind='w';e.w=s}
    else return null;
    if(seen[kind])return null;seen[kind]=1}
  var ro=e.w.indexOf('ro')===0;
  if(e.w&&!ro&&(e.n||e.by))return null;
  if(e.x==='wd'&&(e.by||(e.w&&!ro&&e.w!=='ws'&&e.w!=='wh')))return null;
  if(e.x==='nb'&&e.w&&!ro)return null;
  if(e.n&&e.by)return null;
  e.t=p.map(function(s){return s.charAt(0).toUpperCase()+s.slice(1)}).join('+').replace(/^Ro(n?)/,function(a,n){return 'RO'+n.toUpperCase()}).replace(/\+Ro(n?)/,function(a,n){return '+RO'+n.toUpperCase()});
  return e}
// Script lines can be written as: over number - balls - bowler name
function overs(c){return String(c.script||'').split('\n').map(function(l){
  l=l.trim();var m=/^(\d+)\s*[-–—:]\s*/.exec(l);if(m)l=l.slice(m[0].length);
  var d=/\s*[-–—]\s*/.exec(l);
  return{no:m?+m[1]:0,name:d?l.slice(d.index+d[0].length).trim():'',toks:(d?l.slice(0,d.index):l).split(/[\s,]+/).filter(Boolean)}}).filter(function(o){return o.toks.length})}
function tokens(c){return overs(c).reduce(function(a,o){return a.concat(o.toks)},[])}
function balls(c){var a=[];overs(c).forEach(function(o){o.toks.forEach(function(t){var e=parseBall(t);if(e){e.bn=o.name;a.push(e)}})});return a}
function simulate(c,k){
  var E=balls(c),first1=String(c.inn)==='1',tot=(+c.tot||20),max=tot*6,q=quota(tot),mw=tot===1?2:10,tg=+c.target||0;
  var runs=+c.runs||0,w=+c.wk||0,leg=pb(c.ov),qi=0,used=0,free=false,extras=0;
  var next=String(c.qu||'').split(',').map(function(s){return s.trim()}).filter(Boolean);
  function man(p,d){return{n:c[p+'N']||d,r:+c[p+'R']||0,b:+c[p+'B']||0,f:+c[p+'F']||0,s:+c[p+'S']||0}}
  var st=man('st','Batter 1'),ns=man('ns','Batter 2');
  var bw=String(c.bowlers||'').split('\n').filter(function(l){return l.trim()}).map(function(l){var p=l.split(',');return{n:p[0].trim(),b:pb(p[1]),r:+p[2]||0,w:+p[3]||0}});
  var B=null,prev=null,at=-1;
  function pick(name){
    var n=bw.length,i,j,x;
    if(name){for(i=0;i<n;i++)if(bw[i].n.toLowerCase()===name.toLowerCase()){at=i;return bw[i]}
      x={n:name,b:0,r:0,w:0};bw.push(x);at=n;return x}
    if(B===null&&leg%6)for(i=0;i<n;i++)if(bw[i].b%6===leg%6&&bw[i].b<q*6){at=i;return bw[i]}
    for(j=1;j<=n;j++){i=(at+j)%n;x=bw[i];if(x!==prev&&x.b<q*6){at=i;return x}}
    x={n:'Bowler '+(n+1),b:0,r:0,w:0};bw.push(x);at=n;return x}
  var pt={r:+c.partR||0,b:+c.partB||0},lw=c.lw||'-',lo=String(c.lo||'').split(',').map(function(s){return s.trim()}).filter(Boolean),to=[],last=null,done=false;
  function sw(){var t=st;st=ns;ns=t}
  var slot=[st,ns],card=[st,ns],ex={wd:0,nb:0,b:0,lb:0},fow=[],ovr=0,whole=false;
  function over(){return (!first1&&runs>=tg)||w>=mw||leg>=max}
  for(var i=0;i<k&&i<E.length;i++){
    if(over())break;
    var e=E[i],ro=e.w.indexOf('ro')===0,wk=e.w;
    if(done){lo=to;to=[];done=false}
    if(!B){B=pick(e.bn);ovr=0;whole=leg%6===0}
    var legal=!e.x,pen=e.x?1:0,total=pen+e.n+e.by;
    if(free&&wk&&!ro)wk='';
    runs+=total;pt.r+=total;extras+=pen+e.by+(e.x==='wd'?e.n:0);
    B.r+=pen+e.n;ovr+=pen+e.n;
    if(e.x==='wd')ex.wd+=1+e.n;if(e.x==='nb')ex.nb++;if(e.by)ex[e.bt]+=e.by;
    if(e.x!=='wd'){st.b++;pt.b++;st.r+=e.n;if(e.n===4)st.f++;if(e.n===6)st.s++}
    if(legal){leg++;B.b++}
    var faced=st,other=ns;
    if((e.n+e.by)%2)sw();
    if(wk){
      var out=wk==='ron'?other:faced;w++;if(!ro)B.w++;
      lw=out.n+' '+out.r+'('+out.b+')';
      out.how=ro?'run out':({wc:'caught, b ',wl:'lbw b ',ws:'stumped, b ',wh:'hit wicket, b '}[wk]||'b ')+B.n;
      fow.push(w+'-'+runs+' ('+out.n+', '+ovs(leg)+')');
      if(w<mw){var nb={n:next[qi++]||'New Batter',r:0,b:0,f:0,s:0};if(st===out)st=nb;else ns=nb;slot[slot.indexOf(out)]=nb;card.push(nb);pt={r:0,b:0}}}
    if(e.x==='nb')free=true;else if(legal)free=false;
    to.push(e.t);last=e;used=i+1;
    if(legal&&leg%6===0){if(whole&&!ovr)B.m=(B.m||0)+1;done=true;sw();prev=B;B=null}
  }
  var shownB=B||prev;if(!shownB){shownB=B=pick(E[0]&&E[0].bn)}
  var rem=max-leg,need=tg-runs,res='',won=false,lost=false,p=50,end=over();
  if(first1){if(end)res='INNINGS OVER • TARGET '+(runs+1);
    // Estimate: compare the likely final total with a typical total for this match length.
    var rate=tot===1?12:tot<=5?10.5:tot<=10?9.5:8.5,par=rate*tot,exp=runs+(end?0:rem*rate/6*(1-w/(mw*1.4)));
    p=Math.max(1,Math.min(99,Math.round(100/(1+Math.exp(-(exp-par)/(par*.1+3))))))}
  else{won=need<=0;lost=!won&&end;
    var wl=mw-w;
    if(won){res=c.bat+' WON BY '+wl+(wl===1?' WICKET':' WICKETS');p=100}
    else if(lost){res=need===1?(tot===1?'SUPER OVER TIED':'MATCH TIED'):c.bowl+' WON BY '+(need-1)+(need===2?' RUN':' RUNS');p=0}
    else{var rr=need/rem*6;p=need>rem*7?0:Math.round(100/(1+Math.exp(-((8.5-rr)*.7+(wl-(mw===2?1:4))*.12))));p=Math.max(1,Math.min(99,p))}}
  return{first:first1,runs:runs,w:w,leg:leg,need:Math.max(0,need),rem:rem,res:res,p:p,st:st,ns:ns,slot:slot,B:shownB,pt:pt,lw:lw,lo:lo,to:to,last:last,tg:tg,tot:tot,free:free&&!end,extras:extras,mw:mw,card:card,ex:ex,fow:fow,bw:bw,end:end,used:used,
    proj:leg?Math.round(runs/leg*max):0}
}
// Full batting and bowling card for the current innings.
function scorecard(c,k){
  var s=simulate(c,k),xi=String(c.xiA||'').split('\n').map(function(n){return n.trim()}).filter(Boolean),seen={};
  var before=c.start==='full'?[]:xi.filter(function(n){return n!==c.stN&&n!==c.nsN}).slice(0,+c.wk||0);
  var rows=before.map(function(n){seen[n]=1;return[n,'out before start','-','-','-','-']});
  s.card.forEach(function(p){seen[p.n]=1;rows.push([p.n,p.how||'not out',p.r,p.b,p.f,p.s])});
  return{team:c.bat,opp:c.bowl,tot:s.tot,runs:s.runs,w:s.w,ov:ovs(s.leg),cap:c.capA||'',ocap:c.capB||'',rows:rows,
    dnb:xi.filter(function(n){return !seen[n]}),ex:s.ex,fow:s.fow,partial:c.start!=='full',
    bowl:s.bw.filter(function(b){return b.b||b.r}).map(function(b){return[b.n,ovs(b.b),b.m||0,b.r,b.w,b.b?(b.r*6/b.b).toFixed(2):'-']})}}
if(typeof module!=='undefined')module.exports={scorecard:scorecard,simulate:simulate,parseBall:parseBall};
// Automatic breaks inside an innings: drinks at halfway, two time-outs in a 20-over match.
function stops(c){
  var list=[],tot=+c.tot,n=balls(c).length,h=0;
  if(c.start!=='full'||tot<10)return list;
  var want=[];if(String(c.autoDrinks)!=='0')want.push([tot*3,'drinks']);
  if(tot===20&&String(c.autoTimeout)!=='0')want.push([36,'timeout'],[84,'timeout']);
  want.sort(function(a,b){return a[0]-b[0]}).forEach(function(w){
    while(h<n&&simulate(c,h).leg<w[0])h++;
    if(h>0&&h<n&&!simulate(c,h).end)list.push({h:h,brk:w[1]})});
  return list}
// Ball index and break state at a given time.
function position(c,ctl,now){
  var n=balls(c).length,cl=function(v){return Math.max(0,Math.min(n,v||0))};
  if(ctl.brk)return{k:cl(ctl.idx),brk:ctl.brk,left:ctl.until-now};
  if(ctl.mode!=='play')return{k:cl(ctl.idx)};
  var iv=Math.max(1,+c.iv||6)*1000,el=Math.max(0,now-ctl.t0),len=(+c.brkMin||3)*60000,added=0,S=stops(c);
  for(var i=0;i<S.length;i++){var h=S[i].h;if(h<=ctl.i0)continue;
    var from=(h-ctl.i0)*iv+4000+added;
    if(el<from)return{k:cl(Math.min(h,ctl.i0+Math.floor((el-added)/iv)))};
    if(el<from+len)return{k:h,brk:S[i].brk,left:from+len-el};
    added+=len}
  return{k:cl(ctl.i0+Math.floor((el-added)/iv))}}
if(typeof module!=='undefined')module.exports.position=position;
// ---- Fully automatic match: everything below is worked out from the time Run was pressed.
// The second innings, built from the first.
function chase(c){
  var n=balls(c).length,f=simulate(c,n),x=Object.assign({},c);
  [['bat','bowl'],['xiA','xiB'],['flA','flB'],['capA','capB'],['colA','colB'],['colBat','colBowl']].forEach(function(p){x[p[0]]=c[p[1]];x[p[1]]=c[p[0]]});
  ['stR','stB','stF','stS','nsR','nsB','nsF','nsS','partR','partB','runs','wk'].forEach(function(k){x[k]=0});
  var a=String(x.xiA||'').split('\n').map(function(v){return v.trim()}).filter(Boolean);if(+c.tot===1)a=a.slice(0,3);
  x.stN=a[0]||'Batter 1';x.nsN=a[1]||'Batter 2';x.qu=a.slice(2).join(', ');
  var b=String(x.xiB||'').split('\n').filter(function(v){return v.trim()});
  x.bowlers=(b.length>6?b.slice(6):b).join('\n')||c.bowlers;
  x.inn='2';x.start='full';x.ov='0.0';x.lw='-';x.lo='';x.script=c.script2||'';
  x.target=f.runs+1;x.fs=f.runs+'-'+f.w;x.fo=ovs(f.leg);x.inn1=scorecard(c,n);return x}
function timeline(c){
  var T=[],iv=Math.max(1,+c.iv||6)*1000,pause=(c.brkMin===''||c.brkMin===undefined?1:+c.brkMin||0)*60000,two=String(c.inn)==='1',second=two?chase(c):null;
  function show(label,d,cc,view,idx,extra){if(d>0)T.push({label:label,d:d,make:function(t,now){var s=Object.assign({mode:'idle',auto:1,idx:idx,view:view},extra);if(!view){s.brk='innings';s.until=now+d-t}return{cfg:cc,ctl:s}}})}
  function innings(label,cc){
    var used=simulate(cc,balls(cc).length).used,len=stops(cc).filter(function(x){return x.h<used}).length*(+cc.brkMin||3)*60000;
    T.push({label:label,d:used*iv+len+8000,make:function(t,now){return{cfg:cc,ctl:{mode:'play',auto:1,i0:0,t0:now-t}}}});return used}
  var tw=two&&+c.tot>1&&(c.tossW==='A'||c.tossW==='B')?c.tossW:'';
  if(tw){var dec=tw==='A'?'bat':'bowl';show('Toss',6000,c,'toss',0,{win:'',dec:''});show('Toss result',8000,c,'toss',0,{win:tw,dec:dec})}
  if(String(c.showXI)!=='0'){show('Playing XI',10000,c,'xiA',0);show('Playing XI',10000,c,'xiB',0)}
  var cards=String(c.showCards)!=='0',u=innings(two?'1st innings':'Chase',c),last=c,lu=u;
  if(two){
    if(cards)show('1st innings scorecard',15000,c,'card1',u);
    show('Innings break',pause,c,'',u);
    lu=innings('2nd innings',second);last=second;
  }
  if(cards){if(two)show('Scorecard',15000,second,'card1',lu);show('Scorecard',15000,last,two?'card2':'card1',lu)}
  T.push({label:'Match over',d:Infinity,make:function(){return{cfg:last,ctl:{mode:'idle',auto:1,idx:lu}}}});
  return T}
var tlKey=null,tlVal=null;
function autoState(c,s,now){
  if(tlKey!==c){tlKey=c;tlVal=timeline(c)}
  // A screen opened by hand during a running match ends at s.until, then the match carries on.
  var held=s.mode==='play'&&s.until>now,el=s.mode==='paused'||held?+s.at||0:Math.max(0,now-s.t0),i=0,acc=0;
  while(el-acc>=tlVal[i].d){acc+=tlVal[i].d;i++}
  var R=tlVal[i].make(el-acc,now);R.label=tlVal[i].label;R.elapsed=el;
  // A screen or break chosen by hand while paused sits on top.
  if((held||s.mode==='paused')&&(s.view||s.brk)){var k=position(R.cfg,R.ctl,now).k;R.ctl={mode:'idle',auto:1,idx:k,view:s.view,brk:s.brk,until:s.until,win:s.win,dec:s.dec}}
  return R}
if(typeof module!=='undefined'){module.exports.chase=chase;module.exports.timeline=timeline;module.exports.autoState=autoState;module.exports.overs=overs}
