import { post } from "./request";

declare const Buffer: {
  from(bytes: ArrayBuffer | Uint8Array): {
    toString(encoding: "latin1" | "base64", start?: number, end?: number): string;
  };
};

const httpOK = 200;
const httpBadRequest = 400;

// Only the WAV crosses the process boundary to the native player.
export async function synthesize(apiRoot: string, text: string, key: string, speed: number): Promise<string> {
  const body = { model: "sarashina3.2-tts", input: text, speed, voice: "ja_f_1", response_format: "wav" };
  const response = await post(apiRoot + "/audio/speech", body, key, "arraybuffer");
  if (response.status === httpBadRequest) {
    throw new Error("文章に読み上げ非対応の記号がないか確認してください（HTTP 400）。");
  }
  if (response.status !== httpOK) {
    throw new Error(`Sarashina 音声 API エラー（HTTP ${response.status}）。`);
  }

  const audio = Buffer.from(new Uint8Array(response.response));
  if (audio.toString("latin1", 0, 4) !== "RIFF" || audio.toString("latin1", 8, 12) !== "WAVE") {
    throw new Error("WAV 音声を取得できませんでした。");
  }
  return audio.toString("base64");
}
