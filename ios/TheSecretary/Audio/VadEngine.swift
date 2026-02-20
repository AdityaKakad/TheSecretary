import Foundation

class VadEngine {
  private let threshold: Int16

  init(threshold: Int16 = 500) {
    self.threshold = threshold
  }

  func processFrame(_ samples: [Int16]) -> Bool {
    guard !samples.isEmpty else { return false }
    var sumOfSquares: Double = 0
    for sample in samples {
      sumOfSquares += Double(sample) * Double(sample)
    }
    let rms = Int16(sqrt(sumOfSquares / Double(samples.count)))
    return rms > threshold
  }
}
