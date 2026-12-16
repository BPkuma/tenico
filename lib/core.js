/* ============================================================
   テニコ：入力画面・振り返り・統計・選手一覧の画面ロジック
   データの保存は opts.store（lib/store.js）に任せる
   ============================================================ */
export function boot(opts) {
const store = opts.store;
const ZONES=[['net','ネット'],['serviceline','サービスライン'],['baseline','ベースライン'],['deep','後方']];
const ZONE_BTN={net:'ネット',serviceline:'サービス<br>ライン',baseline:'ベース<br>ライン',deep:'後方'};
const KINDS=[['lob','ロブ'],['stroke','ストローク'],['volley','ボレー'],['slice','スライス'],['drop','ドロップ']];
const FAULTS=[['net','ネット'],['long','奥にアウト'],['wide','横にアウト']];
const DIRS={cross:'クロス',straight:'ストレート',center:'センター'};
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
  chart:'<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'
};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

const newDraft=()=>({stage:'serve1',first_serve_in:null,first_fault_type:null,second_serve_in:null,second_fault_type:null,serve_direction:null,shots:[],zone:null,won:null,end_type:null,ended_by_self:null,error_type:null,self_zone:null,rally_bucket:null});
const newMatch=f=>({match:{id:uid(),player_id:f.player_id||null,player_name:f.player_name||null,opponent_id:f.opponent_id||null,opponent:f.opponent,best_of:f.best_of,games_per_set:f.games_per_set,final_set:f.final_set,no_ad:f.no_ad,deuce:f.deuce||(f.no_ad?'noad':'ad'),tb_at:f.tb_at||'n',self_served_first:f.self_served_first,event_id:f.event_id||null,kind:f.kind||'practice',tournament_name:f.tournament_name||'',stage:f.stage||null,round:f.round||null,venue:f.venue||'',surface:f.surface||'',weather:f.weather||'',wind:f.wind||'',input_mode:'live',status:'in_progress',played_on:f.played_on||ymd(),started_at:new Date().toISOString()},points:[],draft:newDraft()});

let S;

/* ---------- 入力UIの切り替え（ショット入力をいろいろ試すため。端末ごとに覚える） ----------
   新しいUIを足すときは、ここに1行足して、renderRally の中に描画を足す */
const INPUT_UIS=[ /* id は保存済みの選択を壊さないよう据え置き。表示名と並びだけ変える */
  {id:'landfull',name:'A：標準',desc:'コート全体を表示したまま入力。サーブは着弾点に指を置くだけ。ラリーは打点に指を置いてリングでスマッシュ/バック/フォア → 着弾点に指を置いてリングで種類。ポイントはネット横の ＋得点／－失点 から。'},
  {id:'land',name:'B：着弾（切替）',desc:'A と同じ操作で、ふだんは自分のコートを大きく表示し、着弾点を選ぶときだけコート全体の表示に切り替わる。サーブはボタンで選ぶ。'},
  {id:'court',name:'C：コート',desc:'打ったゾーンに指を置き、離さずに 上＝スマッシュ／左＝バック／右＝フォア にスワイプ（左利きは左右逆）。続いて出る種類のボタンを押したままスワイプでコース。'},
  {id:'swipe',name:'D：ボタン',desc:'上にゾーン、下にショットのボタン。ショットを押したまま上（ストレート）・横（クロス）にスワイプ、そのまま離すとセンター。'},
  {id:'cols',name:'E：3カラム',desc:'左端にゾーンを縦に並べて左手で押せるように。中央にバック、右にフォア。スワイプは D と同じ。'}
];
let inputUI='landfull'; /* 初期設定は A：標準（着弾・全体表示） */
try{const k=localStorage.getItem('tenico-input-ui');if(INPUT_UIS.some(u=>u.id===k))inputUI=k}catch(e){}
const SWIPE_UIS=['swipe','cols','court','coord','land','landfull'];
const RING_UIS=['court','coord','land','landfull'];
const COORD_UIS=['coord','land','landfull'];
const LAND_UIS=['land','landfull'];
const lefty=()=>{const p=(typeof PE!=='undefined'?PE:[]).find(x=>x.id===S.match.player_id);return !!p&&p.hand==='left'};
const setInputUI=k=>{inputUI=k;try{localStorage.setItem('tenico-input-ui',k)}catch(e){}if(S&&S.draft){delete S.draft.pend;delete S.draft.cpend;delete S.draft.lpend}};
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
function endJa(pt){
  const me=PN(), w=pt.won;
  return ({ace:w?`${me}のエース`:'相手のエース',double_fault:w?'相手のダブルフォルト':`${me}のダブルフォルト`,
    winner:w?`${me}のウィナー`:'相手のウィナー',forced_error:w?'相手のフォーストエラー':`${me}のフォーストエラー`,
    unforced_error:w?'相手のアンフォーストエラー':`${me}のアンフォーストエラー`,return_error:w?'相手のリターンミス':`${me}のリターンミス`})[pt.end_type]||'';
}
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
const btns=(arr,act,cls='')=>arr.map(([v,l])=>`<button class="b ${cls}" type="button" data-act="${act}" data-v="${v}">${l}</button>`).join('');
const shotChips=d=>d.shots.length?d.shots.map(x=>`<span class="chip">${x.shot_seq}. ${ZONE_AB[x.hit_zone]}・<b>${x.side?SIDE_JA[x.side]+'・':''}${KIND_JA[x.kind]}</b>・${DIRS[x.direction]}</span>`).join(''):'<span class="note">まだショットはありません</span>';

let lastStage='', lockUntil=0, view='home', confirmDiscard=false, setDefaults=false;
/* 同期の状態（未送信の件数） */
let sync={pending:0,failed:0,online:true};
function syncText(){
  if(sync.failed)return ['warn2',`保存できなかったデータが${sync.failed}件あります。`];
  if(sync.pending)return ['',`未送信のデータが${sync.pending}件あります（${sync.online?'送信中':'電波が戻ると自動で送信します'}）`];
  return ['','すべて保存済みです'];
}
function renderSync(){const el=$('sync');if(!el)return;const [c,t]=syncText();el.className='sync '+c;el.textContent=t}
/* ホーム画面 */
function renderHome(){
  const el=$('phase'), m=S.match, s=replay(S.points,m);
  const inProg=m.status!=='completed'&&(S.points.length>0||S.draft.stage!=='serve1');
  const sc=s.sets.map(x=>`${x.self}-${x.opp}`).concat(s.over?[]:[`${s.g[0]}-${s.g[1]}`]).join(' ');
  let top='';
  if(inProg){
    top=`<button class="b pri big" type="button" data-act="continue">${ic('play')}試合の続きを入力<small>${esc(PN())} vs ${esc(m.opponent)}　${sc}</small></button>
    <button class="b big" type="button" disabled>${ic('plus')}新しい試合を始める<small>途中の試合があるため始められません</small></button>
    ${confirmDiscard?`<div class="warn"><p>途中の試合（${esc(PN())} vs ${esc(m.opponent)}、${S.points.length}ポイント）の記録がすべて消えます。元には戻せません。</p><div class="row c2"><button class="b" type="button" data-act="discard-no">やめる</button><button class="b ng" type="button" data-act="discard-yes">消去して始める</button></div></div>`
      :`<button class="lnk" type="button" data-act="discard">途中の試合を消去して、新しい試合を始める</button>`}`;
  }else if(m.status==='in_progress'&&m.event_id){
    /* 試合設定は保存したが、まだポイントを入れていない試合 */
    top=`<button class="b pri big" type="button" data-act="continue">${ic('play')}試合の続きを入力<small>${esc(PN())} vs ${esc(m.opponent)}　まだ始まっていません</small></button>
    <button class="b big" type="button" data-act="newgame">${ic('plus')}新しい試合を始める<small>この試合はまだ入力前なので、取り消して始められます</small></button>`;
  }else{
    top=`<button class="b pri big" type="button" data-act="newgame">${ic('plus')}新しい試合を始める</button>`;
  }
  el.innerHTML=`<h1 class="ttl"><img src="/img/logo.webp" width="560" height="573" alt="テニコ Tenico テニス＋レコード"></h1><div class="home">${top}${H.length?`<button class="b big" type="button" data-act="review">${ic('list')}試合を振り返る<small>${H.length}試合の記録</small></button>`:''}<button class="b big" type="button" data-act="roster">${ic('users')}選手一覧<small>選手の追加・詳細の編集・削除</small></button><button class="b big" type="button" data-act="help">${ic('help')}アプリの使い方</button><div class="lbl">表示</div><div class="skins" id="skinsHome" style="margin-bottom:8px"></div><p class="sync" id="sync"></p><div class="acct"><span>${esc(opts.email||'')}</span><button type="button" data-act="logout">ログアウト</button></div></div>`;
  renderSkins();renderSync();
}
/* ---------- 試合を振り返る ---------- */
let rv={pid:'all',id:null};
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
function summaryHTML(h){
  const m=h.match, P=h.points, pn=esc(m.player_name||'選手'), on=esc(m.opponent||'相手');
  const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  const W=(p,x)=>p.won===x, B=(p,x)=>p.ended_by_self===x, SV=x=>P.filter(p=>p.self_serving===x);
  const bp=x=>{const ch=P.filter(p=>!p.is_tiebreak&&p.self_serving!==x&&gameWon(m,(x?p.self_score:p.opp_score)+1,x?p.opp_score:p.self_score));return `${ch.filter(p=>W(p,x)).length}/${ch.length}`};
  const rows=[
    ['獲得ポイント',x=>P.filter(p=>W(p,x)).length],
    ['1stサーブの確率',x=>{const s=SV(x);return pct(s.filter(p=>p.first_serve_in).length,s.length)}],
    ['1stサーブ時の得点率',x=>{const s=SV(x).filter(p=>p.first_serve_in);return pct(s.filter(p=>W(p,x)).length,s.length)}],
    ['2ndサーブ時の得点率',x=>{const s=SV(x).filter(p=>p.first_serve_in===false);return pct(s.filter(p=>W(p,x)).length,s.length)}],
    ['エース',x=>SV(x).filter(p=>p.end_type==='ace').length],
    ['ダブルフォルト',x=>SV(x).filter(p=>p.end_type==='double_fault').length],
    ['リターン時の得点率',x=>{const s=SV(!x);return pct(s.filter(p=>W(p,x)).length,s.length)}],
    ['ブレークポイント（取った／機会）',bp],
    ['ウィナー',x=>P.filter(p=>p.end_type==='winner'&&B(p,x)).length],
    ['フォーストエラー',x=>P.filter(p=>p.end_type==='forced_error'&&B(p,x)).length],
    ['アンフォーストエラー',x=>P.filter(p=>p.end_type==='unforced_error'&&B(p,x)).length],
    ['リターンミス',x=>P.filter(p=>p.end_type==='return_error'&&B(p,x)).length]
  ];
  /* 選手のショット：種類ごとの本数と、そのショットでミスして終わった数 */
  const sk={};
  P.forEach(p=>{const n=p.shots.length;p.shots.forEach((x,i)=>{const k=(x.side?SIDE_JA[x.side]+'・':'')+KIND_JA[x.kind];sk[k]=sk[k]||[0,0];sk[k][0]++;
    if(i===n-1&&p.ended_by_self&&['forced_error','unforced_error','return_error'].includes(p.end_type))sk[k][1]++})});
  const ske=Object.entries(sk).sort((a,b)=>b[1][0]-a[1][0]), mx=Math.max(1,...ske.map(e=>e[1][0]));
  const errs=P.filter(p=>p.ended_by_self&&['forced_error','unforced_error','return_error'].includes(p.end_type));
  const et=FAULTS.map(([k,l])=>[l,errs.filter(p=>p.error_type===k).length]), emx=Math.max(1,...et.map(e=>e[1]));
  const dur=m.started_at&&m.ended_at?Math.round((new Date(m.ended_at)-new Date(m.started_at))/60000):null;
  return `<button class="lnk2" type="button" data-act="rvlist">← 試合一覧に戻る</button>
  <div class="sumh"><span class="res lg ${m.won?'w':'l'}">${m.won?'勝利':'敗戦'}</span>
    <p class="sc">${esc(setsText(m,P))}</p><p class="vs">${pn} vs ${on}</p>${tourText(m)?`<p class="sub">${esc(tourText(m))}</p>`:''}${m.venue||m.surface?`<p class="sub">${[m.venue,SURF_JA[m.surface]].filter(Boolean).map(esc).join('・')}</p>`:''}${wxText(m)?`<p class="sub">${esc(wxText(m))}</p>`:''}
    <p class="sub">${fmtDate(mDate(m))}・${esc(fmtRules(m))}・${P.length}ポイント${dur!==null?`・${dur}分`:''}</p></div>
  <h3 class="sec">主な数字</h3>
  <table class="cmp"><thead><tr><th></th><th>${pn}</th><th>${on}</th></tr></thead><tbody>${rows.map(([l,f])=>`<tr><th>${l}</th><td>${f(true)}</td><td>${f(false)}</td></tr>`).join('')}</tbody></table>
  <h3 class="sec">${pn}のショット（本数とミス）</h3>
  <div class="bars">${ske.length?ske.map(([k,[n,e]])=>`<div><span>${esc(k)}</span><i style="width:${n/mx*100}%"></i><span>${n}${e?`／${e}`:''}</span></div>`).join(''):'<p class="note">ショットの記録がありません</p>'}</div>
  <p class="note">数字は「本数／そのショットでミスして終わった数」です。</p>
  <h3 class="sec">${pn}のミスの外れ方</h3>
  <div class="bars">${et.map(([l,n])=>`<div><span>${l}</span><i style="width:${n/emx*100}%"></i><span>${n}</span></div>`).join('')}</div>
  <h3 class="sec">ポイントごとのショット</h3>
  <details class="pedit"><summary>ショットの種類を確認・修正する</summary>
  <p class="note">試合中は、打点がネットゾーンならボレー、それ以外はストローク（スマッシュはスマッシュ）として記録しています。スライスやロブなどは、ここで直してください。</p>
  ${P.map((p,pi)=>p.shots.length?`<div class="pe"><p class="peh"><b>${pi+1}</b>　${p.won?'得点':'失点'}・${esc(endJaM(p,m))}</p>${p.shots.map((x,si)=>`<div class="pes"><span>${x.shot_seq}. ${ZONE_AB[x.hit_zone]||''}・${x.side?SIDE_JA[x.side]:'スマッシュ'}</span>${x.kind==='smash'?'<span class="pek">スマッシュ</span>':`<select data-sk="${pi}:${si}" aria-label="ショットの種類">${KINDS.map(([k,l])=>`<option value="${k}" ${x.kind===k?'selected':''}>${l}</option>`).join('')}</select>`}</div>`).join('')}</div>`:'').join('')}
  </details>
  <button class="b" type="button" data-act="rvlist" style="width:100%;margin-top:18px">試合一覧に戻る</button>`;
}
function endJaM(p,m){
  const me=m.player_name||'選手', w=p.won;
  return ({ace:w?`${me}のエース`:'相手のエース',double_fault:w?'相手のダブルフォルト':`${me}のダブルフォルト`,
    winner:w?`${me}のウィナー`:'相手のウィナー',forced_error:w?'相手のフォーストエラー':`${me}のフォーストエラー`,
    unforced_error:w?'相手のアンフォーストエラー':`${me}のアンフォーストエラー`,return_error:w?'相手のリターンミス':`${me}のリターンミス`})[p.end_type]||'';
}
function renderReview(){
  const el=$('phase');document.querySelector('main').scrollTop=0;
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
  const PP=hs.flatMap(h=>h.points.map(p=>({...p,_m:h.match})));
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
  /* コートの向きの反転ボタン（A・B の試合中だけ） */
  const fv=view==='match'&&LAND_UIS.includes(inputUI)&&S&&S.match&&!replay(S.points,S.match).over;
  $('flipView').hidden=!fv;$('bar').classList.toggle('flipon',fv);
  document.body.classList.toggle('home',view!=='match');
  document.body.classList.toggle('homev',view==='home');
  if(view!=='match'){$('phase').classList.remove('rally','pend','colsui','courtui','landui');view==='home'?renderHome():view==='stats'?renderStats():renderReview();return}
  const stg=S.draft.stage+':'+S.points.length;if(stg!==lastStage){lastStage=stg;lockUntil=performance.now()+300}
  const s=renderSB(), f=S.match, d=S.draft, el=$('phase');
  el.classList.remove('rally','pend','colsui','courtui','landui');
  if(s.over){
    el.innerHTML=`<div class="fin"><img class="fico" src="/img/icon-128.webp" width="64" height="64" alt=""><h2>${s.won?'勝利':'敗戦'}</h2><p class="sub">${s.sets.map(x=>`${x.self}-${x.opp}`).join('　')}</p><p class="sub">${S.points.length}ポイントを記録しました。</p><div class="row c2"><button class="b" type="button" data-act="showdata">${ic('chart')}データを見る</button><button class="b pri" type="button" data-act="gohome">${ic('home')}ホームへ</button></div></div>`;
    return;
  }
  const me=serverSelf(s,f), who=me?esc(PN()):'相手', pn=esc(PN());
  if(inputUI==='landfull'&&(d.stage==='serve1'||d.stage==='serve2')){
    renderServeCourt(el,d,me,s);
  }else if(d.stage==='serve1'||d.stage==='serve2'){
    const n=d.stage==='serve1'?'1st':'2nd';
    el.innerHTML=`<h2>${who}の${n}サーブ</h2>${d.stage==='serve2'?`<p class="sub">1stはフォルト（${FAULTS.find(x=>x[0]===d.first_fault_type)[1]}）</p>`:''}
    <div class="lbl">イン</div><div class="row c3">${[['wide','ワイド'],['body','ボディ'],['t','センター']].map(([v,l])=>`<button class="b ok" type="button" data-act="servein" data-v="${v}" style="min-height:72px;font-size:17px">${l}</button>`).join('')}</div>
    <div class="lbl">フォルト</div><div class="row c3 sv">${btns(FAULTS,'serve','ng')}</div>`;
  }else if(d.stage==='dir'){
    el.innerHTML=`<h2>${who}のサーブのコース</h2><p class="sub">${d.second_serve_in?'2nd':'1st'}サーブがイン</p>
    <div class="row c3">${btns([['wide','ワイド'],['body','ボディ'],['t','センター']],'dir','pri')}</div>`;
  }else if(d.stage==='rally'){
    renderRally(el,d,me);
  }else if(d.stage==='end'&&d.autoErr&&(!d.won||d.oppOut)&&LAND_UIS.includes(inputUI)){
    renderRally(el,d,me);
  }else if(d.stage==='end'){
    const n=d.shots.length, opts2=[], cls=d.won?'ok':'ng';
    const errRow=(t,l)=>`<div class="lbl">${l}</div><div class="row c3">${FAULTS.map(([v,x])=>`<button class="b ${cls}" type="button" data-act="enderr" data-v="${t}|${v}">${x}</button>`).join('')}</div>`;
    let rows='', ex=false;
    /* 状況ごとに、目で見て分かる終わり方だけを出す */
    if(me&&n===0){
      if(d.won){opts2.push(['ace','エース'],['return_error','相手のリターンミス'])}
      else opts2.push(['winner','相手のウィナー（リターン）']);
    }else if(!me&&n===0){
      opts2.push(['ace','相手のエース']);
    }else if(!me&&n===1&&!d.won){
      opts2.push(['winner','相手のウィナー']);rows=errRow('return_error',pn+'のリターンミス');
    }else if(d.won){
      ex=true;opts2.push(['winner',pn+'のウィナー'],['forced_error','相手のフォーストエラー'],['unforced_error','相手のアンフォーストエラー']);
    }else{
      ex=true;opts2.push(['winner','相手のウィナー']);
      rows=errRow('forced_error',pn+'のフォーストエラー')+errRow('unforced_error',pn+'のアンフォーストエラー');
    }
    if(d.autoErr&&!d.won){
      /* 着弾点からミスの方向は分かっている。聞くのはフォースト／アンフォーストだけ */
      const fj=Object.fromEntries(FAULTS)[d.autoErr];
      opts2.length=0;ex=!(!me&&n===1);
      rows=(!me&&n===1)
        ?`<div class="row"><button class="b ng big" type="button" data-act="enderr" data-v="return_error|${d.autoErr}">${esc(pn)}のリターンミス<small>${fj}</small></button></div>`
        :`<div class="row c2"><button class="b ng big" type="button" data-act="enderr" data-v="forced_error|${d.autoErr}">フォースト<small>エラー・${fj}</small></button><button class="b ng big" type="button" data-act="enderr" data-v="unforced_error|${d.autoErr}">アンフォースト<small>エラー・${fj}</small></button></div>`;
      rows=`<p class="sub">最後のショットの着弾点が<b>${fj}</b>なので、${esc(pn)}のミスで失点です。違うときは「1つ戻る」でやり直せます。</p>`+rows;
    }
    const hasW=opts2.some(o=>o[0]==='winner');
    el.innerHTML=`<h2>ポイントを${d.won?'取った':'取られた'}：終わり方</h2><p class="sub">${d.shots.length}本のショットを記録済み</p>
    <div class="row">${btns(opts2,'endtype',cls)}</div>
    ${rows}
    ${(ex||hasW)?`<div class="ex">${hasW?`<p><b>ウィナー</b>：${d.won?'相手':pn}がラケットに触れられなかったショット</p>`:''}${ex?`<p><b>フォーストエラー</b>：${d.won?pn+'の':''}良いショットによって返せなかったミス</p><p><b>アンフォーストエラー</b>：体勢が整っていて、返せたはずのミス</p>`:''}</div>`:''}`;
  }else if(d.stage==='err'){
    el.innerHTML=`<h2>ミスの種類</h2><p class="sub">${d.ended_by_self?pn:'相手'}の${END_JA[d.end_type]}</p><div class="row c3">${btns(FAULTS,'errtype','ng')}</div>`;
  }
}

/* C・D 共通：種類のパネルと、指のまわりに出すリング */
function cPop(d,ret){
  if(!d.cpend)return '';
  const cp=d.cpend, koff=k=>ret&&k==='volley';
  const btn=cp.side==='smash'
    ?`<button class="shot" type="button" data-zone="${cp.zone}" data-side="" data-kind="smash"><span class="t1">スマッシュ</span></button>`
    :KINDS.map(([k,l])=>`<button class="shot" type="button" data-zone="${cp.zone}" data-side="${cp.side}" data-kind="${k}" ${koff(k)?'disabled':''}><span class="t1">${l}</span></button>`).join('');
  return `<div class="cpop" data-act="cunpick"><div class="cpin">
    <p class="cpt"><b>${esc(ZONE_JA[cp.zone])}・${cp.side==='smash'?'スマッシュ':SIDE_JA[cp.side]}</b><small>${cp.x!=null?'押したまま、打った方向へ動かす':'押したまま動かしてコース'}</small></p>
    ${btn}
    <button class="b" type="button" data-act="cunpick">やめる</button>
  </div></div>`;
}
const cRings=L=>`<div class="cgd" id="cgd" hidden>${ringSVG(L)}</div><div class="cgd crs2" id="cgd2" hidden>${ringSVGx({u:'ストレート',l:'クロス',r:'クロス',d:'やめる',c:'センター'})}</div>`;

/* D：コート（実寸の比率、単位 m）。x：センター＝0・右がプラス、y：ネット＝0・ベースライン＝11.89 */
/* 表示する範囲：最低でも左右 ±7.5m・ネットから 18m（ベースラインの後ろ約6m）。画面の縦横比に合わせて広げ、余白なく埋める */
let CW=7.5, CH=18;
let VB=null, vbAnim=0;
function fitCoord(anim){
  const sv=$('cfield');if(!sv)return;
  const r=sv.parentNode.getBoundingClientRect();if(!r.width||!r.height)return;
  const full=sv.dataset.full==='1', a=r.height/r.width;
  let to;
  if(full){
    /* 全面：左右 ±7.5m・ネットの前後 15m ずつ。縦横比に合わせて広げる */
    /* コートをできるだけ大きく：左右はダブルスのサイドライン＋約0.5m、ネットの前後 15m のどちらかいっぱいまで */
    let w=11.8,h=w*a;if(h<30){h=30;w=h/a}
    to=[-w/2,-h/2,w,h];CW=w/2;CH=h/2;
  }else{
    /* 半面（D）：コートをできるだけ大きく（左右はダブルスのサイドライン＋約0.5m、奥はベースラインの後ろ 5.5m）。下の余りはボタンの帯（打点は置けない） */
    let w=11.8,h=w*a;if(h<HALF_D+0.3){h=HALF_D+0.3;w=h/a}
    to=[-w/2,sv.dataset.flip==='1'?0.3-h:-0.3,w,h];CW=w/2;CH=HALF_D;
  }
  const set=v=>{sv.setAttribute('viewBox',v.map(n=>n.toFixed(3)).join(' '));VB=v};
  /* ゾーン名は表示の左端から少し右（0.8m）に */
  sv.querySelectorAll('.zt').forEach(t=>t.setAttribute('x',(-CW+0.8).toFixed(2)));
  cancelAnimationFrame(vbAnim);
  if(!anim||!VB){set(to);return}
  const from=VB.slice(), t0=performance.now(), D=180;
  set(from);
  const step=t=>{const k=Math.min(1,(t-t0)/D), e=1-Math.pow(1-k,3);set(from.map((f,i)=>f+(to[i]-f)*e));if(k<1)vbAnim=requestAnimationFrame(step);else placePB()};
  vbAnim=requestAnimationFrame(step);
}
const ZB=[3.2,9.15,13.4];
const HALF_D=17.4; /* D の半面表示で打点を置ける奥行き（ネットから m。ベースラインの後ろ 5.5m） */ /* ゾーンの境目（m）：N｜S｜B｜FB */
const zoneOfY=y=>y<ZB[0]?'net':y<ZB[1]?'serviceline':y<ZB[2]?'baseline':'deep';
/* 方向：真っすぐ前（ネット方向）＝0°、右がプラス。打点からその向きに伸ばした線の、画面上端（ネットの少し先）の位置 */
const aimEnd=(x0,y0,deg)=>{const t=Math.tan(deg*Math.PI/180);return [+(x0+t*(y0+0.3)).toFixed(2),-0.3]};
/* 相手のベースライン（ネットの先 11.89m）に届く横位置から、センター／ストレート／クロスを決める。センターはシングルスの幅の真ん中1/3 */
function aimJudge(x0,y0,deg){
  const xt=x0+Math.tan(deg*Math.PI/180)*(y0+11.89);
  if(Math.abs(xt)<1.37)return 'center';
  if(Math.abs(x0)<1)return 'cross';
  return Math.sign(xt)===Math.sign(x0)?'straight':'cross';
}
/* 着弾点がアウトか：ネットを越えていない＝ネット、シングルスのサイドラインの外＝横、相手のベースラインの外＝奥（両方なら、はみ出しの大きいほう） */
function outOf(lx,ly){
  if(ly>=0)return 'net';
  const ox=Math.abs(lx)-4.115, oy=-ly-11.89;
  if(ox<=0&&oy<=0)return null;
  return oy>=ox?'long':'wide';
}
/* 着弾点から：センター（シングルス幅の真ん中1/3）／打点と同じ側＝ストレート／反対側＝クロス */
function landJudge(x0,lx){
  if(Math.abs(lx)<1.37)return 'center';
  if(Math.abs(x0)<1)return 'cross';
  return Math.sign(lx)===Math.sign(x0)?'straight':'cross';
}
/* D・E：取った／取られたのリングに出す終わり方（状況に合うものだけ） */
function endOpts(d,me,won){
  const n=d.shots.length;
  if(won){
    /* A：相手のミスは落ちた場所（相手のコートのタップ／自分のコートの「アウト」）で入れるので、ここはウィナー（エース）だけ */
    if(inputUI==='landfull')return n===0?(me?[['エース','ace']]:[]):[['ウィナー','winner']];
    if(me&&n===0)return [['エース','ace'],['相手の|リターン|ミス','return_error']];
    if(!me&&n===0)return [];
    return [['ウィナー','winner'],['相手の|フォースト','forced_error'],['相手の|アン|フォースト','unforced_error']];
  }
  if(me&&n===0)return [['相手の|リターン|エース','winner']];
  if(!me&&n===0)return [['相手の|エース','ace']];
  return [['相手の|ウィナー','winner']]; /* 選手のミスは、着弾点をアウトに置けば自動で決まる */
}
/* 扇：a0（上＝-90）から sweep 度ぶん（正＝時計回り）を n 等分。SVG の箱は扇の部分だけ（画面からはみ出す箱を作らない） */
function fanSVG(opts,cls,a0,sweep){
  const R=Math.abs(sweep)<180?150:110, r=ZR_IN, n=opts.length, st=sweep/n, rad=a=>a*Math.PI/180;
  const P=(a,q)=>[q*Math.cos(rad(a)),q*Math.sin(rad(a))];
  /* 箱の大きさ：扇の縁と中心の点から */
  const pts=[[0,0]];for(let k=0;k<=36;k++){const a=a0+sweep*k/36;pts.push(P(a,R),P(a,r))}
  const x0=Math.min(...pts.map(p=>p[0]))-2, y0=Math.min(...pts.map(p=>p[1]))-2, x1=Math.max(...pts.map(p=>p[0]))+2, y1=Math.max(...pts.map(p=>p[1]))+2;
  const f=p=>p.map(v=>v.toFixed(1)).join(' '), cw=sweep>0?1:0;
  const seg=i=>{const a1=a0+i*st,a2=a1+st;return `M${f(P(a1,R))} A${R} ${R} 0 0 ${cw} ${f(P(a2,R))} L${f(P(a2,r))} A${r} ${r} 0 0 ${1-cw} ${f(P(a1,r))}Z`};
  const lab=(i,txt)=>{const [x,y]=P(a0+(i+.5)*st,(R+r)/2+4);const L=txt.split('|');return `<text data-i="${i}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${L.map((t,j)=>`<tspan x="${x.toFixed(1)}" dy="${j===0?(-(L.length-1)*0.575).toFixed(2)+'em':'1.15em'}">${t}</tspan>`).join('')}</text>`};
  return {ox:-x0, oy:-y0, html:`<svg width="${(x1-x0).toFixed(0)}" height="${(y1-y0).toFixed(0)}" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1-x0).toFixed(1)} ${(y1-y0).toFixed(1)}" class="${cls}">
    ${opts.map((o,i)=>`<path class="sg" data-i="${i}" d="${seg(i)}"/>`).join('')}
    <g class="lb">${opts.map((o,i)=>lab(i,o[0])).join('')}</g></svg>`};
}
const fanOfMove=(dx,dy,n,a0,sweep)=>{
  if(Math.hypot(dx,dy)<ZR_IN)return null;
  const a=Math.atan2(dy,dx)*180/Math.PI, W=Math.abs(sweep);
  let t=sweep>0?a-a0:a0-a;t=((t%360)+360)%360;
  if(t>W)t=t>W+(360-W)/2?0:W; /* 扇の外へ動かしたときは、近い端の選択肢 */
  return Math.min(n-1,Math.floor(t/(W/n)));
};
/* n 個の選択肢を上から時計回りに等分したリング */
function ringOptsSVG(opts,cls){
  const R=96,r=ZR_IN,c=R+4,n=opts.length,step=360/n,P=(a,rad)=>[c+rad*Math.cos(a*Math.PI/180),c+rad*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');
  const seg=(a1,a2)=>n===1
    ?`M${c} ${c-R} A${R} ${R} 0 1 1 ${c-0.01} ${c-R} L${c-0.01} ${c-r} A${r} ${r} 0 1 0 ${c} ${c-r}Z`
    :`M${P(a1,R)} A${R} ${R} 0 ${step>180?1:0} 1 ${P(a2,R)} L${P(a2,r)} A${r} ${r} 0 ${step>180?1:0} 0 ${P(a1,r)}Z`;
  const lab=(a,txt,i)=>{const [x,y]=P(a,(R+r)/2+3).split(' ');const L=txt.split('|');return `<text data-i="${i}" x="${x}" y="${y}">${L.map((t,j)=>`<tspan x="${x}" dy="${j===0?(L.length>1?'-0.55em':'0'):'1.15em'}">${t}</tspan>`).join('')}</text>`};
  return `<svg width="${c*2}" height="${c*2}" viewBox="0 0 ${c*2} ${c*2}" class="${cls}">
    ${opts.map((o,i)=>{const a=-90+i*step;return `<path class="sg" data-i="${i}" d="${seg(a-step/2,a+step/2)}"/>`}).join('')}
    <circle class="ctr" cx="${c}" cy="${c}" r="${r-3}"/>
    <g class="lb">${opts.map((o,i)=>lab(n===1?-90:-90+i*step,o[0],i)).join('')}<text class="ct" x="${c}" y="${c}">やめる</text></g></svg>`;
}
const optOfMove=(dx,dy,n)=>{if(Math.hypot(dx,dy)<ZR_IN)return null;if(n===1)return 0;const a=(Math.atan2(dy,dx)*180/Math.PI+90+360/(2*n)+720)%360;return Math.floor(a/(360/n))%n};

/* 種類のリング（5分割）：上＝ロブ、右上＝ストローク、右下＝スライス、左下＝ドロップ、左上＝ボレー。中心で離す＝やめる */
const KRING=[['lob',-90],['stroke',-18],['slice',54],['drop',126],['volley',198]];
function kindOfMove(dx,dy){
  if(Math.hypot(dx,dy)<ZR_IN)return null;
  const a=Math.atan2(dy,dx)*180/Math.PI;
  let best=null,bd=999;for(const [k,c] of KRING){const d=Math.abs(((a-c)%360+540)%360-180);if(d<bd){bd=d;best=k}}
  return best;
}
function ring5SVG(ret){
  const R=96,r=ZR_IN,c=R+4,P=(a,rad)=>[c+rad*Math.cos(a*Math.PI/180),c+rad*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');
  const seg=(a1,a2)=>`M${P(a1,R)} A${R} ${R} 0 0 1 ${P(a2,R)} L${P(a2,r)} A${r} ${r} 0 0 0 ${P(a1,r)}Z`;
  const t=(a,rad,txt)=>{const [x,y]=P(a,rad).split(' ');return `<text x="${x}" y="${y}">${txt}</text>`};
  return `<svg width="${c*2}" height="${c*2}" viewBox="0 0 ${c*2} ${c*2}">
    ${KRING.map(([k,a])=>`<path class="sg k-${k} ${ret&&k==='volley'?'off':''}" data-k="${k}" d="${seg(a-36,a+36)}"/>`).join('')}
    <circle class="ctr" cx="${c}" cy="${c}" r="${r-3}"/>
    <g class="lb">${KRING.map(([k,a])=>t(a,(R+r)/2+3,KIND_JA[k]).replace('<text',`<text data-k="${k}" class="${ret&&k==='volley'?'off':''}"`)).join('')}<text class="ct" x="${c}" y="${c}">やめる</text></g></svg>`;
}

/* 指の動き → 角度。前（上）に動かしたときだけ有効。後ろへ動かしたら「やめる」 */
const aimOf=(dx,dy)=>{if(Math.hypot(dx,dy)<25)return {k:'none'};if(dy>=0||Math.abs(Math.atan2(dx,-dy))*180/Math.PI>80)return {k:'cancel'};return {k:'ok',deg:Math.round(Math.atan2(dx,-dy)*1800/Math.PI)/10}};
function coordSVG(d,ret,full,sv){
  const ln=(x1,y1,x2,y2,w=.08)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`;
  const zl=ZB.map(y=>`<line class="zbd" x1="-30" y1="${y}" x2="30" y2="${y}"/>`).join('');
  /* ゾーン名は、そのゾーンの下側の境目（黄色の点線）のすぐ上に。FB だけは下に線がないので、上の境目のすぐ下 */
  const zt=[[ZB[0]-.22,'ネット（N）'],[ZB[1]-.22,'サービスライン（S）'],[ZB[2]-.22,'ベースライン（B）'],[ZB[2]+.78,'フルバック（FB）']].map(([y,t])=>`<text class="zt" x="-6.25" y="${y}">${t}</text>`).join('');
  /* 入力済みショットの方向（薄い線） */
  const trails=d.shots.filter(x=>x.hit_x!=null&&x.dir_deg!=null).map(x=>{const e=aimEnd(x.hit_x,x.hit_y,x.dir_deg);return `<line class="trail" x1="${x.hit_x}" y1="${x.hit_y}" x2="${e[0]}" y2="${e[1]}"/>`}).join('');
  /* 着弾点（番号つき）と、打点からの線 */
  const lands=d.shots.filter(x=>x.land_x!=null).map(x=>`<line class="trail" x1="${x.hit_x}" y1="${x.hit_y}" x2="${x.land_x}" y2="${x.land_y}"/><g class="lx"><circle cx="${x.land_x}" cy="${x.land_y}" r=".38"/>${ctxt(x.land_x,x.land_y,x.shot_seq)}</g>`).join('');
  const dots=d.shots.filter(x=>x.hit_x!=null).map(x=>`<g class="hd"><circle cx="${x.hit_x}" cy="${x.hit_y}" r=".42"/>${ctxt(x.hit_x,x.hit_y,x.shot_seq)}</g>`).join('');
  const lp=d.lpend, cur=lp?`<line id="lline" class="lline" x1="${lp.x}" y1="${lp.y}" x2="${lp.x}" y2="${lp.y}"/><circle class="cur pulse" cx="${lp.x}" cy="${lp.y}" r=".55"/>`:d.cpend&&d.cpend.x!=null?`<circle class="cur" cx="${d.cpend.x}" cy="${d.cpend.y}" r=".5"/>`:'';
  return `<svg id="cfield" data-full="${full?1:0}" data-flip="${FLIP?1:0}" viewBox="${-CW} -0.3 ${CW*2} ${CH+0.3}" preserveAspectRatio="xMidYMid meet"><g id="fl"${FLIP?' transform="rotate(180)"':''}>
    ${ret?`<rect class="noz" x="-30" y="0" width="60" height="${ZB[0]}"/>`:''}
    <g class="ln">${ln(-5.485,0,-5.485,11.89,.1)}${ln(5.485,0,5.485,11.89,.1)}${ln(-4.115,0,-4.115,11.89)}${ln(4.115,0,4.115,11.89)}${ln(-4.115,6.4,4.115,6.4)}${ln(0,0,0,6.4)}${ln(-5.485,11.89,5.485,11.89,.12)}${ln(0,11.6,0,11.89)}
      ${full?`${ln(-5.485,0,-5.485,-11.89,.1)}${ln(5.485,0,5.485,-11.89,.1)}${ln(-4.115,0,-4.115,-11.89)}${ln(4.115,0,4.115,-11.89)}${ln(-4.115,-6.4,4.115,-6.4)}${ln(0,0,0,-6.4)}${ln(-5.485,-11.89,5.485,-11.89,.12)}${ln(0,-11.6,0,-11.89)}`:''}</g>
    <line class="netl" x1="-6.4" y1="0" x2="6.4" y2="0"/>${full?`<text class="opp" x="0" y="-12.9"${upr(0,-12.9)}>相手のコート</text>`:''}
    ${full?'':`<line class="stripl" x1="-30" y1="${HALF_D}" x2="30" y2="${HALF_D}"/>`}
    ${sv?`<rect class="sdim" x="-30" y="-40" width="60" height="80"/><rect class="sbox" x="${sv.box[0]}" y="${sv.box[1]}" width="${sv.box[2]-sv.box[0]}" height="${sv.box[3]-sv.box[1]}"/>`:''}
    ${[[d.s1x,d.s1y,d.first_serve_in===false,d.stage!=='serve1'],[d.s2x,d.s2y,d.second_serve_in===false,d.stage!=='serve1'&&d.stage!=='serve2']].filter(v=>v[0]!=null&&v[3]).map(([x,y,f])=>`<g class="svm ${f?'flt':''}"><circle cx="${x}" cy="${y}" r=".42"/>${ctxt(x,y,'S')}</g>`).join('') /* サーブの着弾点は「S」。フォルトは薄く */}
    ${LAND_UIS.includes(inputUI)?'':zl+zt /* D・E ではゾーンの境目は出さない（ゾーンは打点の位置から自動で決まる） */}${trails}${lands}${dots}${cur}<circle class="tmp" id="ctmp" r=".5" cx="-99" cy="-99"/>
    <g id="aim" class="aim" style="display:none"><line id="aimL" x1="0" y1="0" x2="0" y2="0"/><text id="aimT" x="0" y="0.9"></text></g>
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
const calcFlip=()=>LAND_UIS.includes(inputUI)&&S&&S.match&&((changeovers(replay(S.points,S.match),S.match)%2===1)!==flipBase());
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
  const [x1,y1,x2,y2]=box, ox=Math.max(x1-x,x-x2,0), oy=me?Math.max(y1-y,0):Math.max(y-y2,0);
  if(ox>0||oy>0)return {fault:oy>=ox?'long':'wide'};
  const a=Math.abs(x);return {dir:a<1.37?'t':a<2.74?'body':'wide'};
}
function renderServeCourt(el,d,me,s){
  FLIP=calcFlip();
  const box=serveBox(me,s), n=d.stage==='serve1'?'1st':'2nd';
  serveCtx={me,box};
  const prev=d.stage==='serve2'?`（1st：${FAULTS.find(x=>x[0]===d.first_fault_type)[1]}）`:'';
  el.innerHTML=`<div class="court coord land serving" id="court">${coordSVG(d,false,true,{box})}<p class="lmsg"><b>${me?'自分':'相手'}の${n}サーブ</b>　落ちた位置に指を置く${prev}</p></div>`;
  el.classList.add('rally','courtui','landui');
  fitCoord();
}

/* ラリー（ショット入力）：入力UIごとに描き分ける。ゾーン・終わり方のボタンは共通 */
function renderRally(el,d,me){
  const dis=d.zone?'':'disabled';
  const ret=!me&&!d.shots.length; /* リターン：ボレーとスマッシュは打てない。ネット付近からも打てない */
  const off=k=>(dis||(ret&&(k==='volley'||k==='smash')))?'disabled':'';
  const zones=`<div class="row c4">${ZONES.map(([v])=>`<button class="b ${d.zone===v?'sel':''}" type="button" data-act="zone" data-v="${v}" ${ret&&v==='net'?'disabled':''}>${ZONE_BTN[v]}<i class="zab">${ZONE_AB[v]}</i></button>`).join('')}</div>`;
  const ends=`<div class="row c2 pt2"><button class="b ok" type="button" data-act="end" data-v="1" ${!me&&!d.shots.length?'disabled':''}>ポイントを取った</button>${d.shots.length?'<button class="b ng" type="button" data-act="end" data-v="0">ポイントを取られた</button>':`<button class="b ng" type="button" data-act="quick" data-v="${me?'winner':'ace'}">${me?'相手のリターンエース':'相手のエース'}</button>`}</div>`;
  let hint='', grid='';
  const hints='<span class="h u">ストレート</span><span class="h l">クロス</span><span class="h r">クロス</span><span class="h c">センター</span>';
  if(inputUI==='cols'){
    /* B：左端にゾーンを縦に、中央にバック、右にフォア */
    const zcol=ZONES.map(([v])=>`<button class="b zb ${d.zone===v?'sel':''}" type="button" data-act="zone" data-v="${v}" ${ret&&v==='net'?'disabled':''}>${ZONE_BTN[v]}<i class="zab">${ZONE_AB[v]}</i></button>`).join('');
    const cells=KINDS.map(([k,l])=>`<button class="shot bh" type="button" data-side="backhand" data-kind="${k}" ${off(k)}>${hints}<span class="t2"><small>バック</small>${l}</span></button><button class="shot" type="button" data-side="forehand" data-kind="${k}" ${off(k)}>${hints}<span class="t2"><small>フォア</small>${l}</span></button>`).join('')
      +`<button class="shot full" type="button" data-side="" data-kind="smash" ${off('smash')}>${hints}<span class="t1">スマッシュ</span></button>`;
    el.innerHTML=`<div class="chips" id="chips">${shotChips(d)}</div>
    <p class="hint">${d.zone?'<span>タップ：センター</span><span>上スワイプ：ストレート</span><span>横：クロス</span>':'<span>先に左のゾーンを選んでください</span>'}</p>
    <div class="cols3"><div class="zcol">${zcol}</div><div class="grid">${cells}</div></div>
    ${ends}`;
    el.classList.add('rally','colsui');
    const ch=$('chips');ch.scrollLeft=ch.scrollWidth;
    return;
  }
  if(inputUI==='court'){
    /* C：ゾーンに指を置き、離さずにスワイプで 上＝スマッシュ／左右＝バック・フォア（左利きは左右逆）。そのあと種類とコース */
    const L=lefty();
    const zonesH=ZONES.map(([v,l])=>{const off=ret&&v==='net';return `<div class="cz ${off?'off':'czp'} ${d.cpend&&d.cpend.zone===v?'act':''}" data-zone="${v}"><span class="czl">${v==='deep'?'ベースライン後方':l}（${ZONE_AB[v]}）</span></div>`}).join('');
    const pop=cPop(d,ret);
    el.innerHTML=`<div class="chips" id="chips">${shotChips(d)}</div>
    <div class="court ${d.cpend?'picking':''}" id="court"><div class="cbg" aria-hidden="true"><i class="ds l"></i><i class="ds r"></i><i class="ss l"></i><i class="ss r"></i><i class="sl"></i><i class="cl"></i><i class="bl"></i></div><div class="cnet"></div>${zonesH}${cRings(L)}${pop}</div>
    ${ends}`;
    el.classList.add('rally','courtui');
    const ch=$('chips');ch.scrollLeft=ch.scrollWidth;
    return;
  }
  if(LAND_UIS.includes(inputUI)){
    FLIP=calcFlip();
    /* D・E：打点 → リング（スマッシュ/バック/フォア）→ 着弾点 → リング（種類） */
    const L=lefty()!==FLIP /* 奥にいる自分はこちらを向くので、見た目の左右が逆になる */, lp=d.lpend, full=inputUI==='landfull'||!!lp;
    const was=$('cfield'), wasFull=was&&was.dataset.full==='1';
    const msg=lp?`<b>自分のショット（${esc(ZONE_AB[lp.zone])}・${lp.side==='smash'?'スマッシュ':SIDE_JA[lp.side]}）</b>　落ちた位置に指を置く`:'<b>自分のショット</b>　打った位置に指を置く';
    const autoE=d.stage==='end'&&d.autoErr&&(!d.won||d.oppOut);
    let pb='', epop='';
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
    }else if(!lp){
      const oW=endOpts(d,me,true), oL=endOpts(d,me,false);
      /* A：記号は出さず、押すと記録される終わり方を「自分の／相手の」つきで書く。B は「＋ 得点／－ 失点」のまま */
      const A=inputUI==='landfull', cap=(o,me2)=>{const t=o.length===1?o[0][0]:(me2?'ウィナー':'');return (me2?'自分の|':'')+t};
      const cW=A?cap(oW,true):'得点', cL=A?(oL.length===1?oL[0][0]:'失点'):'失点';
      const sm=c=>{const L=c.split('|');return `<small class="${L.length>2?'l3':L.length>1?'l2':''}">${L.join('<br>')}</small>`};
      pb=`<button class="pbtn ok ${A?'tx':''}" type="button" data-pb="1" ${oW.length?'':'disabled'} aria-label="${cW.replace(/\|/g,'')}">${A?'':'<b>＋</b>'}${sm(cW)}</button><button class="pbtn ng ${A?'tx':''}" type="button" data-pb="0" aria-label="${cL.replace(/\|/g,'')}">${A?'':'<b>－</b>'}${sm(cL)}</button><div class="cgd ke" id="cgdE" hidden></div>`;
    }
    el.innerHTML=`<div class="court coord land ${lp?'landing':''} ${inputUI==='land'?'dbleed':''} ${FLIP?'flip':''}" id="court">${coordSVG(d,ret,full)}${cRings(L)}<div class="cgd k5" id="cgd5" hidden>${ring5SVG(ret)}</div>${pb}${epop}<p class="lmsg">${autoE?`<b>${d.won?'相手':'自分'}のミス</b>　終わり方を選ぶ`:msg}</p></div>`;
    el.classList.add('rally','courtui','landui');
    fitCoord(inputUI==='land'&&!!was&&wasFull!==full);
    placePB();
    return;
  }
  if(inputUI==='coord'){
    /* D：C と同じ操作で、指を置いた位置を座標（m）で記録。ゾーンは位置から自動 */
    const L=lefty(), pop=cPop(d,ret);
    el.innerHTML=`<div class="chips" id="chips">${shotChips(d)}</div>
    <div class="court coord ${d.cpend?'picking':''}" id="court">${coordSVG(d,ret)}${cRings(L)}${pop}</div>
    ${ends}`;
    el.classList.add('rally','courtui');
    fitCoord();
    const ch=$('chips');ch.scrollLeft=ch.scrollWidth;
    return;
  }
  {
    hint=d.zone?'<span>タップ：センター</span><span>上スワイプ：ストレート</span><span>横スワイプ：クロス</span>':'先にゾーンを選んでください';
    grid=KINDS.map(([k,l])=>`<button class="shot bh" type="button" data-side="backhand" data-kind="${k}" ${off(k)}>${hints}<span class="t"><span>バック・</span><span>${l}</span></span></button><button class="shot" type="button" data-side="forehand" data-kind="${k}" ${off(k)}>${hints}<span class="t"><span>フォア・</span><span>${l}</span></span></button>`).join('')
      +`<button class="shot full" type="button" data-side="" data-kind="smash" ${off('smash')}>${hints}<span class="t1">スマッシュ</span></button>`;
  }
  el.innerHTML=`<div class="chips" id="chips">${shotChips(d)}</div>
  ${zones}
  <p class="hint">${hint}</p>
  <div class="grid">${grid}</div>
  ${ends}`;
  el.classList.add('rally');
  const ch=$('chips');ch.scrollLeft=ch.scrollWidth;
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
    first_serve_x:d.s1x??null,first_serve_y:d.s1y??null,second_serve_x:d.s2x??null,second_serve_y:d.s2y??null,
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
    if(d.stage==='serve1'){if(v==='in'){d.first_serve_in=true;d.stage='dir'}else{d.first_serve_in=false;d.first_fault_type=v;d.stage='serve2'}}
    else{if(v==='in'){d.second_serve_in=true;d.stage='dir'}else{d.second_serve_in=false;d.second_fault_type=v;d.won=!me;d.end_type='double_fault';d.ended_by_self=me;commit()}}
  }else if(a==='servein'){
    if(d.stage==='serve1')d.first_serve_in=true;else d.second_serve_in=true;
    d.serve_direction=v;d.stage='rally';
    if(!me&&!d.shots.length)d.zone='baseline'; /* リターンは最初からベースラインを選択 */
  }else if(a==='dir'){d.serve_direction=v;d.stage='rally'}
  else if(a==='zone'){d.zone=v}
  else if(a==='pick'){if(!d.zone)return;d.pend={side:t.side||null,kind:t.kind}}
  else if(a==='unpick'){delete d.pend}
  else if(a==='cunpick'){delete d.cpend}
  else if(a==='course'){if(!d.pend)return;const pd=d.pend;delete d.pend;d.shots.push({shot_seq:d.shots.length+1,hit_zone:d.zone,side:pd.side,kind:pd.kind,direction:v})}
  else if(a==='end'){d.won=v==='1';d.stage='end'}
  else if(a==='quick'){d.won=false;d.end_type=v;d.ended_by_self=false;prepZones(d,me)} /* ショット0本で取られた：選択肢が1つなので即確定 */
  else if(a==='endtype'){
    d.end_type=v;
    d.ended_by_self=(v==='ace'||v==='winner')?d.won:!d.won;
    if((v==='forced_error'||v==='unforced_error')&&!d.won)d.stage='err';
    else{prepZones(d,me)}
  }else if(a==='errtype'){d.error_type=v;prepZones(d,me)}
  else if(a==='enderr'){const [t2,x]=v.split('|');d.end_type=t2;d.error_type=x;d.ended_by_self=!d.won;prepZones(d,me)}
  else if(a==='gohome'){view='home';confirmDiscard=false}
  else if(a==='continue'){view='match'}
  else if(a==='newgame'){setDefaults=true;$('openSet').click()}
  else if(a==='discard'){confirmDiscard=true}
  else if(a==='discard-no'){confirmDiscard=false}
  else if(a==='discard-yes'){if(S.match.event_id)store.delMatch(S.match.id);S=newMatch({...S.match});confirmDiscard=false;save();setDefaults=true;$('openSet').click()}
  else if(a==='showdata'){$('openData').click()}
  else if(a==='roster'){openRoster()}
  else if(a==='help'){const s=$('helpSheet');s.classList.add('open');s.firstElementChild.scrollTop=0}
  else if(a==='review'){view='review';rv={pid:'all',id:null}}
  else if(a==='rvp'){rv.pid=v}
  else if(a==='rvo'){rv.id=v}
  else if(a==='rvlist'){rv.id=null}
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
  if(b.classList.contains('cpop')&&e.target.closest('.cpin'))return; /* C：浮かんだパネルの中の余白は閉じない */
  act(b.dataset.act,b.dataset.v,b.dataset);
});

window.addEventListener('resize',()=>fitCoord());
/* リングの中心は指の位置。ただし画面の端ではみ出さないよう内側へずらす（判定は指の動きなので影響しない） */
function placeRing(g,e,cr){
  const R=104, m=document.querySelector('main').getBoundingClientRect();
  const cx=Math.min(Math.max(e.clientX,m.left+R),m.right-R), cy=Math.min(Math.max(e.clientY,R),m.bottom-R);
  g.style.left=(cx-cr.left)+'px';g.style.top=(cy-cr.top)+'px';
}

/* D・E：丸ボタンはネットの真横（コートの左右の端）。全体表示ならネットは画面の真ん中、半面表示なら上端（はみ出さないよう内側へ） */
function placePB(){
  const sv=$('cfield'), c=$('court');if(!sv||!c||!$('fl'))return;
  const bs=c.querySelectorAll('.pbtn');if(!bs.length)return;
  const cr=c.getBoundingClientRect(), F=104, B=52;
  const net=fieldToScreen(0,0).y-cr.top;
  let top;
  if(sv.dataset.full==='1')top=Math.min(Math.max(net,F),cr.height-F); /* E：ネットの真横 */
  else{
    /* B：コートの外の帯（反転していなければ下、反転していれば上）の真ん中寄り */
    const yb=fieldToScreen(0,HALF_D).y-cr.top;
    top=sv.dataset.flip==='1'?Math.max(Math.min(yb/2,yb-30),30):Math.min(Math.max((yb+cr.height)/2,yb+30),cr.height-30);
  }
  /* 横位置：E は「枠の端〜ダブルスのサイドライン」の真ん中より少し外。B は画面の端から同じ幅だけ内側 */
  let lx, rx;
  if(sv.dataset.full==='1'&&inputUI==='landfull'){
    const a=fieldToScreen(-5.485,0).x-cr.left, b=fieldToScreen(5.485,0).x-cr.left, L=Math.min(a,b), R=Math.max(a,b);
    lx=L/2-6;rx=(R+cr.width)/2+6;
  }else{lx=6+B/2;rx=cr.width-6-B/2}
  lx=Math.max(lx,B/2+2);rx=Math.min(rx,cr.width-B/2-2);
  bs.forEach(b=>{b.style.top=top+'px';b.style.right='auto';b.style.left=((b.dataset.pb==='1'?lx:rx)-B/2)+'px'});
}
let pg=null;
$('phase').addEventListener('pointerdown',e=>{
  const b=e.target.closest('.pbtn');if(!b||b.disabled||locked())return;
  const d=S.draft, me=serverSelf(replay(S.points,S.match),S.match), won=b.dataset.pb==='1', opts=endOpts(d,me,won);
  if(!opts.length)return;
  e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('hold');
  /* 選択肢が1つだけ（例：失点＝相手のウィナーのみ）なら、扇は出さずに押して離すだけで確定 */
  if(opts.length===1){pg={b,x:e.clientX,y:e.clientY,id:e.pointerId,won,opts,one:true};return}
  const g=$('cgdE'), cr=$('court').getBoundingClientRect(), br=b.getBoundingClientRect();
  /* E（ネットの横）：左のボタンは右へ、右のボタンは左へ半円。D（下の帯）：上と内側へ 1/4 円 */
  /* B の帯が上にあるとき（反転中）は、扇を下へ開く */
  const half=$('cfield').dataset.full!=='1', down=half&&$('cfield').dataset.flip==='1', a0=down?90:-90, sweep=(won?1:-1)*(down?-1:1)*(half?90:180);
  const F=fanSVG(opts,won?'ok':'ng',a0,sweep);g.innerHTML=F.html;g.hidden=false;
  g.style.left=(br.left+br.width/2-cr.left-F.ox)+'px';g.style.top=(br.top+br.height/2-cr.top-F.oy)+'px';
  pg={b,x:e.clientX,y:e.clientY,id:e.pointerId,won,opts,a0,sweep};
});
$('phase').addEventListener('pointermove',e=>{
  if(!pg||e.pointerId!==pg.id||pg.one)return;
  const i=fanOfMove(e.clientX-pg.x,e.clientY-pg.y,pg.opts.length,pg.a0,pg.sweep), g=$('cgdE');
  g.querySelectorAll('[data-i]').forEach(p=>p.classList.toggle('on',+p.dataset.i===i));
  g.classList.toggle('go-c',i===null);
});
const endPg=(e,cancel)=>{
  if(!pg||e.pointerId!==pg.id)return;
  const {b,won,opts,a0,sweep,one}=pg, i=one?0:fanOfMove(e.clientX-pg.x,e.clientY-pg.y,opts.length,a0,sweep);
  pg=null;noClickUntil=performance.now()+350;b.classList.remove('hold');
  const g=$('cgdE');if(g)g.hidden=true;
  if(cancel||i===null)return;
  const d=S.draft;d.won=won;d.stage='end';
  act('endtype',opts[i][1]);
};
$('phase').addEventListener('pointerup',e=>endPg(e,false));
$('phase').addEventListener('pointercancel',e=>endPg(e,true));
window.addEventListener('resize',()=>placePB());

/* E：サーブの着弾点。指を置くと印が出て、離したところで確定（ずらして位置を直せる） */
let sg=null;
const svPt=(sv,e)=>{const q=fieldPt(e);return {x:Math.round(q.x*10)/10,y:Math.round(q.y*10)/10}};
$('phase').addEventListener('pointerdown',e=>{
  const d=S.draft;if(inputUI!=='landfull'||!(d.stage==='serve1'||d.stage==='serve2')||!serveCtx||locked())return;
  const sv=e.target.closest('#cfield');if(!sv)return;
  e.preventDefault();sv.setPointerCapture(e.pointerId);
  const m=svPt(sv,e), t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
  sg={id:e.pointerId,sv};
});
$('phase').addEventListener('pointermove',e=>{
  if(!sg||e.pointerId!==sg.id)return;
  const m=svPt(sg.sv,e), t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
});
const endSg=(e,cancel)=>{
  if(!sg||e.pointerId!==sg.id)return;
  const m=svPt(sg.sv,e);sg=null;noClickUntil=performance.now()+350;
  const t=$('ctmp');if(t){t.setAttribute('cx',-99);t.setAttribute('cy',-99)}
  if(cancel||!serveCtx)return;
  const d=S.draft, first=d.stage==='serve1', j=serveJudge(serveCtx.me,serveCtx.box,m.x,m.y);
  if(first){d.s1x=m.x;d.s1y=m.y}else{d.s2x=m.x;d.s2y=m.y}
  if(j.fault)act('serve',j.fault);else act('servein',j.dir);
};
$('phase').addEventListener('pointerup',e=>endSg(e,false));
$('phase').addEventListener('pointercancel',e=>endSg(e,true));

/* D・E：着弾点に指を置いて、リングで種類（スマッシュは置いて離すだけ） */
let lg=null;
$('phase').addEventListener('pointerdown',e=>{
  const lp=S.draft&&S.draft.lpend;if(!lp||!LAND_UIS.includes(inputUI)||locked())return;
  const sv=e.target.closest('#cfield');if(!sv)return;
  const q=fieldPt(e);
  e.preventDefault();sv.setPointerCapture(e.pointerId);
  const m={x:Math.round(q.x*10)/10,y:Math.round(q.y*10)/10};
  const ret=!serverSelf(replay(S.points,S.match),S.match)&&!S.draft.shots.length;
  const t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
  const ll=$('lline');if(ll){ll.setAttribute('x2',m.x);ll.setAttribute('y2',m.y)}
  lg={x:e.clientX,y:e.clientY,id:e.pointerId,m,ret};
});
$('phase').addEventListener('pointermove',e=>{
  if(!lg||e.pointerId!==lg.id)return;
  /* 指をずらすと着弾点の印も動く（離したところで確定） */
  const q=fieldPt(e), m={x:Math.round(q.x*10)/10,y:Math.round(q.y*10)/10};lg.m=m;
  const t=$('ctmp');if(t){t.setAttribute('cx',m.x);t.setAttribute('cy',m.y)}
  const ll=$('lline');if(ll){ll.setAttribute('x2',m.x);ll.setAttribute('y2',m.y)}
});
const endLg=(e,cancel)=>{
  if(!lg||e.pointerId!==lg.id)return;
  const {m,ret}=lg, lp=S.draft.lpend, dx=e.clientX-lg.x, dy=e.clientY-lg.y;
  lg=null;noClickUntil=performance.now()+350;
  const g=$('cgd5');if(g)g.hidden=true;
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
/* C：ゾーンに指を置いてスワイプ（上＝スマッシュ、左右＝バック/フォア） */
let zg=null;
const ZR_IN=30; /* 中心の円（ここで離すと何もしない） */
const zdirOf=(dx,dy,dn)=>{if(Math.hypot(dx,dy)<ZR_IN)return null;if(dy<0&&-dy>Math.abs(dx))return 'u';if(dn&&dy>0&&dy>Math.abs(dx))return 'd';return dx<0?'l':'r'};
let zn=null; /* 相手のコートのタップ（離したときに確定） */
$('phase').addEventListener('pointerup',e=>{
  if(!zn||e.pointerId!==zn.id)return;zn=null;noClickUntil=performance.now()+350;
  if(S.draft.stage!=='rally'||S.draft.lpend)return;
  push();S.draft.won=true;S.draft.stage='end';S.draft.autoErr='net';S.draft.oppOut=true;save();renderPhase();
});
$('phase').addEventListener('pointercancel',e=>{if(zn&&e.pointerId===zn.id)zn=null});
/* 指のまわりに出す同心円のリング：上＝スマッシュ（90°）、左右＝バック/フォア（各135°） */
function ringSVG(L,out){
  return ringSVGx({u:'スマッシュ',l:L?'フォア':'バック',r:L?'バック':'フォア',lc:L?'fh':'bh',rc:L?'bh':'fh',uc:'sm',...(out?{d:'アウト',dc:'ot'}:{})});
}
/* A・B：自分のコートのアウトゾーン（ベースラインの後ろ・シングルスのサイドラインの外）か。相手の打球のアウトなら、奥／横を返す */
function ownOut(x,y){
  const ox=Math.abs(x)-4.115, oy=y-11.89;
  if(ox<=0&&oy<=0)return null;
  return oy>=ox?'long':'wide';
}
/* 同心円のリング：上（90°）・右（135°）・左（135°）と、中心の円 */
function ringSVGx(o){
  const R=96,r=ZR_IN,c=R+4,P=(a,rad)=>[c+rad*Math.cos(a*Math.PI/180),c+rad*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');
  const seg=(a1,a2)=>{const big=(a2-a1)>180?1:0;return `M${P(a1,R)} A${R} ${R} 0 ${big} 1 ${P(a2,R)} L${P(a2,r)} A${r} ${r} 0 ${big} 0 ${P(a1,r)}Z`};
  const t=(a,rad,txt)=>{const [x,y]=P(a,rad).split(' ');return `<text x="${x}" y="${y}">${txt}</text>`};
  return `<svg width="${c*2}" height="${c*2}" viewBox="0 0 ${c*2} ${c*2}">
    ${o.d
      ?`<path class="sg u ${o.uc||''}" d="${seg(-135,-45)}"/><path class="sg r ${o.rc||''}" d="${seg(-45,45)}"/><path class="sg d ${o.dc||''}" d="${seg(45,135)}"/><path class="sg l ${o.lc||''}" d="${seg(135,225)}"/>`
      :`<path class="sg u ${o.uc||''}" d="${seg(-135,-45)}"/><path class="sg r ${o.rc||''}" d="${seg(-45,90)}"/><path class="sg l ${o.lc||''}" d="${seg(90,225)}"/>`}
    <circle class="ctr" cx="${c}" cy="${c}" r="${r-3}"/>
    <g class="lb">${t(-90,(R+r)/2,o.u)}${t(0,(R+r)/2+4,o.r)}${t(180,(R+r)/2+4,o.l)}${o.d?t(90,(R+r)/2,o.d).replace('<text','<text class="dt"'):''}${o.c?`<text class="ct" x="${c}" y="${c}">${o.c}</text>`:''}</g></svg>`;
}
$('phase').addEventListener('pointerdown',e=>{
  if(!RING_UIS.includes(inputUI)||S.draft.stage!=='rally'||S.draft.cpend||S.draft.lpend||locked())return;
  const ret=!serverSelf(replay(S.points,S.match),S.match)&&!S.draft.shots.length;
  let z, m=null;
  if(COORD_UIS.includes(inputUI)){
    const sv=e.target.closest('#cfield');if(!sv)return;
    const q=fieldPt(e);
    /* A：相手のコート側をタップ＝相手の打球がネットを越えなかった（相手のネットのミスで得点）。リターンのときは何もしない */
    if(inputUI==='landfull'&&q.y<0&&q.x>=-CW&&q.x<=CW){if(ret)return;e.preventDefault();sv.setPointerCapture(e.pointerId);zn={id:e.pointerId};return}
    if(q.x<-CW||q.x>CW||q.y<0||q.y>CH)return; /* 打点は自分のコート側だけ */
    m={x:Math.round(q.x*10)/10,y:Math.round(q.y*10)/10,zone:zoneOfY(q.y)};
    if(ret&&m.zone==='net')return; /* リターンはネット付近からは打てない */
    z=sv;const t=$('ctmp');t.setAttribute('cx',m.x);t.setAttribute('cy',m.y);
  }else{
    z=e.target.closest('.czp');if(!z)return;
  }
  e.preventDefault();z.setPointerCapture(e.pointerId);
  const g=$('cgd'), cr=$('court').getBoundingClientRect();
  /* A・B：アウトゾーンに指を置いたときだけ、リングの下に「アウト」（相手の打球がアウト＝相手のミスで得点）。リターンのときは出さない */
  const out=m&&LAND_UIS.includes(inputUI)&&!ret?ownOut(m.x,m.y):null;
  if(LAND_UIS.includes(inputUI))g.innerHTML=ringSVG(lefty()!==FLIP,!!out);
  g.hidden=false;placeRing(g,e,cr);
  g.classList.toggle('nosm',ret);
  zg={z,x:e.clientX,y:e.clientY,id:e.pointerId,ret,m,out};z.classList.add('hold');
});
$('phase').addEventListener('pointermove',e=>{
  if(!zg||e.pointerId!==zg.id)return;
  const dr=zdirOf(e.clientX-zg.x,e.clientY-zg.y,!!zg.out), g=$('cgd');
  ['u','l','r','d'].forEach(k=>g.classList.toggle('go-'+k,dr===k));
});
const endZg=(e,cancel)=>{
  if(!zg||e.pointerId!==zg.id)return;
  const {z,ret,m,out}=zg, dr=zdirOf(e.clientX-zg.x,e.clientY-zg.y,!!out);
  if(m){const t=$('ctmp');if(t){t.setAttribute('cx',-99);t.setAttribute('cy',-99)}}
  const gg=$('cgd');gg.hidden=true;['u','l','r','d'].forEach(k=>gg.classList.remove('go-'+k));
  z.classList.remove('hold');zg=null;noClickUntil=performance.now()+350;
  if(cancel||!dr||(dr==='u'&&ret))return;
  if(dr==='d'){ /* 相手の打球がアウト：「＋得点」を押さずに終わり方へ。場所は記録しない（奥／横だけ） */
    if(!out)return;
    push();S.draft.won=true;S.draft.stage='end';S.draft.autoErr=out;S.draft.oppOut=true;save();renderPhase();return;
  }
  const L=lefty()!==(m?FLIP:false), side=dr==='u'?'smash':((dr==='l')!==L?'backhand':'forehand');
  push();
  if(m&&LAND_UIS.includes(inputUI))S.draft.lpend={zone:m.zone,side,x:m.x,y:m.y};
  else S.draft.cpend=m?{zone:m.zone,side,x:m.x,y:m.y}:{zone:z.dataset.zone,side};
  save();renderPhase();
};
$('phase').addEventListener('pointerup',e=>endZg(e,false));
$('phase').addEventListener('pointercancel',e=>endZg(e,true));

/* フリック判定 */
let fl=null;
$('phase').addEventListener('pointerdown',e=>{
  if(!SWIPE_UIS.includes(inputUI))return;
  const b=e.target.closest('.shot');if(!b||b.disabled||locked())return;
  e.preventDefault();b.setPointerCapture(e.pointerId);
  const cpA=S.draft.cpend;
  fl={b,x:e.clientX,y:e.clientY,id:e.pointerId,ring:inputUI==='court'&&!!$('cgd2'),aim:inputUI==='coord'&&cpA&&cpA.x!=null?{x0:cpA.x,y0:cpA.y}:null};b.classList.add('hold');
  if(fl.aim){$('court').classList.add('aiming');const g=$('aim');g.style.display='none'}
  if(fl.ring){const g=$('cgd2'),cr=$('court').getBoundingClientRect();g.hidden=false;g.style.left=(e.clientX-cr.left)+'px';g.style.top=(e.clientY-cr.top)+'px'}
});
const zdir4=(dx,dy)=>{if(Math.hypot(dx,dy)<ZR_IN)return null;if(Math.abs(dy)>Math.abs(dx))return dy<0?'u':'d';return dx<0?'l':'r'};
const dirRing=(dx,dy)=>{const z=zdir4(dx,dy);return z===null?'center':z==='u'?'straight':z==='d'?'cancel':'cross'};
const dirOf=(dx,dy)=>{const dist=Math.hypot(dx,dy);if(dist<30)return 'center';if(dy<0&&Math.abs(dy)>Math.abs(dx))return 'straight';if(Math.abs(dx)>=Math.abs(dy))return 'cross';return 'center'};
$('phase').addEventListener('pointermove',e=>{
  if(!fl||e.pointerId!==fl.id)return;
  const dx=e.clientX-fl.x,dy=e.clientY-fl.y;
  if(fl.aim){
    const a=aimOf(dx,dy), g=$('aim');
    if(a.k!=='ok'){g.style.display=a.k==='cancel'?'':'none';g.classList.toggle('cx',a.k==='cancel');if(a.k==='cancel'){$('aimL').setAttribute('x1',fl.aim.x0);$('aimL').setAttribute('y1',fl.aim.y0);$('aimL').setAttribute('x2',fl.aim.x0);$('aimL').setAttribute('y2',fl.aim.y0);const t=$('aimT');t.setAttribute('x',fl.aim.x0);t.setAttribute('y',fl.aim.y0+1.2);t.textContent='やめる'}return}
    const [ex,ey]=aimEnd(fl.aim.x0,fl.aim.y0,a.deg), L=$('aimL'), t=$('aimT');
    g.style.display='';g.classList.remove('cx');
    L.setAttribute('x1',fl.aim.x0);L.setAttribute('y1',fl.aim.y0);L.setAttribute('x2',ex);L.setAttribute('y2',ey);
    t.setAttribute('x',Math.max(-CW+3,Math.min(CW-3,ex)));t.setAttribute('y',1.1);
    t.textContent=`${DIRS[aimJudge(fl.aim.x0,fl.aim.y0,a.deg)]} ${a.deg>0?'右':a.deg<0?'左':''}${Math.abs(Math.round(a.deg))}°`;
    return;
  }
  if(fl.ring){const z=zdir4(dx,dy),g=$('cgd2');['u','l','r','d'].forEach(k=>g.classList.toggle('go-'+k,z===k));g.classList.toggle('go-c',z===null);return}
  const dr=dirOf(dx,dy);
  fl.b.classList.toggle('go-u',dr==='straight');fl.b.classList.toggle('go-s',dr==='cross');
});
const endFl=(e,cancel)=>{
  if(!fl||e.pointerId!==fl.id)return;
  if(fl.aim){
    const b=fl.b, A=fl.aim, a=aimOf(e.clientX-fl.x,e.clientY-fl.y);
    b.classList.remove('hold');fl=null;noClickUntil=performance.now()+350;
    const c=$('court');if(c)c.classList.remove('aiming');const g=$('aim');if(g)g.style.display='none';
    if(cancel||a.k!=='ok')return; /* 動かさない・後ろへ動かした → 何もしない（パネルはそのまま） */
    S.draft.zone=b.dataset.zone;delete S.draft.cpend;
    addShot(b.dataset.side,b.dataset.kind,aimJudge(A.x0,A.y0,a.deg),{x:A.x0,y:A.y0,deg:a.deg});
    return;
  }
  const b=fl.b, dr=(fl.ring?dirRing:dirOf)(e.clientX-fl.x,e.clientY-fl.y);
  if(fl.ring)$('cgd2').hidden=true;
  b.classList.remove('hold','go-u','go-s');fl=null;noClickUntil=performance.now()+350;
  if(!cancel&&dr!=='cancel'){ /* C：下（やめる）で離したら何もしない。パネルはそのまま */
    const cp=S.draft.cpend, xy=cp&&cp.x!=null?{x:cp.x,y:cp.y}:null;
    if(b.dataset.zone){S.draft.zone=b.dataset.zone;delete S.draft.cpend} /* C・D：ボタンが自分のゾーンを持っている */
    addShot(b.dataset.side,b.dataset.kind,dr,xy);
  }
};
$('phase').addEventListener('pointerup',e=>endFl(e,false));
$('phase').addEventListener('pointercancel',e=>endFl(e,true));

/* 1つ戻る：保存済みのデータから1操作ずつさかのぼる。試合の最初まで、再読み込み後も戻れる */
const canUndo=()=>{const d=S.draft;return S.points.length>0||d.stage!=='serve1'};
function undo(){
  const d=S.draft;
  if(d.pend){delete d.pend}
  else if(d.cpend){delete d.cpend}
  else if(d.lpend){delete d.lpend}
  else if(d.stage==='end'){d.stage='rally';d.won=null;delete d.autoErr;delete d.oppOut}
  else if(d.stage==='rally'){
    if(d.shots.length){const x=d.shots.pop();d.zone=x.hit_zone}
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
      if(!p.shots.length&&!p.won){n.stage='rally';if(!p.self_serving)n.zone='baseline'}else{n.won=p.won;n.stage='end'}
    }
    S.draft=n;
  }
  save();renderPhase();
}
$('undo').addEventListener('click',()=>{if(canUndo())undo()});

/* ---------- 試合直後のデータ ---------- */
function renderData(){
  const P=S.points, my=P.filter(p=>p.self_serving), pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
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
$('goHome').addEventListener('click',()=>{view='home';confirmDiscard=false;renderPhase()});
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
    ['最初のサーブ',m.self_served_first?pn:on]
  ];
  renderUISwitch();
  $('info').innerHTML=rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}
$('openInfo').addEventListener('click',()=>{renderInfo();$('infoSheet').classList.add('open')});
function renderUISwitch(){
  const u=INPUT_UIS.find(x=>x.id===inputUI)||INPUT_UIS[0];
  $('uiSwitch').innerHTML=`<div class="lbl">ショット入力の方式</div>
  <div class="row c${Math.min(INPUT_UIS.length,3)}">${INPUT_UIS.map(x=>`<button class="b ${x.id===inputUI?'sel':''}" type="button" data-ui="${x.id}">${esc(x.name)}</button>`).join('')}</div>
  <p class="note">${esc(u.desc)}</p>`;
}
$('uiSwitch').addEventListener('click',e=>{const b=e.target.closest('[data-ui]');if(!b)return;setInputUI(b.dataset.ui);save();renderUISwitch();renderPhase()});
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
  ['dark','暗い','暗い画面に水色',['#151c26','#4cc3ff','#22a46c']]
];
const setSkin=k=>{document.body.dataset.skin=k;try{localStorage.setItem('tenico-skin',k)}catch(e){}renderSkins()};
function renderSkins(){
  const cur=document.body.dataset.skin||'light';
  const html=SKINS.map(([k,n,d,c])=>`<button class="skin" type="button" data-skin="${k}" aria-pressed="${k===cur}"><i>${c.map(x=>`<b style="background:${x}"></b>`).join('')}</i><span>${n}<small>${d}</small></span></button>`).join('');
  const h=$('skinsHome');if(h)h.innerHTML=html;
}
$('phase').addEventListener('click',e=>{const b=e.target.closest('[data-skin]');if(b)setSkin(b.dataset.skin)});
try{const k=localStorage.getItem('tenico-skin');document.body.dataset.skin=(k==='dark'||k==='light')?k:'light'}catch(e){document.body.dataset.skin='light'}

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
  setSync(st){sync=st;renderSync()}
};
}
