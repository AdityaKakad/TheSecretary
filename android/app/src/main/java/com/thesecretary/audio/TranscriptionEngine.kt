package com.thesecretary.audio

class TranscriptionEngine {
    private var sessionActive = false

    fun startSession() {
        sessionActive = true
    }

    fun endSession() {
        sessionActive = false
    }

    fun process(audioData: ShortArray): String? {
        if (!sessionActive) return null
        return null
    }

    fun flush(): String? {
        return null
    }
}
