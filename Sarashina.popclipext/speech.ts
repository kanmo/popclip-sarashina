declare const Buffer: {
  from(bytes: ArrayBuffer | Uint8Array): {
    toString(encoding: "latin1" | "base64", start?: number, end?: number): string;
  };
};

const httpOK = 200;
const httpBadRequest = 400;
const timeoutMs = 90_000;

// Only the WAV crosses the process boundary to the native player.
export function synthesize(apiRoot: string, text: string, key: string, speed: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiRoot + "/audio/speech");
    xhr.responseType = "arraybuffer";
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.setRequestHeader("Authorization", "Bearer " + key);
    xhr.setRequestHeader("sarashina-dangerous-direct-browser-access", "true");

    xhr.onload = () => {
      if (xhr.status === httpBadRequest) {
        reject(new Error("文章に読み上げ非対応の記号がないか確認してください（HTTP 400）。"));
        return;
      }

      if (xhr.status !== httpOK) {
        reject(new Error(`Sarashina 音声 API エラー（HTTP ${xhr.status}）。`));
        return;
      }

      const audio = Buffer.from(new Uint8Array(xhr.response));
      if (audio.toString("latin1", 0, 4) !== "RIFF" || audio.toString("latin1", 8, 12) !== "WAVE") {
        reject(new Error("WAV 音声を取得できませんでした。"));
        return;
      }

      resolve(audio.toString("base64"));
    };

    xhr.onerror = xhr.ontimeout = () => reject(new Error("Sarashina に接続できませんでした。"));
    xhr.send(JSON.stringify({ model: "sarashina3.2-tts", input: text, speed, voice: "ja_f_1", response_format: "wav" }));
  });
}
