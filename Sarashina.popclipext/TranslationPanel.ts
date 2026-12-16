#!/usr/bin/osascript -l JavaScript
ObjC.import("AppKit");

const panelWidth = 420;
const maxPanelHeight = 240;
const padding = 12;

function run([title]) {
  const data = $.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile;
  const text = $.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding);
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);

  // Let the text view wrap at the panel width and scroll longer translations.
  const scroll = $.NSScrollView.alloc.initWithFrame($.NSMakeRect(0, 0, panelWidth, maxPanelHeight));
  scroll.hasVerticalScroller = true;
  scroll.autohidesScrollers = true;
  const view = $.NSTextView.alloc.initWithFrame($.NSMakeRect(0, 0, scroll.contentSize.width, 1));
  view.editable = false;
  view.verticallyResizable = true;
  view.horizontallyResizable = false;
  view.autoresizingMask = $.NSViewWidthSizable;
  view.textContainer.widthTracksTextView = true;
  view.textContainerInset = $.NSMakeSize(padding, padding);
  view.font = $.NSFont.systemFontOfSize(16);
  view.string = text;
  scroll.documentView = view;
  view.layoutManager.ensureLayoutForTextContainer(view.textContainer);
  const used = view.layoutManager.usedRectForTextContainer(view.textContainer);
  const height = Math.min(maxPanelHeight, Math.ceil(used.size.height) + padding * 2);

  // Float on the pointer's display without taking keyboard focus from the browser.
  const pointer = $.NSEvent.mouseLocation;
  const screens = $.NSScreen.screens;
  let screen = $.NSScreen.mainScreen;
  for (let i = 0; i < screens.count; i++) {
    const candidate = screens.objectAtIndex(i);
    if ($.NSPointInRect(pointer, candidate.frame)) {
      screen = candidate;
      break;
    }
  }

  const style = $.NSWindowStyleMaskTitled | $.NSWindowStyleMaskClosable |
    $.NSWindowStyleMaskResizable | $.NSWindowStyleMaskNonactivatingPanel;
  const panel = $.NSPanel.alloc.initWithContentRectStyleMaskBackingDefer(
    $.NSMakeRect(0, 0, panelWidth, height), style, $.NSBackingStoreBuffered, false
  );
  panel.releasedWhenClosed = false;
  panel.hidesOnDeactivate = false;
  panel.level = $.NSFloatingWindowLevel;
  panel.collectionBehavior = $.NSWindowCollectionBehaviorMoveToActiveSpace | $.NSWindowCollectionBehaviorFullScreenAuxiliary;
  panel.title = title;
  panel.contentView = scroll;
  const bounds = screen.visibleFrame;
  const x = Math.max(bounds.origin.x, Math.min(pointer.x, $.NSMaxX(bounds) - panel.frame.size.width));
  const y = Math.max(bounds.origin.y + panel.frame.size.height, Math.min(pointer.y - padding, $.NSMaxY(bounds)));
  panel.setFrameTopLeftPoint($.NSMakePoint(x, y));
  panel.orderFrontRegardless;
  // Release the PopClip action while the panel keeps its own event loop.
  $.NSFileHandle.fileHandleWithStandardOutput.writeData($("ready\n").dataUsingEncoding($.NSUTF8StringEncoding));

  // End the script when the reader closes the panel.
  const observer = $.NSNotificationCenter.defaultCenter.addObserverForNameObjectQueueUsingBlock(
    $.NSWindowWillCloseNotification, panel, $.NSOperationQueue.mainQueue, () => { app.stop(panel); }
  );

  // Observe other apps' clicks so the browser still receives the first click.
  const clicks = $.NSEventMaskLeftMouseDown | $.NSEventMaskRightMouseDown | $.NSEventMaskOtherMouseDown;
  const monitor = $.NSEvent.addGlobalMonitorForEventsMatchingMaskHandler(clicks, () => { panel.close; });
  app.run;
  if (monitor && !monitor.isNil()) {
    $.NSEvent.removeMonitor(monitor);
  }
  $.NSNotificationCenter.defaultCenter.removeObserver(observer);
}
