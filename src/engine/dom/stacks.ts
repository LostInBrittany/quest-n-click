// The player's side of stacked images (4.8.0, #575): the bank answers a stack's id (`GameDef.stacks`) with an image
// composed in a canvas from the layers the flags name (core/stacks.ts), cached per combination. A combination not yet
// composed keeps the stack's last image (or a transparent one) and asks for it; once it is ready, `onReady` redraws.
import { resolveStack } from '../core/stacks';
import type { Id, StackDef, Value } from '../core/types';
import type { AssetBank } from './assets';

/** A transparent pixel: a stack with nothing to draw, or before its first image is ready. */
export const BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** How many composed images are kept (a few avatars tried in a row, each a data URL of some tens of KB). */
const KEEP = 24;

/**
 * Draws the layers bottom first, each over the whole canvas, the size of the first layer (as the manifest says it):
 * a data URL, or null without a 2D canvas. A layer that fails to load is left out.
 */
export async function canvasCompose(bank: AssetBank, layers: readonly Id[]): Promise<string | null> {
  const first = layers[0];
  if (first === undefined) return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext?.('2d') as CanvasRenderingContext2D | null | undefined;
  if (!ctx) return null;
  const [w, h] = bank.size(first);
  canvas.width = w;
  canvas.height = h;
  const loaded = await Promise.all(
    layers.map(
      (id) =>
        new Promise<HTMLImageElement | null>((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => res(null);
          im.src = bank.img(id);
        }),
    ),
  );
  for (const im of loaded) if (im) ctx.drawImage(im, 0, 0, w, h);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export class StackPainter {
  /** Composes one combination; replaced in tests. */
  compose: (layers: Id[]) => Promise<string | null>;
  /** Called when a new combination is ready: the App redraws what shows images. */
  onReady: () => void = () => {};
  private done = new Map<string, string>();
  private pending = new Set<string>();
  private last = new Map<Id, string>();

  constructor(
    private readonly bank: AssetBank,
    private readonly stacks: () => Readonly<Record<Id, StackDef>> | undefined,
    private readonly flags: () => Readonly<Record<Id, Value>> | undefined,
  ) {
    this.compose = (layers) => canvasCompose(bank, layers);
  }

  has(id: Id): boolean {
    return !!this.stacks()?.[id];
  }

  /** The image ids the stack draws now. */
  layers(id: Id): Id[] {
    const def = this.stacks()?.[id];
    return def ? resolveStack(def, this.flags() ?? {}) : [];
  }

  /** The URL the stack shows now: its composed image, else its last one while the new one is made, else nothing. */
  url(id: Id): string {
    const layers = this.layers(id);
    if (!layers.length) return BLANK_IMAGE;
    const key = layers.join('|');
    const ready = this.done.get(key);
    if (ready) {
      this.last.set(id, ready);
      return ready;
    }
    if (!this.pending.has(key)) {
      this.pending.add(key);
      void this.compose(layers).then(
        (url) => this.finish(key, url ?? this.bank.img(layers[0] as Id)),
        () => this.finish(key, this.bank.img(layers[0] as Id)),
      );
    }
    return this.last.get(id) ?? BLANK_IMAGE;
  }

  /** The stack's size: its first drawn layer's (the canvas it is composed on). */
  size(id: Id): [number, number] {
    const first = this.layers(id)[0];
    return first ? this.bank.size(first) : [100, 100];
  }

  private finish(key: string, url: string) {
    this.pending.delete(key);
    this.done.set(key, url);
    while (this.done.size > KEEP) this.done.delete(this.done.keys().next().value as string);
    this.onReady();
  }
}
