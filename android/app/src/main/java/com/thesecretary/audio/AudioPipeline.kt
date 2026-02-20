package com.thesecretary.audio

import android.Manifest
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Handler
import android.os.HandlerThread
import android.util.Log
import androidx.core.app.ActivityCompat

enum class PipelineState {
    IDLE, BUFFERING, RECORDING, PROCESSING, PAUSED
}

interface AudioPipelineListener {
    fun onStateChange(state: PipelineState)
    fun onConversationStart(conversationId: String)
    fun onConversationEnd(conversationId: String, durationSeconds: Double, speakerCount: Int, segmentCount: Int)
    fun onSegment(
        conversationId: String,
        segmentIndex: Int,
        text: String,
        speakerId: String,
        speakerName: String,
        startTime: Double,
        endTime: Double,
        confidence: Double,
        isFinal: Boolean
    )
}

class AudioPipeline(
    private val context: android.content.Context,
    private val listener: AudioPipelineListener
) {
    companion object {
        private const val TAG = "AudioPipeline"
        private const val SAMPLE_RATE = 16000
        private const val FRAME_SIZE = 512
        private const val SEGMENT_INTERVAL_MS = 5000L
    }

    private var state = PipelineState.IDLE
    private var audioRecord: AudioRecord? = null
    private var captureThread: HandlerThread? = null
    private var captureHandler: Handler? = null
    private var isCapturing = false

    private val vadEngine = VadEngine()
    private val transcriptionEngine = TranscriptionEngine()
    private val diarizationEngine = DiarizationEngine()

    private var currentConversationId: String? = null
    private var conversationStartTime = 0L
    private var segmentIndex = 0
    private var lastSegmentTime = 0L

    fun start() {
        if (state != PipelineState.IDLE) return

        if (ActivityCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            Log.e(TAG, "RECORD_AUDIO permission not granted")
            return
        }

        val bufferSize = maxOf(
            AudioRecord.getMinBufferSize(
                SAMPLE_RATE,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT
            ),
            FRAME_SIZE * 2
        )

        audioRecord = AudioRecord(
            MediaRecorder.AudioSource.MIC,
            SAMPLE_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            bufferSize
        )

        if (audioRecord?.state != AudioRecord.STATE_INITIALIZED) {
            Log.e(TAG, "AudioRecord failed to initialize")
            audioRecord?.release()
            audioRecord = null
            return
        }

        captureThread = HandlerThread("AudioCaptureThread").apply { start() }
        captureHandler = Handler(captureThread!!.looper)

        audioRecord?.startRecording()
        isCapturing = true
        vadEngine.reset()
        transcriptionEngine.startSession()

        setState(PipelineState.BUFFERING)
        captureHandler?.post(captureRunnable)
    }

    fun pause() {
        if (state != PipelineState.BUFFERING && state != PipelineState.RECORDING) return
        isCapturing = false
        audioRecord?.stop()
        setState(PipelineState.PAUSED)
    }

    fun resume() {
        if (state != PipelineState.PAUSED) return

        if (ActivityCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) return

        audioRecord?.startRecording()
        isCapturing = true
        setState(if (currentConversationId != null) PipelineState.RECORDING else PipelineState.BUFFERING)
        captureHandler?.post(captureRunnable)
    }

    fun stop() {
        isCapturing = false

        if (currentConversationId != null) {
            endConversation()
        }

        transcriptionEngine.endSession()
        audioRecord?.stop()
        audioRecord?.release()
        audioRecord = null

        captureThread?.quitSafely()
        captureThread = null
        captureHandler = null

        vadEngine.reset()
        setState(PipelineState.IDLE)
    }

    fun getState(): PipelineState = state

    private val captureRunnable = object : Runnable {
        override fun run() {
            if (!isCapturing) return

            val buffer = ShortArray(FRAME_SIZE)
            val read = audioRecord?.read(buffer, 0, FRAME_SIZE) ?: 0

            if (read > 0) {
                processAudioFrame(buffer)
            }

            if (isCapturing) {
                captureHandler?.post(this)
            }
        }
    }

    private fun processAudioFrame(audioData: ShortArray) {
        val isSpeech = vadEngine.processFrame(audioData)

        when (state) {
            PipelineState.BUFFERING -> {
                if (vadEngine.isSustainedSpeech()) {
                    startConversation()
                }
            }
            PipelineState.RECORDING -> {
                if (vadEngine.isSilenceTimeout()) {
                    endConversation()
                    setState(PipelineState.BUFFERING)
                    return
                }
                processRecordingFrame(audioData)
            }
            else -> {}
        }
    }

    private fun startConversation() {
        val id = "conv_${System.currentTimeMillis()}"
        currentConversationId = id
        conversationStartTime = System.currentTimeMillis()
        segmentIndex = 0
        lastSegmentTime = System.currentTimeMillis()
        vadEngine.markSpeechActive()
        setState(PipelineState.RECORDING)
        listener.onConversationStart(id)
    }

    private fun endConversation() {
        val id = currentConversationId ?: return
        val durationSeconds = (System.currentTimeMillis() - conversationStartTime) / 1000.0

        val pendingText = transcriptionEngine.flush()
        if (pendingText != null) {
            emitSegment(id, pendingText, isFinal = true)
        }

        setState(PipelineState.PROCESSING)
        listener.onConversationEnd(id, durationSeconds, 1, segmentIndex)

        currentConversationId = null
        conversationStartTime = 0L
        segmentIndex = 0
        vadEngine.reset()
    }

    private fun processRecordingFrame(audioData: ShortArray) {
        val id = currentConversationId ?: return

        transcriptionEngine.process(audioData)
        diarizationEngine.process(audioData)

        val now = System.currentTimeMillis()
        if (now - lastSegmentTime >= SEGMENT_INTERVAL_MS) {
            emitSegment(id, "Transcription will appear here...", isFinal = false)
            lastSegmentTime = now
        }
    }

    private fun emitSegment(conversationId: String, text: String, isFinal: Boolean) {
        val now = System.currentTimeMillis()
        val startTime = (now - SEGMENT_INTERVAL_MS - conversationStartTime) / 1000.0
        val endTime = (now - conversationStartTime) / 1000.0

        listener.onSegment(
            conversationId = conversationId,
            segmentIndex = segmentIndex,
            text = text,
            speakerId = "Speaker_0",
            speakerName = "Speaker_0",
            startTime = maxOf(0.0, startTime),
            endTime = endTime,
            confidence = 0.0,
            isFinal = isFinal
        )
        segmentIndex++
    }

    private fun setState(newState: PipelineState) {
        if (state == newState) return
        state = newState
        listener.onStateChange(newState)
    }
}
