/* 画面の骨組み（中身は lib/core.js が描画する） */
const svg = (d: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

export const APP_MARKUP = `
<header id="sb"><div class="wrap">
  <table><tbody id="sbBody"></tbody></table>
</div></header>
<section id="vid" aria-label="動画">
  <div class="vempty" id="vEmpty">
    <p class="vt">動画を見ながら入力</p>
    <p class="note" id="vLast">撮影した試合の動画を選ぶと、ここで再生しながら入力できます。動画は端末の中に置いたままで、どこにも送りません。</p>
    <label class="b pri vpick">${svg('<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3"/>')}動画を選ぶ<input id="vFile" type="file" accept="video/*" hidden></label>
  </div>
  <div class="vbox" id="vBox" hidden>
    <video id="vEl" playsinline preload="metadata"></video>
    <div class="vbar"><span id="vTime">0:00 / 0:00</span><input id="vSeek" type="range" min="0" max="1000" value="0" aria-label="再生位置"></div>
    <div class="vctl">
      <button type="button" data-vc="prevf" aria-label="1コマ戻る" title="1コマ戻る（,）">${svg('<path d="M6 5v14"/><path d="m18 6-8 6 8 6z"/>')}</button>
      <button type="button" data-vc="back5" title="5秒戻る（←）">−5秒</button>
      <button type="button" class="vplay" data-vc="play" id="vPlay" aria-label="再生・一時停止" title="再生・一時停止（スペース）">${svg('<path d="m7 4 13 8-13 8z"/>')}</button>
      <button type="button" data-vc="fwd5" title="5秒進む（→）">＋5秒</button>
      <button type="button" data-vc="nextf" aria-label="1コマ進む" title="1コマ進む（.）">${svg('<path d="M18 5v14"/><path d="m6 6 8 6-8 6z"/>')}</button>
    </div>
    <div class="vrate" id="vRate">${[0.25,0.5,1,1.5,2].map(r=>`<button type="button" data-vr="${r}">${r}×</button>`).join('')}</div>
    <div class="vfoot"><span class="note" id="vName"></span><button type="button" class="lnk2" data-vc="close">動画を閉じる</button></div>
  </div>
</section>
<main><div class="wrap" id="phase"></div></main>
<div id="loupe" class="court coord loupe" hidden aria-hidden="true"><svg id="loupeSv" viewBox="0 0 1 1"><rect class="lbg" id="loupeBg" x="0" y="0" width="1" height="1"/><g id="loupeG"></g><g class="lcross"><line id="loupeH"/><line id="loupeV"/></g></svg></div><p id="loupeJ" class="loupej" hidden aria-hidden="true"></p>
<footer id="bar"><div class="wrap">
  <button id="undo" type="button">${svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')}1つ戻る</button>
  <button id="openData" type="button" hidden>データ</button>
  <button id="openSet" type="button" hidden>試合設定</button>
  <button id="openInfo" type="button">${svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>')}試合情報</button>
  <button id="flipView" type="button" hidden aria-label="コートの向きを反転">${svg('<path d="M7 4v16"/><path d="m3 8 4-4 4 4"/><path d="M17 20V4"/><path d="m13 16 4 4 4-4"/>')}</button>
  <button id="goHome" type="button">${svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>')}ホーム</button>
</div></footer>
`;

export const SHEETS_MARKUP = `
<div class="sheet" id="dataSheet"><div>
  <header><h2>入力データ</h2><button class="x" type="button" data-close>閉じる</button></header>
  <div class="stats" id="stats"></div>
  <div class="lbl" id="shotLbl">ショット（種類別の本数）</div>
  <div class="bars" id="bars"></div>
  <div class="lbl">ポイント（新しい順）</div>
  <div class="scroll"><table class="pts" id="ptTable"></table></div>
  <div class="lbl">データ（JSON）</div>
  <button class="b" type="button" id="copy" style="width:100%;margin-bottom:8px">JSON をコピー</button>
  <pre id="json"></pre>
</div></div>

<div class="sheet" id="helpSheet"><div class="help">
  <header><h2>使い方</h2><button class="x" type="button" data-close>閉じる</button></header>
  <p>シングルスの試合を、ポイントごとに記録するアプリです。このガイドでは、言葉を次のように使います。</p>
  <ul>
    <li><b>自分</b>：<b>記録する選手</b>のことです（画面ではその選手の名前で表示されます）。記録はすべてこの選手の目線です。</li>
    <li><b>相手</b>：自分と対戦している選手です。</li>
    <li><b>入力する人</b>：アプリを操作する人です。選手本人のこともあれば、観客席にいる家族やコーチのこともあります。</li>
  </ul>
  <p>親が兄弟の試合を記録するときなど、1つのアカウントに複数の選手を登録できます。</p>

  <p>まずは操作に慣れたいときは、ホームの<span class="k">操作の練習</span>で、指示に従って1ポイントずつ入力できます。迷いやすい5つの終わり方（相手のネットミス、自分のウィナー、相手のアウト、相手のウィナー、自分のアウト）を順に練習します（記録には残りません）。</p>

  <h3>このアプリの考え方</h3>
  <p>ふつうのスコアの付け方と違うところがあります。最初に押さえておいてください。</p>
  <ul>
    <li><b>自分のショットは「打点」と「着弾点」を追う</b>：自分が打ったショットは、打った地点と落ちた地点の2つを置きます。サーブだけは着弾点のみです。</li>
    <li><b>相手のショットは「着弾点」だけを追う</b>：相手がどこから打ったかは、どんな場合も入力しません。見るのは相手の打球が落ちた所だけです（相手のサーブの着弾点、相手の打球がウィナー・アウト・ネットになった場所）。</li>
    <li><b>画面のコートは、見ている向きに合わせる</b>：入力する人は、画面のコートを実際に見ている向きに合わせ（初めは画面の下が自分のコートで、反転ボタンで上下を入れ替えられます）、見たままの位置に指を置きます。位置は自動で「自分から見た向き」に直して記録するので、反転してもデータは変わりません（くわしくは「コートの向き」）。</li>
    <li><b>打点</b>：自分がボールを打った地点です。</li>
    <li><b>着弾点</b>：自分が打ったボールが最初に地面に落ちた地点です。<b>相手がノーバウンドで打った（ボレーなど）ときは、相手が打った地点を着弾点にします。</b>ネットにかかったときは、ネットを越えていない側（自分のコートのネット際）に置きます。</li>
    <li><b>判断はアプリに任せる</b>：ゾーン、クロス／ストレート／センター、イン／アウトは、置いた位置から自動で決まります。イン／アウトはテニスのルールどおり、<b>ボールがラインに少しでも触れていればイン</b>です（センターサービスラインも、どちらのサービスボックスにとってもラインの一部です）。迷わず、見たままの位置に置いてください。</li>
    <li><b>得点・失点は選ばない</b>：「ポイントを取った／取られた」を選ぶ画面もボタンもありません。すべて「コートに指を置いて、リングで何が起きたかを選ぶ」だけです。自分のコートに置けば相手の打球が落ちた所、相手のコートに置けば自分の打球の先で起きたことを選びます。</li>
    <li><b>ミスは起こせない作り</b>：その場面でありえない選択肢は出ません。指を置いても、動かさずに離せば何も入力されません。間違えても<span class="k">1つ戻る</span>でいつでも戻せます。</li>
  </ul>

  <h3>試合を始める</h3>
  <p>ホームの<span class="k">新しい試合を始める</span>で試合設定を開き、日付、記録する選手と相手、大会か練習試合か、会場・サーフェス・天気、試合形式、最初にサーブする人を決めて始めます。後日、動画を見ながら入力するときは、日付に試合をした日を選びます。試合形式は、よく使われる形式から選ぶだけでまとめて入ります。試合の途中では設定を変えられません。スコアとサーバーは自動で計算されます。</p>

  <h3>はじめての1ポイント</h3>
  <p>例として、自分のサーブで始まり、ラリーの最後に相手がネットしたポイントを入れてみます。画面は切り替わらず、コートの上だけで入力します。画面のどちらが自分のコートかは、コートの向きによって変わります（反転していなければ下が自分のコートです）。</p>
  <ol>
    <li><b>サーブ</b>：入るべきサービスボックスが光ります。サーブが落ちた位置に指を置いて離します。イン／フォルトとコースは自動で決まり、フォルトなら2ndサーブ、2本続けてフォルトならダブルフォルトになります。相手のサーブも同じように入れます。</li>
    <li><b>自分が打った（打点）</b>：自分のコートの、打った位置に指を置きます。指のまわりにリングが出るので、離さずに<b>リングに書かれた</b>フォア・バック・スマッシュの方向へ動かして離します。フォアとバックの左右は、自分の利き腕とコートの向きに合わせて変わるので、リングの文字を見てください。</li>
    <li><b>ボールが落ちた（着弾点）</b>：続けて、自分が打ったボールが落ちた位置に指を置いて離します。置いたまま指をずらせば位置を直せます。相手がノーバウンドで打ったときは、相手が打った位置に置きます。</li>
    <li><b>ラリーの間</b>：自分が打つたびに、2 と 3 をくり返します。相手の打点は入力しません（相手の打球は、ポイントが終わったときだけ落ちた場所に指を置きます）。</li>
    <li><b>ポイントの終わり</b>：相手の打球がネットにかかったので、相手のコートに指を置き、リングの<span class="k">相手のネットミス</span>（ネットの方向）へ動かして離します。「相手のミス（ネット）で得点」と出るので、フォースト／アンフォーストを選べば確定です。</li>
  </ol>
  <p>スコアが光り、記録した内容がスコアの下に出ます。違っていたら<span class="k">1つ戻る</span>で戻せます。</p>

  <h3>ポイントの終わらせ方</h3>
  <p>何が起きたかを、そのまま入れればポイントが終わります。入れるのは、何が起きたか分かってからで大丈夫です。</p>
  <table>
    <tr><th>指を置く場所</th><th>リングで選べること</th></tr>
    <tr><td>自分のコート（中）</td><td>スマッシュ・バック・フォア（自分が打った）、リングの下＝<span class="k">相手のウィナー</span>（自分が相手の打球に届かなかった。リターンを打つ前は<span class="k">相手のエース</span>、自分のサーブ直後は<span class="k">相手のリターンエース</span>）</td></tr>
    <tr><td>自分のコート（ラインの外）</td><td>スマッシュ・バック・フォアは同じ（深く下がって打った）、リングの下＝<span class="k">相手のアウト</span>（相手の打球がアウト）</td></tr>
    <tr><td>相手のコート</td><td>ネットから遠ざかる方向＝<span class="k">自分のウィナー</span>（自分のサーブ直後は<span class="k">自分のエース</span>、自分のリターンが決まったら<span class="k">自分のリターンエース</span>）、ネットの方向＝<span class="k">相手のネットミス</span>（相手の打球がネットを越えなかった）</td></tr>
  </table>
  <table>
    <tr><th>起きたこと</th><th>入れ方</th></tr>
    <tr><td>自分のウィナー・エース</td><td>相手のコートに指を置き、ネットから遠ざかる方向へ</td></tr>
    <tr><td>自分のミス</td><td>着弾点を、ネットを越えていない所やラインの外に置く。あとはフォースト／アンフォーストを選ぶだけ</td></tr>
    <tr><td>相手のウィナー・エース</td><td>相手の打球が落ちた所（自分のコート）に指を置き、リングの下へ</td></tr>
    <tr><td>相手のアウト</td><td>落ちた所（自分のコートのラインの外）に指を置き、リングの下の<span class="k">アウト</span>へ。あとはフォースト／アンフォースト</td></tr>
    <tr><td>相手のネット</td><td>相手のコートに指を置き、ネットの方向へ。あとはフォースト／アンフォースト</td></tr>
    <tr><td>ダブルフォルト</td><td>2本目のサーブをフォルトの位置に置けば、自動で決まる</td></tr>
  </table>
  <p>相手のウィナーとアウトは、指を置いた場所を相手の着弾点として記録します。リターンのミスも、同じ入れ方で「リターンミス」として記録されます。</p>

  <h3>迷いやすいところ</h3>
  <ul>
    <li><b>ラインの外で打ったとき</b>：ベースラインの後ろなど、ラインの外も打点に使えます。そのときは「アウト」ではなく、いつもどおりフォア・バック・スマッシュを選びます。</li>
    <li><b>リターンのとき</b>：相手のコートに指を置いても反応せず、ラインの外では「アウト」も出ません（相手のサーブのミスはサーブで入れるため）。サーブに触れられなかったときは、自分のコートに指を置いてリングの下の<span class="k">エース</span>を選びます。ネットの近くに打点は置けず、スマッシュも選べません。</li>
    <li><b>サーブに触れたとき</b>：少しでも触れたら、それはリターンのショットです。触れて返せなかったときは、打点と着弾点（ネットを越えていない所やラインの外）を入れると「リターンミス」になります。</li>
    <li><b>リングが出たとき</b>：動かさずに離せば、何も入力されません。</li>
    <li><b>ライン際の着弾点</b>：サーブや着弾点を置くときは、指の上に指の下あたりを拡大した丸（ルーペ）が出ます。赤い十字が指の位置です。ルーペの外枠は、今の位置がインなら<b>緑</b>、アウト（サーブならフォルト）なら<b>赤</b>になり、下に「イン」「アウト」などと出ます。指を置いたままずらして、見たままの位置で離してください。</li>
    <li><b>屋外で見づらいとき</b>：ホームのロゴの右上にある<span class="k">設定</span>（歯車）で<span class="k">屋外</span>を選ぶと、日差しの下でも見やすい表示になります。</li>
    <li><b>ショットの種類</b>：テンポを優先して、試合中は入力しません。打点がネットから約3m以内ならボレー、それ以外はストローク（スマッシュはスマッシュ）として記録されます。必要なら、試合の振り返りの「ポイント」タブにある「ショットの種類を確認・修正する」で直せます。</li>
    <li><b>自動で決まるもの</b>：ゾーン（ネット／サービスライン／ベースライン／フルバック）、クロス／ストレート／センター、ミスの外れ方（ネット／奥にアウト／横にアウト）は、置いた位置から決まります。</li>
    <li><b>入力したショット</b>：コートの上に、番号つきの打点と着弾点、それをつなぐ線で表示されます。</li>
  </ul>

  <h3>コートの向き</h3>
  <p>入力する人から見て、自分（記録する選手）が奥のコートにいるときは、ボタン列（試合情報とホームの間）の反転ボタンで画面のコートの上下を入れ替えます。画面の向きが実際の見え方と合い、見たままの位置に指を置けるようになります。その後はチェンジコートに合わせて自動で入れ替わります。反転しても、記録されるデータは変わりません。</p>

  <h3>フォースト／アンフォーストの選び方</h3>
  <ul>
    <li><b>フォーストエラー</b>：良いショットに追い込まれて返せなかったミス</li>
    <li><b>アンフォーストエラー</b>：体勢が整っていて、返せたはずのミス。迷ったら「打つ前に足が止まっていたか」で判断します</li>
  </ul>
  <p>そのほかの終わり方の意味：<b>エース</b>は入ったサーブにレシーバーが触れられなかったとき、<b>ウィナー</b>はラリー中のショットに相手がラケットで触れられなかったとき、<b>リターンミス</b>はサーブに触れたが返せなかったときです。</p>

  <h3>動画を見ながら入力（iPad の横向き・PC）</h3>
  <p>iPad の横向きや PC では、試合の入力画面の右側にコートを高さいっぱいに表示し、左側に上からスコア・動画・ボタンを並べます。撮影した試合の動画を、左側で再生しながら入力できます。画面が狭いスマホと、iPad の縦向きでは使えません。</p>
  <ul>
    <li><b>動画を選ぶ</b>：左側の真ん中にある<span class="k">動画を選ぶ</span>から、端末の写真やファイルの動画を選びます。動画は端末の中に置いたままで、どこにも送りません。</li>
    <li><b>再生の操作</b>：再生・一時停止、5秒戻る／進む、1コマ戻る／進む、再生速度（0.25〜2倍）。動画をタップしても再生・一時停止できます。キーボードでは、スペース＝再生・一時停止、←→＝5秒、「,」「.」＝1コマ、「-」「+」＝速度です。</li>
    <li><b>続きから</b>：試合ごとに動画の名前と再生位置を覚えています。後日、同じ動画を選び直すと続きから再生します。</li>
  </ul>

  <h3>間違えたとき</h3>
  <p><span class="k">1つ戻る</span>で1操作ずつ取り消せます。スコアの下に出たお知らせで記録内容が違っていたら、すぐ戻して入力し直してください。回数の上限はなく、試合の最初まで戻れます。アプリを開き直したあとでも戻れます。</p>

  <h3>スコアがずれたとき</h3>
  <p>試合中にスコアの部分を押すか、<span class="k">試合情報</span>の<span class="k">スコアを修正する</span>で開きます。</p>
  <ul>
    <li><b>記録し忘れたポイントを足す</b>：<span class="k">自分に1ポイント</span>／<span class="k">相手に1ポイント</span>で、スコアだけを進めます。</li>
    <li><b>前のポイントを直す</b>：記録したポイントの一覧から、<span class="k">消す</span>か<span class="k">得点と失点を入れ替え</span>を選びます。それより後のスコアとサーブの順番は自動で計算し直します。</li>
    <li>足したポイントと入れ替えたポイントは「スコアの修正」として扱い、統計やマップには数えません。直前の入力の間違いなら、<span class="k">1つ戻る</span>のほうが手軽です。</li>
  </ul>

  <h3>保存について</h3>
  <p>記録はログインしているアカウントに保存され、ほかの端末からも見られます。電波が弱い場所でも入力を続けられ、電波が戻ると自動で送信されます。未送信のデータがあるときは、ホーム右上の設定に表示されます。</p>

  <h3>そのほか</h3>
  <ul>
    <li><span class="k">試合を振り返る</span>：終わった試合を選ぶと、3つのタブで振り返れます。<b>数字</b>はサーブ・リターン・ブレークポイント・場面ごと（30-30やデュース、ネットに出たポイント、ラリーの長さ）の得点率など。<b>マップ</b>は1試合ぶんの着弾点・打点・サーブをコートに重ねて表示し、フォア／バック、ウィナー／ミスで絞り込めます。<b>ポイント</b>は一覧から選ぶと、サーブから最後のショットまでを順番に描きます（ショットの種類の修正もここ）。</li>
    <li><b>選手ごとの統計</b>：選手一覧で選手を開き、<span class="k">この選手の統計を見る</span>を押すと、通算成績を期間を絞って見られます。</li>
    <li><span class="k">選手一覧</span>：選手の追加と、名前・性別・所属・利き腕の編集、削除ができます。削除しても、これまでの試合の記録は残ります。</li>
    <li><b>ホーム</b>：ロゴの下に試合のカード（途中の試合なら今のスコアと「続きを入力」）、その下に振り返る・選手・使い方・操作の練習、いちばん下に最近の試合が並びます。最近の試合を押すと、その試合の振り返りが開きます。</li>
    <li><b>設定</b>：ホームのロゴの右上にある歯車から、表示（明るい・暗い・屋外）の切り替え、保存の状態、アカウントとログアウトを開けます。</li>
    <li>試合の設定は、試合を始めたあとは変更できません。</li>
  </ul>
</div></div>

<div class="sheet" id="setSheet"><div>
  <header><h2>試合設定</h2><button class="x" type="button" data-close>閉じる</button></header>
  <p class="sub" id="setNote"></p>
  <div class="f"><label for="fDate">日付</label><input id="fDate" type="date"><small class="hint2">後日、動画を見ながら入力するときは試合をした日を選んでください</small></div>
  <div class="f"><label for="fPlayer">記録する選手</label><select id="fPlayer"></select></div>
  <div class="f"><label for="fNewP">選手を追加</label><div class="addp"><input id="fNewP" type="text" placeholder="名前" maxlength="20"><button class="b" type="button" id="addP">追加</button></div></div>
  <div class="f"><label for="fOpp">相手</label><select id="fOpp"></select></div>
  <div class="f"><label for="fNewO">相手を追加</label><div class="addp"><input id="fNewO" type="text" placeholder="名前" maxlength="20"><button class="b" type="button" id="addO">追加</button></div></div>
  <button class="lnk2" type="button" id="openRoster">選手一覧で名前の変更・削除をする</button>
  <div class="f"><label for="fKind">試合の種類</label><select id="fKind"><option value="official">大会</option><option value="practice">練習試合</option></select></div>
  <div id="tourBox">
    <div class="f"><label for="fTour">大会名</label><input id="fTour" type="text" maxlength="40" list="dlTour" placeholder="例：○○市民テニス大会"><p class="rerr" id="tourErr"></p></div>
    <div class="f"><label for="fStage">ラウンド</label><div class="addp2"><select id="fStage" aria-label="予選か本戦か"><option value="main_draw">本戦</option><option value="qualifying">予選</option></select><select id="fRound" aria-label="何回戦か"><option value="r1">1回戦</option><option value="r2">2回戦</option><option value="r3">3回戦</option><option value="r4">4回戦</option><option value="qf">準々決勝</option><option value="sf">準決勝</option><option value="f">決勝</option></select></div></div>
  </div>
  <div class="f"><label for="fVenue">会場</label><input id="fVenue" type="text" maxlength="40" list="dlVenue" placeholder="例：○○総合運動公園"></div>
  <div class="f"><label for="fSurf">サーフェス</label><select id="fSurf"><option value="">未設定</option><option value="hard">ハード</option><option value="omni">砂入り人工芝（オムニ）</option><option value="clay">クレー</option><option value="carpet">カーペット</option><option value="grass">天然芝</option></select></div>
  <div class="f"><label for="fWeather">天気</label><select id="fWeather"><option value="">未設定</option><option value="sunny">晴れ</option><option value="cloudy">曇り</option><option value="rainy">雨・小雨</option><option value="indoor">屋内</option></select></div>
  <div class="f"><label for="fWind">風</label><select id="fWind"><option value="">未設定</option><option value="none">ほぼなし</option><option value="light">弱い</option><option value="strong">強い</option></select></div>
  <datalist id="dlTour"></datalist><datalist id="dlVenue"></datalist>
  <div class="f"><label for="fPreset">試合形式</label><select id="fPreset"></select></div>
  <div class="f"><label for="fBest">セット数</label><select id="fBest"><option value="1">1セットマッチ</option><option value="3">3セットマッチ</option><option value="5">5セットマッチ</option></select></div>
  <div class="f"><label for="fGames">1セットのゲーム数</label><select id="fGames"><option value="4">4ゲーム</option><option value="6">6ゲーム</option><option value="8">8ゲーム</option></select></div>
  <div class="f"><label for="fTB">タイブレーク</label><select id="fTB"><option value="n">6-6でタイブレーク</option><option value="n1">5-5でタイブレーク</option><option value="none">なし（2ゲーム差がつくまで）</option></select></div>
  <div class="f"><label for="fNoAd">デュース</label><select id="fNoAd"><option value="ad">あり（アドバンテージ）</option><option value="semi">セミアド（2回目のデュースで決着）</option><option value="noad">ノーアド（デュースの次の1ポイントで決着）</option></select></div>
  <div class="f"><label for="fFinal">ファイナルセット</label><select id="fFinal"><option value="normal">通常のセット</option><option value="mtb10">10ポイントのマッチタイブレーク</option><option value="mtb7">7ポイントのマッチタイブレーク</option></select></div>
  <div class="f"><label for="fServe">最初のサーブ</label><select id="fServe"><option value="1">記録する選手</option><option value="0">相手</option></select></div>
  <button class="b pri" type="button" id="saveSet" style="width:100%">この設定で新しい試合を始める</button>
</div></div>

<div class="sheet" id="fixSheet"><div>
  <header><h2>スコアの修正</h2><button class="x" type="button" data-close>閉じる</button></header>
  <div id="fixBody"></div>
</div></div>

<div class="sheet" id="prefSheet"><div>
  <header><h2>設定</h2><button class="x" type="button" data-close>閉じる</button></header>
  <div class="lbl">表示</div>
  <div class="skins" id="skinsPref"></div>
  <div class="lbl">保存の状態</div>
  <p class="sync" id="sync"></p>
  <div class="syncfail" id="syncFail"></div>
  <div class="lbl">アカウント</div>
  <div class="acct" id="acctPref"></div>
</div></div>

<div class="sheet" id="infoSheet"><div>
  <header><h2>試合情報</h2><button class="x" type="button" data-close>閉じる</button></header>
  <button class="b" type="button" id="openFix" style="width:100%;margin-bottom:12px">スコアを修正する（記録し忘れ・入力の間違い）</button>
  <p class="sub">試合の設定は、試合を始めたあとは変更できません。</p>
  <dl class="info" id="info"></dl>
</div></div>

<div class="sheet" id="rosterSheet"><div>
  <header><h2>選手一覧</h2><button class="x" type="button" data-close>閉じる</button></header>
  <div id="roster"></div>
</div></div>
`;
