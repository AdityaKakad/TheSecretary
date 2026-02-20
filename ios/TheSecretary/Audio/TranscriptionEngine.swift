import Foundation

class TranscriptionEngine {
  private var isActive = false

  func startSession() {
    isActive = true
  }

  func endSession() {
    isActive = false
  }

  func process(_ samples: [Int16]) -> String? {
    guard isActive else { return nil }
    return nil
  }

  func flush() -> String? {
    guard isActive else { return nil }
    return nil
  }
}
