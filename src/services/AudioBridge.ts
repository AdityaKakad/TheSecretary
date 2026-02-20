import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import type { PipelineEvent } from '../types';

const NATIVE_MODULE_NAME = 'AudioPipelineModule';

let emitter: NativeEventEmitter | null = null;

function getModule() {
  return NativeModules[NATIVE_MODULE_NAME];
}

function getEmitter() {
  if (!emitter) {
    const mod = getModule();
    if (mod) {
      emitter = new NativeEventEmitter(mod);
    }
  }
  return emitter;
}

function isAvailable(): boolean {
  return !!getModule();
}

export const AudioBridge = {
  isAvailable,

  async start(): Promise<void> {
    const mod = getModule();
    if (mod) {
      await mod.start();
    } else {
      console.warn('[AudioBridge] Native module not available, running in mock mode');
    }
  },

  async pause(): Promise<void> {
    const mod = getModule();
    if (mod) await mod.pause();
  },

  async resume(): Promise<void> {
    const mod = getModule();
    if (mod) await mod.resume();
  },

  async stop(): Promise<void> {
    const mod = getModule();
    if (mod) await mod.stop();
  },

  async getState(): Promise<string> {
    const mod = getModule();
    if (mod) return mod.getState();
    return 'IDLE';
  },

  async enrollSpeaker(name: string): Promise<void> {
    const mod = getModule();
    if (mod) await mod.enrollSpeaker(name);
  },

  async labelSpeaker(speakerId: string, name: string): Promise<void> {
    const mod = getModule();
    if (mod) await mod.labelSpeaker(speakerId, name);
  },

  onEvent(callback: (event: PipelineEvent) => void): () => void {
    const em = getEmitter();
    if (!em) return () => {};

    const subscriptions = [
      em.addListener('onStateChange', callback),
      em.addListener('onConversationStart', callback),
      em.addListener('onConversationEnd', callback),
      em.addListener('onSegment', callback),
    ];

    return () => subscriptions.forEach(s => s.remove());
  },
};
