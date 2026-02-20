import { Cheetah, CheetahTranscript } from '@picovoice/cheetah-react-native';
import { VoiceProcessor } from '@picovoice/react-native-voice-processor';

const ACCESS_KEY = 'UiRY1HHp0IIdYwRyXOSvvfisvnYE/KsqhX0vGp3ELeBQyLndwlXrnQ==';

const ENERGY_THRESHOLD = 300;

class PicovoiceService {
  private cheetah: Cheetah | null = null;
  private voiceProcessor: VoiceProcessor;
  private isInitialized = false;
  private onTranscript: ((text: string, isFinal: boolean) => void) | null =
    null;
  private onVoiceDetected: ((isVoice: boolean) => void) | null = null;
  private frameListener: ((frame: number[]) => void) | null = null;

  constructor() {
    this.voiceProcessor = VoiceProcessor.instance;
  }

  async initialize(): Promise<boolean> {
    try {
      this.cheetah = await Cheetah.create(
        ACCESS_KEY,
        'cheetah_params.pv',
        {
          enableAutomaticPunctuation: true,
          endpointDurationSec: 1.0,
        },
      );
      this.isInitialized = true;
      return true;
    } catch {
      this.isInitialized = false;
      return false;
    }
  }

  async startListening(
    onTranscript: (text: string, isFinal: boolean) => void,
    onVoiceDetected: (isVoice: boolean) => void,
  ): Promise<void> {
    if (!this.cheetah || !this.isInitialized) return;

    this.onTranscript = onTranscript;
    this.onVoiceDetected = onVoiceDetected;

    this.frameListener = async (frame: number[]) => {
      if (!this.cheetah) return;

      try {
        const result: CheetahTranscript = await this.cheetah.process(frame);

        if (result.transcript.length > 0) {
          this.onTranscript?.(result.transcript, false);
        }

        if (result.isEndpoint) {
          const flushed: CheetahTranscript = await this.cheetah.flush();
          if (flushed.transcript.length > 0) {
            this.onTranscript?.(flushed.transcript, true);
          } else {
            this.onTranscript?.('', true);
          }
        }

        let sumSquares = 0;
        for (let i = 0; i < frame.length; i++) {
          sumSquares += frame[i] * frame[i];
        }
        const rms = Math.sqrt(sumSquares / frame.length);
        this.onVoiceDetected?.(rms > ENERGY_THRESHOLD);
      } catch {
        // Silently handle frame processing errors to avoid crashing the audio pipeline
      }
    };

    this.voiceProcessor.addFrameListener(this.frameListener);

    try {
      await this.voiceProcessor.start(
        this.cheetah.frameLength,
        this.cheetah.sampleRate,
      );
    } catch {
      this.voiceProcessor.removeFrameListener(this.frameListener);
      this.frameListener = null;
    }
  }

  async stopListening(): Promise<void> {
    try {
      await this.voiceProcessor.stop();
    } catch {
      // Ignore stop errors
    }

    if (this.frameListener) {
      this.voiceProcessor.removeFrameListener(this.frameListener);
      this.frameListener = null;
    }

    if (this.cheetah) {
      try {
        const flushed = await this.cheetah.flush();
        if (flushed.transcript.length > 0) {
          this.onTranscript?.(flushed.transcript, true);
        }
      } catch {
        // Ignore flush errors during stop
      }
    }

    this.onTranscript = null;
    this.onVoiceDetected = null;
  }

  async dispose(): Promise<void> {
    await this.stopListening();

    if (this.cheetah) {
      try {
        await this.cheetah.delete();
      } catch {
        // Ignore deletion errors
      }
      this.cheetah = null;
    }

    this.isInitialized = false;
  }

  isAvailable(): boolean {
    return this.isInitialized;
  }
}

export const picovoice = new PicovoiceService();
