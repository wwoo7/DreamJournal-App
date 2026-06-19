// reanimated v4: a minimal hand-written mock — the shipped mock pulls in the native
// react-native-worklets module which throws in node. Turn worklet hooks into no-ops so
// animated components (PillTabBar, TopicBlobField) render without a UI thread.
jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  return {
    __esModule: true,
    default: {
      View: RN.View,
      Text: RN.Text,
      ScrollView: RN.ScrollView,
      createAnimatedComponent: (c) => c,
    },
    useSharedValue: (init) => ({ value: init }),
    useAnimatedStyle: () => ({}),
    useAnimatedScrollHandler: () => () => {},
    interpolate: () => 0,
    Extrapolation: { CLAMP: 'clamp' },
    withSpring: (v) => v,
    withTiming: (v) => v,
    runOnJS: (fn) => fn,
    runOnUI: (fn) => fn,
  };
});

// gesture-handler: stub the root view + a chainable gesture builder so GestureDetector /
// Gesture.Pan render/serialize in tests without the native module.
jest.mock('react-native-gesture-handler', () => {
  const RN = require('react-native');
  const gesture = () => {
    const g = {};
    for (const m of ['runOnJS', 'enabled', 'onBegin', 'onStart', 'onUpdate', 'onChange', 'onEnd', 'onFinalize']) {
      g[m] = () => g;
    }
    return g;
  };
  return {
    GestureHandlerRootView: RN.View,
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: gesture, Tap: gesture, Pinch: gesture },
  };
});

// expo-glass-effect is a native iOS-26 view; stub GlassView to a host component and
// report glass unavailable so GlassButton renders its translucent fallback in tests.
jest.mock('expo-glass-effect', () => ({
  GlassView: 'GlassView',
  GlassContainer: 'GlassContainer',
  isLiquidGlassAvailable: () => false,
}));

// expo-haptics is a native module; stub it so the haptics helper imports + calls no-op in tests.
jest.mock('expo-haptics', () => ({
  impactAsync: () => Promise.resolve(),
  selectionAsync: () => Promise.resolve(),
  notificationAsync: () => Promise.resolve(),
  ImpactFeedbackStyle: { Soft: 'soft', Light: 'light', Medium: 'medium', Rigid: 'rigid' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// expo-symbols renders a native SF Symbol view; stub it to a host component for serialization tests.
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));

// expo-keep-awake is a native module; stub the hook + imperative API to no-ops for tests.
jest.mock('expo-keep-awake', () => ({
  useKeepAwake: () => {},
  activateKeepAwakeAsync: async () => {},
  deactivateKeepAwake: () => {},
}));

// On-device AI/audio native modules — these only run in a real dev build. Stub them so
// any code that statically imports the real AI/recorder adapters (src/ai/real, src/audio)
// loads in node without the native runtime. isAvailable=false → getAI()/getRecorder()
// resolve to the deterministic mock in tests, exactly as on the simulator.
// `virtual: true` so jest registers these mocks without resolving the real packages —
// several ship a package.json "exports" map with no "." entry (whisper.rn, the executorch
// resource fetcher), which jest's resolver can't follow. (Must be an inline literal:
// jest hoists jest.mock() above any const, so a shared variable would be undefined.)
jest.mock('react-native-executorch', () => ({
  isAvailable: false,
  initExecutorch: () => {},
  cleanupExecutorch: () => {},
  LLMModule: { fromModelName: async () => ({ generate: async () => '', delete: () => {}, setTokenCallback: () => {} }) },
  TextEmbeddingsModule: { fromModelName: async () => ({ forward: async () => new Float32Array(), delete: () => {} }) },
  models: {
    text_embedding: {
      all_minilm_l6_v2: () => ({ modelName: 'all-MiniLM-L6-v2', modelSource: '', tokenizerSource: '' }),
      paraphrase_multilingual_minilm_l12_v2: () => ({ modelName: 'paraphrase', modelSource: '', tokenizerSource: '' }),
    },
  },
  LFM2_5_1_2B_INSTRUCT: { modelName: 'LFM2_5_1_2B_INSTRUCT' },
  QWEN3_4B: { modelName: 'QWEN3_4B' },
  ALL_MINILM_L6_V2: { modelName: 'all-MiniLM-L6-v2' },
  PARAPHRASE_MULTILINGUAL_MINILM_L12_V2_QUANTIZED: { modelName: 'paraphrase' },
}), { virtual: true });
jest.mock('react-native-executorch-expo-resource-fetcher', () => ({ ExpoResourceFetcher: {} }), { virtual: true });
jest.mock('@react-native-ai/apple', () => {
  const sub = { remove: () => {} };
  return {
    __esModule: true,
    // isAvailable=false → aiBackend() never resolves to 'apple' in tests (uses the mock).
    AppleFoundationModels: {
      isAvailable: () => false,
      generateText: async () => [{ type: 'text', text: '' }],
      generateStream: () => 'stream-0',
      cancelStream: () => {},
      onStreamUpdate: () => sub,
      onStreamComplete: () => sub,
      onStreamError: () => sub,
    },
    AppleEmbeddings: {
      getInfo: async () => ({ hasAvailableAssets: false, dimension: 512, languages: ['en'], maximumSequenceLength: 512, modelIdentifier: 'mock', revision: 1, scripts: ['Latn'] }),
      prepare: async () => {},
      generateEmbeddings: async () => [[]],
    },
    AppleTranscription: {
      isAvailable: () => false,
      prepare: async () => {},
      transcribe: async () => ({ segments: [], duration: 0 }),
    },
    apple: {},
    createAppleProvider: () => ({}),
  };
}, { virtual: true });
jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    addListener: () => ({ remove: () => {} }),
    start: () => {},
    stop: () => {},
    abort: () => {},
    requestPermissionsAsync: async () => ({ granted: false }),
    requestSpeechRecognizerPermissionsAsync: async () => ({ granted: false }),
    getSpeechRecognizerPermissionsAsync: async () => ({ granted: false }),
    getSupportedLocales: async () => ({ locales: [], installedLocales: [] }),
    getStateAsync: async () => 'inactive',
  },
}));
jest.mock('whisper.rn', () => ({
  initWhisper: async () => ({
    transcribe: () => ({ stop: () => {}, promise: Promise.resolve({ result: '', language: 'en', segments: [], isAborted: false }) }),
    release: async () => {},
  }),
  releaseAllWhisper: async () => {},
}), { virtual: true });
jest.mock('@react-native-rag/executorch', () => ({
  ExecuTorchEmbeddings: class {
    async load() { return this; }
    async embed() { return []; }
    async unload() {}
  },
}), { virtual: true });
jest.mock('@react-native-rag/op-sqlite', () => ({
  OPSQLiteVectorStore: class {
    async load() { return this; }
    async add() { return 'id'; }
    async update() {}
    async delete() {}
    async query() { return []; }
    async deleteVectorStore() {}
    async unload() {}
  },
}), { virtual: true });
jest.mock('expo-audio', () => {
  class AudioRecorder {
    uri = null;
    async prepareToRecordAsync() {}
    record() {}
    async stop() {}
    getStatus() { return { isRecording: false, durationMillis: 0, metering: -20, url: null }; }
  }
  return {
    __esModule: true,
    default: { AudioRecorder }, // the native AudioModule; recorder constructor lives here
    AudioModule: { AudioRecorder },
    AudioQuality: { HIGH: 'high', MAX: 'max' },
    IOSOutputFormat: { LINEARPCM: 'lpcm', MPEG4AAC: 'aac ' },
    setAudioModeAsync: async () => {},
    requestRecordingPermissionsAsync: async () => ({ granted: true }),
    getRecordingPermissionsAsync: async () => ({ granted: true }),
    RecordingPresets: { HIGH_QUALITY: {}, LOW_QUALITY: {} },
  };
}, { virtual: true });
jest.mock('expo-file-system', () => ({
  File: class {
    exists = false;
    constructor() {}
    delete() {}
  },
}), { virtual: true });
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///documents/',
  getInfoAsync: async () => ({ exists: false }),
  makeDirectoryAsync: async () => {},
  createDownloadResumable: () => ({ downloadAsync: async () => ({ uri: 'file:///documents/model.bin' }) }),
}), { virtual: true });

// expo-linear-gradient is a native view; stub to a host component for snapshots.
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));

// safe-area-context needs a provider/native insets; stub to host components (string
// tags render children in the test renderer) + zero insets. Host strings avoid the
// nativewind babel transform that jest.mock factories disallow.
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: 'SafeAreaProvider',
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
}));

// react-native-mmkv v4 is a Nitro native module; back createMMKV with an in-memory map for Node tests.
jest.mock('react-native-mmkv', () => {
  const store = new Map();
  return {
    createMMKV: () => ({
      getString: (k) => (store.has(k) ? store.get(k) : undefined),
      set: (k, v) => store.set(k, v),
      remove: (k) => store.delete(k),
      clearAll: () => store.clear(),
    }),
  };
});
