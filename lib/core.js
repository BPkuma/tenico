/* ============================================================
   テニコ：入力画面・振り返り・統計・選手一覧の画面ロジック
   データの保存は opts.store（lib/store.js）に任せる
   ============================================================ */
export function boot(opts) {
let store = opts.store; /* 操作の練習中は、何も保存しないものに差し替える */
const ZONES=[['net','ネット'],['serviceline','サービスライン'],['baseline','ベースライン'],['deep','後方']];
const KINDS=[['lob','ロブ'],['stroke','ストローク'],['volley','ボレー'],['slice','スライス'],['drop','ドロップ']];
const FAULTS=[['net','ネット'],['long','奥にアウト'],['wide','横にアウト']];
const KIND_JA={stroke:'ストローク',slice:'スライス',volley:'ボレー',drop:'ドロップ',lob:'ロブ',smash:'スマッシュ',serve:'サーブ'};
const SIDE_JA={forehand:'フォア',backhand:'バック'};
const ZONE_JA=Object.fromEntries(ZONES);
/* ゾーンの略字（ショット履歴を短くするため）：ネット N／サービスライン S／ベースライン B／ベースライン後方 FB */
const ZONE_AB={net:'N',serviceline:'S',baseline:'B',deep:'FB'};
const END_JA={ace:'エース',return_error:'リターンミス',double_fault:'ダブルフォルト',winner:'ウィナー',forced_error:'フォーストエラー',unforced_error:'アンフォーストエラー'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16)});
const $=id=>document.getElementById(id);
/* ボタン用の線画アイコン */
const ICONS={
  plus:'<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>',
  play:'<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M16 3.5a4 4 0 0 1 0 7.5"/><path d="M22 21v-1a6 6 0 0 0-4-5.6"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  chart:'<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'
};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

const newDraft=()=>({stage:'serve1',first_serve_in:null,first_fault_type:null,second_serve_in:null,second_fault_type:null,serve_direction:null,shots:[],zone:null,won:null,end_type:null,ended_by_self:null,error_type:null,self_zone:null,rally_bucket:null});
const newMatch=f=>({match:{id:uid(),player_id:f.player_id||null,player_name:f.player_name||null,opponent_id:f.opponent_id||null,opponent:f.opponent,best_of:f.best_of,games_per_set:f.games_per_set,final_set:f.final_set,no_ad:f.no_ad,deuce:f.deuce||(f.no_ad?'noad':'ad'),tb_at:f.tb_at||'n',self_served_first:f.self_served_first,event_id:f.event_id||null,kind:f.kind||'practice',tournament_name:f.tournament_name||'',stage:f.stage||null,round:f.round||null,venue:f.venue||'',surface:f.surface||'',weather:f.weather||'',wind:f.wind||'',input_mode:'live',status:'in_progress',played_on:f.played_on||ymd(),started_at:new Date().toISOString()},points:[],draft:newDraft()});

let S;

const lefty=()=>{const p=(typeof PE!=='undefined'?PE:[]).find(x=>x.id===S.match.player_id);return !!p&&p.hand==='left'};
let H=opts.data.H||[]; /* 終わった試合の記録 */
const PN=()=>S.match.player_name||'選手';
const saveBase=()=>store.saveBase({PE,EV,H});
const save=()=>{
  store.saveCur(S);
  if(!S)return;
  /* 試合が終わったら記録に残す。「1つ戻る」で試合中に戻ったら記録から外す */
  const i=H.findIndex(x=>x.match.id===S.match.id);
  if(S.match.status==='completed'){const c=JSON.parse(JSON.stringify({match:S.match,points:S.points}));if(i>=0)H[i]=c;else H.push(c);saveBase()}
  else if(i>=0){H.splice(i,1);saveBase()}
};
const push=()=>{};

/* ---------- スコア計算：points を最初から再生 ---------- */
const need=f=>Math.ceil(f.best_of/2);
const dmode=f=>f.deuce||(f.no_ad?'noad':'ad');
const tbn=f=>f.tb_at==='none'?null:f.tb_at==='n1'?f.games_per_set-1:f.games_per_set;
const mtbPts=f=>f.final_set==='mtb7'?7:10;
const isMTB=(s,f)=>!!f.final_set&&f.final_set!=='normal'&&f.best_of>1&&s.setsWon[0]===need(f)-1&&s.setsWon[1]===need(f)-1;
const isTB=(s,f)=>isMTB(s,f)||(tbn(f)!==null&&s.g[0]===tbn(f)&&s.g[1]===tbn(f));
const serverSelf=(s,f)=>{if(!isTB(s,f))return s.gs;const n=s.p[0]+s.p[1];if(n===0)return s.gs;return Math.floor((n-1)/2)%2===0?!s.gs:s.gs};
function replay(pts,f){
  const s={sets:[],g:[0,0],p:[0,0],setsWon:[0,0],gs:f.self_served_first,setNo:1,gameNo:1,pointNo:1,over:false,won:null};
  for(const pt of pts){
    const i=pt.won?0:1, tb=isTB(s,f), mtb=isMTB(s,f);
    s.p[i]++;
    const [a,b]=s.p, mx=Math.max(a,b), d=Math.abs(a-b);
    const dm=dmode(f);
    /* セミアド：1回目のデュースはアドバンテージ、2回目のデュース（4-4）の次の1ポイントで決着 */
    const done=tb?(mx>=(mtb?mtbPts(f):7)&&d>=2):dm==='noad'?mx>=4:dm==='semi'?((mx>=4&&d>=2)||a+b>=9):(mx>=4&&d>=2);
    if(!done){s.pointNo++;continue}
    const w=a>b?0:1; s.p=[0,0]; s.pointNo=1; s.gs=!s.gs; s.gameNo++;
    let setDone=false;
    if(mtb){s.sets.push({self:w===0?1:0,opp:w===1?1:0,tb:[a,b],mtb:true});setDone=true}
    else{
      s.g[w]++;const [x,y]=s.g;
      if(tb||(Math.max(x,y)>=f.games_per_set&&Math.abs(x-y)>=2)){s.sets.push({self:x,opp:y,tb:tb?[a,b]:null});setDone=true}
    }
    if(setDone){s.setsWon[w]++;s.g=[0,0];s.setNo++;s.gameNo=1;
      if(s.setsWon[w]>=need(f)){s.over=true;s.won=w===0;break}}
  }
  return s;
}
const isMTBset=f=>!!f.final_set&&f.final_set!=='normal'&&f.best_of>1;
const ptLabel=(s,f,i)=>{
  if(isTB(s,f))return String(s.p[i]);
  const [a,b]=s.p, me=s.p[i], op=s.p[1-i];
  if(a>=3&&b>=3&&dmode(f)!=='noad'){if(a===b)return '40';return me>op?'AD':''}
  return ['0','15','30','40'][Math.min(me,3)];
};

/* ---------- スコアボード ---------- */
/* ポイントが入ったとき：動いた側の行を光らせ、スコアの下に何が記録されたかを2秒ほど出す */
let flashPt=null, toastT=0;
function endJa(pt){return endJaM(pt,S.match)}
/* スコアの修正（記録し忘れを足した・得点と失点を入れ替えた）ポイント：スコアには数え、統計には数えない */
const isAdj=p=>p.point_type==='adjust';
/* リターンエース：リターンのショットがウィナーになった（自分＝相手のサーブで自分のショット1本、相手＝自分のサーブでショット0本） */
const isRetAce=p=>p.end_type==='winner'&&(p.won?(!p.self_serving&&p.shots.length===1):(p.self_serving&&p.shots.length===0));
function flashSB(){
  if(!flashPt)return;const {won,label}=flashPt;flashPt=null;
  const tr=$('sbBody').rows[won?0:1];
  if(tr){tr.classList.remove('bump');void tr.offsetWidth;tr.classList.add('bump')}
  let t=$('sbToast');if(!t){t=document.createElement('div');t.id='sbToast';t.className='sbtoast';$('sb').appendChild(t)}
  t.textContent=(won?'＋ ':'－ ')+label;t.className='sbtoast '+(won?'ok':'ng');void t.offsetWidth;t.classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),3200);
}
function renderSB(){
  const f=S.match, s=replay(S.points,f), srv=s.over?null:serverSelf(s,f);
  const names=[PN(),f.opponent||'相手'];
  const rows=[0,1].map(i=>{
    const sets=s.sets.map(x=>{const v=i===0?x.self:x.opp;const t=x.tb?`<sup>${x.tb[i]}</sup>`:'';return `<td class="done">${v}${t}</td>`}).join('');
    const cur=s.over?'':`<td class="g">${isMTB(s,f)?'':s.g[i]}</td><td class="pt">${ptLabel(s,f,i)}</td>`;
    const m=i===0?esc(fmtRules(f)):(s.over?'試合終了':`第${s.setNo}セット 第${s.gameNo}ゲーム${isTB(s,f)?' TB':''}`);
    return `<tr><td class="m">${m}</td><td class="n"><span class="dot ${srv===(i===0)?'on':''}"></span>${esc(names[i])}</td>${sets}${cur}</tr>`;
  }).join('');
  $('sbBody').innerHTML=rows;
  flashSB();
  return s;
}

/* ---------- 入力画面 ---------- */

let lastStage='', lockUntil=0, view='home', confirmDiscard=false, setDefaults=false;
/* 同期の状態（未送信の件数） */
let sync={pending:0,failed:0,online:true}, confirmDropFailed=false;
function syncText(){
  if(sync.failed)return ['warn2',`保存できなかったデータが${sync.failed}件あります。`];
  if(sync.pending)return ['',`未送信のデータが${sync.pending}件あります（${sync.online?'送信中':'電波が戻ると自動で送信します'}）`];
  return ['','すべて保存済みです'];
}
function renderSync(){const el=$('sync');if(!el)return;const [c,t]=syncText();el.className='sync '+c;el.textContent=t;renderSyncFail()}
/* 保存できなかったデータの中身と、保存し直す／消すボタン */
const SYNC_T={players:'選手',events:'大会・練習',matches:'試合',points:'ポイント',shots:'ショット'};
function renderSyncFail(){
  const el=$('syncFail');if(!el)return;
  if(!sync.failed||!store.failedSummary){el.innerHTML='';confirmDropFailed=false;return}
  const g=store.failedSummary();
  const rows=g.map(x=>{
    const msg=Object.keys(x.messages)[0]||'';
    return `<li><b>${esc(SYNC_T[x.t]||x.t)}${x.k==='del'?'の削除':''}</b> ${x.n}件<span>${esc(fmtDate(x.first))}${x.first.slice(0,10)!==x.last.slice(0,10)?`〜${esc(fmtDate(x.last))}`:''}</span>${msg?`<small>${esc(msg)}</small>`:''}</li>`;
  }).join('');
  el.innerHTML=`<ul>${rows}</ul>
    <p class="note">「保存し直す」を押すと、サーバーにまだないものだけを送ります。すでに保存されている内容は書き換えません。</p>
    ${confirmDropFailed?`<div class="warn"><p>保存できなかったデータを、この端末から消します。サーバーには送られないままになり、元には戻せません。</p><div class="row c2"><button class="b" type="button" data-act="syncDropNo">やめる</button><button class="b ng" type="button" data-act="syncDropYes">消す</button></div></div>`
      :`<div class="row c2"><button class="b pri" type="button" data-act="syncRetry">保存し直す</button><button class="b" type="button" data-act="syncDrop">消す</button></div>`}`;
}
/* ホーム画面 */
function renderHome(){
  const el=$('phase'), m=S.match, s=replay(S.points,m);
  const inProg=m.status!=='completed'&&(S.points.length>0||S.draft.stage!=='serve1');
  const vs=`${esc(PN())} vs ${esc(m.opponent||'相手')}`;
  /* 一番上：試合のカード（途中なら今のスコアと「続きを入力」、なければ「新しい試合を始める」） */
  let card;
  if(inProg){
    const sets=s.sets.map(x=>`${x.self}-${x.opp}`).join(' ');
    const pt=s.over?'':isTB(s,m)?`タイブレーク ${s.p[0]}-${s.p[1]}`:gameScoreJa(s,m);
    card=`<div class="hcard"><p class="hk">入力の途中の試合</p><p class="hv">${vs}</p>
      <p class="hs"><b>${s.g[0]}-${s.g[1]}</b><span>${sets?`セット ${esc(sets)}　`:''}第${s.setNo}セットのゲーム<br>${isTB(s,m)?esc(pt):`ポイント ${esc(pt)}`}</span></p>
      <button class="b hgo" type="button" data-act="continue">${ic('play')}続きを入力</button>
      ${confirmDiscard?`<div class="warn"><p>途中の試合（${vs}、${S.points.length}ポイント）の記録がすべて消えます。元には戻せません。</p><div class="row c2"><button class="b" type="button" data-act="discard-no">やめる</button><button class="b ng" type="button" data-act="discard-yes">消去して始める</button></div></div>`
        :`<button class="hlnk" type="button" data-act="discard">途中の試合を消去して、新しい試合を始める</button>`}</div>`;
  }else if(m.status==='in_progress'&&m.event_id){
    card=`<div class="hcard"><p class="hk">設定済みの試合（まだ入力前）</p><p class="hv">${vs}</p>
      <button class="b hgo" type="button" data-act="continue">${ic('play')}入力を始める</button>
      <button class="hlnk" type="button" data-act="newgame">取り消して、新しい試合を始める</button></div>`;
  }else{
    card=`<div class="hcard"><p class="hk">試合を記録する</p><p class="hv">打点と着弾点で1ポイントずつ</p>
      <button class="b hgo" type="button" data-act="newgame">${ic('plus')}新しい試合を始める</button></div>`;
  }
  /* 真ん中：2×2のタイル */
  const tile=(act,icn,t,sub)=>`<button class="htile" type="button" data-act="${act}">${ic(icn)}<b>${t}</b><small>${sub}</small></button>`;
  const tiles=`<div class="htiles">${tile('review','list','振り返る',H.length?`${H.length}試合`:'まだありません')}${tile('roster','users','選手','追加・編集')}${tile('help','help','使い方','ガイド')}${tile('prStart','play','操作の練習','終わり方5つ')}</div>`;
  /* 下：最近の試合（タップでその試合の振り返り） */
  const rec=[...H].sort((a,b)=>(mDate(b.match)+(b.match.started_at||'')).localeCompare(mDate(a.match)+(a.match.started_at||''))).slice(0,3);
  const recent=rec.length?`<div class="hrec"><p class="lbl">最近の試合</p><ul>${rec.map(h=>{const x=h.match;return `<li><button type="button" data-act="rvopen" data-v="${esc(x.id)}"><span class="res ${x.won?'w':'l'}">${x.won?'勝':'敗'}</span><span class="ho">${esc(x.opponent||'相手')}　${esc(setsText(x,h.points))}</span><span class="hd">${esc(fmtDate(mDate(x)).replace(/^\d{4}\//,''))}</span></button></li>`}).join('')}</ul></div>`:'';
  /* 保存できていないデータがあるときだけ、ホームにも小さく出す */
  const [sc,st]=syncText(), warn=sync.failed||sync.pending?`<button class="hsync ${sc}" type="button" data-act="pref">${esc(st)}</button>`:'';
  el.innerHTML=`<h1 class="ttl hlogo"><img src="/img/logo.webp" width="560" height="573" alt="テニコ Tenico テニス＋レコード"><button class="hgear" type="button" data-act="pref" aria-label="設定">${ic('gear')}</button></h1>
  <div class="home2"><div class="hmain">${card}${tiles}</div>${recent}</div>${warn}`;
}
function renderPref(){
  renderSkins();renderSync();
  $('acctPref').innerHTML=`<span>${esc(opts.email||'')}</span><button type="button" data-act="logout">ログアウト</button>`;
}
/* ---------- 試合を振り返る ---------- */
let rv={pid:'all',id:null,tab:'num',map:{v:'land',side:'all',res:'all'},pi:null,play:0}, rvTop=true;
const ROUND_JA={r1:'1回戦',r2:'2回戦',r3:'3回戦',r4:'4回戦',qf:'準々決勝',sf:'準決勝',f:'決勝'};
const SURF_JA={hard:'ハード',omni:'砂入り人工芝',clay:'クレー',carpet:'カーペット',grass:'天然芝'};
const WEATHER_JA={sunny:'晴れ',cloudy:'曇り',rainy:'雨・小雨',indoor:'屋内'}, WIND_JA={none:'風ほぼなし',light:'風弱い',strong:'風強い'};
const wxText=m=>[WEATHER_JA[m.weather],WIND_JA[m.wind]].filter(Boolean).join('・');
const tourText=m=>m.kind==='practice'?'練習試合':m.tournament_name?`${m.tournament_name}${m.round?`　${m.stage==='qualifying'?'予選':''}${ROUND_JA[m.round]}`:''}`:'';
const fmtDate=iso=>{if(!iso)return '';const d=/^\d{4}-\d{2}-\d{2}$/.test(iso)?new Date(iso+'T00:00:00'):new Date(iso);return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`};
/* 試合の日付：設定で選んだ日（後日動画から入力する場合も試合をした日）。古い記録は開始時刻の日付 */
const mDate=m=>m.played_on||(m.started_at?ymd(m.started_at):'');
function fmtRules(f){const dm=dmode(f),t=tbn(f);return `${f.best_of}セット・${f.games_per_set}ゲーム${t===null?'・TBなし':t!==f.games_per_set?`・${t}-${t}TB`:''}${dm==='noad'?'・ノーアド':dm==='semi'?'・セミアド':''}${isMTBset(f)?`・最終${mtbPts(f)}P TB`:''}`}
const setsText=(m,pts)=>replay(pts,m).sets.map(x=>x.mtb?`[${x.tb[0]}-${x.tb[1]}]`:`${x.self}-${x.opp}${x.tb?`(${Math.min(x.tb[0],x.tb[1])})`:''}`).join(' ');
/* そのポイントを取るとゲームを取れるか（タイブレーク以外） */
const gameWon=(f,a,b)=>{const dm=dmode(f);return dm==='noad'?a>=4:dm==='semi'?((a>=4&&a-b>=2)||(a+b>=9&&a>b)):(a>=4&&a-b>=2)};
/* ---------- 1試合の振り返り：数字／マップ／ポイント（再生） ---------- */
const ERR3=['forced_error','unforced_error','return_error'];
/* 各ポイントの直前のスコア（ゲームの中の得点、セット・ゲーム番号、サーブ） */
function scoresBefore(P,m){
  const out=[];
  for(let i=0;i<P.length;i++){const s=replay(P.slice(0,i),m);out.push({s,tb:isTB(s,m)})}
  return out;
}
function gameScoreJa(s,m){
  const [a,b]=s.p;
  if(isTB(s,m))return `${a}-${b}`;
  if(a>=3&&b>=3&&dmode(m)!=='noad')return a===b?'デュース':a>b?'自分のアドバンテージ':'相手のアドバンテージ';
  const L=['0','15','30','40'];return `${L[Math.min(a,3)]}-${L[Math.min(b,3)]}`;
}
/* 自分のショット1本ごとに、そのポイントでの役割（ミスで終わった／ウィナー／それ以外）をつける */
function ownShots(P){
  const out=[];
  P.forEach((p,pi)=>{const n=p.shots.length;p.shots.forEach((x,i)=>{
    const last=i===n-1, res=last&&p.ended_by_self&&ERR3.includes(p.end_type)?'err':last&&p.won&&p.end_type==='winner'?'win':'in';
    out.push({...x,pi,res})})});
  return out;
}
const shotSide=x=>x.kind==='smash'||!x.side?'smash':x.side;
const pctTxt=(a,b)=>b?`${Math.round(a/b*100)}%`:'—';
/* 振り返り用のコート（自分のコートが下）。中身は SVG の文字列 */
const rvCourt=(inner,cls='')=>`<div class="court coord rvc ${cls}"><svg viewBox="-6.3 -14.8 12.6 29.6" preserveAspectRatio="xMidYMid meet"><rect class="rvbg" x="-6.3" y="-14.8" width="12.6" height="29.6"/>${courtLinesSVG()}<text class="opp" x="0" y="-12.9">相手のコート</text><text class="opp" x="0" y="14.45">自分のコート</text>${inner}</svg></div>`;
const dotC=(x,y,c,r=.3)=>`<circle class="md ${c}" cx="${x}" cy="${y}" r="${r}"/>`;

function numsHTML(m,P,pn,on){
  const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  const W=(p,x)=>p.won===x, B=(p,x)=>p.ended_by_self===x, SV=x=>P.filter(p=>p.self_serving===x);
  /* ブレークポイント：相手のサーブのゲームで、次の1点を取ればゲームを取れる場面 */
  const bpPts=x=>P.filter(p=>!p.is_tiebreak&&p.self_serving!==x&&gameWon(m,(x?p.self_score:p.opp_score)+1,x?p.opp_score:p.self_score));
  const bp=x=>{const ch=bpPts(x);return `${ch.filter(p=>W(p,x)).length}/${ch.length}`};
  const bps=x=>{const ch=bpPts(!x);return `${ch.filter(p=>W(p,x)).length}/${ch.length}`};
  const rows=[
    ['獲得ポイント',x=>P.filter(p=>W(p,x)).length],
    ['1stサーブの確率',x=>{const s=SV(x);return pct(s.filter(p=>p.first_serve_in).length,s.length)}],
    ['1stサーブ時の得点率',x=>{const s=SV(x).filter(p=>p.first_serve_in);return pct(s.filter(p=>W(p,x)).length,s.length)}],
    ['2ndサーブ時の得点率',x=>{const s=SV(x).filter(p=>p.first_serve_in===false);return pct(s.filter(p=>W(p,x)).length,s.length)}],
    ['エース',x=>SV(x).filter(p=>p.end_type==='ace').length],
    ['ダブルフォルト',x=>SV(x).filter(p=>p.end_type==='double_fault').length],
    ['リターン時の得点率',x=>{const s=SV(!x);return pct(s.filter(p=>W(p,x)).length,s.length)}],
    ['ブレークポイント（取った／機会）',bp],
    ['ブレークポイント（しのいだ／ピンチ）',bps],
    ['ウィナー',x=>P.filter(p=>p.end_type==='winner'&&B(p,x)).length],
    ['フォーストエラー',x=>P.filter(p=>p.end_type==='forced_error'&&B(p,x)).length],
    ['アンフォーストエラー',x=>P.filter(p=>p.end_type==='unforced_error'&&B(p,x)).length],
    ['リターンミス',x=>P.filter(p=>p.end_type==='return_error'&&B(p,x)).length]
  ];
  /* 場面ごとの自分の得点率 */
  const sc=f=>{const q=P.filter(f);return [q.filter(p=>p.won).length,q.length]};
  const scenes=[
    ['30-30・デュース',p=>!p.is_tiebreak&&p.self_score===p.opp_score&&p.self_score>=2],
    ['自分がリードされている（0-30・15-40など）',p=>!p.is_tiebreak&&p.opp_score>p.self_score&&p.opp_score>=2],
    ['タイブレーク',p=>p.is_tiebreak],
    ['ネットに出たポイント',p=>p.shots.some(x=>x.hit_zone==='net')],
    ['ラリー1〜3本',p=>p.rally_bucket==='1-3'],
    ['ラリー4〜6本',p=>p.rally_bucket==='4-6'],
    ['ラリー7〜9本',p=>p.rally_bucket==='7-9'],
    ['ラリー10本以上',p=>p.rally_bucket==='10+']
  ].map(([l,f])=>[l,...sc(f)]).filter(r=>r[2]>0);
  /* 自分のサーブのコース（入ったサーブ） */
  const sv=SV(true).filter(p=>p.serve_direction&&(p.first_serve_in||p.second_serve_in));
  const sdir=[['wide','ワイド'],['body','ボディ'],['t','センター']].map(([k,l])=>{const q=sv.filter(p=>p.serve_direction===k);return [l,q.filter(p=>p.won).length,q.length]}).filter(r=>r[2]>0);
  /* 自分のショット：フォア・バック・スマッシュ別の本数とミス */
  const OS=ownShots(P);
  const sides=[['forehand','フォア'],['backhand','バック'],['smash','スマッシュ']].map(([k,l])=>{const q=OS.filter(x=>shotSide(x)===k);return [l,q.length,q.filter(x=>x.res==='err').length,q.filter(x=>x.res==='win').length]}).filter(r=>r[1]>0);
  const kinds={};OS.forEach(x=>{const k=(x.side?SIDE_JA[x.side]+'・':'')+KIND_JA[x.kind];kinds[k]=kinds[k]||[0,0];kinds[k][0]++;if(x.res==='err')kinds[k][1]++});
  const ke=Object.entries(kinds).sort((a,b)=>b[1][0]-a[1][0]), mx=Math.max(1,...ke.map(e=>e[1][0]));
  const errs=P.filter(p=>p.ended_by_self&&ERR3.includes(p.end_type));
  const et=FAULTS.map(([k,l])=>[l,errs.filter(p=>p.error_type===k).length]), emx=Math.max(1,...et.map(e=>e[1]));
  const sceneT=(rs,h)=>`<table class="cmp sc3"><thead><tr><th>${h}</th><th>得点</th><th>得点率</th></tr></thead><tbody>${rs.map(([l,w,n])=>`<tr><th>${l}</th><td>${w}/${n}</td><td>${pctTxt(w,n)}</td></tr>`).join('')}</tbody></table>`;
  return `<h3 class="sec">主な数字</h3>
  <table class="cmp"><thead><tr><th></th><th>${pn}</th><th>${on}</th></tr></thead><tbody>${rows.map(([l,f])=>`<tr><th>${l}</th><td>${f(true)}</td><td>${f(false)}</td></tr>`).join('')}</tbody></table>
  ${scenes.length?`<h3 class="sec">場面ごとの得点率（${pn}）</h3>${sceneT(scenes,'場面')}`:''}
  ${sdir.length?`<h3 class="sec">サーブのコース別の得点率（${pn}・入ったサーブ）</h3>${sceneT(sdir,'コース')}`:''}
  ${sides.length?`<h3 class="sec">${pn}のショット</h3><table class="cmp sc3 s4"><thead><tr><th></th><th>本数</th><th>ウィナー</th><th>ミス</th></tr></thead><tbody>${sides.map(([l,n,e,w])=>`<tr><th>${l}</th><td>${n}</td><td>${w}</td><td>${e}</td></tr>`).join('')}</tbody></table>`:''}
  ${ke.length?`<h3 class="sec">ショットの種類（本数／ミス）</h3><div class="bars">${ke.map(([k,[n,e]])=>`<div><span>${esc(k)}</span><i style="width:${n/mx*100}%"></i><span>${n}${e?`／${e}`:''}</span></div>`).join('')}</div>`:''}
  <h3 class="sec">${pn}のミスの外れ方</h3>
  <div class="bars">${et.map(([l,n])=>`<div><span>${l}</span><i style="width:${n/emx*100}%"></i><span>${n}</span></div>`).join('')}</div>`;
}

/* マップ：1試合ぶんの自分の打点・着弾点・サーブをコートに重ねる */
const MAPV=[['land','着弾点'],['hit','打点'],['line','打点→着弾点'],['serve','自分のサーブ'],['oserve','相手のサーブ'],['opp','相手の決め球・ミス']];
const MAPS=[['all','すべて'],['forehand','フォア'],['backhand','バック'],['smash','スマッシュ']];
const MAPR=[['all','すべて'],['win','ウィナー'],['err','ミス']];
function mapHTML(m,P,pn){
  const mp=rv.map, chips=(arr,k)=>`<div class="chipsel">${arr.map(([v,l])=>`<button class="b sm ${mp[k]===v?'sel':''}" type="button" data-act="rvm" data-v="${k}:${v}">${l}</button>`).join('')}</div>`;
  let inner='', info='', legend='';
  if(mp.v==='opp'){
    /* 相手の打球でポイントが終わった場所（自分のコート側）：相手のウィナー＝赤、相手のアウト＝緑 */
    const Q=P.filter(p=>p.opp_land_x!=null);
    inner=Q.map(p=>dotC(+p.opp_land_x,+p.opp_land_y,p.won?'win':'err')).join('');
    const w=Q.filter(p=>!p.won).length, o=Q.length-w;
    info=Q.length?`<p class="note">相手のウィナー ${w}・相手のアウト ${o}（位置の記録があるもの）</p>`:'<p class="note">この試合には相手の着弾点の記録がありません</p>';
    legend=`<span><i class="md err"></i>相手のウィナー</span><span><i class="md win"></i>相手のアウト</span>`;
  }else if(mp.v==='serve'||mp.v==='oserve'){
    const me=mp.v==='serve', S2=P.filter(p=>p.self_serving===me);
    const marks=[];
    S2.forEach(p=>{
      if(p.first_serve_x!=null)marks.push([+p.first_serve_x,+p.first_serve_y,p.first_serve_in?'s1':'flt']);
      if(p.second_serve_x!=null)marks.push([+p.second_serve_x,+p.second_serve_y,p.second_serve_in?'s2':'flt']);
    });
    inner=marks.map(([x,y,c])=>dotC(x,y,c,.28)).join('');
    const f1=S2.filter(p=>p.first_serve_in!=null);
    info=marks.length?`<p class="note">${me?pn:'相手'}のサーブ ${S2.length}ポイント：1st の確率 ${pctTxt(f1.filter(p=>p.first_serve_in).length,f1.length)}　ダブルフォルト ${S2.filter(p=>p.end_type==='double_fault').length}</p>`:'<p class="note">この試合にはサーブの位置の記録がありません</p>';
    legend=`<span><i class="md s1"></i>1st イン</span><span><i class="md s2"></i>2nd イン</span><span><i class="md flt"></i>フォルト</span>`;
  }else{
    const OS=ownShots(P).filter(x=>x.hit_x!=null).filter(x=>mp.side==='all'||shotSide(x)===mp.side).filter(x=>mp.res==='all'||x.res===mp.res);
    if(mp.v==='hit')inner=OS.map(x=>dotC(x.hit_x,x.hit_y,x.res)).join('');
    else if(mp.v==='land')inner=OS.filter(x=>x.land_x!=null).map(x=>dotC(x.land_x,x.land_y,x.res)).join('');
    else inner=OS.filter(x=>x.land_x!=null).map(x=>`<line class="ml ${x.res}" x1="${x.hit_x}" y1="${x.hit_y}" x2="${x.land_x}" y2="${x.land_y}"/>`).join('')+OS.filter(x=>x.land_x!=null).map(x=>dotC(x.land_x,x.land_y,x.res,.2)).join('');
    const L=OS.filter(x=>x.land_x!=null&&!outOf(x.land_x,x.land_y));
    const deep=L.filter(x=>x.land_y<=-6.4).length, dir=k=>OS.filter(x=>x.direction===k).length;
    const zc=k=>OS.filter(x=>x.hit_zone===k).length;
    info=OS.length?(mp.v==='hit'
      ?`<p class="note">${OS.length}本　打点：ネット ${zc('net')}・サービスライン ${zc('serviceline')}・ベースライン ${zc('baseline')}・フルバック ${zc('deep')}</p>`
      :`<p class="note">${OS.length}本（ウィナー ${OS.filter(x=>x.res==='win').length}・ミス ${OS.filter(x=>x.res==='err').length}）　入ったうち深い（サービスラインより奥） ${pctTxt(deep,L.length)}　クロス ${dir('cross')}・ストレート ${dir('straight')}・センター ${dir('center')}</p>`)
      :'<p class="note">この条件に合うショット（位置の記録があるもの）はありません</p>';
    legend=`<span><i class="md in"></i>つながった</span><span><i class="md win"></i>ウィナー</span><span><i class="md err"></i>ミス</span>`;
  }
  return `${chips(MAPV,'v')}${mp.v==='serve'||mp.v==='oserve'||mp.v==='opp'?'':chips(MAPS,'side')+chips(MAPR,'res')}
  ${rvCourt(inner)}<div class="mlg">${legend}</div>${info}`;
}

/* ポイント：一覧から選ぶと、サーブから最後のショットまでを順番に描く */
function rallySVG(p){
  let t=0, out='';
  const st=()=>`style="animation-delay:${t.toFixed(2)}s"`;
  [[p.first_serve_x,p.first_serve_y,p.first_serve_in],[p.second_serve_x,p.second_serve_y,p.second_serve_in]].forEach(([x,y,ok])=>{
    if(x==null)return;out+=`<g class="rp svm ${ok?'':'flt'}" ${st()}><circle cx="${x}" cy="${y}" r=".42"/>${ctxt(x,y,'S')}</g>`;t+=.6});
  p.shots.forEach(x=>{
    if(x.hit_x==null)return;
    out+=`<g class="rp hd" ${st()}><circle cx="${x.hit_x}" cy="${x.hit_y}" r=".42"/>${ctxt(x.hit_x,x.hit_y,x.shot_seq)}</g>`;t+=.25;
    if(x.land_x!=null){
      out+=`<line class="rpl" pathLength="1" ${st()} x1="${x.hit_x}" y1="${x.hit_y}" x2="${x.land_x}" y2="${x.land_y}"/>`;t+=.35;
      out+=`<g class="rp lx" ${st()}><circle cx="${x.land_x}" cy="${x.land_y}" r=".38"/>${ctxt(x.land_x,x.land_y,x.shot_seq)}</g>`;t+=.4;
    }
  });
  if(p.opp_land_x!=null)out+=`<g class="rp" style="animation-delay:${t.toFixed(2)}s">${dotC(+p.opp_land_x,+p.opp_land_y,p.won?'win':'err',.38)}</g>`;
  return out;
}
function ptsHTML(m,P){
  const SB=scoresBefore(P,m);
  const sel=rv.pi!=null&&P[rv.pi]?rv.pi:null;
  let panel='';
  if(sel!=null){
    const p=P[sel], b=SB[sel], has=p.shots.some(x=>x.hit_x!=null)||p.first_serve_x!=null;
    panel=`<div class="rpp">
      <p class="rph"><b>${sel+1}</b>　第${b.s.setNo}セット 第${b.s.gameNo}ゲーム　${esc(gameScoreJa(b.s,m))}　${p.self_serving?'自分':'相手'}のサーブ</p>
      ${has?rvCourt(rallySVG(p),'rpc'+(rv.play%2)):'<p class="note">このポイントには位置の記録がありません</p>'}
      <p class="rpe ${p.won?'w':'l'}">${p.won?'得点':'失点'}：${esc(endJaM(p,m))}${p.error_type&&ERR3.includes(p.end_type)?`（${Object.fromEntries(FAULTS)[p.error_type]}）`:''}${p.shots.length?`　自分のショット ${p.shots.length}本`:''}</p>
      <div class="row c3"><button class="b" type="button" data-act="rvpn" data-v="-1" ${sel===0?'disabled':''}>← 前</button><button class="b" type="button" data-act="rvplay">もう一度</button><button class="b" type="button" data-act="rvpn" data-v="1" ${sel===P.length-1?'disabled':''}>次 →</button></div>
    </div>`;
  }
  let list='', lastG='';
  P.forEach((p,i)=>{
    const b=SB[i], g=`第${b.s.setNo}セット 第${b.s.gameNo}ゲーム${b.tb?'（タイブレーク）':''}`;
    if(g!==lastG){list+=`<li class="rgh">${g}　${b.s.g[0]}-${b.s.g[1]}</li>`;lastG=g}
    list+=`<li><button class="rpi ${i===sel?'on':''}" type="button" data-act="rvpt" data-v="${i}"><span class="res ${p.won?'w':'l'}">${p.won?'得':'失'}</span><span class="rps">${esc(gameScoreJa(b.s,m))}</span><span class="rpt">${esc(endJaM(p,m))}</span></button></li>`;
  });
  return `${panel}<p class="note">ポイントを選ぶと、サーブから最後のショットまでを順番に描きます。</p><ul class="rpl2">${list}</ul>
  <details class="pedit"><summary>ショットの種類を確認・修正する</summary>
  <p class="note">試合中は、打点がネットゾーンならボレー、それ以外はストローク（スマッシュはスマッシュ）として記録しています。スライスやロブなどは、ここで直してください。</p>
  ${P.map((p,pi)=>p.shots.length?`<div class="pe"><p class="peh"><b>${pi+1}</b>　${p.won?'得点':'失点'}・${esc(endJaM(p,m))}</p>${p.shots.map((x,si)=>`<div class="pes"><span>${x.shot_seq}. ${ZONE_AB[x.hit_zone]||''}・${x.side?SIDE_JA[x.side]:'スマッシュ'}</span>${x.kind==='smash'?'<span class="pek">スマッシュ</span>':`<select data-sk="${pi}:${si}" aria-label="ショットの種類">${KINDS.map(([k,l])=>`<option value="${k}" ${x.kind===k?'selected':''}>${l}</option>`).join('')}</select>`}</div>`).join('')}</div>`:'').join('')}
  </details>`;
}
function summaryHTML(h){
  const m=h.match, P=h.points, pn=esc(m.player_name||'選手'), on=esc(m.opponent||'相手');
  const dur=m.started_at&&m.ended_at?Math.round((new Date(m.ended_at)-new Date(m.started_at))/60000):null;
  const tabs=[['num','数字'],['map','マップ'],['pt','ポイント']];
  return `<button class="lnk2" type="button" data-act="rvlist">← 試合一覧に戻る</button>
  <div class="sumh"><span class="res lg ${m.won?'w':'l'}">${m.won?'勝利':'敗戦'}</span>
    <p class="sc">${esc(setsText(m,P))}</p><p class="vs">${pn} vs ${on}</p>${tourText(m)?`<p class="sub">${esc(tourText(m))}</p>`:''}${m.venue||m.surface?`<p class="sub">${[m.venue,SURF_JA[m.surface]].filter(Boolean).map(esc).join('・')}</p>`:''}${wxText(m)?`<p class="sub">${esc(wxText(m))}</p>`:''}
    <p class="sub">${fmtDate(mDate(m))}・${esc(fmtRules(m))}・${P.length}ポイント${dur!==null?`・${dur}分`:''}</p></div>
  <div class="rvtabs">${tabs.map(([k,l])=>`<button class="${rv.tab===k?'on':''}" type="button" data-act="rvt" data-v="${k}">${l}</button>`).join('')}</div>
  ${rv.tab==='map'?mapHTML(m,P.filter(p=>!isAdj(p)),pn):rv.tab==='pt'?ptsHTML(m,P):numsHTML(m,P.filter(p=>!isAdj(p)),pn,on)}
  <button class="b" type="button" data-act="rvlist" style="width:100%;margin-top:18px">試合一覧に戻る</button>`;
}
function endJaM(p,m){
  const me=m.player_name||'選手', w=p.won;
  if(isAdj(p))return `スコアの修正（${w?me:'相手'}に1ポイント）`;
  return ({ace:w?`${me}のエース`:'相手のエース',double_fault:w?'相手のダブルフォルト':`${me}のダブルフォルト`,
    winner:isRetAce(p)?(w?`${me}のリターンエース`:'相手のリターンエース'):w?`${me}のウィナー`:'相手のウィナー',forced_error:w?'相手のフォーストエラー':`${me}のフォーストエラー`,
    unforced_error:w?'相手のアンフォーストエラー':`${me}のアンフォーストエラー`,return_error:w?'相手のリターンミス':`${me}のリターンミス`})[p.end_type]||'';
}
function renderReview(){
  const el=$('phase');FLIP=false;
  /* 一覧・試合・タブを開いたときだけ一番上へ。マップの絞り込みなどでは位置を保つ */
  if(rvTop){document.querySelector('main').scrollTop=0;rvTop=false}
  if(rv.id){const h=H.find(x=>x.match.id===rv.id);if(h){el.innerHTML=summaryHTML(h);return}rv.id=null}
  const names=[...new Map(H.map(h=>[h.match.player_id||'',h.match.player_name||'選手'])).entries()];
  const list=H.filter(h=>rv.pid==='all'||(h.match.player_id||'')===rv.pid).sort((a,b)=>(mDate(b.match)+(b.match.started_at||'')).localeCompare(mDate(a.match)+(a.match.started_at||'')));
  el.innerHTML=`<button class="lnk2" type="button" data-act="gohome">← ホーム</button><h2>試合を振り返る</h2>
  ${names.length>1?`<div class="chipsel">${[['all','すべて'],...names].map(([id,n])=>`<button class="b sm ${rv.pid===id?'sel':''}" type="button" data-act="rvp" data-v="${esc(id)}">${esc(n)}</button>`).join('')}</div>`:''}
  ${list.length?`<ul class="rl pl">${list.map(h=>{const m=h.match;return `<li><button class="pr" type="button" data-act="rvo" data-v="${esc(m.id)}"><span class="res ${m.won?'w':'l'}">${m.won?'勝':'敗'}</span>${esc(m.player_name||'選手')} vs ${esc(m.opponent||'相手')}<small>${fmtDate(mDate(m))}${tourText(m)?'・'+esc(tourText(m)):''}　${esc(setsText(m,h.points))}</small></button></li>`}).join('')}</ul>`:'<p class="note">まだ試合の記録がありません</p>'}`;
}
/* ---------- 選手ごとの統計 ---------- */
let stP=null, stF={mode:'all',from:'',to:''};
const PER=[['all','全期間'],['d30','直近30日'],['d90','直近90日'],['year','今年'],['custom','期間を指定']];
function renderStats(){
  const el=$('phase');document.querySelector('main').scrollTop=0;
  const head='<button class="lnk2" type="button" data-act="gohome">← ホーム</button><h2>選手ごとの統計</h2>';
  const names=[...new Map(H.map(h=>[h.match.player_id||'',h.match.player_name||'選手'])).entries()];
  if(!names.length){el.innerHTML=head+'<p class="note">まだ試合の記録がありません</p>';return}
  if(stP===null||!names.some(x=>x[0]===stP)){const last=H.slice().sort((a,b)=>(mDate(b.match)+(b.match.started_at||'')).localeCompare(mDate(a.match)+(a.match.started_at||'')))[0];stP=last.match.player_id||''}
  /* 期間で絞り込む（日付は試合を始めた日） */
  const today=ymd(), day=864e5;
  const from=stF.mode==='d30'?ymd(Date.now()-29*day):stF.mode==='d90'?ymd(Date.now()-89*day):stF.mode==='year'?today.slice(0,4)+'-01-01':stF.mode==='custom'?stF.from:'';
  const to=stF.mode==='custom'?stF.to:'';
  const sl=d=>d.replace(/-/g,'/');
  const perLabel=stF.mode==='all'?'全期間':`${from?sl(from):'最初'}〜${sl(to||today)}`;
  const hs=H.filter(h=>(h.match.player_id||'')===stP).filter(h=>{const d=mDate(h.match);return (!from||d>=from)&&(!to||d<=to)}).sort((a,b)=>(mDate(a.match)+(a.match.started_at||'')).localeCompare(mDate(b.match)+(b.match.started_at||'')));
  const pn=esc((names.find(x=>x[0]===stP)||[])[1]||'選手');
  /* 開始日と終了日は、前後が逆になる日付を選べないように min/max を付ける */
  const top=`${names.length>1?`<div class="chipsel">${names.map(([id,nm])=>`<button class="b sm ${stP===id?'sel':''}" type="button" data-act="spp" data-v="${esc(id)}">${esc(nm)}</button>`).join('')}</div>`:''}
  <div class="lbl">期間</div><div class="chipsel" style="margin-top:0">${PER.map(([k,l])=>`<button class="b sm ${stF.mode===k?'sel':''}" type="button" data-act="spr" data-v="${k}">${l}</button>`).join('')}</div>
  ${stF.mode==='custom'?`<div class="addp2 per"><label>開始日<input id="stFrom" type="date" value="${esc(stF.from)}" max="${esc(stF.to||today)}"></label><label>終了日<input id="stTo" type="date" value="${esc(stF.to)}" ${stF.from?`min="${esc(stF.from)}"`:''} max="${today}"></label></div>`:''}`;
  if(!hs.length){el.innerHTML=`${head}${top}<p class="note" style="margin-top:16px">${esc(perLabel)}に、${pn}の試合の記録はありません。</p>`;return}
  const PP=hs.flatMap(h=>h.points.filter(p=>!isAdj(p)).map(p=>({...p,_m:h.match})));
  const n=hs.length, wins=hs.filter(h=>h.match.won).length;
  const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  const W=(p,x)=>p.won===x, B=(p,x)=>p.ended_by_self===x;
  /* 回数は「合計（1試合平均）」 */
  const cnt=f=>x=>{const c=PP.filter(p=>f(p,x)).length;return `${c}<small>（1試合${(c/n).toFixed(1)}）</small>`};
  const rate=(fs,fw)=>x=>{const s=PP.filter(p=>fs(p,x)), w=s.filter(p=>fw(p,x)).length;return `${pct(w,s.length)}<small>（${w}/${s.length}）</small>`};
  const rows=[
    ['ポイント獲得率',rate(()=>true,(p,x)=>W(p,x))],
    ['1stサーブの確率',rate((p,x)=>p.self_serving===x,p=>p.first_serve_in)],
    ['1stサーブ時の得点率',rate((p,x)=>p.self_serving===x&&p.first_serve_in,(p,x)=>W(p,x))],
    ['2ndサーブ時の得点率',rate((p,x)=>p.self_serving===x&&p.first_serve_in===false,(p,x)=>W(p,x))],
    ['リターン時の得点率',rate((p,x)=>p.self_serving!==x,(p,x)=>W(p,x))],
    ['ブレークポイントを取った率',rate((p,x)=>!p.is_tiebreak&&p.self_serving!==x&&gameWon(p._m,(x?p.self_score:p.opp_score)+1,x?p.opp_score:p.self_score),(p,x)=>W(p,x))],
    ['エース',cnt((p,x)=>p.self_serving===x&&p.end_type==='ace')],
    ['ダブルフォルト',cnt((p,x)=>p.self_serving===x&&p.end_type==='double_fault')],
    ['ウィナー',cnt((p,x)=>p.end_type==='winner'&&B(p,x))],
    ['フォーストエラー',cnt((p,x)=>p.end_type==='forced_error'&&B(p,x))],
    ['アンフォーストエラー',cnt((p,x)=>p.end_type==='unforced_error'&&B(p,x))],
    ['リターンミス',cnt((p,x)=>p.end_type==='return_error'&&B(p,x))]
  ];
  /* ショットの種類ごとの本数とミス率 */
  const ERR=['forced_error','unforced_error','return_error'], sk={};
  PP.forEach(p=>{const L=p.shots.length;p.shots.forEach((x,i)=>{const k=(x.side?SIDE_JA[x.side]+'・':'')+KIND_JA[x.kind];sk[k]=sk[k]||[0,0];sk[k][0]++;if(i===L-1&&p.ended_by_self&&ERR.includes(p.end_type))sk[k][1]++})});
  const ske=Object.entries(sk).sort((a,b)=>b[1][0]-a[1][0]), mx=Math.max(1,...ske.map(e=>e[1][0]));
  const errs=PP.filter(p=>p.ended_by_self&&ERR.includes(p.end_type));
  const et=FAULTS.map(([k,l])=>[l,errs.filter(p=>p.error_type===k).length]), emx=Math.max(1,...et.map(e=>e[1]));
  /* 条件別：試合数・勝率・1stサーブの確率 */
  const cond=(label,key,map)=>{
    const g={};hs.forEach(h=>{const k=h.match[key];if(!k)return;(g[k]=g[k]||[]).push(h)});
    const e=Object.entries(g);if(!e.length)return '';
    return `<h3 class="sec">${label}</h3><table class="cmp"><thead><tr><th></th><th>試合</th><th>勝率</th><th>1st確率</th></tr></thead><tbody>${e.map(([k,arr])=>{const sp=arr.flatMap(h=>h.points).filter(p=>p.self_serving);return `<tr><th>${esc(map[k]||k)}</th><td>${arr.length}</td><td>${pct(arr.filter(h=>h.match.won).length,arr.length)}</td><td>${pct(sp.filter(p=>p.first_serve_in).length,sp.length)}</td></tr>`}).join('')}</tbody></table>`;
  };
  el.innerHTML=`${head}
  ${top}
  <div class="sumh"><p class="vs">${pn}</p><p class="sub">${esc(perLabel)}</p><p class="sc">${wins}勝 ${n-wins}敗</p><p class="sub">勝率 ${pct(wins,n)}・${n}試合・${PP.length}ポイント</p>
    <div class="form">${hs.slice(-10).reverse().map(h=>`<span class="res ${h.match.won?'w':'l'}">${h.match.won?'勝':'敗'}</span>`).join('')}</div><p class="note">直近${Math.min(10,n)}試合（左が新しい）</p></div>
  <h3 class="sec">主な数字（通算）</h3>
  <table class="cmp"><thead><tr><th></th><th>${pn}</th><th>対戦相手</th></tr></thead><tbody>${rows.map(([l,f])=>`<tr><th>${l}</th><td>${f(true)}</td><td>${f(false)}</td></tr>`).join('')}</tbody></table>
  <h3 class="sec">ショットごとのミス率</h3>
  <div class="bars">${ske.length?ske.map(([k,[c,e]])=>`<div><span>${esc(k)}</span><i style="width:${c/mx*100}%"></i><span>${pct(e,c)}</span></div>`).join(''):'<p class="note">ショットの記録がありません</p>'}</div>
  <p class="note">棒の長さが打った本数、右の数字が「そのショットでミスして終わった割合」です。</p>
  <h3 class="sec">ミスの外れ方</h3>
  <div class="bars">${et.map(([l,c])=>`<div><span>${l}</span><i style="width:${c/emx*100}%"></i><span>${c}</span></div>`).join('')}</div>
  ${cond('サーフェス別','surface',SURF_JA)}${cond('天気別','weather',WEATHER_JA)}${cond('風別','wind',WIND_JA)}
  <p class="note">対戦相手の列は、この選手と対戦した相手全員の合計です。</p>`;
}
$('phase').addEventListener('change',e=>{
  const t=e.target;if(t.id!=='stFrom'&&t.id!=='stTo')return;
  stF[t.id==='stFrom'?'from':'to']=t.value;
  if(stF.from&&stF.to&&stF.from>stF.to){if(t.id==='stFrom')stF.to=stF.from;else stF.from=stF.to} /* 前後が逆にならないようにそろえる */
  renderPhase();
});
const locked=()=>performance.now()<lockUntil;
function renderPhase(){
  $('undo').disabled=!canUndo();
  /* コートの向きの反転ボタン（試合中だけ） */
  const fv=view==='match'&&S&&S.match&&!replay(S.points,S.match).over;
  $('flipView').hidden=!fv;$('bar').classList.toggle('flipon',fv);
  document.body.classList.toggle('home',view!=='match');
  vLayout();
  document.body.classList.toggle('homev',view==='home');
  if(view!=='match'){$('phase').classList.remove('rally','pend','colsui','courtui','landui');view==='home'?renderHome():view==='stats'?renderStats():renderReview();return}
  vSync();
  const stg=S.draft.stage+':'+S.points.length;if(stg!==lastStage){lastStage=stg;lockUntil=performance.now()+300}
  const s=renderSB(), f=S.match, d=S.draft, el=$('phase');
  el.classList.remove('rally','pend','colsui','courtui','landui');
  if(s.over){
    el.innerHTML=`<div class="fin"><img class="fico" src="/img/icon-128.webp" width="64" height="64" alt=""><h2>${s.won?'勝利':'敗戦'}</h2><p class="sub">${s.sets.map(x=>`${x.self}-${x.opp}`).join('　')}</p><p class="sub">${S.points.length}ポイントを記録しました。</p><div class="row c2"><button class="b" type="button" data-act="showdata">${ic('chart')}データを見る</button><button class="b pri" type="button" data-act="gohome">${ic('home')}ホームへ</button></div></div>`;
    return;
  }
  const me=serverSelf(s,f), who=me?esc(PN()):'相手', pn=esc(PN());
  /* 以前の入力方式で保存された途中の状態は、ラリーの入力に戻す */
  if(d.pend||d.cpend||d.stage==='dir'||d.stage==='err'||(d.stage==='end'&&!d.autoErr)){
    delete d.pend;delete d.cpend;if(d.stage!=='serve1'&&d.stage!=='serve2')d.stage='rally';save();
  }
  if(PR&&S.points.length){prDone(el);return}
  if(d.stage==='serve1'||d.stage==='serve2')renderServeCourt(el,d,me,s);
  else renderRally(el,d,me);
  if(PR)prDecorate();
}

/* ---------- 操作の練習（1ポイント）：指示に従って入力する。記録はどこにも残さない ---------- */
let PR=null;
const NOSTORE=new Proxy({},{get:()=>()=>{}});
/* ポイントの終わり方の練習：迷いやすい4つを順に。ok＝記録された内容が指示どおりか */
const isErr=p=>p.end_type==='forced_error'||p.end_type==='unforced_error';
const PR_LESSONS=[
  {t:'相手のネットミス',ok:p=>p.won&&isErr(p)&&p.opp_land_x==null,
    msg:'<b>④ ポイントの終わり</b>：相手の打球がネットを越えませんでした（ネットにかかった、届かなかった）。<b>相手のコート</b>に指を置き、<b>ネットの方向</b>（相手のネットミス）へ動かして離してください。',
    area:[-4.115,-2.6,4.115,0]},
  {t:'自分のウィナー',ok:p=>p.won&&p.end_type==='winner',
    msg:'<b>④ ポイントの終わり</b>：自分の打球に相手が届きませんでした。自分の着弾点はもう置いてあるので、<b>相手のコート</b>に指を置き、<b>ネットから遠ざかる方向</b>（自分のウィナー）へ動かして離してください。',
    area:[-4.115,-11.89,4.115,-2.6]},
  {t:'相手のアウト',ok:p=>p.won&&isErr(p)&&p.opp_land_x!=null,
    msg:'<b>④ ポイントの終わり</b>：相手の打球がアウトになりました。<b>自分のコートのベースラインの後ろ</b>（相手の打球が落ちた所）に指を置き、<b>リングの下</b>（相手のアウト）へ動かして離してください。',
    area:[-4.115,12.3,4.115,14.5]},
  {t:'相手のウィナー',ok:p=>!p.won&&p.end_type==='winner',
    msg:'<b>④ ポイントの終わり</b>：相手の打球に自分が届きませんでした。<b>自分のコートの中</b>（相手の打球が落ちた所）に指を置き、<b>リングの下</b>（相手のウィナー）へ動かして離してください。',
    area:[-4.115,1,4.115,11.4]},
  {t:'自分のアウト',ok:p=>!p.won&&isErr(p),own:true,
    msg:'',area:[-4.115,-14.5,4.115,-12.3]},
];
function prStart(k){
  PR={bak:S,store,k:k||0};store=NOSTORE;
  S=newMatch({player_name:'自分',opponent:'相手',best_of:1,games_per_set:6,tb_at:'n',deuce:'ad',self_served_first:true,kind:'practice'});
  view='match';confirmDiscard=false;
}
function prEnd(){if(!PR)return;S=PR.bak;store=PR.store;PR=null;view='home'}
/* 今の入力の状態から、次にやることを決める（1つ戻るで戻っても、その場面の案内に戻る） */
function prMsg(){
  const d=S.draft, n=d.shots.length, tag='<span class="prtag">練習</span>';
  if(d.stage==='serve1')return tag+'<b>① 自分のサーブ</b>：光っている四角（サービスボックス）の中に指を置いて、離してください。';
  if(d.stage==='serve2')return tag+'<b>フォルトでした</b>。2本目のサーブです。光っている四角の中に指を置いて、離してください。';
  const own=PR_LESSONS[PR.k].own, kt=`<span class="prk">終わり方 ${PR.k+1}/${PR_LESSONS.length}：${PR_LESSONS[PR.k].t}</span>`;
  if(d.lpend)return tag+(own?kt+'<b>③ 着弾点</b>：自分が打ったボールがアウトになりました。落ちた所に指を置いて、離してください。今回は<b>相手のベースラインの後ろ</b>（コートの外）に。'
    :'<b>③ 着弾点</b>：自分が打ったボールが落ちた所に指を置いて、離してください。今回は<b>相手のコートの中</b>に。');
  if(d.stage==='end'&&d.autoErr&&!d.oppOut)return tag+(own?kt+'<b>④ 自分のミスの種類</b>：着弾点をコートの外に置くと、自動で自分のミス（アウト）になります。下のパネルで選んでください。迷ったら<b>アンフォースト</b>（体勢が整っていたのにミスした）。'
    :'アウトになりました（自分のミス）。今回は<b>1つ戻る</b>を押して、相手のコートの中に置き直してください。');
  if(d.stage==='end'&&d.oppOut)return tag+(PR.k===0||PR.k===2?'':'<b>練習の指示と違う終わり方です</b>。<b>1つ戻る</b>で戻せます。続けるなら、')+'<b>⑤ 相手のミスの種類</b>：下のパネルで選んでください。迷ったら<b>アンフォースト</b>（体勢が整っていたのにミスした）。';
  if(!n)return tag+'<b>② 自分の打点</b>：相手が返してきました。自分のコートの打った位置に指を置き、<b>右（フォア）</b>へ動かして離してください。';
  return tag+kt+PR_LESSONS[PR.k].msg;
}
/* 練習：今の手順で指を置く場所を、サーブのときと同じように点滅させる（ほかは少し暗く）。座標は自分から見た向き（m） */
function prArea(){
  const d=S.draft;
  if(d.stage!=='rally')return null;
  if(d.lpend)return PR_LESSONS[PR.k].own?PR_LESSONS[PR.k].area:[-4.115,-11.89,4.115,0]; /* ③ 着弾点：相手のコート全体（自分のアウトの練習はベースラインの後ろ） */
  if(!d.shots.length)return [-4.115,0,4.115,11.89];   /* ② 打点：自分のコート全体 */
  return PR_LESSONS[PR.k].area;                       /* ④ ポイントの終わり：練習ごとの場所 */
}
function prDecorate(){
  const a=prArea(), fl=$('fl'), l=document.querySelector('#phase .lmsg');
  if(l){
    l.classList.add('prmsg');l.innerHTML=prMsg();
    /* 案内は、指を置く場所と反対側に出す（相手のコート＝画面の上なら下に。反転中は逆） */
    const opp=a?a[3]<=0:(S.draft.stage==='serve1'||S.draft.stage==='serve2');
    l.classList.toggle('bot',opp!==FLIP);
  }
  if(!a||!fl)return;
  fl.insertAdjacentHTML('afterbegin',`<rect class="sdim" x="-30" y="-40" width="60" height="80"/><rect class="sbox" x="${a[0]}" y="${a[1]}" width="${a[2]-a[0]}" height="${a[3]-a[1]}"/>`);
}
function prDone(el){
  const pt=S.points[S.points.length-1], L=PR_LESSONS[PR.k], ok=L.ok(pt), nx=PR_LESSONS[PR.k+1];
  el.classList.remove('rally','courtui','landui');
  const list=PR_LESSONS.map((x,i)=>`<li class="${i<PR.k||(i===PR.k&&ok)?'on':''}${i===PR.k?' cur':''}">${esc(x.t)}</li>`).join('');
  el.innerHTML=`<div class="prdone"><div><span class="prtag prtl">練習</span></div>
    <h2>${ok?`「${esc(L.t)}」の入力ができました`:'指示と違う終わり方になりました'}</h2>
    <p>記録された内容：<b>${esc(endJa(pt))}</b>${ok?'':`<br>今回の練習は<b>${esc(L.t)}</b>です。もう一度やってみましょう。`}</p>
    <ol class="prsteps">${list}</ol>
    <p class="note">${nx&&ok?`次は「${esc(nx.t)}」です。`:''}${!nx&&ok?'迷いやすい5つの終わり方を練習しました。':''}ほかの終わり方（エース、自分のミスなど）は、アプリの使い方の「ポイントの終わらせ方」にまとめています。練習の入力はどこにも残りません。</p>
    <div class="row c2">${ok&&nx?`<button class="b" type="button" data-act="prEnd">練習を終える</button><button class="b pri" type="button" data-act="prNext">次の練習へ</button>`
      :`<button class="b" type="button" data-act="${ok?'prFirst':'prAgain'}">${ok?'最初から':'もう一度'}</button><button class="b ${ok?'pri':''}" type="button" data-act="prEnd">練習を終える</button>`}</div></div>`;
}

const cRings=L=>`<div class="cgd" id="cgd" hidden>${ringSVG(L)}</div>`;

/* D：コート（実寸の比率、単位 m）。x：センター＝0・右がプラス、y：ネット＝0・ベースライン＝11.89 */
/* 表示する範囲：最低でも左右 ±7.5m・ネットから 18m（ベースラインの後ろ約6m）。画面の縦横比に合わせて広げ、余白なく埋める */
let CW=7.5, CH=18;
let VB=null, vbAnim=0;
function fitCoord(anim){
  const sv=$('cfield');if(!sv)return;
  const r=sv.parentNode.getBoundingClientRect();if(!r.width||!r.height)return;
  const a=r.height/r.width;
  /* コートをできるだけ大きく：左右はダブルスのサイドライン＋約0.5m、ネットの前後 15m のどちらかいっぱいまで */
  let w=11.8,h=w*a;if(h<30){h=30;w=h/a}
  const to=[-w/2,-h/2,w,h];CW=w/2;CH=h/2;
  const set=v=>{sv.setAttribute('viewBox',v.map(n=>n.toFixed(3)).join(' '));VB=v};
  /* ゾーン名は表示の左端から少し右（0.8m）に */
  sv.querySelectorAll('.zt').forEach(t=>t.setAttribute('x',(-CW+0.8).toFixed(2)));
  cancelAnimationFrame(vbAnim);
  if(!anim||!VB){set(to);return}
  const from=VB.slice(), t0=performance.now(), D=180;
  set(from);
  const step=t=>{const k=Math.min(1,(t-t0)/D), e=1-Math.pow(1-k,3);set(from.map((f,i)=>f+(to[i]-f)*e));if(k<1)vbAnim=requestAnimationFrame(step)};
  vbAnim=requestAnimationFrame(step);
}
const ZB=[3.2,9.15,13.4];
/* ゾーンの境目（m）：N｜S｜B｜FB */
const zoneOfY=y=>y<ZB[0]?'net':y<ZB[1]?'serviceline':y<ZB[2]?'baseline':'deep';
/* 着弾点がアウトか：ネットを越えていない＝ネット、シングルスのサイドラインの外＝横、相手のベースラインの外＝奥（両方なら、はみ出しの大きいほう） */
/* イン／アウト：ボールがラインに少しでも触れていればイン（テニスのルール）。コートの寸法はラインの外側の端までなので、
   ボールの中心がラインの外側の端からボールの半径（約3.3cm）以内ならイン。センターサービスライン（幅5cm）はどちらのボックスにも含む */
const BALL_R=0.033, CL_HALF=0.025;
const r2=v=>Math.round(v*100)/100; /* 位置は1cm単位 */
function outOf(lx,ly){
  if(ly>=0)return 'net';
  const ox=Math.abs(lx)-4.115-BALL_R, oy=-ly-11.89-BALL_R;
  if(ox<=0&&oy<=0)return null;
  return oy>=ox?'long':'wide';
}
/* 着弾点から：センター（シングルス幅の真ん中1/3）／打点と同じ側＝ストレート／反対側＝クロス */
function landJudge(x0,lx){
  if(Math.abs(lx)<1.37)return 'center';
  if(Math.abs(x0)<1)return 'cross';
  return Math.sign(lx)===Math.sign(x0)?'straight':'cross';
}
/* コートのライン（両面）とネット。入力画面と振り返りで共通 */
function courtLinesSVG(){
  const ln=(x1,y1,x2,y2,w=.08)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`;
  /* 寸法はラインの外側の端まで：線の外側の端が寸法の位置に来るよう、線の中心を内側へ半分ずらす */
  const half=k=>`${ln(-5.435,0,-5.435,k*11.89,.1)}${ln(5.435,0,5.435,k*11.89,.1)}${ln(-4.075,0,-4.075,k*11.89)}${ln(4.075,0,4.075,k*11.89)}${ln(-4.115,k*6.36,4.115,k*6.36)}${ln(0,0,0,k*6.4)}${ln(-5.485,k*11.83,5.485,k*11.83,.12)}${ln(0,k*11.6,0,k*11.89)}`;
  return `<g class="ln">${half(1)}${half(-1)}</g><line class="netl" x1="-6.4" y1="0" x2="6.4" y2="0"/>`;
}
function coordSVG(d,ret,sv){
  /* 着弾点（番号つき）と、打点からの線 */
  const lands=d.shots.filter(x=>x.land_x!=null).map(x=>`<line class="trail" x1="${x.hit_x}" y1="${x.hit_y}" x2="${x.land_x}" y2="${x.land_y}"/><g class="lx"><circle cx="${x.land_x}" cy="${x.land_y}" r=".38"/>${ctxt(x.land_x,x.land_y,x.shot_seq)}</g>`).join('');
  const dots=d.shots.filter(x=>x.hit_x!=null).map(x=>`<g class="hd"><circle cx="${x.hit_x}" cy="${x.hit_y}" r=".42"/>${ctxt(x.hit_x,x.hit_y,x.shot_seq)}</g>`).join('');
  const lp=d.lpend, cur=lp?`<line id="lline" class="lline" x1="${lp.x}" y1="${lp.y}" x2="${lp.x}" y2="${lp.y}"/><circle class="cur pulse" cx="${lp.x}" cy="${lp.y}" r=".55"/>`:'';
  return `<svg id="cfield" data-flip="${FLIP?1:0}" viewBox="${-CW} -0.3 ${CW*2} ${CH+0.3}" preserveAspectRatio="xMidYMid meet"><g id="fl"${FLIP?' transform="rotate(180)"':''}>
    ${ret?`<rect class="noz" x="-30" y="0" width="60" height="${ZB[0]}"/>`:''}
    ${courtLinesSVG()}<text class="opp" x="0" y="-12.9"${upr(0,-12.9)}>相手のコート</text>
    ${sv?`<rect class="sdim" x="-30" y="-40" width="60" height="80"/><rect class="sbox" x="${sv.box[0]}" y="${sv.box[1]}" width="${sv.box[2]-sv.box[0]}" height="${sv.box[3]-sv.box[1]}"/>`:''}
    ${[[d.s1x,d.s1y,d.first_serve_in===false,d.stage!=='serve1'],[d.s2x,d.s2y,d.second_serve_in===false,d.stage!=='serve1'&&d.stage!=='serve2']].filter(v=>v[0]!=null&&v[3]).map(([x,y,f])=>`<g class="svm ${f?'flt':''}"><circle cx="${x}" cy="${y}" r=".42"/>${ctxt(x,y,'S')}</g>`).join('') /* サーブの着弾点は「S」。フォルトは薄く */}
    ${lands}${dots}${cur}<circle class="tmp" id="ctmp" r=".5" cx="-99" cy="-99"/>
  </g></svg>`;
}

/* ---------- コートの向き（A・B）：自分のコートを手前／奥に。チェンジコートで自動的に入れ替わり、ボタンで手動でも直せる ----------
   保存する座標はいつも「自分から見た向き」。画面に描くときと、指の位置を読むときだけ 180° 回す */
let FLIP=false;
const flipKey=()=>'tenico-flip-'+(S&&S.match?S.match.id:'');
const flipBase=()=>{try{return localStorage.getItem(flipKey())==='1'}catch(e){return false}};
const setFlipBase=v=>{try{localStorage.setItem(flipKey(),v?'1':'0')}catch(e){}};
/* これまでのチェンジコートの回数：各セットの奇数ゲームの後（セットの最後が奇数ゲームならそこで）、タイブレークは6ポイントごと */
function changeovers(s,f){
  let n=0;
  for(const x of s.sets){n+=Math.ceil((x.self+x.opp)/2);if(x.tb)n+=Math.floor((x.tb[0]+x.tb[1]-1)/6)}
  if(s.over)return n;
  const pts=s.p[0]+s.p[1];
  if(isMTB(s,f))return n+Math.floor(pts/6);
  n+=Math.ceil((s.g[0]+s.g[1])/2);
  if(isTB(s,f))n+=Math.floor(pts/6);
  return n;
}
const calcFlip=()=>!!(S&&S.match)&&((changeovers(replay(S.points,S.match),S.match)%2===1)!==flipBase());
/* 反転中は文字だけ逆さにならないよう、その場で回し戻す */
const upr=(x,y)=>FLIP?` transform="rotate(180 ${x} ${y})"`:'';
/* 丸の中の文字：とても小さい文字サイズ（0.5px）だと iPhone の Safari で文字が上にずれるので、10倍の大きさで書いて縮める。縦の中央はベースラインを下げて合わせる */
const ctxt=(x,y,t)=>`<text transform="translate(${x} ${y})${FLIP?' rotate(180)':''} scale(.1)" dy=".36em">${t}</text>`;
/* 指の位置 → 自分から見た座標（反転していても同じ） */
const fieldPt=e=>{const g=$('fl'), pt=$('cfield').createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(g.getScreenCTM().inverse())};
const fieldToScreen=(x,y)=>{const g=$('fl'), pt=$('cfield').createSVGPoint();pt.x=x;pt.y=y;return pt.matrixTransform(g.getScreenCTM())};

/* E：サーブも着弾点に指を置くだけ。入るべきサービスボックスはスコアから決まる（デュースサイド＝合計ポイントが偶数）
   座標は選手から見た向き（右がプラス、相手コート側がマイナス）。選手のサーブは相手コートの対角のボックス、相手のサーブは選手側のボックス */
let serveCtx=null;
function serveBox(me,s){
  const deuce=(s.p[0]+s.p[1])%2===0;
  return me?(deuce?[-4.115,-6.4,0,0]:[0,-6.4,4.115,0]):(deuce?[0,0,4.115,6.4]:[-4.115,0,0,6.4]);
}
/* 判定：イン（コースはセンターライン寄りから センター／ボディ／ワイド）、ネット（ネットを越えない）、奥（サービスラインの外）、横（ボックスの横の外） */
function serveJudge(me,box,x,y){
  if(me?y>=0:y<=0)return {fault:'net'};
  /* ボックスの線に触れていればイン：外側の線はボールの半径、センターサービスラインは線の半分＋ボールの半径だけ広げる */
  const tol=v=>v===0?CL_HALF+BALL_R:BALL_R;
  const [x1,y1,x2,y2]=box, ox=Math.max(x1-tol(x1)-x,x-x2-tol(x2),0), oy=me?Math.max(y1-BALL_R-y,0):Math.max(y-y2-BALL_R,0);
  if(ox>0||oy>0)return {fault:oy>=ox?'long':'wide'};
  const a=Math.abs(x);return {dir:a<1.37?'t':a<2.74?'body':'wide'};
}
function renderServeCourt(el,d,me,s){
  FLIP=calcFlip();
  const box=serveBox(me,s), n=d.stage==='serve1'?'1st':'2nd';
  serveCtx={me,box};
  const prev=d.stage==='serve2'?`（1st：${FAULTS.find(x=>x[0]===d.first_fault_type)[1]}）`:'';
  el.innerHTML=`<div class="court coord land serving" id="court">${coordSVG(d,false,{box})}<p class="lmsg"><b>${me?'自分':'相手'}の${n}サーブ</b>　落ちた位置に指を置く${prev}</p></div>`;
  el.classList.add('rally','courtui','landui');
  fitCoord();
}

/* ラリー（ショット入力）：コート全体を表示したまま、打点と着弾点に指を置く */
function renderRally(el,d,me){
  const ret=!me&&!d.shots.length; /* リターン：ネット付近からは打てず、スマッシュも選べない */
  FLIP=calcFlip();
  /* 打点 → リング（スマッシュ/バック/フォア）→ 着弾点 */
  const L=lefty()!==FLIP /* 奥にいる自分はこちらを向くので、見た目の左右が逆になる */, lp=d.lpend;
  /* 案内文：次にできることを場面に合わせて（打点を待つ間は、返球と決まった場合の両方） */
  const lastLanded=d.shots.length&&d.shots[d.shots.length-1].land_x!=null;
  const msg=lp?`<b>自分のショット（${esc(ZONE_AB[lp.zone])}・${lp.side==='smash'?'スマッシュ':SIDE_JA[lp.side]}）</b>　落ちた位置に指を置く`
    :ret?'<b>自分のリターン</b>　打った位置に指を置く'
    :(me&&!d.shots.length)||lastLanded?'<b>返ってきた</b>→自分のコート　<b>決まった</b>→相手のコート'
    :'<b>自分のショット</b>　打った位置に指を置く';
  const autoE=d.stage==='end'&&d.autoErr&&(!d.won||d.oppOut);
  let epop='';
  if(autoE&&d.won){
    /* 相手の打球が自分のコートのアウトに落ちた：聞くのはフォースト／アンフォーストだけ（自分のサーブ直後ならリターンミス） */
    const fj=Object.fromEntries(FAULTS)[d.autoErr], n=d.shots.length;
    epop=`<div class="epop"><p><b>相手のミス（${fj}）</b>　で得点</p><div class="row ${me&&n===0?'':'c2'}">${me&&n===0
      ?`<button class="b ok" type="button" data-act="enderr" data-v="return_error|${d.autoErr}">相手のリターンミス</button>`
      :`<button class="b ok" type="button" data-act="enderr" data-v="forced_error|${d.autoErr}">フォースト</button><button class="b ok" type="button" data-act="enderr" data-v="unforced_error|${d.autoErr}">アンフォースト</button>`}</div><p class="note">違うときは「1つ戻る」</p></div>`;
  }else if(autoE){
    const fj=Object.fromEntries(FAULTS)[d.autoErr], n=d.shots.length;
    epop=`<div class="epop"><p><b>${fj}</b>　自分のミスで失点</p><div class="row ${!me&&n===1?'':'c2'}">${!me&&n===1
      ?`<button class="b ng" type="button" data-act="enderr" data-v="return_error|${d.autoErr}">リターンミス</button>`
      :`<button class="b ng" type="button" data-act="enderr" data-v="forced_error|${d.autoErr}">フォースト</button><button class="b ng" type="button" data-act="enderr" data-v="unforced_error|${d.autoErr}">アンフォースト</button>`}</div><p class="note">違うときは「1つ戻る」</p></div>`;
  }
  el.innerHTML=`<div class="court coord land ${lp?'landing':''} ${FLIP?'flip':''}" id="court">${coordSVG(d,ret)}${cRings(L)}${epop}<p class="lmsg">${autoE?`<b>${d.won?'相手':'自分'}のミス</b>　終わり方を選ぶ`:msg}</p></div>`;
  el.classList.add('rally','courtui','landui');
  fitCoord();
}

/* ---------- 操作 ---------- */
const bucket=n=>n<=3?'1-3':n<=6?'4-6':n<=9?'7-9':'10+';
function commit(){
  const f=S.match, s=replay(S.points,f), d=S.draft, me=serverSelf(s,f), id=uid();
  const last=d.shots[d.shots.length-1];
  let side=null, kind=null;
  if(['ace','double_fault'].includes(d.end_type))kind='serve';
  else if(d.ended_by_self&&last){side=last.side;kind=last.kind}
  const pt={id,match_id:f.id,match_seq:S.points.length+1,set_number:s.setNo,game_number:s.gameNo,point_number:s.pointNo,is_tiebreak:isTB(s,f),
    self_serving:me,self_score:s.p[0],opp_score:s.p[1],
    first_serve_in:d.first_serve_in,first_fault_type:d.first_fault_type,second_serve_in:d.second_serve_in,second_fault_type:d.second_fault_type,serve_direction:d.serve_direction,
    first_serve_x:d.s1x??null,first_serve_y:d.s1y??null,second_serve_x:d.s2x??null,second_serve_y:d.s2y??null,opp_land_x:d.olx??null,opp_land_y:d.oly??null,
    won:d.won,end_type:d.end_type,ended_by_self:d.ended_by_self,ending_shot_side:side,ending_shot_kind:kind,error_type:d.error_type,
    self_zone:d.self_zone,rally_bucket:d.rally_bucket,point_type:'normal',recorded_at:new Date().toISOString(),
    shots:d.shots.map(x=>({...x,id:uid(),point_id:id}))};
  S.points.push(pt);
  store.addPoint(pt);
  flashPt={won:pt.won,label:endJa(pt)};
  S.draft=newDraft();
  const after=replay(S.points,f);
  if(after.over){S.match.status='completed';S.match.won=after.won;S.match.ended_at=new Date().toISOString();store.putMatch(S.match)}
}
function act(a,v,t){
  const d=S.draft, f=S.match, me=serverSelf(replay(S.points,f),f);
  push();
  if(a==='serve'){
    /* フォルト（v＝ネット／奥／横）。2本目のフォルトはダブルフォルト */
    if(d.stage==='serve1'){d.first_serve_in=false;d.first_fault_type=v;d.stage='serve2'}
    else{d.second_serve_in=false;d.second_fault_type=v;d.won=!me;d.end_type='double_fault';d.ended_by_self=me;commit()}
  }else if(a==='servein'){
    if(d.stage==='serve1')d.first_serve_in=true;else d.second_serve_in=true;
    d.serve_direction=v;d.stage='rally';
  }else if(a==='endtype'){ /* ウィナー・エース（丸ボタン） */
    d.end_type=v;d.ended_by_self=d.won;prepZones(d,me);
  }else if(a==='enderr'){const [t2,x]=v.split('|');d.end_type=t2;d.error_type=x;d.ended_by_self=!d.won;prepZones(d,me)}
  else if(a==='gohome'){if(PR)prEnd();view='home';confirmDiscard=false}
  else if(a==='prStart'){prStart(0)}
  else if(a==='prAgain'){const b=PR;prEnd();prStart(b.k);PR.bak=b.bak;PR.store=b.store}
  else if(a==='prFirst'){const b=PR;prEnd();prStart(0);PR.bak=b.bak;PR.store=b.store}
  else if(a==='prNext'){const b=PR;prEnd();prStart(Math.min(b.k+1,PR_LESSONS.length-1));PR.bak=b.bak;PR.store=b.store}
  else if(a==='prEnd'){prEnd()}
  else if(a==='continue'){view='match'}
  else if(a==='newgame'){setDefaults=true;$('openSet').click()}
  else if(a==='discard'){confirmDiscard=true}
  else if(a==='syncRetry'){confirmDropFailed=false;store.retryFailed&&store.retryFailed()}
  else if(a==='syncDrop'){confirmDropFailed=true;renderSyncFail()}
  else if(a==='syncDropNo'){confirmDropFailed=false;renderSyncFail()}
  else if(a==='syncDropYes'){confirmDropFailed=false;store.clearFailed&&store.clearFailed()}
  else if(a==='discard-no'){confirmDiscard=false}
  else if(a==='discard-yes'){if(S.match.event_id)store.delMatch(S.match.id);S=newMatch({...S.match});confirmDiscard=false;save();setDefaults=true;$('openSet').click()}
  else if(a==='showdata'){$('openData').click()}
  else if(a==='roster'){openRoster()}
  else if(a==='help'){const s=$('helpSheet');s.classList.add('open');s.firstElementChild.scrollTop=0}
  else if(a==='review'){view='review';rv={pid:'all',id:null,tab:'num',map:{v:'land',side:'all',res:'all'},pi:null,play:0};rvTop=true}
  else if(a==='rvp'){rv.pid=v}
  else if(a==='pref'){renderPref();$('prefSheet').classList.add('open')}
  else if(a==='rvopen'){view='review';rv={pid:'all',id:v,tab:'num',map:{v:'land',side:'all',res:'all'},pi:null,play:0};rvTop=true}
  else if(a==='rvo'){rv.id=v;rv.tab='num';rv.pi=null;rvTop=true}
  else if(a==='rvt'){rv.tab=v;rvTop=true}
  else if(a==='rvm'){const [k,x]=v.split(':');rv.map[k]=x}
  else if(a==='rvpt'){rv.pi=+v;rv.play++;rvTop=true}
  else if(a==='rvpn'){rv.pi=Math.max(0,rv.pi+(+v));rv.play++}
  else if(a==='rvplay'){rv.play++}
  else if(a==='rvlist'){rv.id=null;rvTop=true}
  else if(a==='spp'){stP=v}
  else if(a==='spr'){stF.mode=v}
  else if(a==='logout'){opts.onLogout&&opts.onLogout();return}
  save();renderPhase();
}
function prepZones(d,me){
  const n=d.shots.length;
  d.self_zone=n?d.shots[n-1].hit_zone:null;
  d.rally_bucket=n?bucket(me?2*n+1:2*n):null;
  commit();
}
function addShot(side,kind,dir,xy){
  const d=S.draft;if(!d.zone)return;
  const sh={shot_seq:d.shots.length+1,hit_zone:d.zone,side:side||null,kind,direction:dir};
  if(xy){sh.hit_x=xy.x;sh.hit_y=xy.y;if(xy.deg!=null)sh.dir_deg=xy.deg;if(xy.lx!=null){sh.land_x=xy.lx;sh.land_y=xy.ly}}
  d.shots.push(sh);
  save();renderPhase();
}

let noClickUntil=0; /* スワイプ直後の click が、描き直した画面の別のボタンに当たらないように */
$('phase').addEventListener('click',e=>{
  if(performance.now()<noClickUntil)return;
  const b=e.target.closest('[data-act]');if(!b||b.disabled||locked())return;
  act(b.dataset.act,b.dataset.v,b.dataset);
});

window.addEventListener('resize',()=>fitCoord());
/* リングの中心は指の位置。ただし画面の端ではみ出さないよう内側へずらす（判定は指の動きなので影響しない） */
function placeRing(g,e,cr){
  const R=104, m=document.querySelector('main').getBoundingClientRect();
  const cx=Math.min(Math.max(e.clientX,m.left+R),m.right-R), cy=Math.min(Math.max(e.clientY,m.top+R),m.bottom-R);
  g.style.left=(cx-cr.left)+'px';g.style.top=(cy-cr.top)+'px';
}

/* ルーペ：サーブ・着弾点を置くとき、指の上に指の下あたりを拡大して表示（ライン際のイン／アウトが指で隠れないように） */
const LOUPE_R=1.1, LOUPE_PX=124;
/* j：今の位置の判定 {ok:イン？, t:表示する文字}。外枠の色（イン＝緑、アウト＝赤）と、下の小さな文字で知らせる */
function loupeShow(e,j){
  const sv=$('cfield'), lp=$('loupe');if(!sv||!lp)return;
  const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
  const q=pt.matrixTransform(sv.getScreenCTM().inverse()), r=LOUPE_R;
  const ls=$('loupeSv');ls.setAttribute('viewBox',`${q.x-r} ${q.y-r} ${2*r} ${2*r}`);
  /* コートの絵（指の位置の印も含む）を写す。id は外して、本物の要素と重ならないように */
  const fl=$('fl'), c=fl.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  $('loupeG').replaceChildren(c);
  const bg=$('loupeBg');bg.setAttribute('x',q.x-r);bg.setAttribute('y',q.y-r);bg.setAttribute('width',2*r);bg.setAttribute('height',2*r);
  const h=$('loupeH'), v=$('loupeV'), k=r*.35;
  h.setAttribute('x1',q.x-k);h.setAttribute('x2',q.x+k);h.setAttribute('y1',q.y);h.setAttribute('y2',q.y);
  v.setAttribute('x1',q.x);v.setAttribute('x2',q.x);v.setAttribute('y1',q.y-k);v.setAttribute('y2',q.y+k);
  const W=innerWidth, P=LOUPE_PX;
  let top=e.clientY-P/2-120;if(top<6)top=e.clientY+70; /* 上に入らなければ指の下へ */
  const left=Math.min(Math.max(e.clientX-P/2,6),W-P-6);
  lp.style.left=left+'px';lp.style.top=top+'px';lp.hidden=false;
  const lj=$('loupeJ');lp.classList.toggle('lin',!!(j&&j.ok));lp.classList.toggle('lout',!!(j&&!j.ok));
  if(j){lj.textContent=j.t;lj.className='loupej '+(j.ok?'lin':'lout');lj.style.left=(left+P/2)+'px';lj.style.top=(top+P+6)+'px';lj.hidden=false}else lj.hidden=true;
}
const loupeHide=()=>{const lp=$('loupe');if(lp)lp.hidden=true;const lj=$('loupeJ');if(lj)lj.hidden=true};
/* サーブ：ボックスに入ったか。着弾点：相手のコートに入ったか */
const jServe=m=>{if(!serveCtx)return null;const r=serveJudge(serveCtx.me,serveCtx.box,m.x,m.y);return r.fault?{ok:false,t:r.fault==='net'?'フォルト（ネット）':'フォルト'}:{ok:true,t:'イン'}};
const jLand=m=>{const o=outOf(m.x,m.y);return o?{ok:false,t:o==='net'?'ネット':'アウト'}:{ok:true,t:'イン'}};
/* サーブの着弾点。指を置くと印が出て、離したところで確定（ずらして位置を直せる） */
let sg=null;
const svPt=(sv,e)=>{const q=fieldPt(e);return {x:r2(q.x),y:r2(q.y)}};
$('phase').addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return; /* 2本目の指（手のひらなど）は無視 */
  const d=S.draft;if(!(d.stage==='serve1'||d.stage==='serve2')||!serveCtx||locked())return;
  const sv=e.target.closest('#cfield');if(!sv)return;
  e.preventDefault();sv.setPointerCapture(e.pointerId);
  const m=svPt(sv,e), t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
  sg={id:e.pointerId,sv};loupeShow(e,jServe(m));
});
$('phase').addEventListener('pointermove',e=>{
  if(!sg||e.pointerId!==sg.id)return;
  const m=svPt(sg.sv,e), t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);loupeShow(e,jServe(m));
});
const endSg=(e,cancel)=>{
  if(!sg||e.pointerId!==sg.id)return;
  const m=svPt(sg.sv,e);sg=null;noClickUntil=performance.now()+350;loupeHide();
  const t=$('ctmp');if(t){t.setAttribute('cx',-99);t.setAttribute('cy',-99)}
  if(cancel||!serveCtx)return;
  const d=S.draft, first=d.stage==='serve1', j=serveJudge(serveCtx.me,serveCtx.box,m.x,m.y);
  if(first){d.s1x=m.x;d.s1y=m.y}else{d.s2x=m.x;d.s2y=m.y}
  if(j.fault)act('serve',j.fault);else act('servein',j.dir);
};
$('phase').addEventListener('pointerup',e=>endSg(e,false));
$('phase').addEventListener('pointercancel',e=>endSg(e,true));

/* 着弾点：指を置いて、離したところで確定（ずらして位置を直せる） */
let lg=null;
$('phase').addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return; /* 2本目の指（手のひらなど）は無視 */
  const lp=S.draft&&S.draft.lpend;if(!lp||locked())return;
  const sv=e.target.closest('#cfield');if(!sv)return;
  const q=fieldPt(e);
  e.preventDefault();sv.setPointerCapture(e.pointerId);
  const m={x:r2(q.x),y:r2(q.y)};
  const t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
  const ll=$('lline');if(ll){ll.setAttribute('x2',m.x);ll.setAttribute('y2',m.y)}
  lg={id:e.pointerId,m};loupeShow(e,jLand(m));
});
$('phase').addEventListener('pointermove',e=>{
  if(!lg||e.pointerId!==lg.id)return;
  /* 指をずらすと着弾点の印も動く（離したところで確定） */
  const q=fieldPt(e), m={x:r2(q.x),y:r2(q.y)};lg.m=m;
  const t=$('ctmp');if(t){t.setAttribute('cx',m.x);t.setAttribute('cy',m.y)}
  const ll=$('lline');if(ll){ll.setAttribute('x2',m.x);ll.setAttribute('y2',m.y)}
  loupeShow(e,jLand(m));
});
const endLg=(e,cancel)=>{
  if(!lg||e.pointerId!==lg.id)return;
  const {m}=lg, lp=S.draft.lpend;loupeHide();
  lg=null;noClickUntil=performance.now()+350;
  const t=$('ctmp');if(t){t.setAttribute('cx',-99);t.setAttribute('cy',-99)}
  const ll=$('lline');if(ll&&lp){ll.setAttribute('x2',lp.x);ll.setAttribute('y2',lp.y)}
  if(cancel||!lp)return;
  /* ショットの種類は入力しない（テンポ優先）。スマッシュはスマッシュ、打点がネットゾーン（ネットから3.2m未満）ならボレー、それ以外はストローク。振り返りで直せる */
  const kind=lp.side==='smash'?'smash':lp.zone==='net'?'volley':'stroke';
  const deg=Math.round(Math.atan2(m.x-lp.x,lp.y-m.y)*1800/Math.PI)/10;
  S.draft.zone=lp.zone;delete S.draft.lpend;
  addShot(lp.side==='smash'?'':lp.side,kind,landJudge(lp.x,m.x),{x:lp.x,y:lp.y,lx:m.x,ly:m.y,deg});
  /* アウト（ネット・奥・横）に落ちたら、そのショットで失点。「ポイントを取られた」を押さずに終わり方の画面へ */
  const out=outOf(m.x,m.y);
  if(out){S.draft.won=false;S.draft.stage='end';S.draft.autoErr=out;save();renderPhase()}
};
$('phase').addEventListener('pointerup',e=>endLg(e,false));
$('phase').addEventListener('pointercancel',e=>endLg(e,true));
/* 打点：自分のコートに指を置いて、上＝スマッシュ／左右＝バック・フォア（左利きは逆）へ動かす */
let zg=null;
const ZR_IN=30; /* 中心の円（ここで離すと何もしない） */
const zdirOf=(dx,dy,dn)=>{if(Math.hypot(dx,dy)<ZR_IN)return null;if(dy<0&&-dy>Math.abs(dx))return 'u';if(dn&&dy>0&&dy>Math.abs(dx))return 'd';return dx<0?'l':'r'};
const zdir2=(dx,dy)=>Math.hypot(dx,dy)<ZR_IN?null:dy<0?'u':'d';
/* 自分のコートのリング：上＝スマッシュ、左右＝バック/フォア、下＝相手の打球でポイントが終わった（中＝ウィナー／エース、ラインの外＝アウト） */
/* リングの文字：「相手の|アウト」のように | で区切ると、上に小さく誰の（相手の／自分の）を出す */
const ringTxt=(txt,x)=>{const [a,b]=String(txt).split('|');return b==null?a:`<tspan class="who" x="${x}" dy="-0.6em">${a}</tspan><tspan x="${x}" dy="1.2em">${b}</tspan>`};
function ringSVG(L,dl,dc){
  return ringSVGx({u:'スマッシュ',l:L?'フォア':'バック',r:L?'バック':'フォア',lc:L?'fh':'bh',rc:L?'bh':'fh',uc:'sm',...(dl?{d:dl,dc:dc||''}:{})});
}
/* 相手のコートのリング：ネットから遠ざかる方向＝自分のウィナー（エース）、ネットへ向かう方向＝相手のネット */
function ring2SVG(ul,dl){
  const R=96,r=ZR_IN,c=R+4,P=(a,rad)=>[c+rad*Math.cos(a*Math.PI/180),c+rad*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');
  const seg=(a1,a2)=>`M${P(a1,R)} A${R} ${R} 0 0 1 ${P(a2,R)} L${P(a2,r)} A${r} ${r} 0 0 0 ${P(a1,r)}Z`;
  const t=(a,txt,cls)=>{const [x,y]=P(a,(R+r)/2).split(' ');return `<text class="${cls}" x="${x}" y="${y}">${ringTxt(txt,x)}</text>`};
  return `<svg width="${c*2}" height="${c*2}" viewBox="0 0 ${c*2} ${c*2}"><path class="sg u" d="${seg(-180,0)}"/><path class="sg d" d="${seg(0,180)}"/><circle class="ctr" cx="${c}" cy="${c}" r="${r-3}"/><g class="lb">${t(-90,ul,'ut')}${t(90,dl,'dt')}</g></svg>`;
}
/* 自分のコートのアウトゾーン（ベースラインの後ろ・シングルスのサイドラインの外）か。相手の打球のアウトなら、奥／横を返す */
function ownOut(x,y){
  const ox=Math.abs(x)-4.115-BALL_R, oy=y-11.89-BALL_R;
  if(ox<=0&&oy<=0)return null;
  return oy>=ox?'long':'wide';
}
/* 同心円のリング：上（90°）・右（135°）・左（135°）と、中心の円 */
function ringSVGx(o){
  const R=96,r=ZR_IN,c=R+4,P=(a,rad)=>[c+rad*Math.cos(a*Math.PI/180),c+rad*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');
  const seg=(a1,a2)=>{const big=(a2-a1)>180?1:0;return `M${P(a1,R)} A${R} ${R} 0 ${big} 1 ${P(a2,R)} L${P(a2,r)} A${r} ${r} 0 ${big} 0 ${P(a1,r)}Z`};
  const t=(a,rad,txt)=>{const [x,y]=P(a,rad).split(' ');return `<text x="${x}" y="${y}">${ringTxt(txt,x)}</text>`};
  return `<svg width="${c*2}" height="${c*2}" viewBox="0 0 ${c*2} ${c*2}">
    ${o.d
      ?`<path class="sg u ${o.uc||''}" d="${seg(-135,-45)}"/><path class="sg r ${o.rc||''}" d="${seg(-45,45)}"/><path class="sg d ${o.dc||''}" d="${seg(45,135)}"/><path class="sg l ${o.lc||''}" d="${seg(135,225)}"/>`
      :`<path class="sg u ${o.uc||''}" d="${seg(-135,-45)}"/><path class="sg r ${o.rc||''}" d="${seg(-45,90)}"/><path class="sg l ${o.lc||''}" d="${seg(90,225)}"/>`}
    <circle class="ctr" cx="${c}" cy="${c}" r="${r-3}"/>
    <g class="lb">${t(-90,(R+r)/2,o.u)}${t(0,(R+r)/2+4,o.r)}${t(180,(R+r)/2+4,o.l)}${o.d?t(90,(R+r)/2,o.d).replace('<text','<text class="dt"'):''}${o.c?`<text class="ct" x="${c}" y="${c}">${o.c}</text>`:''}</g></svg>`;
}
$('phase').addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return; /* 2本目の指（手のひらなど）は無視 */
  if(S.draft.stage!=='rally'||S.draft.lpend||locked())return;
  const d=S.draft, me=serverSelf(replay(S.points,S.match),S.match), ret=!me&&!d.shots.length;
  const z=e.target.closest('#cfield');if(!z)return;
  const q=fieldPt(e);
  if(q.x<-CW||q.x>CW||q.y>CH)return;
  const g=$('cgd'), cr=$('court').getBoundingClientRect();
  if(q.y<0){
    /* 相手のコート：自分の打球の先で何が起きたか。リターンを打つ前は何もしない */
    if(ret)return;
    e.preventDefault();z.setPointerCapture(e.pointerId);
    /* 自分のサーブ直後＝エース、自分のリターンが決まった＝リターンエース、それ以外＝ウィナー */
    const wl=me&&!d.shots.length?'自分の|エース':!me&&d.shots.length===1?'自分の|リターンエース':'自分の|ウィナー', away=FLIP?'d':'u';
    g.innerHTML=away==='u'?ring2SVG(wl,'相手の|ネットミス'):ring2SVG('相手の|ネットミス',wl);
    g.classList.add('two');g.classList.remove('nosm');g.hidden=false;placeRing(g,e,cr);
    zg={opp:true,z,x:e.clientX,y:e.clientY,id:e.pointerId,away};z.classList.add('hold');
    return;
  }
  const m={x:r2(q.x),y:r2(q.y),zone:zoneOfY(q.y)};
  if(ret&&m.zone==='net')return; /* リターンはネット付近からは打てない */
  const t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
  e.preventDefault();z.setPointerCapture(e.pointerId);
  /* 下：相手の打球でポイントが終わった。ラインの外＝アウト（リターンのときは出さない）、中＝ウィナー（リターンのときは相手のエース） */
  const out=ownOut(m.x,m.y), dn=!(ret&&out);
  g.innerHTML=ringSVG(lefty()!==FLIP,dn?(out?'相手の|アウト':ret?'相手の|エース':me&&!d.shots.length?'相手の|リターンエース':'相手の|ウィナー'):null,out?'ot':'');
  g.classList.remove('two');g.hidden=false;placeRing(g,e,cr);
  g.classList.toggle('nosm',ret);
  zg={z,x:e.clientX,y:e.clientY,id:e.pointerId,ret,m,out,dn,me};z.classList.add('hold');
});
$('phase').addEventListener('pointermove',e=>{
  if(!zg||e.pointerId!==zg.id)return;
  const dr=zg.opp?zdir2(e.clientX-zg.x,e.clientY-zg.y):zdirOf(e.clientX-zg.x,e.clientY-zg.y,zg.dn), g=$('cgd');
  ['u','l','r','d'].forEach(k=>g.classList.toggle('go-'+k,dr===k));
});
const endZg=(e,cancel)=>{
  if(!zg||e.pointerId!==zg.id)return;
  const Z=zg, dr=Z.opp?zdir2(e.clientX-Z.x,e.clientY-Z.y):zdirOf(e.clientX-Z.x,e.clientY-Z.y,Z.dn);
  const t=$('ctmp');if(t){t.setAttribute('cx',-99);t.setAttribute('cy',-99)}
  const gg=$('cgd');gg.hidden=true;['u','l','r','d'].forEach(k=>gg.classList.remove('go-'+k));
  Z.z.classList.remove('hold');zg=null;noClickUntil=performance.now()+350;
  if(cancel||!dr)return;
  const d=S.draft, me=serverSelf(replay(S.points,S.match),S.match);
  if(Z.opp){
    push();
    if(dr===Z.away){ /* 自分のウィナー（自分のサーブ直後ならエース）：着弾点は記録済み */
      d.won=true;d.end_type=me&&!d.shots.length?'ace':'winner';d.ended_by_self=true;prepZones(d,me);
    }else{ /* 相手の打球がネット：フォースト／アンフォーストを選ぶパネルへ */
      d.won=true;d.stage='end';d.autoErr='net';d.oppOut=true;
    }
    save();renderPhase();return;
  }
  const {ret,m,out}=Z;
  if(dr==='u'&&ret)return;
  if(dr==='d'){
    push();
    if(out){ /* 相手の打球がアウト：落ちた場所も記録して、フォースト／アンフォーストを選ぶパネルへ */
      d.won=true;d.stage='end';d.autoErr=out;d.oppOut=true;d.olx=m.x;d.oly=m.y;save();renderPhase();return;
    }
    /* 相手のウィナー（リターンを打つ前なら相手のエース）。ウィナーは落ちた場所を記録 */
    d.won=false;d.ended_by_self=false;
    if(ret)d.end_type='ace';else{d.end_type='winner';d.olx=m.x;d.oly=m.y}
    prepZones(d,me);save();renderPhase();return;
  }
  const L=lefty()!==FLIP, side=dr==='u'?'smash':((dr==='l')!==L?'backhand':'forehand');
  push();
  d.lpend={zone:m.zone,side,x:m.x,y:m.y};
  save();renderPhase();
};
$('phase').addEventListener('pointerup',e=>endZg(e,false));
$('phase').addEventListener('pointercancel',e=>endZg(e,true));

/* 1つ戻る：保存済みのデータから1操作ずつさかのぼる。試合の最初まで、再読み込み後も戻れる */
const canUndo=()=>{const d=S.draft;return S.points.length>0||d.stage!=='serve1'};
function undo(){
  const d=S.draft;
  /* 着弾点を取り消して、打点だけ決まった状態（着弾点を選ぶところ）に戻す */
  const backToLanding=()=>{const x=d.shots.pop();d.zone=d.shots.length?d.shots[d.shots.length-1].hit_zone:null;
    if(x.hit_x!=null)d.lpend={zone:x.hit_zone,side:x.kind==='smash'||!x.side?'smash':x.side,x:x.hit_x,y:x.hit_y}};
  if(d.lpend){delete d.lpend}
  else if(d.stage==='end'){
    /* 自分のミス（着弾点がアウト）のパネルからは、着弾点を選ぶところへ。相手の打球で終わったときは、ラリーの入力へ */
    const own=d.autoErr&&!d.oppOut&&d.shots.length;
    d.stage='rally';d.won=null;delete d.autoErr;delete d.oppOut;delete d.olx;delete d.oly;
    if(own)backToLanding();
  }
  else if(d.stage==='rally'){
    if(d.shots.length){if(d.shots[d.shots.length-1].hit_x!=null)backToLanding();else{const x=d.shots.pop();d.zone=x.hit_zone}}
    else{d.serve_direction=null;d.zone=null;
      if(d.second_serve_in){d.second_serve_in=null;d.stage='serve2'}
      else{d.first_serve_in=null;d.stage='serve1'}}
  }else if(d.stage==='serve2'){d.first_serve_in=null;d.first_fault_type=null;d.stage='serve1'}
  else if(S.points.length){
    const p=S.points.pop(), n=newDraft(), wasDone=S.match.status==='completed';
    store.delPoint(p.id);
    Object.assign(S.match,{status:'in_progress',won:null,ended_at:null});
    if(wasDone)store.putMatch(S.match);
    n.first_serve_in=p.first_serve_in;n.first_fault_type=p.first_fault_type;
    if(p.first_serve_x!=null){n.s1x=+p.first_serve_x;n.s1y=+p.first_serve_y}
    if(p.second_serve_x!=null){n.s2x=+p.second_serve_x;n.s2y=+p.second_serve_y}
    if(p.end_type==='double_fault'){n.stage='serve2'}
    else{
      n.second_serve_in=p.second_serve_in;n.second_fault_type=p.second_fault_type;n.serve_direction=p.serve_direction;
      n.shots=p.shots.map(({id,point_id,...x})=>x);
      n.zone=n.shots.length?n.shots[n.shots.length-1].hit_zone:null;
      /* 終わり方を選ぶ直前に戻す：ミス（自分・相手）ならフォースト／アンフォーストのパネル、それ以外はラリーの入力 */
      const err=p.error_type&&['forced_error','unforced_error','return_error'].includes(p.end_type);
      if(!p.won&&p.ended_by_self&&err&&p.shots.length){n.won=false;n.stage='end';n.autoErr=p.error_type}
      /* 相手のミス（アウト・ネット）も、フォースト／アンフォーストを選ぶパネルに戻す */
      else if(p.won&&!p.ended_by_self&&err){n.won=true;n.stage='end';n.autoErr=p.error_type;n.oppOut=true;if(p.opp_land_x!=null){n.olx=+p.opp_land_x;n.oly=+p.opp_land_y}}
      else n.stage='rally';
    }
    S.draft=n;
  }
  save();renderPhase();
}
$('undo').addEventListener('click',()=>{if(canUndo())undo()});

/* ---------- スコアの修正：スコアの部分を押すと開く ----------
   記録し忘れたポイントを足す／前のポイントを消す・得点と失点を入れ替える。直したポイントより後のスコア・サーブ・ゲーム番号は計算し直す */
let fxDel=null;
function fxRecalc(from){
  const f=S.match, P=S.points, upd=[];
  for(let k=0;k<P.length;k++){
    const s=replay(P.slice(0,k),f), p=P[k];
    const v={match_seq:k+1,set_number:s.setNo,game_number:s.gameNo,point_number:s.pointNo,is_tiebreak:isTB(s,f),self_serving:serverSelf(s,f),self_score:s.p[0],opp_score:s.p[1]};
    const diff=Object.keys(v).some(x=>p[x]!==v[x]);
    if(diff||k>=from){Object.assign(p,v);upd.push(p)}
  }
  upd.forEach(p=>store.addPoint(p)); /* 前から順に保存（番号の重なりを避ける） */
  const after=replay(P,f), was=f.status;
  if(after.over){f.status='completed';f.won=after.won;f.ended_at=f.ended_at||new Date().toISOString()}
  else{f.status='in_progress';f.won=null;f.ended_at=null}
  if(was!==f.status||after.over)store.putMatch(f);
  S.draft=newDraft();fxDel=null;save();renderPhase();renderFix();
}
function fxAdd(won){
  const f=S.match, id=uid();
  S.points.push({id,match_id:f.id,won,end_type:'winner',ended_by_self:false,point_type:'adjust',
    first_serve_in:null,first_fault_type:null,second_serve_in:null,second_fault_type:null,serve_direction:null,
    first_serve_x:null,first_serve_y:null,second_serve_x:null,second_serve_y:null,opp_land_x:null,opp_land_y:null,
    ending_shot_side:null,ending_shot_kind:null,error_type:null,self_zone:null,rally_bucket:null,recorded_at:new Date().toISOString(),shots:[]});
  flashPt={won,label:won?'スコアの修正（自分に1ポイント）':'スコアの修正（相手に1ポイント）'};
  fxRecalc(S.points.length-1);
}
function fxRemove(i){const p=S.points[i];if(!p)return;store.delPoint(p.id);S.points.splice(i,1);fxRecalc(i)}
function fxSwap(i){const p=S.points[i];if(!p)return;p.won=!p.won;p.point_type='adjust';fxRecalc(i)}
function renderFix(){
  const f=S.match, P=S.points, d=S.draft;
  const busy=d.stage!=='serve1'||d.s1x!=null;
  const SB=scoresBefore(P,f);
  const rows=P.map((p,i)=>({p,i})).reverse().map(({p,i})=>{const b=SB[i];
    return `<li><div class="fxi"><span class="res ${p.won?'w':'l'}">${p.won?'得':'失'}</span><span class="fxt"><b>${i+1}</b>　第${b.s.setNo}セット 第${b.s.gameNo}ゲーム　${esc(gameScoreJa(b.s,f))}<br><small>${esc(endJaM(p,f))}</small></span></div>
      <div class="fxb">${fxDel===i?`<button class="b ng sm" type="button" data-fx="del:${i}">消す</button><button class="b sm" type="button" data-fx="cancel">やめる</button>`
        :`<button class="b sm" type="button" data-fx="swap:${i}">得点と失点を入れ替え</button><button class="b sm" type="button" data-fx="ask:${i}">消す</button>`}</div></li>`}).join('');
  $('fixBody').innerHTML=`<p class="sub">スコアは記録したポイントから計算しています。ここで直すと、それより後のスコアやサーブの順番も自動で計算し直します。足したポイントと入れ替えたポイントは「スコアの修正」として扱い、統計には数えません。</p>
    ${busy?'<p class="warn2 fxw">入力の途中のポイントがあります。修正すると、そのポイントの入力は取り消されます。</p>':''}
    <div class="lbl">記録し忘れたポイントを足す</div>
    <div class="row c2"><button class="b ok" type="button" data-fx="add:1">自分に1ポイント</button><button class="b ng" type="button" data-fx="add:0">相手に1ポイント</button></div>
    <div class="lbl">記録したポイント（新しい順）</div>
    ${P.length?`<ul class="fxl">${rows}</ul>`:'<p class="note">まだポイントがありません</p>'}`;
}
$('fixSheet').addEventListener('click',e=>{
  const b=e.target.closest('[data-fx]');if(!b)return;
  const [k,v]=b.dataset.fx.split(':'), i=+v;
  if(k==='add')fxAdd(v==='1');
  else if(k==='ask'){fxDel=i;renderFix()}
  else if(k==='cancel'){fxDel=null;renderFix()}
  else if(k==='del')fxRemove(i);
  else if(k==='swap')fxSwap(i);
});
const openFix=()=>{if(view!=='match'||!S||!S.match)return;fxDel=null;renderFix();$('fixSheet').classList.add('open')};
$('sb').addEventListener('click',openFix);
$('openFix').addEventListener('click',()=>{$('infoSheet').classList.remove('open');openFix()});

/* ---------- 動画を見ながら入力（iPad 横向き・PC の広い画面だけ。右の列の真ん中に出す） ----------
   動画は端末の中に置いたまま（どこにも送らない）。試合ごとに動画の名前と再生位置を端末に覚え、同じ動画を選び直したら続きから */
const vEl=$('vEl');
let vMatch=null, vURL=null, vSaveT=0;
const VFPS=30; /* コマ送りの幅（1/30 秒） */
const vKey=()=>'tenico-video-'+(S&&S.match?S.match.id:'');
const vGet=()=>{try{return JSON.parse(localStorage.getItem(vKey())||'null')}catch(e){return null}};
const vPut=o=>{try{localStorage.setItem(vKey(),JSON.stringify(o))}catch(e){}};
const vWide=()=>matchMedia('(min-width:900px) and (min-aspect-ratio:1/1)').matches;
const vFmt=t=>{t=Math.max(0,Math.floor(t||0));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s2=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s2).padStart(2,'0')};
/* 広い画面の試合中は、右の列をコートだけにして高さいっぱいに表示。左の列は 上＝スコア、真ん中＝動画（なければ「動画を選ぶ」）、下＝ボタン */
function vLayout(){
  const on=vWide()&&view==='match';
  if(document.body.classList.contains('vidon')===on)return;
  document.body.classList.toggle('vidon',on);
  requestAnimationFrame(()=>fitCoord());
}
function vRender(){
  const on=!!vURL;vLayout();
  $('vEmpty').hidden=on;$('vBox').hidden=!on;
  if(!on){const L=vGet();$('vLast').innerHTML=L&&L.name?`前回は <b>${esc(L.name)}</b>（${vFmt(L.t)} まで）を使いました。同じ動画を選ぶと続きから再生します。動画は端末の中に置いたままで、どこにも送りません。`:'撮影した試合の動画を選ぶと、ここで再生しながら入力できます。動画は端末の中に置いたままで、どこにも送りません。';return}
  $('vTime').textContent=`${vFmt(vEl.currentTime)} / ${vFmt(vEl.duration)}`;
  if(vEl.duration)$('vSeek').value=Math.round(vEl.currentTime/vEl.duration*1000);
  $('vPlay').classList.toggle('on',!vEl.paused);
  $('vRate').querySelectorAll('[data-vr]').forEach(b=>b.classList.toggle('sel',+b.dataset.vr===vEl.playbackRate));
}
function vClose(){if(vURL){URL.revokeObjectURL(vURL);vURL=null}vEl.removeAttribute('src');vEl.load();vRender()}
/* 試合が変わったら、前の試合の動画は閉じる */
function vSync(){const id=S&&S.match?S.match.id:null;if(id!==vMatch){vMatch=id;vClose()}}
$('vFile').addEventListener('change',e=>{
  const f=e.target.files&&e.target.files[0];if(!f)return;
  vClose();vURL=URL.createObjectURL(f);vMatch=S.match.id;
  const L=vGet(), resume=L&&L.name===f.name&&L.t>0?L.t:0;
  vPut({name:f.name,t:resume});$('vName').textContent=f.name;
  vEl.src=vURL;
  vEl.addEventListener('loadedmetadata',()=>{if(resume)vEl.currentTime=resume;let r=1;try{r=+localStorage.getItem('tenico-vrate')||1}catch(x){}vEl.playbackRate=r;vRender()},{once:true});
  e.target.value='';vRender();
});
const vStep=d=>{vEl.pause();vEl.currentTime=Math.min(Math.max(0,vEl.currentTime+d),vEl.duration||1e9)};
function vCmd(c){
  if(!vURL)return;
  if(c==='play'){vEl.paused?vEl.play():vEl.pause()}
  else if(c==='back5')vEl.currentTime=Math.max(0,vEl.currentTime-5);
  else if(c==='fwd5')vEl.currentTime=Math.min(vEl.duration||1e9,vEl.currentTime+5);
  else if(c==='prevf')vStep(-1/VFPS);
  else if(c==='nextf')vStep(1/VFPS);
  else if(c==='close'){vClose();return}
  vRender();
}
$('vid').addEventListener('click',e=>{
  const bt=e.target.closest('button');if(bt)bt.blur(); /* スペースキーで同じボタンがもう一度押されないように */
  const b=e.target.closest('[data-vc]');if(b){vCmd(b.dataset.vc);return}
  const r=e.target.closest('[data-vr]');if(r&&vURL){vEl.playbackRate=+r.dataset.vr;try{localStorage.setItem('tenico-vrate',r.dataset.vr)}catch(x){}vRender()}
});
vEl.addEventListener('click',()=>vCmd('play'));
window.addEventListener('resize',()=>vLayout());
$('vSeek').addEventListener('input',e=>{if(vEl.duration)vEl.currentTime=vEl.duration*e.target.value/1000});
['play','pause','ratechange','seeked'].forEach(k=>vEl.addEventListener(k,vRender));
vEl.addEventListener('timeupdate',()=>{
  $('vTime').textContent=`${vFmt(vEl.currentTime)} / ${vFmt(vEl.duration)}`;
  if(vEl.duration&&document.activeElement!==$('vSeek'))$('vSeek').value=Math.round(vEl.currentTime/vEl.duration*1000);
  const now=performance.now();if(now-vSaveT>2000){vSaveT=now;const L=vGet();if(L)vPut({...L,t:Math.round(vEl.currentTime)})}
});
/* キー操作（PC・キーボードつきの iPad）：スペース＝再生・一時停止、←→＝5秒、「,」「.」＝コマ送り、「-」「+」＝速度 */
const VR=[0.25,0.5,1,1.5,2];
document.addEventListener('keydown',e=>{
  if(!vURL||view!=='match'||!vWide()||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target.closest('input,select,textarea')||document.querySelector('.sheet.open'))return;
  const k=e.key;
  if(k===' '){e.preventDefault();vCmd('play')}
  else if(k==='ArrowLeft'){e.preventDefault();vCmd('back5')}
  else if(k==='ArrowRight'){e.preventDefault();vCmd('fwd5')}
  else if(k===','){vCmd('prevf')}
  else if(k==='.'){vCmd('nextf')}
  else if(k==='-'||k==='+'||k==='='){const i=VR.indexOf(vEl.playbackRate), j=Math.min(VR.length-1,Math.max(0,(i<0?2:i)+(k==='-'?-1:1)));vEl.playbackRate=VR[j];try{localStorage.setItem('tenico-vrate',VR[j])}catch(x){}vRender()}
});

/* ---------- 試合直後のデータ ---------- */
function renderData(){
  const P=S.points.filter(p=>!isAdj(p)), my=P.filter(p=>p.self_serving), pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  const fsi=my.filter(p=>p.first_serve_in);
  const ssi=my.filter(p=>p.first_serve_in===false);
  const st=[
    [pct(P.filter(p=>p.won).length,P.length),`ポイント獲得率（${P.filter(p=>p.won).length}/${P.length}）`],
    [pct(fsi.length,my.length),'1stサーブの確率'],
    [pct(fsi.filter(p=>p.won).length,fsi.length),'1stサーブ時の得点率'],
    [pct(ssi.filter(p=>p.won).length,ssi.length),'2ndサーブ時の得点率'],
    [P.filter(p=>p.ended_by_self&&p.won).length,'ウィナー（エース含む）'],
    [P.filter(p=>p.ended_by_self&&p.end_type==='unforced_error').length,PN()+'のアンフォーストエラー'],
    [my.filter(p=>p.end_type==='double_fault').length,'ダブルフォルト'],
    [P.reduce((n,p)=>n+p.shots.length,0),'記録したショット数']
  ];
  $('stats').innerHTML=st.map(([v,l])=>`<div class="stat"><b>${v}</b><span>${esc(l)}</span></div>`).join('');
  $('shotLbl').textContent=PN()+'のショット（種類別の本数）';
  const cnt={};P.forEach(p=>p.shots.forEach(x=>{const k=(x.side?SIDE_JA[x.side]+'・':'')+KIND_JA[x.kind];cnt[k]=(cnt[k]||0)+1}));
  const ent=Object.entries(cnt).sort((a,b)=>b[1]-a[1]), mx=Math.max(1,...ent.map(e=>e[1]));
  $('bars').innerHTML=ent.length?ent.map(([k,n])=>`<div><span>${esc(k)}</span><i style="width:${n/mx*100}%"></i><span>${n}</span></div>`).join(''):'<p class="note">まだショットがありません</p>';
  const cols=[['match_seq','#'],['set_number','S'],['game_number','G'],['self_serving','サーブ'],['self_score','自'],['opp_score','相'],['first_serve_in','1st'],['won','勝敗'],['end_type','終わり方'],['error_type','ミス'],['self_zone','自位置'],['rally_bucket','ラリー']];
  const fmt=(k,v)=>v===null||v===undefined?'':v===true?'○':v===false?'×':k==='end_type'?END_JA[v]:k.endsWith('zone')?ZONE_JA[v]:v;
  $('ptTable').innerHTML=`<thead><tr>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th>ショット</th></tr></thead><tbody>${P.slice().reverse().map(p=>`<tr>${cols.map(([k])=>`<td>${esc(k==='self_serving'?(p[k]?PN():'相手'):fmt(k,p[k]))}</td>`).join('')}<td>${p.shots.length}</td></tr>`).join('')}</tbody>`;
  const out={match:S.match,points:P.map(({shots,...r})=>r),shots:P.flatMap(p=>p.shots)};
  $('json').textContent=JSON.stringify(out,null,2);
}
$('openData').addEventListener('click',()=>{renderData();$('dataSheet').classList.add('open')});
/* 振り返り：ショットの種類を直す */
$('phase').addEventListener('change',e=>{
  const sel=e.target.closest('select[data-sk]');if(!sel||view!=='review'||!rv.id)return;
  const h=H.find(x=>x.match.id===rv.id);if(!h)return;
  const [pi,si]=sel.dataset.sk.split(':').map(Number), p=h.points[pi], x=p&&p.shots[si];if(!x)return;
  x.kind=sel.value;if(!x.point_id)x.point_id=p.id;
  if(store.putShot)store.putShot(x);
  saveBase();
  const op=document.querySelector('details.pedit')?.open, y=document.querySelector('main').scrollTop;
  renderPhase();
  const d=document.querySelector('details.pedit');if(d&&op)d.open=true;document.querySelector('main').scrollTop=y;
});
$('flipView').addEventListener('click',()=>{setFlipBase(!flipBase());renderPhase()});
$('goHome').addEventListener('click',()=>{if(PR)prEnd();view='home';confirmDiscard=false;renderPhase()});
/* 試合情報：今の試合の設定を見るだけ（変更はできない） */
function renderInfo(){
  const m=S.match, dm=dmode(m), t=tbn(m), pn=m.player_name||'選手', on=m.opponent||'相手';
  const rows=[
    ['日付',mDate(m)?fmtDate(mDate(m)):'—'],
    ['記録する選手',pn],['相手',on],
    ['試合の種類',m.kind==='official'?'大会':'練習試合'],
    ...(m.kind==='official'?[['大会名',m.tournament_name||'—'],['ラウンド',m.round?`${m.stage==='qualifying'?'予選':'本戦'}　${ROUND_JA[m.round]}`:'—']]:[]),
    ['会場',m.venue||'未設定'],['サーフェス',SURF_JA[m.surface]||'未設定'],
    ['天気',WEATHER_JA[m.weather]||'未設定'],['風',WIND_JA[m.wind]?WIND_JA[m.wind].replace('風',''):'未設定'],
    ['セット数',`${m.best_of}セットマッチ`],['ゲーム数',`${m.games_per_set}ゲーム`],
    ['タイブレーク',t===null?'なし（2ゲーム差がつくまで）':`${t}-${t}で`],
    ['デュース',{ad:'あり（アドバンテージ）',semi:'セミアド',noad:'ノーアド'}[dm]],
    ...(m.best_of>1?[['ファイナルセット',isMTBset(m)?`${mtbPts(m)}ポイントのマッチタイブレーク`:'通常のセット']]:[]),
    ['最初のサーブ',m.self_served_first?pn:on],
    ...(matchMedia('(min-width:700px) and (orientation:portrait)').matches?[['動画を見ながら入力','横向きにすると使えます']]:[])
  ];
  $('info').innerHTML=rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}
$('openInfo').addEventListener('click',()=>{renderInfo();$('infoSheet').classList.add('open')});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('json').textContent);$('copy').textContent='コピーしました'}catch(e){$('copy').textContent='コピーできませんでした（下の欄から選択してください）'}setTimeout(()=>$('copy').textContent='JSON をコピー',2000)});

/* ---------- 選手：記録する選手も相手も1つの一覧で管理する（tracked＝記録する選手、archived＝論理削除） ---------- */
let PE=Array.isArray(opts.data.PE)?opts.data.PE:[];
let EV=Array.isArray(opts.data.EV)?opts.data.EV:[];
const savePE=()=>{store.putPlayers(PE);saveBase()};
const actv=()=>PE.filter(p=>!p.archived);
const trk=()=>actv().filter(p=>p.tracked);
{
  let seeded=false;
  if(!trk().length){PE.push({id:uid(),name:(opts.userName||'選手1').slice(0,20),gender:'',affiliation:'',hand:'',tracked:true});seeded=true}
  if(actv().length<2){PE.push({id:uid(),name:'相手1',gender:'',affiliation:'',hand:'',tracked:false});seeded=true}
  if(seeded)savePE();
}
/* 試合の場（events）：大会も練習試合もここに記録する。練習は「同じ日・同じ会場」で自動的にまとめる */
const saveEV=()=>{store.putEvents(EV);saveBase()};
function ymd(d){d=d?new Date(d):new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function eventFor(kind,name,venue,surface,date){
  date=date||ymd();
  let e=kind==='official'?EV.find(x=>x.kind==='official'&&x.name===name):EV.find(x=>x.kind==='practice'&&x.start_date===date&&(x.venue||'')===(venue||''));
  if(!e){e={id:uid(),kind,name:kind==='official'?name:`練習試合 ${date.replace(/-/g,'/')}`,venue:venue||'',surface:surface||'',start_date:date,end_date:date};EV.push(e)}
  else{if(venue&&!e.venue)e.venue=venue;if(surface&&!e.surface)e.surface=surface;if(date>e.end_date)e.end_date=date;if(date<e.start_date)e.start_date=date}
  saveEV();return e;
}
const GENDER={male:'男性',female:'女性'}, HAND={right:'右利き',left:'左利き'};
const nameOK=(n,self)=>n.length>0&&!actv().some(p=>p.name===n&&p.id!==self);
const inProgress=()=>S.match.status!=='completed'&&(S.points.length>0||S.draft.stage!=='serve1');
/* 削除できない理由（なければ空） */
const blockDel=id=>{
  const p=PE.find(x=>x.id===id);
  if(inProgress()&&(S.match.player_id===id||S.match.opponent_id===id))return '途中の試合に出ているため削除できません';
  if(p&&p.tracked&&trk().length<=1)return '記録する選手の最後の1人は削除できません';
  if(actv().length<=2)return '試合には2人以上必要なので削除できません';
  return '';
};
/* 「記録する選手」を外せない理由 */
const blockUntrack=id=>{
  const p=PE.find(x=>x.id===id);if(!p||!p.tracked)return '';
  if(inProgress()&&S.match.player_id===id)return '途中の試合で記録中のため外せません';
  if(trk().length<=1)return '記録する選手は最低1人必要です';
  return '';
};
let rsView=null, rsDel=false; /* rsView: null＝一覧、'new'＝追加、id＝詳細 */
function renderRoster(){
  if(rsView===null){
    const L=actv().sort((a,b)=>(b.tracked-a.tracked)||a.name.localeCompare(b.name,'ja'));
    $('roster').innerHTML=`<p class="sub">タップすると詳細を編集できます。</p><ul class="rl pl">${L.map(p=>{
      const ms=H.filter(h=>h.match.player_id===p.id), w=ms.filter(h=>h.match.won).length;
      const meta=[GENDER[p.gender],HAND[p.hand],p.affiliation].filter(Boolean).map(esc).join('・')||'詳細は未登録';
      const rec=ms.length?`　${w}勝${ms.length-w}敗`:'';
      return `<li><button class="pr" type="button" data-r="open" data-id="${esc(p.id)}">${esc(p.name)}${p.tracked?'<span class="tag">記録する選手</span>':''}<small>${meta}${rec}</small></button></li>`;
    }).join('')}</ul><button class="b pri" type="button" data-r="new" style="width:100%">選手を追加</button>`;
    return;
  }
  const isNew=rsView==='new', p=isNew?{id:'',name:'',gender:'',affiliation:'',hand:'',tracked:false}:PE.find(x=>x.id===rsView);
  if(!p){rsView=null;renderRoster();return}
  const ut=isNew?'':blockUntrack(p.id), dl=isNew?'':blockDel(p.id);
  const opt=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${k}" ${v===k?'selected':''}>${l}</option>`).join('');
  $('roster').innerHTML=`<button class="lnk2" type="button" data-r="back">← 選手一覧に戻る</button>
  <h3 class="rh">${isNew?'選手を追加':'選手の詳細'}</h3>
  <div class="f"><label for="pName">名前</label><input id="pName" type="text" maxlength="20" value="${esc(p.name)}"></div>
  <div class="f"><label for="pGender">性別</label><select id="pGender"><option value="">未設定</option>${opt({male:'男性',female:'女性'},p.gender)}</select></div>
  <div class="f"><label for="pAff">所属</label><input id="pAff" type="text" maxlength="40" placeholder="例：○○テニスクラブ" value="${esc(p.affiliation||'')}"></div>
  <div class="f"><label for="pHand">利き腕</label><select id="pHand"><option value="">未設定</option>${opt({right:'右',left:'左'},p.hand)}</select></div>
  <label class="chk"><input id="pTrk" type="checkbox" ${p.tracked?'checked':''} ${ut?'disabled':''}><span>記録する選手にする<small>${ut||'オンにすると、試合設定の「記録する選手」に出ます'}</small></span></label>
  <p class="rerr" id="pErr"></p>
  <button class="b pri" type="button" id="pSave" data-r="save" style="width:100%">${isNew?'追加する':'保存する'}</button>
  ${!isNew&&H.some(h=>h.match.player_id===p.id)?`<button class="b" type="button" data-r="stats" style="width:100%;margin-top:10px">${ic('chart')}この選手の統計を見る</button>`:''}
  ${isNew?'':`<div class="dz">${dl?`<p>${dl}</p>`:rsDel?`<p>「${esc(p.name)}」を一覧から削除します。これまでの試合の記録は、名前ごと残ります。</p><div class="f"><label for="pDelName">確認のため、選手の名前「${esc(p.name)}」を入力してください</label><input id="pDelName" type="text" autocomplete="off"></div><div class="row c2"><button class="b" type="button" data-r="delno">やめる</button><button class="b ng" type="button" id="pDelYes" data-r="delyes" disabled>削除する</button></div>`:`<button class="lnk" type="button" data-r="del">この選手を削除する</button>`}</div>`}`;
  checkForm();
}
function checkForm(){
  const n=$('pName').value.trim(), self=rsView==='new'?'':rsView;
  const msg=!n?'名前を入力してください':nameOK(n,self)?'':'同じ名前の選手がいます';
  $('pErr').textContent=msg;$('pSave').disabled=!!msg;
}
function openRoster(){rsView=null;rsDel=false;renderRoster();$('rosterSheet').classList.add('open')}
$('roster').addEventListener('click',e=>{
  const b=e.target.closest('[data-r]');if(!b||b.disabled)return;
  const r=b.dataset.r;
  if(r==='stats'){$('rosterSheet').classList.remove('open');view='stats';stP=rsView;rsView=null;renderPhase();return}
  let changed=false;
  if(r==='open'){rsView=b.dataset.id;rsDel=false}
  else if(r==='new'){rsView='new';rsDel=false}
  else if(r==='back'){rsView=null;rsDel=false}
  else if(r==='del'){if(!blockDel(rsView))rsDel=true}
  else if(r==='delno'){rsDel=false}
  else if(r==='delyes'){const p=PE.find(x=>x.id===rsView);if(p&&!blockDel(p.id)&&$('pDelName')&&$('pDelName').value.trim()===p.name){p.archived=true;p.archived_at=new Date().toISOString();changed=true}rsView=null;rsDel=false}
  else if(r==='save'){
    const n=$('pName').value.trim(), self=rsView==='new'?'':rsView;if(!nameOK(n,self))return;
    const v={name:n,gender:$('pGender').value,affiliation:$('pAff').value.trim(),hand:$('pHand').value,tracked:$('pTrk').checked};
    if(rsView==='new')PE.push({id:uid(),...v});
    else{
      const p=PE.find(x=>x.id===rsView);if(blockUntrack(p.id)&&!v.tracked)v.tracked=true;Object.assign(p,v);
      if(S.match.player_id===p.id)S.match.player_name=n;
      if(S.match.opponent_id===p.id)S.match.opponent=n;
      H.forEach(h=>{if(h.match.player_id===p.id)h.match.player_name=n;if(h.match.opponent_id===p.id)h.match.opponent=n});
    }
    rsView=null;rsDel=false;changed=true;
  }
  if(changed)savePE();
  save();renderRoster();fillPlayers($('fPlayer').value);fillOpps($('fOpp').value);renderPhase();
  if(r==='del'&&$('pDelName'))$('pDelName').focus();
});
$('roster').addEventListener('input',e=>{
  if(e.target.id==='pName')checkForm();
  /* 削除は「確認画面」と「名前の入力」の2段階。名前が一致するまで削除ボタンは押せない */
  if(e.target.id==='pDelName'){const p=PE.find(x=>x.id===rsView);$('pDelYes').disabled=!p||e.target.value.trim()!==p.name}
});

/* ---------- 試合設定 ---------- */
/* 記録する選手は tracked の人だけ、相手はその選手以外の全員 */
function fillPlayers(sel){const L=trk();$('fPlayer').innerHTML=L.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');if(sel&&L.some(p=>p.id===sel))$('fPlayer').value=sel}
function fillOpps(sel){
  const L=actv().filter(p=>p.id!==$('fPlayer').value);
  $('fOpp').innerHTML=L.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  if(sel&&L.some(p=>p.id===sel))$('fOpp').value=sel;
  checkSet();
}
/* 保存可否：試合中・相手なし・大会名なしのときは保存できない */
function checkSet(){
  const has=S&&S.points.length>0&&S.match.status!=='completed';
  const off=$('fKind').value==='official', noTour=off&&!$('fTour').value.trim();
  $('tourBox').style.display=off?'':'none';
  $('tourErr').textContent=noTour&&!has?'大会名を入力してください':'';
  /* 屋内なら風は入力しない */
  const indoor=$('fWeather').value==='indoor';if(indoor)$('fWind').value='';$('fWind').disabled=has||indoor;
  $('saveSet').disabled=has||!$('fOpp').options.length||noTour;
}
$('fWeather').addEventListener('change',checkSet);
$('fKind').addEventListener('change',checkSet);
let surfTouched=false; /* サーフェスを手で選んだら、大会名からの自動入力で上書きしない */
$('fSurf').addEventListener('change',()=>{surfTouched=true});
$('fTour').addEventListener('input',()=>{
  /* 過去に記録した大会なら、会場とサーフェスを引き継ぐ */
  const n=$('fTour').value.trim(), past=EV.find(e=>e.kind==='official'&&e.name===n);
  if(past){if(!$('fVenue').value.trim())$('fVenue').value=past.venue||'';if(!surfTouched&&past.surface)$('fSurf').value=past.surface}
  checkSet();
});
$('fPlayer').addEventListener('change',()=>fillOpps($('fOpp').value));
/* 試合形式：よく使われる形式を選ぶと、下の項目がまとめて入る */
const PRESETS=[
  ['p1','3セット（6ゲーム・ファイナルは10ポイントTB）',{b:3,g:6,t:'n',d:'ad',f:'mtb10'}],
  ['p2','3セット（6ゲーム・ファイナルも通常のセット）',{b:3,g:6,t:'n',d:'ad',f:'normal'}],
  ['p3','1セット（6ゲーム）',{b:1,g:6,t:'n',d:'ad',f:'normal'}],
  ['p4','8ゲームプロセット',{b:1,g:8,t:'n',d:'ad',f:'normal'}],
  ['p5','3セット（4ゲーム・ファイナルは10ポイントTB）',{b:3,g:4,t:'n',d:'ad',f:'mtb10'}],
  ['p6','1セット（6ゲーム・ノーアド）',{b:1,g:6,t:'n',d:'noad',f:'normal'}],
  ['p7','1セット（6ゲーム・セミアド）',{b:1,g:6,t:'n',d:'semi',f:'normal'}]
];
$('fPreset').innerHTML=PRESETS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')+'<option value="custom">カスタム（下で個別に設定）</option>';
function rulesUI(){
  const g=+$('fGames').value, o=$('fTB').options;
  o[0].textContent=`${g}-${g}でタイブレーク`;o[1].textContent=`${g-1}-${g-1}でタイブレーク`;
  const one=$('fBest').value==='1';if(one)$('fFinal').value='normal';
  $('fFinal').disabled=one||$('fBest').disabled; /* 1セットマッチにファイナルセットはない */
}
function syncPreset(){
  const v={b:+$('fBest').value,g:+$('fGames').value,t:$('fTB').value,d:$('fNoAd').value,f:$('fFinal').value};
  const hit=PRESETS.find(([,,p])=>Object.keys(p).every(k=>p[k]===v[k]));
  $('fPreset').value=hit?hit[0]:'custom';
}
$('fPreset').addEventListener('change',()=>{
  const p=PRESETS.find(x=>x[0]===$('fPreset').value);if(!p)return;const r=p[2];
  $('fBest').value=r.b;$('fGames').value=r.g;$('fTB').value=r.t;$('fNoAd').value=r.d;$('fFinal').value=r.f;rulesUI();
});
['fBest','fGames','fTB','fNoAd','fFinal'].forEach(i=>$(i).addEventListener('change',()=>{rulesUI();syncPreset()}));
$('openRoster').addEventListener('click',openRoster);
$('addO').addEventListener('click',()=>{
  const n=$('fNewO').value.trim();if(!n)return;
  let p=actv().find(x=>x.name===n);
  if(!p){p={id:uid(),name:n,gender:'',affiliation:'',hand:'',tracked:false};PE.push(p);savePE()}
  $('fNewO').value='';fillOpps(p.id);
});
$('addP').addEventListener('click',()=>{
  const n=$('fNewP').value.trim();if(!n)return;
  let p=actv().find(x=>x.name===n); /* 同じ名前は二重に登録しない。既存の人なら記録する選手にする */
  if(!p){p={id:uid(),name:n,gender:'',affiliation:'',hand:'',tracked:true};PE.push(p)}else p.tracked=true;
  savePE();$('fNewP').value='';fillPlayers(p.id);fillOpps($('fOpp').value);
});
$('openSet').addEventListener('click',()=>{
  const has=S.points.length>0&&S.match.status!=='completed';
  fillPlayers(S.match.player_id);
  ['fDate','fPlayer','fOpp','fKind','fTour','fStage','fRound','fVenue','fSurf','fWeather','fWind','fPreset','fBest','fGames','fTB','fFinal','fNoAd','fServe','saveSet'].forEach(i=>$(i).disabled=has);
  fillOpps(S.match.opponent_id);
  $('setNote').textContent=has?'試合の途中は設定を変更できません。試合が終わるか、すべてのポイントを取り消すと変更できます。':'保存すると、この設定で新しい試合を始めます。';
  const m=S.match;$('fBest').value=m.best_of;$('fGames').value=m.games_per_set;$('fFinal').value=m.final_set==='match_tiebreak'?'mtb10':(m.final_set||'normal');$('fNoAd').value=dmode(m);$('fTB').value=m.tb_at||'n';$('fServe').value=m.self_served_first?'1':'0';
  rulesUI();syncPreset();
  const uniq=a=>[...new Set(a.filter(Boolean))];
  $('dlTour').innerHTML=uniq(EV.filter(e=>e.kind==='official').map(e=>e.name)).map(v=>`<option value="${esc(v)}">`).join('');
  $('dlVenue').innerHTML=uniq(EV.map(e=>e.venue)).map(v=>`<option value="${esc(v)}">`).join('');
  $('fDate').value=mDate(m)||ymd();$('fDate').max=ymd();
  $('fKind').value=m.kind||'practice';$('fTour').value=m.tournament_name||'';$('fStage').value=m.stage||'main_draw';$('fRound').value=m.round||'r1';$('fVenue').value=m.venue||'';$('fSurf').value=m.surface||'';$('fWeather').value=m.weather||'';$('fWind').value=m.wind||'';
  /* 新しい試合を始めるときの初期値：1セットマッチ・オムニ、天気と風は未設定 */
  if(setDefaults&&!has){
    $('fDate').value=ymd();
    $('fBest').value=1;$('fGames').value=6;$('fTB').value='n';$('fNoAd').value='ad';$('fFinal').value='normal';
    $('fSurf').value='omni';$('fWeather').value='';$('fWind').value='';
    rulesUI();syncPreset();
  }
  setDefaults=false;surfTouched=false;
  checkSet();
  $('setSheet').classList.add('open');
});
$('saveSet').addEventListener('click',()=>{
  if(S.points.length>0&&S.match.status!=='completed')return;
  const pl=trk().find(p=>p.id===$('fPlayer').value)||trk()[0];
  const op=actv().find(o=>o.id===$('fOpp').value&&o.id!==pl.id);if(!op)return;
  const off=$('fKind').value==='official';if(off&&!$('fTour').value.trim())return;
  const date=$('fDate').value||ymd();
  const ev=eventFor(off?'official':'practice',$('fTour').value.trim(),$('fVenue').value.trim(),$('fSurf').value,date);
  /* 開始前の空の試合がサーバーにあれば消しておく */
  if(S.match.event_id&&S.match.status!=='completed'&&!S.points.length)store.delMatch(S.match.id);
  S=newMatch({played_on:date,player_id:pl.id,player_name:pl.name,opponent_id:op.id,opponent:op.name,best_of:+$('fBest').value,games_per_set:+$('fGames').value,final_set:$('fBest').value==='1'?'normal':$('fFinal').value,deuce:$('fNoAd').value,no_ad:$('fNoAd').value==='noad',tb_at:$('fTB').value,event_id:ev.id,kind:$('fKind').value,tournament_name:off?$('fTour').value.trim():'',stage:off?$('fStage').value:null,round:off?$('fRound').value:null,venue:$('fVenue').value.trim(),surface:$('fSurf').value,weather:$('fWeather').value,wind:$('fWeather').value==='indoor'?'':$('fWind').value,self_served_first:$('fServe').value==='1'});
  store.putMatch(S.match);
  view='match';save();$('setSheet').classList.remove('open');renderPhase();
});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('.sheet').classList.remove('open')));
document.querySelectorAll('.sheet').forEach(s=>s.addEventListener('click',e=>{if(e.target===s)s.classList.remove('open')}));

/* ---------- 表示（明るい／暗い） ---------- */
const SKINS=[
  ['light','明るい','青のアースカラー',['#2c5a8c','#d2e35a','#eef1f0']],
  ['dark','暗い','暗い画面に水色',['#151c26','#4cc3ff','#22a46c']],
  ['outdoor','屋外','日差しの下で見やすい',['#000000','#ffe600','#ffffff']]
];
const setSkin=k=>{document.body.dataset.skin=k;try{localStorage.setItem('tenico-skin',k)}catch(e){}renderSkins()};
function renderSkins(){
  const cur=document.body.dataset.skin||'light';
  const html=SKINS.map(([k,n,d,c])=>`<button class="skin" type="button" data-skin="${k}" aria-pressed="${k===cur}"><i>${c.map(x=>`<b style="background:${x}"></b>`).join('')}</i><span>${n}<small>${d}</small></span></button>`).join('');
  const h=$('skinsPref');if(h)h.innerHTML=html;
}
$('prefSheet').addEventListener('click',e=>{const b=e.target.closest('[data-skin]');if(b)setSkin(b.dataset.skin);if(e.target.closest('[data-act=logout]')){opts.onLogout&&opts.onLogout()}
  /* 保存できなかったデータのボタン（設定のシートは入力画面の外にあるので、ここで受ける） */
  const sa=e.target.closest('[data-act^=sync]');if(sa)act(sa.dataset.act);});
try{const k=localStorage.getItem('tenico-skin');document.body.dataset.skin=(k==='dark'||k==='light'||k==='outdoor')?k:'light'}catch(e){document.body.dataset.skin='light'}

/* ---------- 起動 ---------- */
if(opts.data.S&&opts.data.S.match){S=opts.data.S}
else if(opts.data.cur){
  const cached=opts.cachedCur;
  S={match:opts.data.cur.match,points:opts.data.cur.points,draft:cached&&cached.match&&cached.match.id===opts.data.cur.match.id&&cached.points.length===opts.data.cur.points.length&&cached.draft?cached.draft:newDraft()};
}
else{
  const p0=trk()[0], o0=actv().find(p=>p.id!==p0.id);
  S=newMatch({player_id:p0.id,player_name:p0.name,opponent_id:o0.id,opponent:o0.name,best_of:1,games_per_set:6,final_set:'normal',no_ad:false,surface:'omni',self_served_first:true});
}
saveBase();save();renderPhase();
return {
  setSync(st){sync=st;renderSync();if(view==='home'&&!document.querySelector('.sheet.open'))renderHome()}
};
}
