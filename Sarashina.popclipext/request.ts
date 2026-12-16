declare function sleep(milliseconds: number): Promise<void>;

const tooManyRequests = 429;
const windowSeconds = 60;
const millisecondsPerSecond = 1000;
const speechTimeoutMs = 90_000;

export async function post(url: string, body: object, key: string, format: "text" | "arraybuffer") {
  const payload = JSON.stringify(body);

  function send(): Promise<XMLHttpRequest> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      if (format === "arraybuffer") {
        xhr.responseType = format;
        xhr.timeout = speechTimeoutMs;
      }
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.setRequestHeader("Authorization", "Bearer " + key);
      xhr.setRequestHeader("sarashina-dangerous-direct-browser-access", "true");
      xhr.onload = () => resolve(xhr);
      xhr.onerror = xhr.ontimeout = () => reject(new Error("Sarashina に接続できませんでした。"));
      xhr.send(payload);
    });
  }

  // Quotas reset per model. Retry only a rejected request, once, at the server's reset.
  const response = await send();
  if (response.status !== tooManyRequests) {
    return response;
  }

  const delay = response.getResponseHeader("Retry-After")?.trim();
  if (!delay || !/^\d+$/.test(delay) || Number(delay) > windowSeconds) {
    return response;
  }
  await sleep(Number(delay) * millisecondsPerSecond);
  return send();
}
