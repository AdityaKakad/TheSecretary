import { AudioBridge } from './AudioBridge';
import { db } from './DatabaseService';
import { extractor } from './ActionItemExtractor';
import { useRecordingStore } from '../store/recordingStore';
import { useConversationStore } from '../store/conversationStore';
import { ulid } from '../utils/ulid';
import type { PipelineEvent, Conversation, Segment } from '../types';

class ConversationManager {
  private unsubscribe: (() => void) | null = null;
  private simulationTimer: ReturnType<typeof setTimeout> | null = null;

  async initialize(): Promise<void> {
    await db.initialize();

    if (AudioBridge.isAvailable()) {
      this.unsubscribe = AudioBridge.onEvent((event: PipelineEvent) => {
        switch (event.type) {
          case 'STATE_CHANGE':
            this.handleStateChange(event);
            break;
          case 'CONVERSATION_START':
            this.handleConversationStart(event);
            break;
          case 'SEGMENT':
            this.handleSegment(event);
            break;
          case 'CONVERSATION_END':
            this.handleConversationEnd(event);
            break;
        }
      });
    }
  }

  private handleStateChange(event: PipelineEvent & { type: 'STATE_CHANGE' }): void {
    useRecordingStore.getState().setRecordingState(event.state);
  }

  private async handleConversationStart(event: PipelineEvent & { type: 'CONVERSATION_START' }): Promise<void> {
    const now = Date.now();
    const conversation: Conversation = {
      id: event.conversationId,
      startTime: event.timestamp,
      endTime: null,
      durationSeconds: 0,
      speakerCount: 0,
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
    useRecordingStore.getState().startConversation(event.conversationId);
  }

  private async handleSegment(event: PipelineEvent & { type: 'SEGMENT' }): Promise<void> {
    const segment: Segment = {
      id: ulid(),
      conversationId: event.conversationId,
      segmentIndex: event.segmentIndex,
      speakerId: event.speakerId,
      speakerName: event.speakerName,
      personId: null,
      text: event.text,
      startTime: event.startTime,
      endTime: event.endTime,
      confidence: event.confidence,
      isFinal: event.isFinal,
    };

    await db.insertSegment(segment);
    useConversationStore.getState().addSegment(event.conversationId, segment);
  }

  private async handleConversationEnd(event: PipelineEvent & { type: 'CONVERSATION_END' }): Promise<void> {
    await db.updateConversation(event.conversationId, {
      endTime: event.timestamp,
      durationSeconds: event.durationSeconds,
      speakerCount: event.speakerCount,
      segmentCount: event.segmentCount,
      status: 'ended',
    });

    const segments = await db.getSegmentsForConversation(event.conversationId);
    const result = extractor.extract(event.conversationId, segments);

    for (const item of result.actionItems) {
      await db.insertActionItem(item);
      useConversationStore.getState().addActionItem(item);
    }

    if (result.topics.length > 0) {
      await db.updateConversation(event.conversationId, { topics: result.topics });
    }

    useConversationStore.getState().updateConversation(event.conversationId, {
      endTime: event.timestamp,
      durationSeconds: event.durationSeconds,
      speakerCount: event.speakerCount,
      segmentCount: event.segmentCount,
      status: 'ended',
      topics: result.topics,
    });

    await this.updatePeopleCatalogue(segments);

    useRecordingStore.getState().endConversation();
  }

  private async updatePeopleCatalogue(segments: Segment[]): Promise<void> {
    const speakerMap = new Map<string, { name: string | null; count: number }>();
    for (const seg of segments) {
      const key = seg.speakerId;
      const entry = speakerMap.get(key);
      if (entry) {
        entry.count++;
      } else {
        speakerMap.set(key, { name: seg.speakerName, count: 1 });
      }
    }

    const now = Date.now();
    for (const [speakerId, info] of speakerMap) {
      if (speakerId === 'spk_0') continue;
      const existing = await db.getPerson(speakerId);
      if (existing) {
        await db.updatePerson(speakerId, {
          lastSeenAt: now,
          interactionCount: existing.interactionCount + 1,
        });
        useConversationStore.getState().updatePerson(speakerId, {
          lastSeenAt: now,
          interactionCount: existing.interactionCount + 1,
        });
      } else {
        const person = {
          id: speakerId,
          name: info.name,
          aliases: [],
          inferredRole: null,
          relationship: null,
          interactionCount: 1,
          firstSeenAt: now,
          lastSeenAt: now,
          notes: null,
          status: 'active' as const,
          createdAt: now,
          updatedAt: now,
        };
        await db.insertPerson(person);
        useConversationStore.getState().addPerson(person);
      }
    }
  }

  async startRecording(): Promise<void> {
    if (AudioBridge.isAvailable()) {
      await AudioBridge.start();
    } else {
      this.simulateConversationStart();
    }
  }

  async pauseRecording(): Promise<void> {
    if (AudioBridge.isAvailable()) {
      await AudioBridge.pause();
    } else {
      useRecordingStore.getState().pause();
    }
  }

  async resumeRecording(): Promise<void> {
    if (AudioBridge.isAvailable()) {
      await AudioBridge.resume();
    } else {
      useRecordingStore.getState().resume();
    }
  }

  async stopRecording(): Promise<void> {
    if (this.simulationTimer) {
      clearTimeout(this.simulationTimer);
      this.simulationTimer = null;
    }

    if (AudioBridge.isAvailable()) {
      await AudioBridge.stop();
    } else {
      const convId = useRecordingStore.getState().activeConversationId;
      if (convId) {
        await this.handleConversationEnd({
          type: 'CONVERSATION_END',
          conversationId: convId,
          durationSeconds: 0,
          speakerCount: 1,
          segmentCount: 0,
          timestamp: Date.now(),
        });
      }
    }
  }

  private simulateConversationStart(): void {
    const convId = ulid();
    this.handleConversationStart({
      type: 'CONVERSATION_START',
      conversationId: convId,
      timestamp: Date.now(),
    });

    useRecordingStore.getState().setRecordingState('RECORDING');

    this.simulationTimer = setTimeout(() => {
      this.handleSegment({
        type: 'SEGMENT',
        conversationId: convId,
        segmentIndex: 0,
        text: 'This is a simulated segment for development testing.',
        speakerId: 'spk_0',
        speakerName: 'You',
        startTime: Date.now() - 5000,
        endTime: Date.now(),
        confidence: 0.95,
        isFinal: true,
        timestamp: Date.now(),
      });
    }, 2000);
  }

  dispose(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.simulationTimer) {
      clearTimeout(this.simulationTimer);
      this.simulationTimer = null;
    }
  }
}

export const conversationManager = new ConversationManager();
