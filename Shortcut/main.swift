import AppKit
import Carbon

private let application = NSApplication.shared
private let oneShot = CommandLine.arguments.contains("--explain")
private let title = "コピーした図を説明"

@MainActor
private final class Controller: NSObject {
    private var status: NSStatusItem?
    private var shortcut: EventHotKeyRef?
    private var running = false
    private let service = DiagramService(resources: Bundle.main.resourceURL!)

    func start() {
        // Allow pasting a key into the secure field in this menu-bar-only app.
        let main = NSMenu()
        let edit = NSMenu(title: "編集")
        edit.addItem(withTitle: "ペースト", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "すべて選択", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        main.addItem(withTitle: "編集", action: nil, keyEquivalent: "").submenu = edit
        application.mainMenu = main

        if oneShot {
            explain()
            return
        }

        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        status = item
        item.button?.image = NSImage(systemSymbolName: "photo", accessibilityDescription: title)
        let menu = NSMenu()
        menu.addItem(withTitle: title, action: #selector(explain), keyEquivalent: "").target = self
        menu.addItem(withTitle: "API キーを設定…", action: #selector(editKey), keyEquivalent: "").target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "終了", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        item.menu = menu

        // Register one shortcut without monitoring unrelated keystrokes.
        var event = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        let handler = InstallEventHandler(GetApplicationEventTarget(), { _, _, _ in
            Task { @MainActor in controller.explain() }
            return noErr
        }, 1, &event, nil, nil)
        let identifier = EventHotKeyID(signature: "SImg".utf16.reduce(0) { $0 << 8 | UInt32($1) }, id: 1)
        let modifiers = UInt32(shiftKey | cmdKey)
        let shortcutLabel = "⇧⌘I"
        guard handler == noErr,
              RegisterEventHotKey(UInt32(kVK_ANSI_I), modifiers, identifier,
                                  GetApplicationEventTarget(), OptionBits(kEventHotKeyExclusive), &shortcut) == noErr else {
            alert("\(shortcutLabel) を登録できません。メニューバーから実行できます。")
            return
        }
        menu.items.first?.title = title + "    " + shortcutLabel
    }

    private func alert(_ message: String) {
        application.activate(ignoringOtherApps: true)
        let dialog = NSAlert()
        dialog.messageText = title
        dialog.informativeText = message
        dialog.runModal()
    }

    private func promptKey() throws -> String? {
        let dialog = NSAlert()
        dialog.messageText = "Sarashina API キー"
        dialog.informativeText = "図の説明用にキーチェーンへ保存します。"
        let field = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 24))
        dialog.accessoryView = field
        dialog.window.initialFirstResponder = field
        dialog.addButton(withTitle: "保存")
        dialog.addButton(withTitle: "キャンセル")
        application.activate(ignoringOtherApps: true)
        guard dialog.runModal() == .alertFirstButtonReturn else { return nil }
        let key = field.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !key.isEmpty, key.rangeOfCharacter(from: .controlCharacters) == nil else {
            throw DiagramError.message("API キーを確認してください。")
        }
        try Keychain.save(key)
        return key
    }

    @objc private func editKey() {
        do {
            _ = try promptKey()
        } catch {
            alert(error.localizedDescription)
        }
    }

    @objc func explain() {
        guard !running else { return }
        running = true
        status?.button?.appearsDisabled = true
        Task {
            defer {
                running = false
                status?.button?.appearsDisabled = false
                if oneShot { application.terminate(nil) }
            }
            do {
                // Capture first so pasting an API key cannot replace the intended image.
                let image = try await Task.detached { [service] in try service.copiedImage() }.value
                guard let key = try Keychain.read() ?? promptKey() else { return }
                try await service.explain(image, key: key)
            } catch {
                alert(error.localizedDescription)
            }
        }
    }
}

private let controller = Controller()
application.setActivationPolicy(.accessory)
controller.start()
application.run()
