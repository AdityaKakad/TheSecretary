package com.thesecretary.audio

import kotlin.math.sqrt

class VadEngine(
    private val threshold: Double = 500.0,
    private val sampleRate: Int = 16000,
    private val frameSize: Int = 512,
    private val sustainedSpeechSeconds: Double = 3.0,
    private val silenceTimeoutSeconds: Double = 30.0
) {
    private val framesPerSecond = sampleRate.toDouble() / frameSize
    private val sustainedSpeechFrames = (sustainedSpeechSeconds * framesPerSecond).toInt()
    private val silenceTimeoutFrames = (silenceTimeoutSeconds * framesPerSecond).toInt()

    private var consecutiveSpeechFrames = 0
    private var consecutiveSilenceFrames = 0
    private var isSpeechActive = false

    fun processFrame(audioData: ShortArray): Boolean {
        val rms = calculateRms(audioData)
        val isSpeech = rms > threshold

        if (isSpeech) {
            consecutiveSpeechFrames++
            consecutiveSilenceFrames = 0
        } else {
            consecutiveSilenceFrames++
            consecutiveSpeechFrames = 0
        }

        return isSpeech
    }

    fun isSustainedSpeech(): Boolean = consecutiveSpeechFrames >= sustainedSpeechFrames

    fun isSilenceTimeout(): Boolean = isSpeechActive && consecutiveSilenceFrames >= silenceTimeoutFrames

    fun markSpeechActive() {
        isSpeechActive = true
    }

    fun reset() {
        consecutiveSpeechFrames = 0
        consecutiveSilenceFrames = 0
        isSpeechActive = false
    }

    private fun calculateRms(audioData: ShortArray): Double {
        if (audioData.isEmpty()) return 0.0
        var sum = 0.0
        for (sample in audioData) {
            sum += sample.toDouble() * sample.toDouble()
        }
        return sqrt(sum / audioData.size)
    }
}
