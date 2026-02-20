import Foundation
import React

@objc(AudioPipelineModule)
class AudioPipelineModule: RCTEventEmitter, AudioPipelineDelegate {
  private let pipeline = AudioPipeline()
  private var hasListeners = false

  override init() {
    super.init()
    pipeline.delegate = self
  }

  @objc override static func requiresMainQueueSetup() -> Bool {
    return false
  }

  override func supportedEvents() -> [String] {
    return ["onStateChange", "onConversationStart", "onConversationEnd", "onSegment"]
  }

  override func startObserving() {
    hasListeners = true
  }

  override func stopObserving() {
    hasListeners = false
  }

  @objc func start(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    do {
      try pipeline.start()
      resolve(nil)
    } catch {
      reject("START_ERROR", error.localizedDescription, error)
    }
  }

  @objc func pause(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    pipeline.pause()
    resolve(nil)
  }

  @objc func resume(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    do {
      try pipeline.resume()
      resolve(nil)
    } catch {
      reject("RESUME_ERROR", error.localizedDescription, error)
    }
  }

  @objc func stop(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    pipeline.stop()
    resolve(nil)
  }

  @objc func getState(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    resolve(pipeline.state.rawValue)
  }

  @objc func enrollSpeaker(_ name: String, resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    pipeline.enrollSpeaker(name: name)
    resolve(nil)
  }

  @objc func labelSpeaker(_ speakerId: String, name: String, resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    resolve(nil)
  }

  // MARK: - AudioPipelineDelegate

  func onStateChange(oldState: PipelineState, newState: PipelineState) {
    guard hasListeners else { return }
    sendEvent(withName: "onStateChange", body: [
      "oldState": oldState.rawValue,
      "newState": newState.rawValue
    ])
  }

  func onConversationStart(conversationId: String) {
    guard hasListeners else { return }
    sendEvent(withName: "onConversationStart", body: [
      "conversationId": conversationId
    ])
  }

  func onConversationEnd(conversationId: String, durationMs: Int64) {
    guard hasListeners else { return }
    sendEvent(withName: "onConversationEnd", body: [
      "conversationId": conversationId,
      "durationMs": durationMs
    ])
  }

  func onSegment(data: [String: Any]) {
    guard hasListeners else { return }
    sendEvent(withName: "onSegment", body: data)
  }
}
