# Sarashina for PopClip

Mac で文章を選択し、PopClip から英日翻訳、日英翻訳、日本語の要約・推敲を実行できます。短い結果は選択箇所の近くに表示します。長文や改行を含む結果は、折り返し・スクロールできる小窓に全文を表示します。

## 初期設定

1. Mac に [PopClip 2026.8.1 以降](https://www.popclip.app/) をインストールし、起動します。
2. Sarashina.popclipext をダブルクリックし、PopClip でインストールします。
3. [Sarashina API コンソール](https://chat.sarashina.ai/) にログインし、「API Keys」から「新しい API キーを作成」を選びます。
4. 発行されたキーをコピーし、PopClip の拡張一覧で Sarashina の設定を開き、「Sarashina API キー」に貼り付けます。[公式のキー発行手順](https://docs.sarashina.ai/introduction)

## 使い方

文章を選択し、目的に合うアクションをクリックします。

| アクション | 結果 |
|---|---|
| 日本語訳 | 英文の日本語訳 |
| 英訳 | 日本語の英訳 |
| 要約 | 選択した文章の要点を日本語で表示 |
| 推敲 | 原文の意味と語調を保ち、日本語の表現を整えた修正案を表示 |

翻訳は 1 回につき 5,000 文字までです。要約と推敲には sarashina3.2-mini-thinking を使います。拡張設定の「要約・推敲の思考レベル」で、標準の medium と速度優先の low を選べます。

## データの送信先

アクションをクリックすると、拡張は選択した文章を利用者の API キーで api.sarashina.ai に直接送信します。API の利用にはご自身のアカウントの利用条件と制限が適用されます。[利用規約](https://sarashina.ai/terms)・[API 利用ガイド](https://docs.sarashina.ai/introduction)
