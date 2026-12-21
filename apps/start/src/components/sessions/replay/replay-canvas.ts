// The SDK's `recordCanvas` stores pictures of a canvas. rrweb can only draw
// them with `UNSAFE_replayCanvas`, which allows scripts in the replay's iframe
// on the dashboard's origin, and a recording is untrusted: anyone who knows a
// project's client id can send one. Without scripts a browser shows a canvas's
// child elements in its place, so each canvas gets an `<img>` inside it and a
// recorded picture becomes a change of that image's `src`.

import type { ReplayRecordEvent } from './replay-utils';

// rrweb's numeric enums (EventType, IncrementalSource, NodeType).
const EVENT_FULL_SNAPSHOT = 2;
const EVENT_INCREMENTAL = 3;
const SOURCE_MUTATION = 0;
const SOURCE_CANVAS_MUTATION = 9;
const NODE_ELEMENT = 2;

const IMAGE_TYPE = /^image\/(webp|png|jpeg)$/;
const IMAGE_DATA_URL = /^data:image\/(webp|png|jpeg);base64,/;

// The size a browser gives a canvas without `width` and `height`.
const DEFAULT_CANVAS_WIDTH = 300;
const DEFAULT_CANVAS_HEIGHT = 150;

// `all: unset` keeps the page's own `img` rules away from the picture.
const PICTURE_STYLE =
  'all:unset;display:block;width:100%;height:100%;object-fit:inherit;border-radius:inherit';

/**
 * Without scripts a canvas is laid out like a `<span>`. This gives it back the
 * box a canvas has, at no specificity so that the page's own rules win.
 */
export const CANVAS_STYLE_RULE =
  ':where(canvas) { display: inline-block; width: max-content; }';

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCanvas(node: unknown): node is Json & { id: number } {
  return (
    isRecord(node) &&
    node.type === NODE_ELEMENT &&
    node.tagName === 'canvas' &&
    typeof node.id === 'number'
  );
}

/** The recorder counts its ids up from 1; these cannot meet one. */
function pictureId(canvasId: number): number {
  return Number.MAX_SAFE_INTEGER - canvasId;
}

function toLength(value: unknown, fallback: number): number {
  const length = Number.parseInt(String(value), 10);
  return length >= 0 ? length : fallback;
}

/** What the canvas showed when the page was recorded, else an empty box. */
function getFirstPicture(attributes: Json): string {
  const recorded = attributes.rr_dataURL;
  if (typeof recorded === 'string' && IMAGE_DATA_URL.test(recorded)) {
    return recorded;
  }
  const width = toLength(attributes.width, DEFAULT_CANVAS_WIDTH);
  const height = toLength(attributes.height, DEFAULT_CANVAS_HEIGHT);
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`
  )}`;
}

function createPictureNode(canvas: Json & { id: number }): Json {
  const attributes = isRecord(canvas.attributes) ? canvas.attributes : {};
  return {
    type: NODE_ELEMENT,
    tagName: 'img',
    attributes: {
      alt: '',
      // Swapped in one paint, so the canvas does not blink between pictures.
      decoding: 'sync',
      src: getFirstPicture(attributes),
      style: PICTURE_STYLE,
    },
    childNodes: [],
    id: pictureId(canvas.id),
    rootId: canvas.rootId,
  };
}

/** The tree with a picture in every canvas, instead of its fallback content. */
function addPictures(node: unknown): unknown {
  if (!isRecord(node)) {
    return node;
  }
  if (isCanvas(node)) {
    return { ...node, childNodes: [createPictureNode(node)] };
  }
  return Array.isArray(node.childNodes)
    ? { ...node, childNodes: node.childNodes.map(addPictures) }
    : node;
}

/** An added node comes without its children; those are additions of their own. */
function addPicturesToMutation(adds: unknown[]): unknown[] {
  const canvases = adds
    .map((add) => (isRecord(add) ? add.node : null))
    .filter(isCanvas);
  if (canvases.length === 0) {
    return adds;
  }
  const canvasIds = new Set<unknown>(canvases.map((canvas) => canvas.id));
  const isFallbackContent = (add: unknown) =>
    isRecord(add) && canvasIds.has(add.parentId);
  return [
    ...adds.filter((add) => !isFallbackContent(add)),
    ...canvases.map((canvas) => ({
      parentId: canvas.id,
      nextId: null,
      node: createPictureNode(canvas),
    })),
  ];
}

/** rrweb records a picture as `drawImage(ImageBitmap(Blob(base64)), 0, 0)`. */
function getPicture(command: unknown): string | null {
  if (!(isRecord(command) && command.property === 'drawImage')) {
    return null;
  }
  const bitmap = Array.isArray(command.args) ? command.args[0] : null;
  const blob =
    isRecord(bitmap) && Array.isArray(bitmap.args) ? bitmap.args[0] : null;
  if (!(isRecord(blob) && Array.isArray(blob.data))) {
    return null;
  }
  const bytes = blob.data[0];
  const isImage =
    typeof blob.type === 'string' &&
    IMAGE_TYPE.test(blob.type) &&
    isRecord(bytes) &&
    typeof bytes.base64 === 'string';
  return isImage ? `data:${blob.type};base64,${bytes.base64}` : null;
}

function toPictureChange(data: Json): Json {
  const commands = Array.isArray(data.commands) ? data.commands : [];
  const src = commands.map(getPicture).find((picture) => picture !== null);
  return {
    source: SOURCE_MUTATION,
    texts: [],
    attributes:
      src && typeof data.id === 'number'
        ? [{ id: pictureId(data.id), attributes: { src } }]
        : [],
    removes: [],
    adds: [],
  };
}

/** The event as the player gets it: canvases as images, the rest as it is. */
export function toPlayerEvent(event: ReplayRecordEvent): ReplayRecordEvent {
  const { data } = event;
  if (!isRecord(data)) {
    return event;
  }
  if (event.type === EVENT_FULL_SNAPSHOT) {
    return { ...event, data: { ...data, node: addPictures(data.node) } };
  }
  if (event.type !== EVENT_INCREMENTAL) {
    return event;
  }
  if (data.source === SOURCE_CANVAS_MUTATION) {
    return { ...event, data: toPictureChange(data) };
  }
  if (data.source === SOURCE_MUTATION && Array.isArray(data.adds)) {
    return {
      ...event,
      data: { ...data, adds: addPicturesToMutation(data.adds) },
    };
  }
  return event;
}
