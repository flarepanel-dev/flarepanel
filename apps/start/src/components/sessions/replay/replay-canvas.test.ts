import { describe, expect, it } from 'vitest';
import { toPlayerEvent } from './replay-canvas';
import type { ReplayRecordEvent } from './replay-utils';

const CANVAS_ID = 7;

interface Node {
  type: number;
  id: number;
  tagName?: string;
  attributes?: Record<string, unknown>;
  childNodes?: Node[];
  textContent?: string;
}

function canvas(
  attributes: Record<string, unknown> = {},
  childNodes: Node[] = []
): Node {
  return { type: 2, id: CANVAS_ID, tagName: 'canvas', attributes, childNodes };
}

function pageWith(node: Node): ReplayRecordEvent {
  const body = { type: 2, id: 2, tagName: 'body', childNodes: [node] };
  return {
    type: 2,
    timestamp: 1,
    data: { node: { type: 0, id: 1, childNodes: [body] } },
  };
}

function canvasIn(event: ReplayRecordEvent): Node | undefined {
  const { node } = event.data as { node: Node };
  return node.childNodes?.[0]?.childNodes?.[0];
}

function pictureIn(event: ReplayRecordEvent): Node | undefined {
  return canvasIn(event)?.childNodes?.[0];
}

function mutation(data: Record<string, unknown>): ReplayRecordEvent {
  return { type: 3, timestamp: 2, data: { source: 0, ...data } };
}

function recordedPicture(type: string, base64: unknown): ReplayRecordEvent {
  const blob = {
    rr_type: 'Blob',
    type,
    data: [{ rr_type: 'ArrayBuffer', base64 }],
  };
  return {
    type: 3,
    timestamp: 3,
    data: {
      source: 9,
      id: CANVAS_ID,
      type: 0,
      commands: [
        { property: 'clearRect', args: [0, 0, 300, 150] },
        {
          property: 'drawImage',
          args: [{ rr_type: 'ImageBitmap', args: [blob] }, 0, 0],
        },
      ],
    },
  };
}

describe('a recorded page', () => {
  it('shows an image in each canvas instead of its fallback content', () => {
    const fallback = { type: 3, id: 8, textContent: 'No canvas support' };
    const page = toPlayerEvent(pageWith(canvas({}, [fallback])));

    expect(canvasIn(page)?.childNodes).toHaveLength(1);
    expect(pictureIn(page)?.tagName).toBe('img');
  });

  it('starts with what the canvas showed when the page was recorded', () => {
    const src = 'data:image/webp;base64,AAAA';
    const page = toPlayerEvent(pageWith(canvas({ rr_dataURL: src })));

    expect(pictureIn(page)?.attributes?.src).toBe(src);
  });

  it('starts with an empty box of the canvas size without a picture', () => {
    const attributes = { width: '640', height: '"><script>' };
    const page = toPlayerEvent(pageWith(canvas(attributes)));
    const src = decodeURIComponent(String(pictureIn(page)?.attributes?.src));

    expect(src).toContain('width="640" height="150"');
    expect(src).not.toContain('script');
  });

  it('leaves the recording itself unchanged', () => {
    const page = pageWith(canvas());
    const before = structuredClone(page);
    toPlayerEvent(page);

    expect(page).toEqual(before);
  });
});

describe('a canvas added later', () => {
  it('gets its image as an addition, and loses its fallback content', () => {
    const fallback = { type: 3, id: 8, textContent: 'No canvas support' };
    const added = { parentId: 2, nextId: null, node: canvas() };
    const event = toPlayerEvent(
      mutation({
        adds: [added, { parentId: CANVAS_ID, nextId: null, node: fallback }],
      })
    );
    const { adds } = event.data as { adds: { parentId: number; node: Node }[] };

    expect(adds).toHaveLength(2);
    expect(adds[0]).toEqual(added);
    expect(adds[1]?.parentId).toBe(CANVAS_ID);
    expect(adds[1]?.node.tagName).toBe('img');
  });
});

describe('a recorded picture', () => {
  it('becomes the source of the image in its canvas', () => {
    const page = toPlayerEvent(pageWith(canvas()));
    const event = toPlayerEvent(recordedPicture('image/webp', 'AAAA'));

    expect(event).toEqual({
      type: 3,
      timestamp: 3,
      data: {
        source: 0,
        texts: [],
        removes: [],
        adds: [],
        attributes: [
          {
            id: pictureIn(page)?.id,
            attributes: { src: 'data:image/webp;base64,AAAA' },
          },
        ],
      },
    });
  });

  it.each([
    ['another type', recordedPicture('text/html', 'AAAA')],
    ['no bytes', recordedPicture('image/webp', null)],
    [
      'a drawing command',
      {
        type: 3,
        timestamp: 3,
        data: { source: 9, id: CANVAS_ID, property: 'fillRect', args: [0] },
      },
    ],
  ])('changes nothing with %s', (_name, recorded) => {
    const { data } = toPlayerEvent(recorded);

    expect(data).toMatchObject({ source: 0, attributes: [] });
  });
});

it('passes every other event through', () => {
  const events: ReplayRecordEvent[] = [
    { type: 4, timestamp: 0, data: { width: 800, height: 600 } },
    { type: 3, timestamp: 1, data: { source: 1, positions: [] } },
    { type: 3, timestamp: 2, data: null },
  ];

  expect(events.map(toPlayerEvent)).toEqual(events);
});
