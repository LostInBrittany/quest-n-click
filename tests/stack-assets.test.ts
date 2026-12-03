// The asset step and the stacked images (tools/assets.py, #575): every source file a stack's layer matches is prepared,
// even when nothing else cites it, and keeps its full canvas (a sprite is trimmed to its pixels), so layers drawn on one
// canvas stay aligned. Run by `npm run test:assets` (Python and Pillow).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..');
mkdirSync(join(ROOT, '.cache'), { recursive: true });
const tmp = mkdtempSync(join(ROOT, '.cache', 'stack-assets-test-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** A 200 x 200 transparent PNG with an opaque square at (x, y), w x w. */
const png = (path: string, x: number, y: number, w: number) =>
  execFileSync(
    'python3',
    [
      '-c',
      'import sys; from PIL import Image; im = Image.new("RGBA", (200, 200), (0, 0, 0, 0)); x, y, w = map(int, sys.argv[2:5]); im.paste((200, 30, 30, 255), (x, y, x + w, y + w)); im.save(sys.argv[1])',
      path,
      String(x),
      String(y),
      String(w),
    ],
    { cwd: ROOT },
  );

describe('the asset step and stacked images (#575)', () => {
  it('prepares every file a layer matches, untrimmed; a cited sprite is still trimmed', () => {
    const project = join(tmp, 'project');
    const art = join(project, 'game', 'art');
    mkdirSync(join(art, 'doodle'), { recursive: true });
    mkdirSync(join(art, 'items'), { recursive: true });
    mkdirSync(join(project, '.cache'), { recursive: true });
    png(join(art, 'doodle', 'face-00.png'), 50, 50, 100);
    png(join(art, 'doodle', 'face-03.png'), 40, 60, 90);
    png(join(art, 'doodle', 'hair-05-01.png'), 30, 10, 140);
    png(join(art, 'doodle', 'hairband.png'), 0, 0, 10); // matches no layer
    png(join(art, 'items', 'key.png'), 20, 20, 30);
    writeFileSync(join(project, 'game', 'site.json'), JSON.stringify({ title: 'x' }));
    writeFileSync(
      join(project, '.cache', 'refs.json'),
      JSON.stringify({
        images: ['items/key'],
        layers: ['doodle/face-{avatar_face}', 'doodle/hair-{avatar_hair}-{avatar_colour}'],
        audio: { music: {}, sfx: {} },
      }),
    );
    execFileSync('python3', [join(ROOT, 'tools', 'assets.py')], {
      cwd: tmp,
      env: { ...process.env, GAME: '', GAME_DIR: '', WEB_SCUMM_PROJECT: project },
    });
    const manifest = JSON.parse(readFileSync(join(project, 'game', 'assets.gen.json'), 'utf8'));
    expect(manifest.images).toEqual({
      'doodle/face-00': [200, 200],
      'doodle/face-03': [200, 200],
      'doodle/hair-05-01': [200, 200],
      'items/key': [30, 30],
    });
  });
});
