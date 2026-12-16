# Sarashina for PopClip

Mac で選択した文章を Sarashina API で日英・英日翻訳、日本語で要約・推敲できる PopClip 拡張です。

PopClip を起動し、`Sarashina.popclipext` をダブルクリックしてインストールします。拡張設定にご自身の Sarashina API キーを入力してください。

[API キーの発行手順と使い方](Sarashina.popclipext/README.md)

## コピーした図を専用キーで説明する

PopClip と Swift 6 の開発環境がある Mac で `./install.command` を実行します。Sarashina Dev、メニューバーアプリ、AppleScript をまとめて導入します。

1. 図を右クリックし「画像をコピー」を選びます。
2. ⇧⌘I を押すと画像全体を Sarashina API に送り、日本語の説明を表示します。

初回は API キーを入力してください。専用キーと AppleScript はキーチェーンの同じ項目を使います。PopClip のキーは拡張設定で管理します。

- 専用キーは `~/Applications/Sarashina Image.app` の起動中に使えます。メニューバーの画像アイコンから API キーの変更や終了ができます。
- AppleScript は `~/Library/Scripts/Sarashina - コピーした図を説明.scpt` です。アプリを終了した状態でもスクリプトから実行できます。
