import { picovoice } from './PicovoiceService';
import { AudioBridge } from './AudioBridge';
import { db } from './DatabaseService';
import { extractor } from './ActionItemExtractor';
import { useRecordingStore } from '../store/recordingStore';
import { useConversationStore } from '../store/conversationStore';
import { ulid } from '../utils/ulid';
import type { RecordingState, Segment, Conversation } from '../types';

const SILENCE_TIMEOUT = 30_000;
const SPEECH_THRESHOLD = 3_000;

class EnhancedAudioPipeline {
  private state: RecordingState = 'IDLE';
  private activeConversationId: string | null = null;
  private segmentBuffer = '';
  private segmentIndex = 0;
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSpeechTime = 0;
  private speechStartTime = 0;
  private conversationStartTime = 0;
  private segmentStartTime = 0;
  private usingPicovoice = false;

  async start(): Promise<void> {
    const available = await picovoice.initialize();

    if (available) {
      this.usingPicovoice = true;
      await picovoice.startListening(
        (text, isFinal) => this.handleTranscript(text, isFinal),
        (isVoice) => this.handleVoiceDetected(isVoice),
      );
      this.setState('IDLE');
    } else {
      this.usingPicovoice = false;
      await AudioBridge.start();
    }
  }

  async pause(): Promise<void> {
    if (this.usingPicovoice) {
      await picovoice.stopListening();
    } else {
      await AudioBridge.pause();
    }
    this.clearSilenceTimer();
    this.setState('PAUSED');
  }

  async resume(): Promise<void> {
    if (this.usingPicovoice) {
      await picovoice.startListening(
        (text, isFinal) => this.handleTranscript(text, isFinal),
        (isVoice) => this.handleVoiceDetected(isVoice),
      );
      this.setState('IDLE');
    } else {
      await AudioBridge.resume();
    }
  }

  async stop(): Promise<void> {
    this.clearSilenceTimer();

    if (this.activeConversationId) {
      await this.endConversation();
    }

    if (this.usingPicovoice) {
      await picovoice.stopListening();
      await picovoice.dispose();
    } else {
      await AudioBridge.stop();
    }

    this.setState('IDLE');
  }

  private handleVoiceDetected(isVoice: boolean): void {
    const now = Date.now();

    if (isVoice) {
      this.lastSpeechTime = now;
      this.clearSilenceTimer();

      if (this.state === 'IDLE') {
        this.speechStartTime = now;
        this.setState('BUFFERING');
      } else if (this.state === 'BUFFERING') {
        if (now - this.speechStartTime >= SPEECH_THRESHOLD) {
          this.startConversation();
        }
      }
    } else {
      if (this.state === 'BUFFERING') {
        if (now - this.lastSpeechTime > 2_000) {
          this.setState('IDLE');
        }
      }

      if (this.state === 'RECORDING' && !this.silenceTimer) {
        this.silenceTimer = setTimeout(() => {
          this.endConversation();
        }, SILENCE_TIMEOUT);
      }
    }
  }

  private handleTranscript(text: string, isFinal: boolean): void {
    if (this.state !== 'RECORDING' || text.length === 0) return;

    if (!this.segmentBuffer) {
      this.segmentStartTime = Date.now();
    }

    this.segmentBuffer += text;

    if (isFinal && this.segmentBuffer.trim().length > 0) {
      const now = Date.now();
      const segment: Segment = {
        id: ulid(),
        conversationId: this.activeConversationId!,
        segmentIndex: this.segmentIndex,
        speakerId: 'spk_0',
        speakerName: null,
        personId: null,
        text: this.segmentBuffer.trim(),
        startTime: this.segmentStartTime,
        endTime: now,
        confidence: 0.9,
        isFinal: true,
      };

      db.insertSegment(segment);
      useConversationStore.getState().addSegment(
        this.activeConversationId!,
        segment,
      );

      this.segmentBuffer = '';
      this.segmentIndex++;
    }
  }

  private async startConversation(): Promise<void> {
    const now = Date.now();
    this.activeConversationId = ulid();
    this.conversationStartTime = now;
    this.segmentBuffer = '';
    this.segmentIndex = 0;

    const conversation: Conversation = {
      id: this.activeConversationId,
      startTime: now,
      endTime: null,
      durationSeconds: 0,
      speakerCount: 1,
      segmentCount: 0,
      status: 'active',
      topics: [],
      summary: null,
      cloudEnriched: false,
      locationLabel: null,
      createdAt: now,
      updatedAt: now,
    };

    await db.insertConversation(conversation);
    useConversationStore.getState().addConversation(conversation);
    useRecordingStore.getState().startConversation(this.activeConversationId);
    this.setState('RECORDING');
  }

  private async endConversation(): Promise<void> {
    if (!this.activeConversationId) return;

    const now = Date.now();
    const durationSeconds = Math.round(
      (now - this.conversationStartTime) / 1000,
    );
    const conversationId = this.activeConversationId;

    this.clearSilenceTimer();

    await db.updateConversation(conversationId, {
      endTime: now,
      durationSeconds,
      segmentCount: this.segmentIndex,
      status: 'ended',
    });

    const segments = await db.getSegmentsForConversation(conversationId);
    const result = extractor.extract(conversationId, segments);

    for (const item of result.actionItems) {
      await db.insertActionItem(item);
      useConversationStore.getState().addActionItem(item);
    }

    if (result.topics.length > 0) {
      await db.updateConversation(conversationId, { topics: result.topics });
    }

    useConversationStore.getState().updateConversation(conversationId, {
      endTime: now,
      durationSeconds,
      segmentCount: this.segmentIndex,
      status: 'ended',
      topics: result.topics,
    });

    useRecordingStore.getState().endConversation();
    this.activeConversationId = null;
    this.segmentBuffer = '';
    this.segmentIndex = 0;
    this.setState('IDLE');
  }

  private setState(newState: RecordingState): void {
    this.state = newState;
    useRecordingStore.getState().setRecordingState(newState);
  }

  private clearSilenceTimer(): void {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  getState(): RecordingState {
    return this.state;
  }
}

export const enhancedPipeline = new EnhancedAudioPipeline();
