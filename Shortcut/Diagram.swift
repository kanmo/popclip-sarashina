import Foundation

enum DiagramError: LocalizedError {
    case message(String)

    var errorDescription: String? {
        switch self {
        case .message(let text): return text
        }
    }
}

private struct Diagram: Decodable {
    let model: String
    let prompt: String
}

private struct Completion: Decodable {
    struct Choice: Decodable {
        struct Message: Decodable {
            let content: String?
        }
        let message: Message
    }
    let choices: [Choice]
}

struct DiagramService {
    private let resources: URL
    private let endpoint = URL(string: "https://api.sarashina.ai/v1/chat/completions")!
    private let success = 200..<300
    private let tooManyRequests = 429
    private let windowSeconds = 60
    private let requestTimeout: TimeInterval = 120

    init(resources: URL) {
        self.resources = resources
    }

    // Reuse the extension's clipboard conversion and display panel.
    private func script(_ name: String, arguments: [String] = [], input: Data? = nil) throws -> Data {
        let process = Process()
        process.executableURL = resources.appendingPathComponent(name)
        process.arguments = arguments
        let output = Pipe()
        let source = Pipe()
        process.standardOutput = output
        process.standardInput = source
        process.standardError = FileHandle.nullDevice
        try process.run()
        if let input {
            try source.fileHandleForWriting.write(contentsOf: input)
        }
        source.fileHandleForWriting.closeFile()
        let result = output.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()
        guard process.terminationStatus == 0 else {
            throw DiagramError.message(input == nil ? "画像をコピーしてから実行してください。" : "説明を表示できませんでした。")
        }
        return result
    }

    func copiedImage() throws -> String {
        let data = try script("PrepareImage.sh")
        let image = String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
        guard !image.isEmpty else {
            throw DiagramError.message("画像をコピーしてから実行してください。")
        }
        return image
    }

    private func send(_ request: URLRequest) async throws -> (Data, URLResponse) {
        let result = try await URLSession.shared.data(for: request)
        guard let response = result.1 as? HTTPURLResponse,
              response.statusCode == tooManyRequests,
              let delay = response.value(forHTTPHeaderField: "Retry-After")?.trimmingCharacters(in: .whitespaces),
              delay.allSatisfy({ $0.isASCII && $0.isNumber }),
              let seconds = Int(delay), (0...windowSeconds).contains(seconds) else {
            return result
        }

        // Retry the original image once, even if the clipboard has changed.
        try await Task.sleep(for: .seconds(seconds))
        return try await URLSession.shared.data(for: request)
    }

    func explain(_ image: String, key: String) async throws {
        let config = try Data(contentsOf: resources.appendingPathComponent("diagram.json"))
        let diagram = try JSONDecoder().decode(Diagram.self, from: config)
        let content: [[String: Any]] = [
            ["type": "text", "text": diagram.prompt],
            ["type": "image_url", "image_url": ["url": "data:image/png;base64," + image]]
        ]
        var request = URLRequest(url: endpoint, timeoutInterval: requestTimeout)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer " + key, forHTTPHeaderField: "Authorization")
        request.httpBody = try JSONSerialization.data(withJSONObject: [
            "model": diagram.model, "messages": [["role": "user", "content": content]]
        ])
        let (data, response) = try await send(request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard success.contains(status) else {
            throw DiagramError.message("Sarashina API エラー (HTTP \(status))")
        }
        let result = try JSONDecoder().decode(Completion.self, from: data)
        guard let text = result.choices.first?.message.content,
              !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw DiagramError.message("図の説明を取得できませんでした。")
        }
        _ = try script("ShowPanel.sh", arguments: ["translation", "図の説明"], input: Data(text.utf8))
    }
}
