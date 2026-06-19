// whisper.rn 0.6.0's package.json "exports" map has no "." entry, so TS's bundler
// resolution can't resolve the bare specifier (Metro resolves it fine at runtime via
// the "main" field; tsconfig `paths` can't be used because Expo's Metro reads them and
// would break runtime resolution). Declare the small surface we use here — types are
// erased at runtime, so the real native module backs the calls on device.
declare module 'whisper.rn' {
  export interface TranscribeResult {
    result: string;
    language: string;
    segments: { text: string; t0: number; t1: number }[];
    isAborted: boolean;
  }
  export interface WhisperContext {
    transcribe(
      audioPath: string,
      options?: {
        language?: string;
        translate?: boolean;
        maxThreads?: number;
        onProgress?: (progress: number) => void;
      },
    ): { stop: () => void; promise: Promise<TranscribeResult> };
    release(): Promise<void>;
  }
  export function initWhisper(options: {
    filePath: string;
    useGpu?: boolean;
    useCoreMLIos?: boolean;
    useFlashAttn?: boolean;
  }): Promise<WhisperContext>;
  export function releaseAllWhisper(): Promise<void>;
}
