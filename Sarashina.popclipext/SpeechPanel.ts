ObjC.import("AppKit");
ObjC.import("AVFoundation");

const playbackRates = [1, 1.25, 1.5, 2];

function saveAudio(data) {
  const panel = $.NSSavePanel.savePanel;
  panel.allowedFileTypes = ["wav"];
  panel.nameFieldStringValue = "読み上げ.wav";
  if (panel.runModal !== $.NSModalResponseOK) {
    return false;
  }

  if (data.writeToURLAtomically(panel.URL, true)) {
    return true;
  }

  const error = $.NSAlert.alloc.init;
  error.messageText = "保存できませんでした。保存先を確認してください。";
  error.runModal;
  return false;
}

function run([speed]) {
  const sourceRate = Number(speed);
  const encoded = $.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile;
  const data = $.NSData.alloc.initWithBase64EncodedDataOptions(encoded, 0);
  const player = $.AVAudioPlayer.alloc.initWithDataError(data, null);
  if (player.isNil()) {
    throw Error("再生できませんでした。");
  }

  // Enable speed changes before the first playback prepares the audio device.
  player.enableRate = true;
  if (!player.play) {
    throw Error("再生できませんでした。");
  }

  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);
  app.activateIgnoringOtherApps(true);
  const alert = $.NSAlert.alloc.init;
  alert.messageText = "Sarashina 音声プレビュー";
  alert.addButtonWithTitle("閉じる");
  for (const rate of playbackRates) {
    alert.addButtonWithTitle(`${rate}倍速で再生`);
  }
  alert.addButtonWithTitle("WAV を保存…");
  $.NSFileHandle.fileHandleWithStandardOutput.writeData($("ready\n").dataUsingEncoding($.NSUTF8StringEncoding));

  try {
    while (true) {
      const choice = alert.runModal;
      const rate = playbackRates[choice - $.NSAlertSecondButtonReturn];
      if (rate !== undefined) {
        // Replay labels are absolute speeds; the WAV already includes the synthesis speed.
        player.rate = rate / sourceRate;
        player.currentTime = 0;
        player.play;
        continue;
      }

      if (choice === $.NSAlertSecondButtonReturn + playbackRates.length && !saveAudio(data)) {
        continue;
      }

      return;
    }
  } finally {
    player.stop;
  }
}
