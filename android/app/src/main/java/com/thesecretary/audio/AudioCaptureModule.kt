package com.thesecretary.audio

import android.content.Intent
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

class AudioCaptureModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), AudioPipelineListener {

    private var pipeline: AudioPipeline? = null

    override fun getName(): String = "AudioPipelineModule"

    @ReactMethod
    fun start() {
        if (pipeline == null) {
            pipeline = AudioPipeline(reactContext, this)
        }

        AudioCaptureService.pipeline = pipeline

        val intent = Intent(reactContext, AudioCaptureService::class.java)
        reactContext.startForegroundService(intent)

        pipeline?.start()
    }

    @ReactMethod
    fun pause() {
        pipeline?.pause()
    }

    @ReactMethod
    fun resume() {
        pipeline?.resume()
    }

    @ReactMethod
    fun stop() {
        pipeline?.stop()

        val intent = Intent(reactContext, AudioCaptureService::class.java)
        reactContext.stopService(intent)

        pipeline = null
        AudioCaptureService.pipeline = null
    }

    @ReactMethod
    fun getState(promise: Promise) {
        val state = pipeline?.getState()?.name ?: PipelineState.IDLE.name
        promise.resolve(state)
    }

    @ReactMethod
    fun enrollSpeaker(name: String) {
        // Placeholder for speaker enrollment
    }

    @ReactMethod
    fun labelSpeaker(speakerId: String, name: String) {
        // Placeholder for speaker labeling
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for RCTDeviceEventEmitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for RCTDeviceEventEmitter
    }

    override fun onStateChange(state: PipelineState) {
        val params = Arguments.createMap().apply {
            putString("type", "onStateChange")
            putString("state", state.name)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
        }
        sendEvent("onStateChange", params)
    }

    override fun onConversationStart(conversationId: String) {
        val params = Arguments.createMap().apply {
            putString("type", "onConversationStart")
            putString("conversationId", conversationId)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
        }
        sendEvent("onConversationStart", params)
    }

    override fun onConversationEnd(
        conversationId: String,
        durationSeconds: Double,
        speakerCount: Int,
        segmentCount: Int
    ) {
        val params = Arguments.createMap().apply {
            putString("type", "onConversationEnd")
            putString("conversationId", conversationId)
            putDouble("durationSeconds", durationSeconds)
            putInt("speakerCount", speakerCount)
            putInt("segmentCount", segmentCount)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
        }
        sendEvent("onConversationEnd", params)
    }

    override fun onSegment(
        conversationId: String,
        segmentIndex: Int,
        text: String,
        speakerId: String,
        speakerName: String,
        startTime: Double,
        endTime: Double,
        confidence: Double,
        isFinal: Boolean
    ) {
        val params = Arguments.createMap().apply {
            putString("type", "onSegment")
            putString("conversationId", conversationId)
            putInt("segmentIndex", segmentIndex)
            putString("text", text)
            putString("speakerId", speakerId)
            putString("speakerName", speakerName)
            putDouble("startTime", startTime)
            putDouble("endTime", endTime)
            putDouble("confidence", confidence)
            putBoolean("isFinal", isFinal)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
        }
        sendEvent("onSegment", params)
    }

    private fun sendEvent(eventName: String, params: com.facebook.react.bridge.WritableMap) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, params)
    }
}
