import AVFoundation

class AudioSessionManager {
  private let audioEngine = AVAudioEngine()
  private var isCapturing = false

  func configureSession() throws {
    let session = AVAudioSession.sharedInstance()
    try session.setCategory(
      .playAndRecord,
      mode: .voiceChat,
      options: [.allowBluetooth, .mixWithOthers, .defaultToSpeaker]
    )
    try session.setActive(true)

    NotificationCenter.default.addObserver(
      self,
      selector: #selector(handleInterruption(_:)),
      name: AVAudioSession.interruptionNotification,
      object: session
    )
  }

  func startCapture(onBuffer: @escaping (AVAudioPCMBuffer, AVAudioTime) -> Void) throws {
    guard !isCapturing else { return }
    try configureSession()

    let inputNode = audioEngine.inputNode
    let nativeFormat = inputNode.outputFormat(forBus: 0)

    guard let targetFormat = AVAudioFormat(
      commonFormat: .pcmFormatInt16,
      sampleRate: 16000,
      channels: 1,
      interleaved: true
    ) else {
      throw NSError(domain: "AudioSessionManager", code: -1, userInfo: [
        NSLocalizedDescriptionKey: "Failed to create target audio format"
      ])
    }

    guard let converter = AVAudioConverter(from: nativeFormat, to: targetFormat) else {
      throw NSError(domain: "AudioSessionManager", code: -2, userInfo: [
        NSLocalizedDescriptionKey: "Failed to create audio converter"
      ])
    }

    inputNode.installTap(onBus: 0, bufferSize: 4096, format: nativeFormat) { buffer, time in
      let frameCapacity = AVAudioFrameCount(
        Double(buffer.frameLength) * 16000.0 / nativeFormat.sampleRate
      )
      guard let convertedBuffer = AVAudioPCMBuffer(
        pcmFormat: targetFormat,
        frameCapacity: frameCapacity
      ) else { return }

      var error: NSError?
      let status = converter.convert(to: convertedBuffer, error: &error) { _, outStatus in
        outStatus.pointee = .haveData
        return buffer
      }

      if status == .haveData, error == nil {
        onBuffer(convertedBuffer, time)
      }
    }

    audioEngine.prepare()
    try audioEngine.start()
    isCapturing = true
  }

  func stopCapture() {
    guard isCapturing else { return }
    audioEngine.inputNode.removeTap(onBus: 0)
    audioEngine.stop()
    isCapturing = false

    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    NotificationCenter.default.removeObserver(self)
  }

  @objc private func handleInterruption(_ notification: Notification) {
    guard let userInfo = notification.userInfo,
          let typeValue = userInfo[AVAudioSessionInterruptionTypeKey] as? UInt,
          let type = AVAudioSession.InterruptionType(rawValue: typeValue) else {
      return
    }

    switch type {
    case .began:
      audioEngine.pause()
    case .ended:
      guard let optionsValue = userInfo[AVAudioSessionInterruptionOptionKey] as? UInt else { return }
      let options = AVAudioSession.InterruptionOptions(rawValue: optionsValue)
      if options.contains(.shouldResume) {
        try? audioEngine.start()
      }
    @unknown default:
      break
    }
  }

  deinit {
    stopCapture()
  }
}
