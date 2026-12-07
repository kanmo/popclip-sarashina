// #popclip
// name: Sarashina
// icon: square S
// showAs: text
// description: 選択した文章を Sarashina で日英翻訳・要約・推敲・読み上げ、画面上の図の説明・表のコピーができます。
// identifier: io.github.kanmo.popclip.sarashina-translate
// popclipVersion: 6221
// entitlements: [network, script]
// shellScriptRationale: Show wrapped, scrollable results in a nonactivating macOS panel, preview or save synthesized speech, and capture a user-selected screen region.

import { diagramPrompt, tablePrompt, tableText, visionRequest } from "./vision";
import { synthesize } from "./speech";
import { polishPrompt, summaryPrompt } from "./prompts";

declare const popclip: {
  copyText(text: string): Promise<void>;
  showText(text: string, options: { preview: true }): void;
  runShellScriptFile(path: string, options?: { stdin: string; arguments: string[] }): Promise<{ stdout: string }>;
};

const compactLength = 32;
const httpSuccess = 200;
const httpRedirect = 300;

const apiRoot = "https://api.sarashina.ai/v1";
const translationLimit = 5000;
const chatModel = "sarashina3.2-mini-thinking";
const defaultEffort = "medium";

export const options = [
  { identifier: "apiKey", label: "Sarashina API キー", type: "secret",
    description: "ご自身のキーを入力してください。[発行手順](https://docs.sarashina.ai/introduction)",
  },
  {
    identifier: "effort", label: "要約・推敲の思考レベル", type: "multiple",
    values: ["low", defaultEffort], valueLabels: ["low（速度優先）", "medium（標準）"],
    defaultValue: defaultEffort,
  },
] as const;

type Selection = { text: string };
type Settings = { apiKey: string; effort?: "low" | "medium" };
type Language = "en" | "ja";

async function request(path: string, body: object, settings: Settings) {
  const key = settings.apiKey?.trim();

  if (!key) {
    throw new Error("拡張設定で Sarashina API キーを入力してください。");
  }

  return new Promise<{ translated_text?: string; choices?: { message?: { content?: string } }[] }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiRoot + path);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.setRequestHeader("Authorization", "Bearer " + key);
    xhr.setRequestHeader("sarashina-dangerous-direct-browser-access", "true");

    // Only expose the HTTP status on failure.
    xhr.onload = () => {
      if (xhr.status < httpSuccess || xhr.status >= httpRedirect) {
        reject(new Error("Sarashina API エラー (HTTP " + xhr.status + ")"));
        return;
      }

      try {
        resolve(JSON.parse(xhr.responseText));
      } catch {
        reject(new Error("Sarashina の応答を読み取れませんでした。"));
      }
    };

    xhr.onerror = () => reject(new Error("Sarashina に接続できませんでした。"));
    xhr.send(JSON.stringify(body));
  });
}

async function showResult(value: unknown, title: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Sarashina から結果を取得できませんでした。");
  }

  // Keep short results beside the selection.
  if (Array.from(value).length <= compactLength && !/[\r\n]/.test(value)) {
    popclip.showText(value, { preview: true });
    return;
  }

  await popclip.runShellScriptFile("ShowPanel.sh", { stdin: value, arguments: ["translation", title] });
}

function translate(source: Language, target: Language) {
  return async (input: Selection, settings: Settings) => {
    // Sarashina counts Unicode code points, including whitespace.
    if (Array.from(input.text).length > translationLimit) {
      throw new Error("翻訳できるのは 5,000 文字までです。");
    }

    const result = await request("/translate", {
      text: input.text,
      source_lang: source,
      target_lang: target,
    }, settings);

    await showResult(result?.translated_text, "訳文");
  };
}

function chatAction(title: string, icon: string, prompt: string) {
  async function code(input: Selection, settings: Settings) {
    const result = await request("/chat/completions", {
      model: chatModel,
      reasoning_effort: settings.effort === "low" ? "low" : defaultEffort,
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: input.text },
      ],
    }, settings);

    await showResult(result?.choices?.[0]?.message?.content, title);
  }

  return { title, icon, code };
}

const speechMin = 2;
const speechMax = 700;

async function previewSpeech(input: Selection, settings: Settings, speed: number) {
  const text = input.text.replace(/\r\n?/g, "\n").normalize("NFC").trim();
  const length = Array.from(text).length;
  if (length < speechMin || length > speechMax) {
    throw new Error("読み上げる文章は 2〜700 文字で選択してください。");
  }

  const key = settings.apiKey?.trim();
  if (!key || /[\x00-\x1f\x7f]/.test(key)) {
    throw new Error("拡張設定で Sarashina API キーを確認してください。");
  }

  const audio = await synthesize(apiRoot, text, key, speed);
  await popclip.runShellScriptFile("ShowPanel.sh", {
    stdin: audio, arguments: ["speech", String(speed)],
  });
}

function screenAction(title: string, icon: string, prompt: string, deliver: (value: string) => Promise<void>) {
  async function code(_input: Selection, settings: Settings) {
    if (!settings.apiKey?.trim()) {
      throw new Error("拡張設定で Sarashina API キーを入力してください。");
    }

    const capture = await popclip.runShellScriptFile("CaptureRegion.sh");
    const image = capture.stdout.trim();
    if (!image) {
      return;
    }

    const result = await request("/chat/completions", visionRequest(image, prompt), settings);
    const answer = result.choices?.[0]?.message?.content;
    if (!answer?.trim()) {
      throw new Error("Sarashina から結果を取得できませんでした。");
    }

    await deliver(answer);
  }

  return { title, icon, requirements: ["!text"], code };
}

export const actions = [
  screenAction("図を説明", "symbol:photo", diagramPrompt, value => showResult(value, "図の説明")),
  screenAction("表としてコピー", "symbol:tablecells", tablePrompt, value => popclip.copyText(tableText(value))),
  { title: "日本語訳", icon: "square あ", code: translate("en", "ja") },
  { title: "英訳", icon: "square A", code: translate("ja", "en") },
  chatAction("要約", "symbol:text.alignleft", summaryPrompt),
  chatAction("推敲", "symbol:pencil", polishPrompt),
  {
    title: "読み上げ",
    icon: "symbol:speaker.wave.2",
    submenu: [1, 1.25, 1.5, 2].map(speed => ({
      title: `${speed}倍速`,
      code: (input: Selection, settings: Settings) => previewSpeech(input, settings, speed),
    })),
  },
];
