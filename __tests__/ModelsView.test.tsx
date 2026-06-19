import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import tokens from '@/design/tokens';
import { ModelsView, type ModelGroup } from '@/screens/ModelsView';

const palette = tokens.themes.vibrant;
const noop = () => {};

const groups: ModelGroup[] = [
  {
    role: 'Speech-to-text',
    models: [
      { id: 'ggml-small-q5_1', title: 'Whisper small', meta: '163 MB · Speech-to-text', status: 'active', hasCard: true },
      { id: 'ggml-large-v3-turbo-q5_0', title: 'Whisper large-v3-turbo', meta: '574 MB · Speech-to-text', status: 'downloaded', hasCard: true },
    ],
  },
  {
    role: 'Analysis (LLM)',
    models: [
      { id: 'LFM2_5_1_2B_INSTRUCT_QUANTIZED', title: 'LFM2.5 1.2B (quantized)', meta: '700 MB · Analysis', status: 'active', hasCard: true },
      { id: 'QWEN3_4B', title: 'Qwen3 4B', meta: '2.50 GB · Analysis', status: 'available', hasCard: true },
    ],
  },
];

describe('ModelsView', () => {
  it('renders models grouped by role with status + actions', async () => {
    const view = await render(
      <ModelsView
        backendLabel="On-device (Whisper + executorch)"
        storageUsed="863 MB"
        groups={groups}
        busy={false}
        palette={palette}
        onDownload={noop}
        onActivate={noop}
        onDelete={noop}
        onOpenCard={noop}
      />,
    );
    expect(view.getByTestId('models-screen')).toBeTruthy();
    expect(view.getByText('Whisper small')).toBeTruthy();
    expect(view.getByTestId('del-ggml-small-q5_1')).toBeTruthy(); // active → deletable
    expect(view.queryByTestId('activate-ggml-small-q5_1')).toBeNull(); // active → no Activate
    expect(view.getByTestId('activate-ggml-large-v3-turbo-q5_0')).toBeTruthy(); // downloaded, not active → Activate
    expect(view.getByTestId('dl-QWEN3_4B')).toBeTruthy(); // not downloaded → download action
    expect(view.getByText('Storage used: 863 MB')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });

  it('shows a download progress bar while busy', async () => {
    const downloading: ModelGroup[] = [
      {
        role: 'Analysis (LLM)',
        models: [
          { id: 'LFM2_5_1_2B_INSTRUCT_QUANTIZED', title: 'LFM2.5 1.2B (quantized)', meta: '700 MB · Analysis', status: 'available', pct: 42, hasCard: true },
        ],
      },
    ];
    const view = await render(
      <ModelsView
        backendLabel="On-device (Whisper + executorch)"
        storageUsed="0 MB"
        groups={downloading}
        busy
        palette={palette}
        onDownload={noop}
        onActivate={noop}
        onDelete={noop}
        onOpenCard={noop}
      />,
    );
    expect(view.getByText('42%')).toBeTruthy();
  });
});
