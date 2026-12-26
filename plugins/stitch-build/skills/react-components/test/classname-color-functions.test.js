import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const validator = fileURLToPath(new URL('../scripts/validate.js', import.meta.url));

function validate(className) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'stitch-classname-color-'));
  try {
    const component = path.join(directory, 'Card.tsx');
    writeFileSync(component, `
      export interface CardProps { readonly title: string }
      export function Card({ title }: CardProps) {
        return <div className="${className}">{title}</div>;
      }
    `);
    return spawnSync(process.execPath, [validator, component], { encoding: 'utf8' });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

for (const className of [
  'bg-[rgb(18,52,86)]',
  'bg-[rgba(0,0,0,.5)]',
  'text-[hsl(210_50%_40%)]',
  'border-[oklch(.7_0.1_200)]',
  'shadow-[0_2px_4px_rgba(0,0,0,0.2)]',
  'fill-[url(#fade)] stroke-[#fade]',
]) {
  test(`rejects a hardcoded color: ${className}`, () => {
    const result = validate(className);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /hardcoded colors/);
  });
}

for (const className of [
  'bg-[rgb(var(--brand))]',
  'bg-[hsl(var(--brand)/0.5)]',
  'fill-[url(#fade)]',
  'w-[calc(100%-2rem)] bg-brand/50',
]) {
  test(`allows theme colors and references: ${className}`, () => {
    const result = validate(className);
    assert.equal(result.status, 0, result.stdout + result.stderr);
  });
}
