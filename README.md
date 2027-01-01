# 農機整備ノート

トラクターや農機の整備記録アプリです。画面はGitHub Pages、記録はFirebase（Firestore）に置きます。

## ファイル

| ファイル | 役割 |
|---|---|
| `index.html` | アプリの画面と動き |
| `firebase.js` | ログイン、保存、バックアップ |
| `firebase-config.js` | 自分のFirebaseの設定（最初に書きかえる） |
| `firestore.rules` | 記録を本人だけが読み書きできるようにするルール |

## 準備

1. Firebaseでプロジェクトを作り、ウェブアプリを登録する
2. Authenticationで「Google」のログインを有効にする
3. Firestore Databaseを本番環境モードで作り、`firestore.rules` の中身を「ルール」に貼って公開する
4. `firebase-config.js` を自分の設定に書きかえる
5. ファイルをGitHubに置き、Settings → Pages で `main` ブランチを公開する
6. Authenticationの「承認済みドメイン」に `ユーザー名.github.io` を追加する

## 注意

- **バックアップのJSONファイルはGitHubに置かないこと。** 公開リポジトリは誰でも見られます。
- 記録を始めたら、ときどき画面下の「バックアップを保存」を押してください。
