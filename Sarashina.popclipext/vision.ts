import diagram from "./diagram.json";

export function visionRequest(image: string) {
  return {
    model: diagram.model,
    messages: [{ role: "user", content: [
      { type: "text", text: diagram.prompt },
      { type: "image_url", image_url: { url: "data:image/png;base64," + image } },
    ] }],
  };
}
