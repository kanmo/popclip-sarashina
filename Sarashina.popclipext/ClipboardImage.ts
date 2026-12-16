ObjC.import("AppKit");

function copiedImageUrl(board) {
  const html = board.stringForType("public.html");
  if (!html.js) {
    return;
  }

  // Accept a copied image fragment, including an image wrapped in a link.
  const options = $.NSXMLDocumentTidyHTML | $.NSXMLNodeLoadExternalEntitiesNever;
  const doc = $.NSXMLDocument.alloc.initWithXMLStringOptionsError(html, options, null);
  const images = doc.nodesForXPathError("//*[local-name()='img']", null);
  const text = doc.nodesForXPathError("//text()[normalize-space() and not(ancestor::*[local-name()='head' or local-name()='style' or local-name()='script'])]", null);
  if (Number(images.count) !== 1 || Number(text.count) > 0) {
    return;
  }

  const src = images.firstObject.attributeForName("src").stringValue.js;
  if (typeof src === "string" && /^https:\/\/[^\s]+$/i.test(src)) {
    return src;
  }
}

function run([path]) {
  // Read image data only. A copied link or caption cannot stand in for the figure.
  const board = $.NSPasteboard.generalPasteboard;
  const type = board.availableTypeFromArray(["public.png", "public.tiff", "public.jpeg", "public.svg-image"]);
  if (!type.js) {
    const url = copiedImageUrl(board);
    if (url) {
      return url;
    }
    throw new Error("図を右クリックし、「画像をコピー」してからやり直してください。");
  }

  const image = $.NSImage.alloc.initWithData(board.dataForType(type));
  if (!image.valid) {
    throw new Error("コピーした図を読み取れませんでした。");
  }

  const bitmap = $.NSBitmapImageRep.imageRepWithData(image.TIFFRepresentation);
  const png = bitmap.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $.NSDictionary.dictionary);
  if (!png.writeToFileAtomically(path, true)) {
    throw new Error("図を PNG に変換できませんでした。");
  }
}
