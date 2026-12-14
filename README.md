# テニコ -Tennis+Record-

テニスのシングルスの試合を、ポイントごと・ショットごとに記録して振り返るアプリです。

## 技術構成

- Next.js（App Router）
- Supabase（データベース・Google ログイン）
- Vercel（ホスティング）

## 構成

| 場所 | 役割 |
|---|---|
| `app/page.tsx` | ログイン確認後、アプリ本体を表示 |
| `app/login` | Google ログイン画面 |
| `app/auth/callback` | Google から戻ったときのセッション作成 |
| `proxy.ts` | セッションの更新と、未ログイン時の /login への転送 |
| `components/TenicoApp.tsx` | データの読み込みとアプリの起動 |
| `lib/core.js` | 入力・振り返り・統計・選手一覧の画面ロジック |
| `lib/store.js` | Supabase との同期（送信待ちの列で、電波がないときも入力を続けられる） |
| `lib/markup.ts` | 画面の骨組み |

## データベース

Supabase プロジェクト `tenico`（東京リージョン）。テーブルは `players` / `events` / `matches` / `points` / `shots`。
すべてのテーブルに `owner_id` があり、RLS で「自分のデータだけ読み書きできる」ようにしています。

## 環境変数

`.env.example` を `.env.local` にコピーして使います。

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

## 開発

```
npm install
npm run dev
```
