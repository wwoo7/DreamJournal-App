import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { DEMO_INSIGHT, DEMO_MEMORIES } from '@/ai/mock/demoData';
import tokens from '@/design/tokens';
import { chatGreeting } from '@/engines';
import { ChatView, type ChatMessageVM } from '@/screens/ChatView';
import { ChatsView } from '@/screens/ChatsView';
import { ReportsView } from '@/screens/ReportsView';

const palette = tokens.themes.vibrant;

describe('ChatView greeting empty state', () => {
  it('shows the memory-seeded greeting headings when there are no messages', async () => {
    const greeting = chatGreeting({
      name: 'Jessica',
      memory: { label: DEMO_MEMORIES[0].label, summary: DEMO_MEMORIES[0].summary ?? '' },
    });
    const view = await render(
      <ChatView
        messages={[]}
        streamingText={null}
        input=""
        recording={false}
        transcribing={false}
        amplitudes={[]}
        palette={palette}
        greeting={{ title: greeting, subtitle: 'Chat with your private\nDream Journal AI.' }}
        onChangeInput={() => {}}
        onSend={() => {}}
        onMic={() => {}}
        onOpenDream={() => {}}
        onOpenReports={() => {}}
        onOpenHistory={() => {}}
        onNewChat={() => {}}
      />,
    );
    expect(view.getByTestId('chat-greeting')).toBeTruthy();
    expect(view.getByText('Hi Jessica, did you get that promotion?')).toBeTruthy();
    expect(view.getByTestId('chat-input')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});

describe('ChatView', () => {
  const messages: ChatMessageVM[] = [
    {
      id: 'cm-1',
      role: 'assistant',
      text: 'Hi Jessica, did you get that promotion?',
      cited: [{ id: 'd-promo', title: 'Sudden promotion at my job' }],
    },
    { id: 'cm-2', role: 'user', text: 'Why do I keep dreaming about work?', cited: [] },
    {
      id: 'cm-3',
      role: 'assistant',
      text: 'That is a meaningful thing to reflect on.',
      cited: [{ id: 'd-flight', title: 'Missing my flight' }],
    },
  ];

  it('renders the thread with user/assistant bubbles and cited dream chips', async () => {
    const view = await render(
      <ChatView
        messages={messages}
        streamingText={null}
        input=""
        recording={false}
        transcribing={false}
        amplitudes={[]}
        palette={palette}
        onChangeInput={() => {}}
        onSend={() => {}}
        onMic={() => {}}
        onBack={() => {}}
        onOpenDream={() => {}}
      />,
    );
    expect(view.getByTestId('chat-screen')).toBeTruthy();
    expect(view.getByText('Why do I keep dreaming about work?')).toBeTruthy();
    expect(view.getByTestId('cite-d-flight')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});

describe('ReportsView', () => {
  it('renders a report card from a cached insight', async () => {
    const view = await render(
      <ReportsView
        reports={[
          {
            id: DEMO_INSIGHT.id,
            title: 'Recent topics',
            period: 'Apr 27 – May 27 · last 30 days',
            body: DEMO_INSIGHT.body ?? '',
            themes: DEMO_INSIGHT.themesJson ?? [],
            suggestion: DEMO_INSIGHT.suggestion ?? '',
          },
        ]}
        onBack={() => {}}
      />,
    );
    expect(view.getByText('Recent topics')).toBeTruthy();
    expect(view.getByTestId(`report-${DEMO_INSIGHT.id}`)).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });

  it('shows an empty state with no reports', async () => {
    const view = await render(<ReportsView reports={[]} onBack={() => {}} />);
    expect(view.getByTestId('reports-empty')).toBeTruthy();
  });
});

describe('ChatsView', () => {
  it('lists past sessions', async () => {
    const view = await render(
      <ChatsView
        sessions={[{ id: 'c-1', title: 'Dream analysis', date: '05/27/2026 - Wednesday' }]}
        onOpen={() => {}}
        onNew={() => {}}
        onBack={() => {}}
      />,
    );
    expect(view.getByTestId('screen-title')).toBeTruthy();
    expect(view.getByTestId('chat-row-c-1')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });

  it('shows an empty state with no sessions', async () => {
    const view = await render(
      <ChatsView sessions={[]} onOpen={() => {}} onNew={() => {}} onBack={() => {}} />,
    );
    expect(view.getByTestId('chats-empty')).toBeTruthy();
  });
});
