const model = "sarashina3.2v-nano-thinking";

export const diagramPrompt = "図の要点を日本語で簡潔に説明してください。矢印の向き、軸、凡例、単位を確認し、判読できない内容は推測しないでください。";
export const tablePrompt = '表を行順に読み、文字列の二次元JSON配列だけを返してください。見出し・単位・先頭ゼロを保持し、空欄と結合セルの続きは空文字にして列数を揃えてください。表がなければ [] を返してください。';

export function visionRequest(image: string, prompt: string) {
  return {
    model,
    messages: [{ role: "user", content: [
      { type: "text", text: prompt },
      { type: "image_url", image_url: { url: "data:image/png;base64," + image } },
    ] }],
  };
}

export function tableText(answer: string) {
  const json = answer.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, "$1");
  let rows: unknown;
  try {
    rows = JSON.parse(json);
  } catch {
    throw new Error("表の応答を読み取れませんでした。");
  }

  // Reject uneven rows before they can shift values in a spreadsheet.
  if (!Array.isArray(rows) || !rows.length || !Array.isArray(rows[0]) || !rows[0].length) {
    throw new Error("表を読み取れませんでした。");
  }
  const width = rows[0].length;
  return rows.map(row => {
    if (!Array.isArray(row) || row.length !== width || !row.every(cell => typeof cell === "string")) {
      throw new Error("表の列を特定できませんでした。");
    }
    return row.map(cell => cell.replace(/[\t\r\n]+/g, " ")).join("\t");
  }).join("\n");
}
