import Security
import Foundation

@MainActor
enum Keychain {
    private static let item: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "io.github.kanmo.sarashina-image",
        kSecAttrAccount as String: "Sarashina API"
    ]

    static func read() throws -> String? {
        var query = item
        query[kSecReturnData as String] = true
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecItemNotFound {
            return nil
        }
        guard status == errSecSuccess, let data = result as? Data else {
            throw DiagramError.message("キーチェーンから API キーを取得できませんでした。")
        }
        return String(data: data, encoding: .utf8)
    }

    static func save(_ key: String) throws {
        let values = [kSecValueData as String: Data(key.utf8)]
        var status = SecItemUpdate(item as CFDictionary, values as CFDictionary)
        if status == errSecItemNotFound {
            status = SecItemAdd(item.merging(values) { _, new in new } as CFDictionary, nil)
        }
        guard status == errSecSuccess else {
            throw DiagramError.message("キーチェーンに保存できませんでした。")
        }
    }
}
