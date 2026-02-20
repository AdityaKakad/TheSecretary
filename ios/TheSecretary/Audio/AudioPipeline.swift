import Foundation
import AVFoundation

enum PipelineState: String {
  case idle
  case buffering
  case recording
  case processing
  case paused
}

protocol AudioPipelineDelegate: AnyObject {
  func onStateChange(oldState: PipelineState, newState: PipelineState)
  func onConversationStart(conversationId: String)
  func onConversationEnd(conversationId: String, durationMs: Int64)
  func onSegment(data: [String: Any])
}

class AudioPipeline {
  weak var delegate: AudioPipelineDelegate?

  private let sessionManager = AudioSessionManager()
  private let vadEngine = VadEngine()
  private let transcriptionEngine = TranscriptionEngine()
  private let diarizationEngine = DiarizationEngine()

  private let processingQueue = DispatchQueue(label: "com.thesecretary.audiopipeline", qos: .userInitiated)

  private(set) var state: PipelineState = .idle {
    didSet {
      if oldValue != state {
        delegate?.onStateChange(oldState: oldValue, newState: state)
      }
    }
  }

  private var currentConversationId: String?
  private var conversationStartTime: Date?
  private var lastSpeechTime: Date?
  private var speechStartTime: Date?
  private var accumulatedSamples: [Int16] = []
  private var lastSegmentEmitTime: Date?
  private var segmentCounter: Int = 0

  private let sustainedSpeechThreshold: TimeInterval = 3.0
  private let sustainedSilenceThreshold: TimeInterval = 30.0
  private let segmentInterval: TimeInterval = 5.0

  private var stateBeforePause: PipelineState = .idle

  func start() throws {
    guard state == .idle else { return }
    state = .buffering

    try sessionManager.startCapture { [weak self] buffer, time in
      self?.processingQueue.async {
        self?.processBuffer(buffer)
      }
    }
  }

  func pause() {
    guard state == .buffering || state == .recording else { return }
    stateBeforePause = state
    state = .paused
    sessionManager.stopCapture()
  }

  func resume() throws {
    guard state == .paused else { return }
    state = stateBeforePause

    try sessionManager.startCapture { [weak self] buffer, time in
      self?.processingQueue.async {
        self?.processBuffer(buffer)
      }
    }
  }

  func stop() {
    sessionManager.stopCapture()
    if currentConversationId != nil {
      endConversation()
    }
    accumulatedSamples.removeAll()
    state = .idle
  }

  func enrollSpeaker(name: String) {
    let placeholderEmbedding = [Float](repeating: 0.0, count: 128)
    diarizationEngine.enrollSpeaker(name: name, embedding: placeholderEmbedding)
  }

  private func processBuffer(_ buffer: AVAudioPCMBuffer) {
    guard state == .buffering || state == .recording else { return }

    let samples = extractSamples(from: buffer)
    guard !samples.isEmpty else { return }

    let isSpeech = vadEngine.processFrame(samples)
    let now = Date()

    if isSpeech {
      lastSpeechTime = now
      if speechStartTime == nil {
        speechStartTime = now
      }

      if state == .buffering,
         let start = speechStartTime,
         now.timeIntervalSince(start) >= sustainedSpeechThreshold {
        startConversation()
      }

      if state == .recording {
        accumulatedSamples.append(contentsOf: samples)
        emitSegmentIfNeeded(now: now)
      }
    } else {
      speechStartTime = nil

      if state == .recording,
         let lastSpeech = lastSpeechTime,
         now.timeIntervalSince(lastSpeech) >= sustainedSilenceThreshold {
        endConversation()
      }
    }
  }

  private func startConversation() {
    let conversationId = UUID().uuidString
    currentConversationId = conversationId
    conversationStartTime = Date()
    lastSegmentEmitTime = Date()
    segmentCounter = 0
    accumulatedSamples.removeAll()

    transcriptionEngine.startSession()
    state = .recording
    delegate?.onConversationStart(conversationId: conversationId)
  }

  private func endConversation() {
    guard let conversationId = currentConversationId else { return }

    state = .processing
    transcriptionEngine.endSession()

    let durationMs: Int64
    if let start = conversationStartTime {
      durationMs = Int64(Date().timeIntervalSince(start) * 1000)
    } else {
      durationMs = 0
    }

    delegate?.onConversationEnd(conversationId: conversationId, durationMs: durationMs)

    currentConversationId = nil
    conversationStartTime = nil
    lastSpeechTime = nil
    speechStartTime = nil
    accumulatedSamples.removeAll()
    segmentCounter = 0

    state = .buffering
  }

  private func emitSegmentIfNeeded(now: Date) {
    guard let lastEmit = lastSegmentEmitTime,
          now.timeIntervalSince(lastEmit) >= segmentInterval,
          let conversationId = currentConversationId else { return }

    segmentCounter += 1

    let segment: [String: Any] = [
      "conversationId": conversationId,
      "segmentId": segmentCounter,
      "text": "",
      "speakerId": "Speaker_0",
      "startMs": Int64((lastEmit.timeIntervalSince(conversationStartTime ?? lastEmit)) * 1000),
      "endMs": Int64((now.timeIntervalSince(conversationStartTime ?? now)) * 1000),
      "isFinal": false
    ]

    delegate?.onSegment(data: segment)
    lastSegmentEmitTime = now
    accumulatedSamples.removeAll()
  }

  private func extractSamples(from buffer: AVAudioPCMBuffer) -> [Int16] {
    guard let int16Data = buffer.int16ChannelData else { return [] }
    let count = Int(buffer.frameLength)
    return Array(UnsafeBufferPointer(start: int16Data[0], count: count))
  }
}
